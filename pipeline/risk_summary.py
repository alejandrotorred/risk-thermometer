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
    ... --topics    only the topic-level lines (one per risk, across companies)
    ... --dry-run   print, do not save
    ... --force     ask again even if the inputs did not change
    ... --sources   only fill source_position (which paragraph a saved line is based on; the card
                    quotes it) for lines written before 2026-11-30, without rewriting them
"""

import hashlib
import json
import os
import re
import sys

from monthly_report import numbers_in  # same "numbers must come from the source" rule
from topics import QUOTE_HINTS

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
- Every cause and effect in your sentence must be stated in ONE paragraph. If a topic's
  paragraphs make separate points, write about ONE of them (the NEW one, or the clearest).
  Never join two paragraphs into one "X could happen if A or B" (wrong: "could lose money if
  its investments drop or if it stops buying back shares": stopping buybacks is not a loss).
- No advice about buying or selling shares. Do not say the risk is likely or unlikely.
- Spanish: neutral Latin American Spanish, same meaning, not word for word.
- "source": the number of the ONE paragraph your sentence is based on (P1, P2... under that
  topic; give the number only). The website quotes that paragraph next to your sentence.

Answer JSON only: {"topics": {"<topic slug>": {"en": "...", "es": "...", "source": 1}}}"""

# Backfill (--sources): which paragraph an EXISTING line is based on, without rewriting it.
SOURCE_SYSTEM = """You get, for several risk topics of one company, numbered paragraphs from its
annual report (10-K) and one plain-language sentence already written from them. For each topic,
say which ONE paragraph the sentence is mainly based on.
Answer JSON only: {"topics": {"<topic slug>": 1}}"""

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


# The words that NAME each risk (topics.QUOTE_HINTS, Postgres syntax: \y = word boundary).
HINTS = {t: re.compile(rx.replace(r"\y", r"\b"), re.I) for t, rx in QUOTE_HINTS.items()}


def names_early(topic: str, text: str) -> bool:
    """True if the paragraph names this risk in its first 250 characters (as the site's quote pick)."""
    rx = HINTS.get(topic)
    return bool(rx and rx.search(text[:250]))


def top_topics(paras: list[dict]) -> dict[str, list[dict]]:
    """topic -> its most telling paragraphs, for the topics with the most paragraphs.

    A topic is skipped when all of its paragraphs already feed a bigger topic AND none names it
    in its first 250 characters (audit, Dell: one cyberattack paragraph that mentions
    "geopolitical conflict" at the end gave a second cybersecurity line under geopolitics)."""
    by_topic: dict[str, list[dict]] = {}
    for p in paras:
        for t in p["topics"]:
            by_topic.setdefault(t, []).append(p)
    picked: dict[str, list[dict]] = {}
    used: set[int] = set()
    for t in sorted(by_topic, key=lambda t: (-len(by_topic[t]), t)):
        ids = {id(p) for p in by_topic[t]}
        if ids <= used and not any(names_early(t, p["text"]) for p in by_topic[t]):
            continue  # a side label only: every paragraph feeds a bigger topic and never names this one
        picked[t] = sorted(by_topic[t], key=lambda p: (-score(p), p["position"]))[:PARAS_PER_TOPIC]
        used |= ids
        if len(picked) == TOP_TOPICS:
            break
    return picked


def inputs_hash(topic: str, paras: list[dict]) -> str:
    raw = json.dumps([topic, [p["text"] for p in paras], [p["status"] for p in paras]], ensure_ascii=False)
    return hashlib.sha256(raw.encode()).hexdigest()


def build_prompt(company: str, picked: dict[str, list[dict]], names: dict[str, str],
                 lines: dict[str, str] | None = None) -> str:
    """Numbered paragraphs per topic (P1, P2...). With `lines`: the sentence already written too."""
    parts = [f"Company: {company}\n"]
    for topic, paras in picked.items():
        parts.append(f'## Topic slug "{topic}" ({names.get(topic, topic)})')
        for i, p in enumerate(paras, 1):
            tag = STATUS_WORD.get(p["status"] or "", "")
            text = p["text"] if len(p["text"]) <= PARA_CHARS else p["text"][:PARA_CHARS] + "..."
            parts.append(f"- P{i} {'[' + tag + '] ' if tag else ''}{text}")
        if lines:
            parts.append(f"Sentence: {lines[topic]}")
        parts.append("")
    return "\n".join(parts)


def source_of(value: object, paras: list[dict]) -> int | None:
    """The AI's paragraph number (1, "2", "P3") -> that paragraph's position; None if not valid."""
    m = re.fullmatch(r"\s*P?(\d+)\s*", str(value), re.I) if isinstance(value, (int, str)) else None
    i = int(m.group(1)) if m else 0
    return paras[i - 1]["position"] if 1 <= i <= len(paras) else None


def has_source_column(conn) -> bool:
    """risk_summaries.source_position exists (pipeline/sql/schema_risk_summary.sql, 2026-11-30)."""
    return conn.execute(
        "select 1 from information_schema.columns where table_name = 'risk_summaries' and column_name = 'source_position'"
    ).fetchone() is not None


