"""The nightly 10-K job: find new annual reports of the companies on the website and add them.

Usage (from the project folder; .github/workflows/tenk-nightly.yml runs the same two steps):
    uv run --env-file .env python pipeline/tenk_nightly.py --check          # who has a new 10-K?
    uv run --env-file .env python pipeline/tenk_nightly.py AAPL MSFT        # add them
    uv run --env-file .env python pipeline/tenk_nightly.py AAPL --dry-run   # all steps, no AI
        calls, and the database changes are rolled back at the end (for testing)

Two steps, because most nights nothing is new:
  1. --check  [EXTERNAL] SEC EDGAR: for every company in the database, is its latest original
              10-K one we already have (same accession number)? Only light packages needed
              (edgartools + psycopg), so GitHub does not install PyTorch for nothing.
              Growth (plan step 5): it also picks up to GROW_PER_NIGHT companies of
              companies.csv that are not loaded yet, only in slots the new 10-Ks leave free.
              Step 2 adds them exactly like a company with a new 10-K.
  2. tickers  for each company with a new 10-K:
              [EXTERNAL] download its 2 latest Risk Factors + [AI - embeddings] compare them
                         (batch.py, in a fresh process because of memory)
              [CODE]     health check (health.py); a strange result is NOT loaded
              [CODE]     labels for unchanged/minor paragraphs come from the database
                         (decision 001: same text or same meaning = same topics)
              [AI]       new/changed paragraphs (and any paragraph without an old label)
                         go to the LLM through classify.py / llm_client
              [CODE]     load into Supabase (load_db.py), one transaction per company

A GitHub runner starts EMPTY (no data/ folder), so everything it needs from earlier runs
comes from the database, never from files.

Exit code 1 (GitHub then emails the owner) if a company failed, looked strange, or the
LLM's daily limit stopped the labelling. Nothing half-done is loaded: the company is simply
found again by the next night's --check.
"""

import json
import os
import subprocess
import sys
import time
from datetime import date
from pathlib import Path

import psycopg

from status import mark_ok

PIPELINE = Path(__file__).resolve().parent
PROCESSED = Path("data/processed")

REUSE = ("unchanged", "minor")  # decision 001
label_calls = 0  # labelling calls made by this run so far (for the growth cap)


# --- Step 1: who has a new 10-K? -----------------------------------------------------------

def latest_10k(cik: int):
    """The newest ORIGINAL 10-K on EDGAR (10-K/A amendments skipped, as in download.py)."""
    from edgar import Company
    for f in Company(cik).get_filings(form="10-K").head(5):
        if f.form == "10-K":
            return f
    return None


def check(conn: psycopg.Connection) -> list[str]:
    rows = conn.execute("""
        select c.ticker, c.cik, array_agg(f.accession_no), max(f.fiscal_year)
        from companies c join filings f on f.company_id = c.id
        group by c.ticker, c.cik order by c.ticker""").fetchall()
    new = []
    for ticker, cik, accessions, year in rows:
        try:
            f = latest_10k(cik)
        except Exception as e:  # one company failing must not hide the others
            print(f"  {ticker}: EDGAR error {type(e).__name__}: {e}", flush=True)
            continue
        if f and f.accession_no not in accessions:
            print(f"  {ticker}: NEW 10-K {f.accession_no}, filed {f.filing_date} "
                  f"(we have up to fiscal year {year})", flush=True)
            new.append(ticker)
    print(f"Checked {len(rows)} companies: {len(new)} with a new 10-K.", flush=True)
    return new


# --- Growth (plan step 5): a few companies of companies.csv not yet on the website ----------

# Companies added per night, at most. Each costs one labelling call per unique paragraph
# of its newest 10-K (the older 10-K copies them), on the shared free daily limit, so
# companies with a real new 10-K go first and use up the slots before growth does.
GROW_PER_NIGHT = 2
# A not-yet-loaded company only starts while this run has used fewer label calls than this.
# One company costs about 100 calls (largest seen: 224); the supply mapper later takes up
# to about 25 of the same 500 a day. Worst case 149 + 224 + 25 = 398. (free-tier-guardian, 2026-12-18)
GROW_LABEL_CAP = 150


def pick_growth(missing: list[str], new_count: int, today: date) -> list[str]:
    """Which not-yet-loaded companies to add tonight.

    Starts at a different place in the list each day, so a company that keeps failing
    (strange 10-K, health check) is only tried now and then and never blocks the rest.
    """
    slots = max(0, GROW_PER_NIGHT - new_count)
    if not missing or not slots:
        return []
    start = today.toordinal() % len(missing)
    turn = missing[start:] + missing[:start]
    return turn[:slots]


