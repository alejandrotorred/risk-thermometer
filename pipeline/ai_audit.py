"""The AI quality auditor: a stronger, different model re-checks a random sample of what the other
AI steps wrote, against the same source text ("AI that checks AI", docs/agents-roadmap.md P1).

Usage (from the project folder; the nightly job runs the first line):
    uv run --env-file .env python pipeline/ai_audit.py
    uv run --env-file .env python pipeline/ai_audit.py --kind label --dry-run

Each night, one batched call per kind (3 calls, AUDIT_MODEL has 20 free a day):
  label    LABELS_PER_RUN paragraphs of the latest 10-Ks: do the topic labels fit the paragraph?
  summary  SUMMARIES_PER_RUN "In short" lines: is every claim in the paragraphs it was written from?
  reading  READINGS_PER_RUN 8-K readings with warned = yes / partly: does the quoted 10-K paragraph
           really support "they warned about this"?
[AI]   The auditor answers ok / doubtful / wrong with a short reason, as JSON.
[CODE] The answer is checked (only the ids we sent, only the three verdicts, reason length) and saved
       in ai_audits (schema_ai_audits.sql). The same output is never checked twice.
Nothing is changed or hidden automatically: doubtful and wrong rows are a review list for the owner.
"""

import argparse
import hashlib
import json
import os
import sys

import psycopg

from llm_client import AUDIT_MODEL, LLMQuotaError, ask_json
from risk_summary import gather, top_topics
from topics import TOPICS

LABELS_PER_RUN = 8
SUMMARIES_PER_RUN = 5
READINGS_PER_RUN = 4
PARA_CHARS = 1500
VERDICTS = ("ok", "doubtful", "wrong")

SYSTEM = """You are a strict reviewer of AI-written content on a public website about company
risks in SEC filings. You get items: the source text and what another AI wrote about it.
For each item, judge ONLY whether the AI output is supported by the source given:
- "ok": correct and supported.
- "doubtful": partly supported, a stretch, or missing something important.
- "wrong": not supported, or says something the source does not say.
Be fair: plain-language simplification is fine; invented facts, wrong labels or overstated claims are not.
Answer JSON only: {"items": [{"id": "<id as given>", "verdict": "ok|doubtful|wrong", "reason": "<one short sentence>"}]}"""

LABEL_TASK = """Task: topic labels. Each item is one paragraph from a 10-K risk section and the topic
labels another AI gave it, chosen from this fixed list (slug: what it covers):
{topics}
"ok" = every label fits and no clearly central topic is missing. "doubtful" = one label is a stretch or
a central topic is missing. "wrong" = a label clearly does not fit.
"""

SUMMARY_TASK = """Task: one-sentence summaries. Each item is a company's paragraphs about one risk
topic and the plain-language sentence another AI wrote from them ("In short"). Every fact and number
in the sentence must come from the paragraphs.
"""

READING_TASK = """Task: "did the company warn about this before?". Each item is an event from an 8-K,
the answer another AI gave (yes = the 10-K clearly described this kind of event as a risk; partly =
only in general words), its explanation, and the 10-K paragraph it relied on. Judge whether that
paragraph supports the answer. "wrong" if the paragraph is about something else, or "yes" is clearly
too strong.
"""


def h(*parts: object) -> str:
    return hashlib.sha256(json.dumps(parts, ensure_ascii=False, default=str).encode()).hexdigest()[:32]


def cut(text: str, n: int = PARA_CHARS) -> str:
    return text if len(text) <= n else text[:n] + "..."


def done_hashes(conn, kind: str) -> set[tuple[str, str]]:
    return {(r[0], r[1]) for r in conn.execute("select ref, output_hash from ai_audits where kind = %s", (kind,))}


def label_items(conn, n: int) -> list[dict]:
    rows = conn.execute(
        """
        select p.id, p.text, array_agg(pt.topic order by pt.topic)
        from paragraphs p
        join filing_rank r on r.filing_id = p.filing_id and r.rank = 1
        join paragraph_topics pt on pt.paragraph_id = p.id
        where p.kind = 'body'
        group by p.id, p.text
        order by random()
        limit %s
        """,
        (n * 4,),
    ).fetchall()
    done = done_hashes(conn, "label")
    out = []
    for pid, text, topics in rows:
        item = {"ref": str(pid), "hash": h(topics), "source": cut(text), "output": ", ".join(topics)}
        if (item["ref"], item["hash"]) not in done:
            out.append(item)
    return out[:n]