def check_answer(answer: object, picked: dict[str, list[dict]]) -> dict[str, dict]:
    """Keep only well-formed lines for topics we asked about, with no invented numbers.
    "source" (which paragraph) is kept when valid; a missing one does not drop the line."""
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
            ok["source"] = source_of(line.get("source"), picked[topic])
            kept[topic] = ok
    return kept


def run_company(conn, f: dict, dry_run: bool, force: bool) -> str:
    from llm_client import SUMMARY_MODEL, ask_json

    picked = top_topics(f["paras"])
    if not picked:
        return "no labelled paragraphs"
    hashes = {t: inputs_hash(t, ps) for t, ps in picked.items()}
    if not dry_run:  # a topic no longer picked keeps no line (topic pages list every saved line)
        import psycopg

        try:
            with conn.cursor() as cur:
                cur.execute("delete from risk_summaries where filing_id = %s and not (topic = any(%s))",
                            (f["filing_id"], list(picked)))
                if cur.rowcount:
                    print(f"  removed {cur.rowcount} line(s) for topics no longer picked")
        except psycopg.errors.InsufficientPrivilege:
            # The nightly user needs `grant delete` (pipeline/sql/schema_risk_summary.sql). Until then old lines
            # stay; never stop the step for it.
            print("  (old lines kept: this database user may not delete; see pipeline/sql/schema_risk_summary.sql)")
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
        print(f"  {topic} (from paragraph {line['source']}):\n    EN {line['en']}\n    ES {line['es']}")
    if not dry_run and kept:
        # Until pipeline/sql/schema_risk_summary.sql adds source_position, lines are saved without it.
        col = has_source_column(conn)
        with conn.cursor() as cur:
            for topic, line in kept.items():
                cur.execute(
                    f"""
                    insert into risk_summaries (filing_id, topic, en, es, model, inputs_hash
                        {", source_position" if col else ""})
                    values (%s, %s, %s, %s, %s, %s {", %s" if col else ""})
                    on conflict (filing_id, topic) do update
                    set en = excluded.en, es = excluded.es, model = excluded.model,
                        inputs_hash = excluded.inputs_hash, generated_at = now()
                        {", source_position = excluded.source_position" if col else ""}
                    """,
                    (f["filing_id"], topic, line["en"], line["es"], SUMMARY_MODEL, hashes[topic])
                    + ((line["source"],) if col else ()),
                )
    return f"{len(kept)}/{len(picked)} lines passed the checks"


def run_sources(conn, f: dict, dry_run: bool) -> str:
    """--sources: fill source_position for lines saved before it existed (one call per company,
    the text is not rewritten). Only lines whose paragraphs did not change since they were written."""
    from llm_client import SUMMARY_MODEL, ask_json

    picked = top_topics(f["paras"])
    col = has_source_column(conn)
    rows = conn.execute(
        f"select topic, en, inputs_hash from risk_summaries where filing_id = %s"
        f"{' and source_position is null' if col else ''}",
        (f["filing_id"],),
    ).fetchall()
    todo = {t: en for t, en, hsh in rows if t in picked and hsh == inputs_hash(t, picked[t])}
    if not todo:
        return "nothing to fill"
    want = {t: picked[t] for t in todo}
    answer = ask_json(build_prompt(f["name"], want, f["topic_names"], todo), system=SOURCE_SYSTEM,
                      model=SUMMARY_MODEL)
    got = answer.get("topics") if isinstance(answer, dict) else None
    found = {t: source_of(got.get(t), want[t]) for t in want} if isinstance(got, dict) else {}
    found = {t: pos for t, pos in found.items() if pos is not None}
    for t, pos in found.items():
        print(f"  {t}: paragraph {pos}")
        if not dry_run and col:
            conn.execute("update risk_summaries set source_position = %s where filing_id = %s and topic = %s",
                         (pos, f["filing_id"], t))
    return f"{len(found)}/{len(want)} sources found" + ("" if col or dry_run else " (not saved: run the SQL first)")


# ---------- topic level: one line per risk, across companies ----------

TOPIC_SYSTEM = """You explain company risks to people with no finance or legal background.
You get short, already checked sentences about ONE risk topic, one per company, plus counts.
Write ONE or TWO sentences (max 45 words in total) on what is happening across these
companies: the common worry, and what stands out this year. Name 1-3 companies as examples
when it helps. Only use what the sentences and counts say; never invent facts.
Say how many with the counts given (e.g. "41 of 58 companies"), not "most" or "many".
No words like "record", "ever", "unprecedented": we only compare with last year.
Plain words, no acronyms, no advice about buying or selling shares.
Spanish: neutral Latin American Spanish, same meaning, not word for word.

Answer JSON only: {"en": "...", "es": "..."}"""
TOPIC_MAX_LEN = 360
MIN_COMPANY_LINES = 3


