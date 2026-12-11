"""Copy our JSON files into the Supabase (Postgres) database.

Usage (from the project folder):
    uv run --env-file .env python pipeline/load_db.py            # all companies
    uv run --env-file .env python pipeline/load_db.py NKE AAPL   # some

[CODE] No AI here. Reads what the pipeline already made:
  data/raw/<T>/<year>.json             -> companies, filings
  data/processed/<T>_<old>_<new>.json  -> paragraphs, paragraph_diff
  data/processed/topics/<T>.json       -> paragraph_topics
  pipeline/topics.py                   -> topics

Safe to run again (lesson 05): upserts, a clean slate per company (step 2b), and each company
is saved as ONE transaction, so a failure never leaves half a company behind.
The tables must exist first (pipeline/sql/schema.sql).
"""

import json
import os
import sys
from datetime import date
from pathlib import Path

import psycopg

from companies import ALL_COMPANIES, COMPANIES
from llm_client import MODEL  # the model that made the labels (one place only)
from normalize import paragraph_hash
from topics import DISPLAY_NAMES, QUOTE_HINTS, TOPICS

RAW = Path("data/raw")
PROCESSED = Path("data/processed")

# Upserts (lesson 05): insert, or update if the row already exists; give back the id.
UPSERT_COMPANY = """
    insert into companies (ticker, name, sector, cik) values (%s, %s, %s, %s)
    on conflict (ticker) do update
        set name = excluded.name, sector = excluded.sector, cik = excluded.cik
    returning id"""
UPSERT_FILING = """
    insert into filings (company_id, form, fiscal_year, period_of_report, filed_at,
                         accession_no, url)
    values (%s, %s, %s, %s, %s, %s, %s)
    on conflict (company_id, fiscal_year) do update
        set form = excluded.form, period_of_report = excluded.period_of_report,
            filed_at = excluded.filed_at, accession_no = excluded.accession_no,
            url = excluded.url
    returning id"""
UPSERT_PARAGRAPH = """
    insert into paragraphs (filing_id, position, kind, category, text, text_hash)
    values (%s, %s, %s, %s, %s, %s)
    on conflict (filing_id, position) do update
        set kind = excluded.kind, category = excluded.category,
            text = excluded.text, text_hash = excluded.text_hash
    returning id"""
INSERT_DIFF = """
    insert into paragraph_diff (old_paragraph_id, new_paragraph_id, status, method,
                                similarity, coverage)
    values (%s, %s, %s, %s, %s, %s)"""
INSERT_LABEL = """
    insert into paragraph_topics (paragraph_id, topic, model) values (%s, %s, %s)
    on conflict do nothing"""


def read_json(path: Path):
    return json.loads(path.read_text(encoding="utf-8"))


def load_topics(conn: psycopg.Connection) -> None:
    """The fixed topic list, always from topics.py (never typed in the database)."""
    with conn.cursor() as cur:
        cur.executemany(
            """insert into topics (slug, name, description, quote_hint) values (%s, %s, %s, %s)
               on conflict (slug) do update
                   set name = excluded.name, description = excluded.description,
                       quote_hint = excluded.quote_hint""",
            [(slug, DISPLAY_NAMES[slug], desc, QUOTE_HINTS.get(slug)) for slug, desc in TOPICS.items()])


def upsert_many(cur: psycopg.Cursor, sql: str, rows: list[tuple]) -> list[int]:
    """Send many upserts in one go and collect the id each one returns.

    One round trip per row to Ireland would take minutes; executemany batches them.
    """
    cur.executemany(sql, rows, returning=True)
    ids = []
    while True:
        ids.append(cur.fetchone()[0])
        if not cur.nextset():
            return ids


