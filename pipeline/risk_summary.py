"""The "In short" line on each company risk card (web/components/RiskSnapshot.tsx).

For each company's latest 10-K, takes the topics it writes about most and asks the AI for
ONE plain sentence per topic (English + Spanish): what could go wrong for this company, and
why, in words anyone understands.

[AI]   one call per company (all its top topics at once), SUMMARY_MODEL.
[CODE] checks every answer: only the topics we asked for, sensible length, and every number
       must appear in the company's own paragraphs (no invented figures). A failed line is
       simply not stored; the card then shows no "In short" line.
[CODE] inputs_hash: if the paragraphs did not change, no new AI call.

Run:
    uv run --env-file .env python pipeline/risk_summary.py               # every company
    uv run --env-file .env python pipeline/risk_summary.py --ticker NVDA # one company
    ... --dry-run   print, do not save
    ... --force     ask again even if the inputs did not change
"""

import hashlib
import json
import os
import sys

from monthly_report import numbers_in  # same "numbers must come from the source" rule

TOP_TOPICS = 6       # the card shows 4; a few extra so ties on the web still have a line
PARAS_PER_TOPIC = 5  # the most telling paragraphs per topic
PARA_CHARS = 900     # cut long paragraphs (keeps the prompt small)
MIN_LEN, MAX_LEN = 25, 260

SYSTEM = """You explain company risks to people with no finance or legal background.
You get paragraphs from the Risk Factors section of one company's annual report (10-K),
grouped by risk topic. For EACH topic, write ONE sentence (max 30 words) that says what
could go wrong for THIS company and why it would hurt, using only the paragraphs given.

Rules:
- Plain everyday words. No acronyms or legal terms: write "the US government", not "USG";
  "export rules", not "IFR". Explain, do not copy the filing's wording.
- Third person with the company name ("Nvidia could..."), never "we", "our" or "us".
- Be concrete: name the product, country, customer type or law when the text names it.
- Each topic must say something DIFFERENT. If one worry (e.g. export rules) fits several
  topics, use it in the topic it fits best and pick another point from the paragraphs for
  the others.
- Prefer what is NEW this year (paragraphs marked NEW or REWRITTEN) when it matters.
- No numbers or dates unless they appear in the paragraphs. Never invent facts.
- No advice about buying or selling shares. Do not say the risk is likely or unlikely.
- Spanish: neutral Latin American Spanish, same meaning, not word for word.

Answer JSON only: {"topics": {"<topic slug>": {"en": "...", "es": "..."}}}"""

STATUS_WORD = {"new": "NEW", "changed": "REWRITTEN"}


def gather(conn, ticker: str | None) -> list[dict]:
    """Latest 10-K per company, with its body paragraphs and their topics/status/wording."""
    with conn.cursor() as cur:
        cur.execute(
            """
            select distinct on (c.id) c.ticker, c.name, f.id
            from companies c join filings f on f.company_id = c.id
            where %(t)s::text is null or c.ticker = %(t)s
            order by c.id, f.fiscal_year desc
            """,
            {"t": ticker},
        )
        filings = cur.fetchall()
        out = []
        for tick, name, filing_id in filings:
            cur.execute(
                """
                select p.position, p.text, array_agg(distinct pt.topic), d.status, w.label
                from paragraphs p
                join paragraph_topics pt on pt.paragraph_id = p.id
                left join paragraph_diff d on d.new_paragraph_id = p.id
                left join paragraph_commonness w on w.paragraph_id = p.id
                where p.filing_id = %s and p.kind = 'body'
                group by p.id, p.position, p.text, d.status, w.label
                order by p.position
                """,
                (filing_id,),
            )
            paras = [
                {"position": r[0], "text": r[1], "topics": r[2], "status": r[3], "wording": r[4]}
                for r in cur.fetchall()
            ]
            out.append({"ticker": tick, "name": name, "filing_id": filing_id, "paras": paras})
        cur.execute("select slug, name from topics")
        names = dict(cur.fetchall())
    for f in out:
        f["topic_names"] = names
    return out


def score(p: dict) -> int:
    """Same order as the web card's quote: new text, then rewritten, then company-specific."""
    return (4 if p["status"] == "new" else 2 if p["status"] == "changed" else 0) + (
        1 if p["wording"] == "specific" else 0
    )