def gather_topics(conn) -> dict[str, dict]:
    """topic -> its name, the companies' checked lines (latest 10-K) and code-made counts."""
    with conn.cursor() as cur:
        cur.execute("select slug, name from topics where slug <> 'other'")
        topics = {slug: {"name": name, "lines": [], "mention": 0, "added": 0} for slug, name in cur.fetchall()}
        cur.execute("select topic, count(*), count(*) filter (where added > 0) from filing_topics where rank = 1 group by topic")
        for topic, mention, added in cur.fetchall():
            if topic in topics:
                topics[topic].update(mention=mention, added=added)
        cur.execute("select count(*) from companies")
        total = cur.fetchone()[0]
        cur.execute(
            """
            select s.topic, c.name, s.en, ft.paragraphs
            from risk_summaries s
            join filing_topics ft on ft.filing_id = s.filing_id and ft.topic = s.topic and ft.rank = 1
            join filings f on f.id = s.filing_id
            join companies c on c.id = f.company_id
            order by s.topic, ft.paragraphs desc, c.name
            """
        )
        for topic, name, en, _ in cur.fetchall():
            if topic in topics:
                topics[topic]["lines"].append(f"{name}: {en}")
    for t in topics.values():
        t["total"] = total
    return topics


def topic_prompt(slug: str, t: dict) -> str:
    lines = "\n".join(f"- {x}" for x in t["lines"][:15])
    return (
        f'Topic: {t["name"]} ("{slug}")\n'
        f'Counts: {t["mention"]} of {t["total"]} companies mention it in their latest annual report; '
        f'{t["added"]} added new text about it this year.\n\nCompany sentences:\n{lines}'
    )


def check_topic(answer: object, prompt: str) -> dict | None:
    if not isinstance(answer, dict):
        return None
    allowed = numbers_in(prompt)
    out = {}
    for lang in ("en", "es"):
        text = answer.get(lang)
        if not isinstance(text, str):
            return None
        text = " ".join(text.split())
        if not (MIN_LEN <= len(text) <= TOPIC_MAX_LEN) or not numbers_in(text) <= allowed:
            return None
        out[lang] = text
    return out


def run_topics(conn, dry_run: bool, force: bool) -> None:
    from llm_client import SUMMARY_MODEL, ask_json

    with conn.cursor() as cur:
        cur.execute("select topic, inputs_hash from topic_summaries")
        stored = dict(cur.fetchall())
    for slug, t in gather_topics(conn).items():
        if len(t["lines"]) < MIN_COMPANY_LINES:
            print(f"topic {slug}: only {len(t['lines'])} company lines, skipped")
            continue
        prompt = topic_prompt(slug, t)
        h = hashlib.sha256(prompt.encode()).hexdigest()
        if not force and stored.get(slug) == h:
            print(f"topic {slug}: up to date")
            continue
        line = check_topic(ask_json(prompt, system=TOPIC_SYSTEM, model=SUMMARY_MODEL), prompt)
        if not line:
            print(f"topic {slug}: answer failed the checks")
            continue
        print(f"topic {slug}:\n    EN {line['en']}\n    ES {line['es']}", flush=True)
        if not dry_run:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    insert into topic_summaries (topic, en, es, model, inputs_hash) values (%s, %s, %s, %s, %s)
                    on conflict (topic) do update set en = excluded.en, es = excluded.es,
                        model = excluded.model, inputs_hash = excluded.inputs_hash, generated_at = now()
                    """,
                    (slug, line["en"], line["es"], SUMMARY_MODEL, h),
                )


def main() -> None:
    import psycopg

    from llm_client import LLMQuotaError

    args = sys.argv[1:]
    ticker = args[args.index("--ticker") + 1].upper() if "--ticker" in args else None
    dry_run, force = "--dry-run" in args, "--force" in args
    only_topics = "--topics" in args
    with psycopg.connect(os.environ["DATABASE_URL"], autocommit=True) as conn:
        if "--sources" in args:
            for f in gather(conn, ticker):
                try:
                    print(f"{f['ticker']}: {run_sources(conn, f, dry_run)}", flush=True)
                except LLMQuotaError as e:
                    print(f"Stopped: {e}. Run --sources again later; it goes on where it stopped.")
                    break
                except ValueError as e:
                    print(f"{f['ticker']}: skipped ({e})")
            return
        for f in [] if only_topics else gather(conn, ticker):
            try:
                print(f"{f['ticker']}: {run_company(conn, f, dry_run, force)}", flush=True)
            except LLMQuotaError as e:
                print(f"Stopped: {e}. The rest runs next night.")
                break
            except ValueError as e:  # the answer was not JSON: skip this company
                print(f"{f['ticker']}: skipped ({e})")
        else:
            # After the companies (whole run only): the topic lines, built from their lines.
            if ticker is None:
                try:
                    run_topics(conn, dry_run, force)
                except LLMQuotaError as e:
                    print(f"Topics stopped: {e}. The rest runs next night.")


if __name__ == "__main__":
    main()