def summary_items(conn, n: int) -> list[dict]:
    rows = conn.execute(
        """
        select s.filing_id, s.topic, s.en, c.ticker
        from risk_summaries s join filings f on f.id = s.filing_id join companies c on c.id = f.company_id
        order by random() limit %s
        """,
        (n * 3,),
    ).fetchall()
    done = done_hashes(conn, "summary")
    out = []
    for filing_id, topic, en, ticker in rows:
        ref, out_hash = f"{filing_id}:{topic}", h(en)
        if (ref, out_hash) in done:
            continue
        f = next((x for x in gather(conn, ticker) if x["filing_id"] == filing_id), None)
        paras = top_topics(f["paras"]).get(topic) if f else None
        if not paras:  # the summary's source is no longer among the top topics: skip, not judge
            continue
        source = "\n".join(f"- {cut(p['text'], 900)}" for p in paras)
        out.append({"ref": ref, "hash": out_hash, "source": f"Topic: {topic}\n{source}", "output": en})
        if len(out) == n:
            break
    return out


def reading_items(conn, n: int) -> list[dict]:
    rows = conn.execute(
        """
        select r.accession_no, r.what_en, r.warned, r.warned_en, r.tenk_paragraph_id, p.text
        from event_readings r join paragraphs p on p.id = r.tenk_paragraph_id
        where r.warned in ('yes', 'partly')
        order by random() limit %s
        """,
        (n * 3,),
    ).fetchall()
    done = done_hashes(conn, "reading")
    out = []
    for acc, what, warned, warned_en, pid, text in rows:
        item = {
            "ref": acc,
            "hash": h(warned, warned_en, pid),
            "source": f"Event (8-K): {what}\n10-K paragraph: {cut(text)}",
            "output": f"Answer: {warned}. Explanation: {warned_en}",
        }
        if (item["ref"], item["hash"]) not in done:
            out.append(item)
    return out[:n]


def build_prompt(task: str, items: list[dict]) -> str:
    body = [task, "Items:"]
    for i, it in enumerate(items, 1):
        body.append(f'\n### id "{i}"\nSOURCE:\n{it["source"]}\nAI OUTPUT:\n{it["output"]}')
    return "\n".join(body)


def check(answer: object, n: int) -> dict[int, tuple[str, str]]:
    """{item number: (verdict, reason)} for the valid entries only; anything else is dropped."""
    out: dict[int, tuple[str, str]] = {}
    items = answer.get("items") if isinstance(answer, dict) else None
    for e in items if isinstance(items, list) else []:
        if not isinstance(e, dict):
            continue
        try:
            i = int(str(e.get("id", "")).strip())
        except ValueError:
            continue
        verdict, reason = e.get("verdict"), str(e.get("reason", "")).strip()
        if 1 <= i <= n and i not in out and verdict in VERDICTS and 5 <= len(reason) <= 300:
            out[i] = (verdict, reason)
    return out


KINDS = {
    "label": (lambda c: label_items(c, LABELS_PER_RUN), lambda: LABEL_TASK.format(
        topics="\n".join(f"- {k}: {v}" for k, v in TOPICS.items()))),
    "summary": (lambda c: summary_items(c, SUMMARIES_PER_RUN), lambda: SUMMARY_TASK),
    "reading": (lambda c: reading_items(c, READINGS_PER_RUN), lambda: READING_TASK),
}

SAVE = """
    insert into ai_audits (kind, ref, output_hash, verdict, reason, model)
    values (%s, %s, %s, %s, %s, %s) on conflict (kind, ref, output_hash) do nothing
"""


def main() -> None:
    p = argparse.ArgumentParser()
    p.add_argument("--kind", choices=list(KINDS))
    p.add_argument("--dry-run", action="store_true", help="print the verdicts, save nothing")
    p.add_argument("--model", default=AUDIT_MODEL, help="only for tests when the auditor's quota is used up")
    args = p.parse_args()

    with psycopg.connect(os.environ["DATABASE_URL"], autocommit=True) as conn:
        saved = 0
        for kind in [args.kind] if args.kind else list(KINDS):
            pick, task = KINDS[kind]
            items = pick(conn)
            if not items:
                print(f"{kind}: nothing new to check", flush=True)
                continue
            try:
                answer = ask_json(build_prompt(task(), items), system=SYSTEM, model=args.model)
            except LLMQuotaError as e:
                print(f"stop: {e}", flush=True)
                break
            except Exception as e:  # not JSON, or Google still failing: skip this kind tonight
                print(f"{kind}: no answer: {str(e)[:300]}", flush=True)
                continue
            verdicts = check(answer, len(items))
            counts = {v: 0 for v in VERDICTS}
            for i, (verdict, reason) in sorted(verdicts.items()):
                it = items[i - 1]
                counts[verdict] += 1
                if verdict != "ok" or args.dry_run:
                    print(f"  [{kind} {it['ref']}] {verdict}: {reason}", flush=True)
                if not args.dry_run:
                    conn.execute(SAVE, (kind, it["ref"], it["hash"], verdict, reason, args.model))
                    saved += 1
            print(f"{kind}: {len(verdicts)}/{len(items)} checked {counts}", flush=True)
        print(f"Saved {saved}.", flush=True)
    if saved == 0 and not args.dry_run and args.kind is None:
        # Not an error by itself (quota, nothing new), so the job stays green.
        print("Nothing saved tonight.", file=sys.stderr)


if __name__ == "__main__":
    main()