def growth(conn: psycopg.Connection, new_count: int) -> list[str]:
    from companies import ALL_COMPANIES
    loaded = {t for (t,) in conn.execute(
        "select c.ticker from companies c join filings f on f.company_id = c.id group by 1")}
    missing = [t for t in ALL_COMPANIES if t not in loaded]  # companies.csv order
    picked = pick_growth(missing, new_count, date.today())
    print(f"Growth: {len(missing)} companies of companies.csv not loaded yet; "
          f"tonight: {' '.join(picked) or 'none'}.", flush=True)
    return picked


# --- Step 2: add one company -----------------------------------------------------------------

def known_labels(cur: psycopg.Cursor, ticker: str) -> dict[str, list[tuple[str, str]]]:
    """Every label this company already has in the database: text hash -> [(topic, model)]."""
    cur.execute("""
        select distinct p.text_hash, pt.topic, pt.model
        from paragraph_topics pt
        join paragraphs p on p.id = pt.paragraph_id
        join filings f on f.id = p.filing_id
        join companies c on c.id = f.company_id
        where c.ticker = %s""", (ticker,))
    out: dict[str, list[tuple[str, str]]] = {}
    for text_hash, topic, model in cur.fetchall():
        out.setdefault(text_hash, []).append((topic, model))
    return out


def make_labels(comparison: list[dict], old: dict, use_llm: bool) -> tuple[dict, int, int, str | None]:
    """Labels for every paragraph of the new 10-K, in the topics-file format.

    Returns (labels, reused, sent to the LLM, why it stopped or None).
    """
    from classify import PAUSE_SECONDS, classify
    from llm_client import LLMQuotaError
    from normalize import paragraph_hash

    global label_calls
    labels, reused, asked = {}, 0, 0
    for r in comparison:
        p = r["new"]
        if not p:
            continue  # "removed": only in last year's 10-K
        key = paragraph_hash(p["text"])
        if key in labels:
            continue  # the same text twice in one 10-K: one label is enough
        record = {"position": p["position"], "status": r["status"], "kind": p["kind"],
                  "category": p["category"], "text": p["text"], "error": None}
        # A "sentences" match (compare.py layer 4) may point to an old paragraph that covered
        # more topics than this half, so it is labelled fresh instead of reusing.
        reuse = r["status"] in REUSE and r.get("method") != "sentences"
        before = old.get(paragraph_hash(r["old"]["text"])) if reuse else None
        if before:
            labels[key] = {**record, "topics": sorted({t for t, _ in before}), "reused": True}
            reused += 1
            continue
        if not use_llm:
            continue
        try:
            labels[key] = {**record, "topics": classify(p["text"])}
        except ValueError as e:  # invalid answers twice: saved as an error, like label_all.py
            labels[key] = {**record, "topics": [], "error": str(e)}
        except LLMQuotaError as e:
            return labels, reused, asked, str(e)
        asked += 1
        label_calls += 1
        time.sleep(PAUSE_SECONDS)
    return labels, reused, asked, None


