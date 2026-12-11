"""Load every 10-K, 10-Q and 8-K of our companies for the company-page event timeline.

Usage (from the project folder; the nightly job runs exactly this):
    uv run --env-file .env --only-group events python pipeline/timeline.py

How it works:
  1. [EXTERNAL] SEC "submissions" file per company (data.sec.gov/submissions/CIK##########.json):
                its recent filings (up to ~1,000) with form, date, main document and 8-K items.
                One request per company, our name + email identity, at most ~5 per second.
  2. [CODE]     Keep 10-K, 10-Q and 8-K (not amendments) filed since SINCE.
  3. [CODE]     Upsert into company_filings (pipeline/sql/schema_timeline.sql). Never deletes: the
                SEC does not remove filings.
No AI. A few seconds for 58 companies.
"""

import json
import os
import sys
import time
import urllib.request
from datetime import date

import psycopg

SINCE = date(2023, 1, 1)
FORMS = {"10-K", "10-Q", "8-K"}
PAUSE = 0.2  # seconds between requests: 5 per second, well under the SEC's 10

UPSERT = """
    insert into company_filings (accession_no, ticker, form, filed_at, items, url)
    values (%s, %s, %s, %s, %s, %s)
    on conflict (accession_no) do update set items = excluded.items, url = excluded.url"""


def fetch(cik: int, identity: str) -> dict:
    req = urllib.request.Request(
        f"https://data.sec.gov/submissions/CIK{cik:010d}.json",
        headers={"User-Agent": identity, "Accept-Encoding": "identity"},
    )
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.load(r)


def rows_of(ticker: str, cik: int, sub: dict) -> list[tuple]:
    """The filings we keep, as rows for UPSERT. 'recent' is column-wise: one list per field."""
    r = sub["filings"]["recent"]
    out = []
    for acc, form, filed, doc, items in zip(
        r["accessionNumber"], r["form"], r["filingDate"], r["primaryDocument"], r["items"]
    ):
        if form not in FORMS or date.fromisoformat(filed) < SINCE:
            continue
        url = f"https://www.sec.gov/Archives/edgar/data/{cik}/{acc.replace('-', '')}/{doc}"
        its = [i.strip() for i in items.split(",") if i.strip()] if form == "8-K" else []
        out.append((acc, ticker, form, filed, its, url))
    return out


def main() -> None:
    identity = os.environ["EDGAR_IDENTITY"]
    failed = []
    total = 0
    with psycopg.connect(os.environ["DATABASE_URL"]) as conn:
        companies = conn.execute("select ticker, cik from companies where cik is not null order by ticker").fetchall()
        for ticker, cik in companies:
            try:
                rows = rows_of(ticker, cik, fetch(cik, identity))
            except Exception as e:  # one bad company must not stop the others
                print(f"{ticker}: {e}", file=sys.stderr)
                failed.append(ticker)
                continue
            with conn.transaction():
                with conn.cursor() as cur:
                    cur.executemany(UPSERT, rows)
            total += len(rows)
            time.sleep(PAUSE)
        print(f"{total} filings for {len(companies) - len(failed)} companies; failed: {failed or 'none'}")
        if len(failed) > len(companies) // 10:
            sys.exit(1)  # more than 10% failed: something is wrong, fail the nightly run


if __name__ == "__main__":
    main()