def load_company(conn: psycopg.Connection, ticker: str, labels: dict | None = None,
                 copy_old: bool = True) -> dict[str, int]:
    """labels: hash -> record, as in data/processed/topics/<T>.json. None = read that file.

    copy_old=False skips step 6 (tenk_nightly.py first puts back last year's own labels).
    """
    name, sector = ALL_COMPANIES[ticker]  # any company in companies.csv
    summary = read_json(PROCESSED / "summary" / f"{ticker}.json")
    old_year, new_year = summary["old_year"], summary["new_year"]
    meta = {y: read_json(RAW / ticker / f"{y}.json") for y in (old_year, new_year)}
    comparison = read_json(PROCESSED / f"{ticker}_{old_year}_{new_year}.json")

    with conn.cursor() as cur:
        # 1. The company -> its id (the start of the id chain).
        cur.execute(UPSERT_COMPANY, (ticker, name, sector, meta[new_year]["cik"]))
        company_id = cur.fetchone()[0]

        # 2. Its two 10-Ks -> their ids. "old"/"new" = the sides of the comparison.
        filing_id = {}
        for side, year in (("old", old_year), ("new", new_year)):
            m = meta[year]
            cur.execute(UPSERT_FILING, (
                company_id, m["form"], int(m["fiscal_year"]),
                date.fromisoformat(m["period_of_report"]),
                date.fromisoformat(m["filing_date"]), m["accession_no"], m["url"]))
            filing_id[side] = cur.fetchone()[0]

        # 2b. Start this company's paragraphs from a clean slate. Paragraphs are
        #     matched by POSITION, so after a fix (e.g. a dropped page footer) the
        #     same position can hold different text: its old labels would be wrong,
        #     and positions past the new end would stay behind. Children first
        #     (labels, comparison rows), then the paragraphs. Same transaction, so
        #     a failure rolls everything back and nothing is lost.
        filings = list(filing_id.values())
        old_ids = "select id from paragraphs where filing_id = any(%s)"
        cur.execute(f"delete from paragraph_topics where paragraph_id in ({old_ids})", (filings,))
        cur.execute(f"""delete from paragraph_diff
                        where old_paragraph_id in ({old_ids}) or new_paragraph_id in ({old_ids})""",
                    (filings, filings))
        cur.execute("delete from paragraphs where filing_id = any(%s)", (filings,))

        # 3. Every paragraph of both years -> their ids, remembered by (side, position).
        keys, rows = [], []
        for r in comparison:
            for side in ("old", "new"):
                p = r[side]
                if p:
                    keys.append((side, int(p["position"])))
                    rows.append((filing_id[side], int(p["position"]), p["kind"],
                                 p["category"], p["text"], paragraph_hash(p["text"])))
        paragraph_id = dict(zip(keys, upsert_many(cur, UPSERT_PARAGRAPH, rows)))

        # 4. The comparison results (the old ones were deleted in step 2b).
        cur.executemany(INSERT_DIFF, [(
            paragraph_id[("old", int(r["old"]["position"]))] if r["old"] else None,
            paragraph_id[("new", int(r["new"]["position"]))] if r["new"] else None,
            r["status"], r["method"], r["similarity"], r.get("coverage"),
        ) for r in comparison])

        # 5. The AI labels. They are saved per unique TEXT (hash), so a sentence the
        #    10-K repeats gets the label on every paragraph with that text.
        if labels is None:
            labels_file = PROCESSED / "topics" / f"{ticker}.json"
            labels = read_json(labels_file)["paragraphs"] if labels_file.exists() else {}
        by_hash: dict[str, list[int]] = {}
        for r in comparison:
            if r["new"]:
                by_hash.setdefault(paragraph_hash(r["new"]["text"]), []).append(
                    paragraph_id[("new", int(r["new"]["position"]))])
        label_rows = [(pid, topic, MODEL)
                      for key, rec in labels.items() if not rec["error"]
                      for pid in by_hash.get(key, [])
                      for topic in rec["topics"]]
        cur.executemany(INSERT_LABEL, label_rows)

        # 6. Last year's side (decision 001, used the other way round): an unchanged or
        #    minor paragraph means the same as its partner in this year's 10-K, so it gets
        #    the same topics. No AI call, and the "before" year gets labels for Trends.
        copied = copy_labels_to_old(cur, filing_id["old"]) if copy_old else 0

    return {"paragraphs": len(rows), "diff": len(comparison), "labels": len(label_rows),
            "copied": copied}


COPY_TO_OLD = """
    insert into paragraph_topics (paragraph_id, topic, model)
    select d.old_paragraph_id, t.topic, t.model
    from paragraph_diff d
    join paragraphs o on o.id = d.old_paragraph_id
    join paragraph_topics t on t.paragraph_id = d.new_paragraph_id
    where o.filing_id = %s and d.status in ('unchanged', 'minor')
      -- a "sentences" match is only part of the old paragraph (compare.py layer 4)
      and d.method is distinct from 'sentences'
      and not exists (select 1 from paragraph_topics x where x.paragraph_id = d.old_paragraph_id)
    on conflict do nothing"""


def copy_labels_to_old(cur: psycopg.Cursor, old_filing_id: int) -> int:
    """Give last year's unchanged/minor paragraphs the topics of this year's partner.

    Only paragraphs with NO label yet, so labels made for the old text itself always win.
    Returns how many label rows were added.
    """
    cur.execute(COPY_TO_OLD, (old_filing_id,))
    return cur.rowcount


def main() -> None:
    tickers = [t.upper() for t in sys.argv[1:]] or list(COMPANIES)
    with psycopg.connect(os.environ["DATABASE_URL"]) as conn:
        load_topics(conn)
        conn.commit()
        for i, ticker in enumerate(tickers, 1):
            # One transaction per company (lesson 05): all of it is saved, or none.
            with conn.transaction():
                n = load_company(conn, ticker)
            print(f"[{i}/{len(tickers)}] {ticker}: {n['paragraphs']} paragraphs, "
                  f"{n['diff']} comparison rows, {n['labels']} labels, "
                  f"{n['copied']} copied to last year", flush=True)


if __name__ == "__main__":
    main()
