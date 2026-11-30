"""Questions to ask in a job interview, for the company brief (docs/proposal-direction-2026-12.md).

For each company's latest 10-K, takes its checked "In short" lines (risk_summaries, written by
risk_summary.py from the company's own paragraphs) and asks the AI for 3 polite questions a
candidate could ask the interviewer, one per risk, in English and Spanish.

[AI]   one call per company, QUESTIONS_MODEL, only when its "In short" lines changed (inputs_hash).
[CODE] checks every question: a topic we sent (each topic once), real question form in both
       languages, sensible length, every number must appear in the lines, and no talk about shares,
       buying, selling or salaries. Fewer than 2 good questions = nothing is saved for that company.

Run:
    uv run --env-file .env python pipeline/interview_questions.py               # every company
    uv run --env-file .env python pipeline/interview_questions.py --ticker NVDA # one company
    ... --dry-run   print, do not save
    ... --force     ask again even if the lines did not change
    ... --max N     at most N AI calls this run (spreads the first full run over several nights)
"""

import hashlib
import json
import os
import re
import sys

from monthly_report import numbers_in  # same "numbers must come from the source" rule

TOP_LINES = 4  # the company's biggest risks (most paragraphs) that have an "In short" line
WANT, MIN_KEEP = 3, 2
RETRY_DAYS = 7  # a failed try with the same inputs is not asked again for a week
MIN_LEN, MAX_LEN = 30, 240

SYSTEM = """You help someone prepare a job interview at a big company. You get short, already
checked sentences about the company's biggest risks, taken from its own annual report (10-K).
Write exactly 3 questions the candidate could ask the interviewer at the end of the interview,
each about a DIFFERENT risk from the list.

Rules:
- Open each question differently. You may mention the annual report in at most one question.
  Say the risk in plain words, then ask ONE short, concrete thing, for example "How does your
  team handle X?" or "What does X change for new people on the team?". No second clause about
  efficiency, goals or balance.
- The candidate does not work there yet: say "the company" or "your team", never "we", "our"
  or "us".
- Polite, curious, plain everyday words. Max 25 words per question. Never use: navigate,
  navigating, landscape, moving forward, leverage, ensure, robust, streamline, efficiency, align,
  drive, key, crucial, "the way", "in order to". Prefer "handle", "plan", "change", "prepare
  for", "work with".
- Only use facts in the sentences. No numbers unless they appear in them.
- Never ask about the share price, buying or selling shares, or salaries. Do not suggest the
  company is doing badly or will fail.
- Prefer risks marked NEW (the company added or rewrote text about them this year).
- Spanish: neutral Latin American Spanish, formal "usted", same meaning, short and natural, not
  word for word. No gerund tails ("manteniendo...", "asegurando...") and no words like
  "eficiencia operativa", "requisitos", "optimizar". Only the question itself goes between "¿"
  and "?": "Veo que hay nuevas reglas de exportación. ¿Cómo las maneja el equipo?"

Answer JSON only: {"questions": [{"topic": "<topic slug>", "en": "...", "es": "..."}]}"""

# Talk we never want in an interview question (code check, both languages).
BANNED = re.compile(
    r"\b(stocks?|share price|shareholders?|buy|sell|salar(y|ies)|"
    r"precio de la acci[oó]n|accionistas?|comprar|vender|salarios?|sueldos?)\b",
    re.I,
)

# The candidate is not an employee yet: no "we" / "our" (EN, any case; "us" lower case only, so
# "US export rules" is fine) and no "nuestro" / "-amos" verbs of the company as "we" (ES).
INSIDER_EN = re.compile(r"\b(we|our|ours)\b", re.I)
INSIDER_US = re.compile(r"\bus\b")
INSIDER_ES = re.compile(r"\bnuestr[oa]s?\b", re.I)


def fix_spanish_marks(es: str) -> str:
    """The model sometimes opens the statement too: "¿Su informe dice X. ¿Cómo...?". Drop that first
    "¿" when a second question opens later and the marks only balance without it."""
    if es.startswith("¿") and es.count("¿") == es.count("?") + 1 and "¿" in es[1:]:
        return es[1:]
    return es


def spanish_marks_ok(es: str) -> bool:
    """Ends with "?" and every "¿" has its "?" (so "¿Su informe dice X. ¿Cómo...?" fails)."""
    return es.endswith("?") and es.count("¿") == es.count("?") >= 1


def gather(conn, ticker: str | None) -> list[dict]:
    """Latest 10-K per company, with its biggest risks that have a checked "In short" line."""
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
        out = []
        for tick, name, filing_id in cur.fetchall():
            cur.execute(
                """
                select s.topic, t.name, s.en, coalesce(ft.added, 0) > 0
                from risk_summaries s
                join topics t on t.slug = s.topic
                left join filing_topics ft on ft.filing_id = s.filing_id and ft.topic = s.topic
                where s.filing_id = %s
                order by coalesce(ft.paragraphs, 0) desc, s.topic
                limit %s
                """,
                (filing_id, TOP_LINES),
            )
            lines = [{"topic": r[0], "name": r[1], "en": r[2], "new": r[3]} for r in cur.fetchall()]
            out.append({"ticker": tick, "name": name, "filing_id": filing_id, "lines": lines})
    return out


def inputs_hash(lines: list[dict]) -> str:
    raw = json.dumps([[x["topic"], x["en"], x["new"]] for x in lines], ensure_ascii=False)
    return hashlib.sha256(raw.encode()).hexdigest()


