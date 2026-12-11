"""The AI quality auditor: a stronger, different model re-checks a random sample of what the other
AI steps wrote, against the same source text ("AI that checks AI", docs/operations/agents-roadmap.md P1).

Usage (from the project folder; the nightly job runs the first line):
    uv run --env-file .env python pipeline/ai_audit.py
    uv run --env-file .env python pipeline/ai_audit.py --kind label --dry-run

Each night, one batched call per kind (4 calls, AUDIT_MODEL has 20 free a day and nothing else uses it):
  label    LABELS_PER_RUN paragraphs of the latest 10-Ks: do the topic labels fit the paragraph?
  summary  SUMMARIES_PER_RUN "In short" lines: is every claim in the paragraphs it was written from?
  reading  READINGS_PER_RUN 8-K readings with warned = yes / partly: does the quoted 10-K paragraph
           really support "they warned about this"?
  quote    QUOTES_PER_RUN company cards: is the quote the card shows (same pick as
           web/components/RiskSnapshot.tsx) about the same risk as its "In short" line?
[AI]   The auditor answers ok / doubtful / wrong with a short reason, as JSON.
[CODE] The answer is checked (only the ids we sent, only the three verdicts, reason length) and saved
       in ai_audits (pipeline/sql/schema_ai_audits.sql). The same output is never checked twice.
Label and summary samples start with the home page's popular companies (web/lib/prebuild.ts POPULAR),
the pages most visitors see, then go on at random.

One more check is plain code (no AI call, no quota), on every company each night:
  duplicate  two "In short" lines of one 10-K say almost the same (word overlap >= DUP_OVERLAP).
Nothing is changed or hidden automatically: doubtful and wrong rows are a review list for the owner.
"""

import argparse
import hashlib
import itertools
import json
import os
import random
import re
import sys
from pathlib import Path

import psycopg

from llm_client import AUDIT_MODEL, LLMQuotaError, ask_json
from risk_summary import gather, has_source_column, score, top_topics
from topics import TOPICS

LABELS_PER_RUN = 8
SUMMARIES_PER_RUN = 5
READINGS_PER_RUN = 4
QUOTES_PER_RUN = 6
PARA_CHARS = 1500
VERDICTS = ("ok", "doubtful", "wrong")
# Share of shared words (4+ letters) above which two lines count as the same. Measured 2026-11-30 on
# 870 pairs: the two real repeats scored 0.61 (NVDA) and 0.79 (VRT); the next pair 0.42.
DUP_OVERLAP = 0.5
CARDS = 4  # risk cards on a company page (RiskSnapshot.tsx: .slice(0, 4))
CODE_MODEL = "code"  # ai_audits.model for the plain-code checks


def popular() -> list[str]:
    """The home page's popular tickers, read from the web code so the list lives in one place."""
    src = Path(__file__).resolve().parent.parent / "web" / "lib" / "prebuild.ts"
    m = re.search(r"POPULAR\s*=\s*\[([^\]]*)\]", src.read_text(encoding="utf-8")) if src.exists() else None
    return re.findall(r'"([A-Z.]+)"', m.group(1)) if m else []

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