def top_topics(paras: list[dict]) -> dict[str, list[dict]]:
    """topic -> its most telling paragraphs, for the topics with the most paragraphs."""
    by_topic: dict[str, list[dict]] = {}
    for p in paras:
        for t in p["topics"]:
            by_topic.setdefault(t, []).append(p)
    ranked = sorted(by_topic, key=lambda t: (-len(by_topic[t]), t))[:TOP_TOPICS]
    return {t: sorted(by_topic[t], key=lambda p: (-score(p), p["position"]))[:PARAS_PER_TOPIC] for t in ranked}


def inputs_hash(topic: str, paras: list[dict]) -> str:
    raw = json.dumps([topic, [p["text"] for p in paras], [p["status"] for p in paras]], ensure_ascii=False)
    return hashlib.sha256(raw.encode()).hexdigest()


def build_prompt(company: str, picked: dict[str, list[dict]], names: dict[str, str]) -> str:
    parts = [f"Company: {company}\n"]
    for topic, paras in picked.items():
        parts.append(f'## Topic slug "{topic}" ({names.get(topic, topic)})')
        for p in paras:
            tag = STATUS_WORD.get(p["status"] or "", "")
            text = p["text"] if len(p["text"]) <= PARA_CHARS else p["text"][:PARA_CHARS] + "..."
            parts.append(f"- {'[' + tag + '] ' if tag else ''}{text}")
        parts.append("")
    return "\n".join(parts)


def check_answer(answer: object, picked: dict[str, list[dict]]) -> dict[str, dict]:
    """Keep only well-formed lines for topics we asked about, with no invented numbers."""
    if not isinstance(answer, dict) or not isinstance(answer.get("topics"), dict):
        return {}
    kept = {}
    for topic, line in answer["topics"].items():
        if topic not in picked or not isinstance(line, dict):
            continue
        allowed = set().union(*(numbers_in(p["text"]) for p in picked[topic]))
        ok = {}
        for lang in ("en", "es"):
            text = line.get(lang)
            if not isinstance(text, str):
                break
            text = " ".join(text.split())
            if not (MIN_LEN <= len(text) <= MAX_LEN) or not numbers_in(text) <= allowed:
                break
            ok[lang] = text
        if len(ok) == 2:
            kept[topic] = ok
    return kept


def run_company(conn, f: dict, dry_run: bool, force: bool) -> str:
    from llm_client import SUMMARY_MODEL, ask_json

    picked = top_topics(f["paras"])
    if not picked:
        return "no labelled paragraphs"
    hashes = {t: inputs_hash(t, ps) for t, ps in picked.items()}
    if not force:
        with conn.cursor() as cur:
            cur.execute("select topic, inputs_hash from risk_summaries where filing_id = %s", (f["filing_id"],))
            stored = dict(cur.fetchall())
        picked = {t: ps for t, ps in picked.items() if stored.get(t) != hashes[t]}
        if not picked:
            return "up to date"

    answer = ask_json(build_prompt(f["name"], picked, f["topic_names"]), system=SYSTEM, model=SUMMARY_MODEL)
    kept = check_answer(answer, picked)
    for topic, line in kept.items():
        print(f"  {topic}:\n    EN {line['en']}\n    ES {line['es']}")
    if not dry_run and kept:
        with conn.cursor() as cur:
            for topic, line in kept.items():
                cur.execute(
                    """
                    insert into risk_summaries (filing_id, topic, en, es, model, inputs_hash)
                    values (%s, %s, %s, %s, %s, %s)
                    on conflict (filing_id, topic) do update
                    set en = excluded.en, es = excluded.es, model = excluded.model,
                        inputs_hash = excluded.inputs_hash, generated_at = now()
                    """,
                    (f["filing_id"], topic, line["en"], line["es"], SUMMARY_MODEL, hashes[topic]),
                )
    return f"{len(kept)}/{len(picked)} lines passed the checks"


def main() -> None:
    import psycopg

    from llm_client import LLMQuotaError

    args = sys.argv[1:]
    ticker = args[args.index("--ticker") + 1].upper() if "--ticker" in args else None
    dry_run, force = "--dry-run" in args, "--force" in args
    with psycopg.connect(os.environ["DATABASE_URL"], autocommit=True) as conn:
        for f in gather(conn, ticker):
            try:
                print(f"{f['ticker']}: {run_company(conn, f, dry_run, force)}", flush=True)
            except LLMQuotaError as e:
                print(f"Stopped: {e}. The rest runs next night.")
                break
            except ValueError as e:  # the answer was not JSON: skip this company
                print(f"{f['ticker']}: skipped ({e})")


if __name__ == "__main__":
    main()