def build_prompt(company: str, lines: list[dict]) -> str:
    parts = [f"Company: {company}\n", "Risks (topic slug, name, checked sentence):"]
    for x in lines:
        parts.append(f'- "{x["topic"]}" ({x["name"]}){" [NEW]" if x["new"] else ""}: {x["en"]}')
    return "\n".join(parts)


def check_answer(answer: object, lines: list[dict]) -> list[dict]:
    """The questions that pass every check, in the AI's order, at most WANT, each topic once."""
    if not isinstance(answer, dict) or not isinstance(answer.get("questions"), list):
        return []
    topics = {x["topic"] for x in lines}
    allowed = set().union(*(numbers_in(x["en"]) for x in lines)) if lines else set()
    kept, seen = [], set()
    for q in answer["questions"]:
        if not isinstance(q, dict) or q.get("topic") not in topics or q["topic"] in seen:
            continue
        en, es = q.get("en"), q.get("es")
        if not isinstance(en, str) or not isinstance(es, str):
            continue
        en, es = " ".join(en.split()), fix_spanish_marks(" ".join(es.split()))
        if not (en.endswith("?") and spanish_marks_ok(es)):
            continue
        if INSIDER_EN.search(en) or INSIDER_US.search(en) or INSIDER_ES.search(es):
            continue
        if not all(MIN_LEN <= len(t) <= MAX_LEN for t in (en, es)):
            continue
        if not (numbers_in(en) | numbers_in(es)) <= allowed or BANNED.search(en) or BANNED.search(es):
            continue
        seen.add(q["topic"])
        kept.append({"topic": q["topic"], "en": en, "es": es})
        if len(kept) == WANT:
            break
    return kept


def run_company(conn, f: dict, dry_run: bool, force: bool) -> tuple[str, bool]:
    """-> (what happened, whether an AI call was made)."""
    from llm_client import QUESTIONS_MODEL, ask_json

    if len(f["lines"]) < MIN_KEEP:
        return "not enough checked lines", False
    hsh = inputs_hash(f["lines"])
    if not force:
        stored = conn.execute("select inputs_hash from interview_questions where filing_id = %s limit 1",
                              (f["filing_id"],)).fetchone()
        if stored and stored[0] == hsh:
            return "up to date", False
        tried = conn.execute(
            "select 1 from interview_question_tries where filing_id = %s and inputs_hash = %s"
            " and tried_at > now() - make_interval(days => %s)",
            (f["filing_id"], hsh, RETRY_DAYS),
        ).fetchone()
        if tried:
            return f"failed the checks less than {RETRY_DAYS} days ago: not asked again yet", False
    answer = ask_json(build_prompt(f["name"], f["lines"]), system=SYSTEM, model=QUESTIONS_MODEL)
    kept = check_answer(answer, f["lines"])
    for q in kept:
        print(f"  {q['topic']}:\n    EN {q['en']}\n    ES {q['es']}")
    if len(kept) < MIN_KEEP:
        if not dry_run:  # old questions were written from other lines: remove them, remember the try
            with conn.transaction():
                conn.execute("delete from interview_questions where filing_id = %s", (f["filing_id"],))
                conn.execute(
                    """insert into interview_question_tries (filing_id, inputs_hash) values (%s, %s)
                       on conflict (filing_id) do update set inputs_hash = excluded.inputs_hash, tried_at = now()""",
                    (f["filing_id"], hsh),
                )
        return f"only {len(kept)} question(s) passed the checks: nothing saved", True
    if not dry_run:
        with conn.transaction():
            conn.execute("delete from interview_questions where filing_id = %s", (f["filing_id"],))
            conn.execute("delete from interview_question_tries where filing_id = %s", (f["filing_id"],))
            for i, q in enumerate(kept, 1):
                conn.execute(
                    """insert into interview_questions (filing_id, position, topic, en, es, model, inputs_hash)
                       values (%s, %s, %s, %s, %s, %s, %s)""",
                    (f["filing_id"], i, q["topic"], q["en"], q["es"], QUESTIONS_MODEL, hsh),
                )
    return f"{len(kept)} questions passed the checks", True


def main() -> None:
    import psycopg

    from llm_client import LLMQuotaError

    args = sys.argv[1:]
    ticker = args[args.index("--ticker") + 1].upper() if "--ticker" in args else None
    max_calls = int(args[args.index("--max") + 1]) if "--max" in args else None
    dry_run, force = "--dry-run" in args, "--force" in args
    calls = 0
    with psycopg.connect(os.environ["DATABASE_URL"], autocommit=True) as conn:
        for f in gather(conn, ticker):
            if max_calls is not None and calls >= max_calls:
                print(f"Stopped after {calls} AI calls (--max). The rest runs next time.")
                break
            try:
                msg, called = run_company(conn, f, dry_run, force)
                calls += called
                print(f"{f['ticker']}: {msg}", flush=True)
            except LLMQuotaError as e:
                print(f"Stopped: {e}. The rest runs next night.")
                break
            except ValueError as e:  # the answer was not JSON: skip this company
                calls += 1
                print(f"{f['ticker']}: skipped ({e})")
            except Exception as e:  # network or server error: skip this company, keep the run going
                calls += 1
                print(f"{f['ticker']}: skipped ({type(e).__name__}: {e})")


if __name__ == "__main__":
    main()