QUOTE_TASK = """Task: quote and summary on one card. Each item is a risk card on a company page: the
short quote from the company's 10-K that the card shows, and the plain-language "In short" sentence
another AI wrote for the same card. A visitor reads them together. "ok" = the quote is about the same
risk the sentence describes. "doubtful" = related but about a different side of the risk. "wrong" =
the quote is about something else, so the card looks inconsistent.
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
        join filings f on f.id = p.filing_id join companies c on c.id = f.company_id
        join paragraph_topics pt on pt.paragraph_id = p.id
        where p.kind = 'body'
        group by p.id, p.text, c.ticker
        order by c.ticker = any(%s) desc, random()
        limit %s
        """,
        (popular(), n * 4),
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
        order by c.ticker = any(%s) desc, random() limit %s
        """,
        (popular(), n * 3),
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


WORD = re.compile(r"[a-z]{4,}")


def overlap(a: str, b: str) -> float:
    """Shared words / all words (4+ letters), 0..1."""
    x, y = set(WORD.findall(a.lower())), set(WORD.findall(b.lower()))
    return len(x & y) / len(x | y) if x | y else 0.0


def shown_summaries(conn) -> dict[int, dict[str, str]]:
    """filing_id -> {topic: "In short" line} for the latest 10-Ks, without "other" (never shown)."""
    out: dict[int, dict[str, str]] = {}
    for fid, topic, en in conn.execute(
        """
        select s.filing_id, s.topic, s.en from risk_summaries s
        join filing_rank r on r.filing_id = s.filing_id and r.rank = 1
        where s.topic <> 'other'
        """
    ):
        out.setdefault(fid, {})[topic] = en
    return out


def duplicate_checks(conn) -> list[dict]:
    """[CODE] Two "In short" lines of one 10-K that say almost the same thing."""
    out = []
    for fid, lines in shown_summaries(conn).items():
        for (a, x), (b, y) in itertools.combinations(sorted(lines.items()), 2):
            share = overlap(x, y)
            if share >= DUP_OVERLAP:
                out.append({"ref": f"{fid}:{a}+{b}", "hash": h(x, y), "verdict": "doubtful",
                            "reason": f'The "{a}" and "{b}" lines say almost the same ({share:.0%} same words).'})
    return out


def summary_sources(conn) -> dict[int, dict[str, int]]:
    """filing_id -> {topic: source_position} (empty until pipeline/sql/schema_risk_summary.sql adds the column)."""
    if not has_source_column(conn):
        return {}
    out: dict[int, dict[str, int]] = {}
    for fid, topic, pos in conn.execute(
        "select filing_id, topic, source_position from risk_summaries where source_position is not null"
    ):
        out.setdefault(fid, {})[topic] = pos
    return out


def card_quotes(paras: list[dict], share: dict[str, int], sources: dict[str, int] | None = None) -> dict[str, dict]:
    """topic -> the paragraph each company card quotes, the same pick as RiskSnapshot.tsx:
    cards by paragraph count, then by how many companies added text (ties: by slug); per card the
    paragraph its "In short" line is based on (sources) if still unused, else the best unused
    paragraph (score, then position)."""
    sources = sources or {}
    here: dict[str, list[dict]] = {}
    for p in paras:
        for t in p["topics"]:
            if t != "other":
                here.setdefault(t, []).append(p)
    cards = sorted(here, key=lambda t: (-len(here[t]), -share.get(t, 0), t))[:CARDS]
    used: set[int] = set()
    out = {}
    for t in cards:
        free = [p for p in here[t] if p["position"] not in used]
        if free:
            best = next((p for p in free if p["position"] == sources.get(t)), None) or \
                sorted(free, key=lambda p: (-score(p), p["position"]))[0]
            used.add(best["position"])
            out[t] = best
    return out


# Same list as RiskSnapshot.tsx QUOTE_STOP: words too common in risk text to tell sentences apart.
QUOTE_STOP = set("could would company companies their which these that this with from have been into such other "
                 "they them than also more risk risks business results operations products financial adversely "
                 "affect affected".split())


def key_words(text: str) -> set[str]:
    """Lower-case words of 4+ letters without a final "s", minus QUOTE_STOP (as keyWords in the web)."""
    return {re.sub(r"s+$", "", w) for w in re.findall(r"[a-z]{4,}", text.lower())} - QUOTE_STOP


def shown_quote(text: str, line: str = "") -> str:
    """The quote text exactly as the card shows it (RiskSnapshot.tsx pickQuote): the sentence that
    shares most words with the "In short" line (first one on a tie), cut at 240 characters."""
    sentences = re.split(r"(?<=[.;])\s+(?=[A-Z])", text)
    want = key_words(line)
    hits = [len(key_words(s) & want) for s in sentences]
    pick = sentences[hits.index(max(hits))]
    return pick if len(pick) <= 240 else re.sub(r"\s+\S*$", "", pick[:240]) + "…"


def quote_items(conn, n: int) -> list[dict]:
    """A company card's quote beside its "In short" line: popular companies first, then random.
    Word overlap could not judge this (2026-11-30: plain-language lines share almost no words with
    good quotes too), so the AI auditor does it."""
    share = dict(conn.execute(
        "select topic, count(distinct ticker) from filing_topics where rank = 1 and added > 0 group by topic"
    ).fetchall())
    lines = shown_summaries(conn)
    srcs = summary_sources(conn)
    done = done_hashes(conn, "quote")
    top = popular()
    files = sorted(gather(conn, None), key=lambda f: (f["ticker"] not in top, random.random()))
    out = []
    for f in files:
        mine = lines.get(f["filing_id"], {})
        for t, q in card_quotes(f["paras"], share, srcs.get(f["filing_id"])).items():
            if t not in mine:
                continue  # the card shows no "In short" line: nothing to match
            quote = shown_quote(q["text"], mine[t])
            item = {"ref": f"{f['filing_id']}:{t}", "hash": h(quote, mine[t]),
                    "source": f"Topic: {t}\nQuote shown: {quote}", "output": mine[t]}
            if (item["ref"], item["hash"]) not in done:
                out.append(item)
            if len(out) == n:
                return out
    return out


CODE_KINDS = {"duplicate": duplicate_checks}


KINDS = {
    "label": (lambda c: label_items(c, LABELS_PER_RUN), lambda: LABEL_TASK.format(
        topics="\n".join(f"- {k}: {v}" for k, v in TOPICS.items()))),
    "summary": (lambda c: summary_items(c, SUMMARIES_PER_RUN), lambda: SUMMARY_TASK),
    "reading": (lambda c: reading_items(c, READINGS_PER_RUN), lambda: READING_TASK),
    "quote": (lambda c: quote_items(c, QUOTES_PER_RUN), lambda: QUOTE_TASK),
}

SAVE = """
    insert into ai_audits (kind, ref, output_hash, verdict, reason, model)
    values (%s, %s, %s, %s, %s, %s) on conflict (kind, ref, output_hash) do nothing