def add_company(conn: psycopg.Connection, ticker: str, dry_run: bool) -> str | None:
    """Download, compare, check, label and load ONE company. Returns a problem or None."""
    from health import check as health_check
    from load_db import copy_labels_to_old, load_company, load_topics
    from llm_client import MODEL
    from normalize import paragraph_hash

    # Download the 2 latest 10-Ks ALWAYS (batch.py skips it when 2 years are already on
    # disk, which on a laptop would be last year's pair), then compare. Fresh processes,
    # exactly like the big runs (memory). The old summary goes first: if the comparison
    # fails (seen: out of memory on the laptop), reading below fails too, instead of
    # loading an earlier run's results.
    (PROCESSED / "summary" / f"{ticker}.json").unlink(missing_ok=True)
    for script, args in (("download.py", [ticker]), ("batch.py", ["--one", ticker])):
        subprocess.run([sys.executable, "-W", "ignore::SyntaxWarning",
                        str(PIPELINE / script), *args], check=False)
    problems = health_check(ticker)
    if problems:
        return "; ".join(problems)

    summary = json.loads((PROCESSED / "summary" / f"{ticker}.json").read_text(encoding="utf-8"))
    old_year, new_year = summary["old_year"], summary["new_year"]
    comparison = json.loads(
        (PROCESSED / f"{ticker}_{old_year}_{new_year}.json").read_text(encoding="utf-8"))

    # Labels first, OUTSIDE any transaction: the LLM takes minutes, and an open transaction
    # would block other changes to these tables all that time (lesson from events_daily.py).
    with conn.cursor() as cur:
        old = known_labels(cur, ticker)  # read BEFORE load_company clears the paragraphs
    labels, reused, asked, stopped = make_labels(comparison, old, use_llm=not dry_run)
    print(f"  labels: {reused} reused, {asked} from the LLM", flush=True)
    if stopped:  # nothing of this company is saved; next night's --check finds it again
        raise _Stop(f"LLM stopped after {asked} paragraphs: {stopped}")

    with conn.transaction(), conn.cursor() as cur:  # one company: all or nothing
        if not dry_run:  # kept as a download on the GitHub run's page
            out = PROCESSED / "topics" / f"{ticker}.json"
            out.parent.mkdir(parents=True, exist_ok=True)
            out.write_text(json.dumps({"ticker": ticker, "old_year": old_year,
                                       "new_year": new_year, "paragraphs": labels},
                                      indent=2, ensure_ascii=False), encoding="utf-8")

        load_topics(conn)
        n = load_company(conn, ticker, labels, copy_old=False)

        # load_company starts both years from a clean slate, so last year's labels are
        # gone too. Put them back by text hash (old labels keep their own model name).
        cur.execute("""select p.id, p.text_hash from paragraphs p
                       join filings f on f.id = p.filing_id join companies c on c.id = f.company_id
                       where c.ticker = %s and f.fiscal_year = %s""", (ticker, int(old_year)))
        back = [(pid, topic, model) for pid, h in cur.fetchall() for topic, model in old.get(h, [])]
        cur.executemany("""insert into paragraph_topics (paragraph_id, topic, model)
                           values (%s, %s, %s) on conflict do nothing""", back)
        # Then the old paragraphs still without a label take their partner's (load_db step 6).
        cur.execute("select f.id from filings f join companies c on c.id = f.company_id "
                    "where c.ticker = %s and f.fiscal_year = %s", (ticker, int(old_year)))
        copied = copy_labels_to_old(cur, cur.fetchone()[0])

        unlabelled = len({paragraph_hash(r["new"]["text"]) for r in comparison if r["new"]} - set(labels))
        print(f"  {old_year} -> {new_year}: {n['paragraphs']} paragraphs loaded, {n['labels']} label "
              f"rows on the new 10-K ({MODEL}), {len(back)} restored + {copied} copied on the old one",
              flush=True)
        if dry_run:
            print(f"  dry run: rolled back. {unlabelled} unique paragraphs would go to the LLM", flush=True)
            raise psycopg.Rollback()
    return None


def is_loaded(conn: psycopg.Connection, ticker: str) -> bool:
    return conn.execute("""select 1 from companies c join filings f on f.company_id = c.id
                           where c.ticker = %s limit 1""", (ticker,)).fetchone() is not None


class _Stop(Exception):
    pass


def main() -> None:
    words = sys.argv[1:]
    dry_run = "--dry-run" in words
    with psycopg.connect(os.environ["DATABASE_URL"], autocommit=True) as conn:
        if "--check" in words:
            new = check(conn)
            todo = new + growth(conn, len(new))  # real new 10-Ks first (they matter more)
            if out := os.environ.get("GITHUB_OUTPUT"):  # tells the next workflow step
                with open(out, "a", encoding="utf-8") as f:
                    f.write(f"tickers={' '.join(todo)}\n")
            mark_ok(conn, "10k-nightly", new=len(new))  # the website's freshness badge
            return

        if "--warm" in words:
            # Recount the cached word patterns (pipeline/sql/schema_theme_cache.sql) after new
            # 10-Ks, here with no visitor timeout, so website builds only read the cache.
            n = conn.execute("select warm_theme_cache()").fetchone()[0]
            print(f"Theme cache: {n} pattern lists recounted", flush=True)
            return

        tickers = [w.upper() for w in words if not w.startswith("--")]
        problems = {}
        for i, ticker in enumerate(tickers, 1):
            print(f"[{i}/{len(tickers)}] {ticker}", flush=True)
            if label_calls >= GROW_LABEL_CAP and not is_loaded(conn, ticker):
                print(f"  growth skipped: {label_calls} label calls used tonight "
                      f"(cap {GROW_LABEL_CAP}); another night", flush=True)
                continue
            try:
                problem = add_company(conn, ticker, dry_run)
            except _Stop as e:
                problems[ticker] = str(e)
                break  # the daily limit is shared: the next companies would stop too
            except Exception as e:
                problem = f"{type(e).__name__}: {e}"
            if problem:
                problems[ticker] = problem
                print(f"  NOT LOADED: {problem}", flush=True)
    if problems:
        sys.exit("Needs a look (will be tried again next night):\n  "
                 + "\n  ".join(f"{t}: {p}" for t, p in problems.items()))


if __name__ == "__main__":
    main()