"""


def main() -> None:
    p = argparse.ArgumentParser()
    p.add_argument("--kind", choices=list(CODE_KINDS) + list(KINDS))
    p.add_argument("--dry-run", action="store_true", help="print the verdicts, save nothing")
    p.add_argument("--model", default=AUDIT_MODEL, help="only for tests when the auditor's quota is used up")
    args = p.parse_args()

    with psycopg.connect(os.environ["DATABASE_URL"], autocommit=True) as conn:
        saved = 0
        # Kinds the table accepts: a new kind waits until pipeline/sql/schema_ai_audits.sql is run again, so the
        # nightly job never fails on it and never spends an AI call it cannot save.
        rule = conn.execute(
            "select pg_get_constraintdef(oid) from pg_constraint where conname = 'ai_audits_kind_check'"
        ).fetchone()
        ready = {k for k in list(CODE_KINDS) + list(KINDS) if rule and f"'{k}'" in rule[0]}
        for kind in [k for k in list(CODE_KINDS) + list(KINDS) if args.kind in (None, k) and k not in ready]:
            print(f"{kind}: skipped, run pipeline/sql/schema_ai_audits.sql in Supabase first", flush=True)
        # The plain-code checks first: free, and they still run when the AI quota is used up.
        for kind in [k for k in CODE_KINDS if args.kind in (None, k) and k in ready]:
            done = done_hashes(conn, kind)
            found = [x for x in CODE_KINDS[kind](conn) if (x["ref"], x["hash"]) not in done]
            for x in found:
                print(f"  [{kind} {x['ref']}] {x['verdict']}: {x['reason']}", flush=True)
                if not args.dry_run:
                    conn.execute(SAVE, (kind, x["ref"], x["hash"], x["verdict"], x["reason"], CODE_MODEL))
                    saved += 1
            print(f"{kind}: {len(found)} new to review", flush=True)
        for kind in [k for k in KINDS if args.kind in (None, k) and k in ready]:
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
