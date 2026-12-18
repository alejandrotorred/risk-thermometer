"""The hourly 8-K check (near-live feed, docs/research/live-and-for-everyone.md idea 3).

Usage (from the project folder; GitHub Actions runs exactly this every hour while the SEC is open):
    uv run --env-file .env python pipeline/events_live.py

Why: the daily job (events_daily.py) reads the SEC's DAILY index, which is about one working
day behind. So a cyberattack 8-K filed this morning only appeared tomorrow. This job reads the
SEC's "latest filings" feed instead (updated within seconds of each filing).

How it works:
  1. [EXTERNAL] The latest-filings feed: the newest 8-Ks of the last few days (edgartools,
                our name + email identity, under 10 requests per second).
  2. [CODE]     Keep the days the daily job has NOT loaded yet (newer than event_days), and
                skip 8-Ks this job already read (live_checked).
  3. [EXTERNAL] Read each new 8-K's header (one small request each) and keep the risk items,
                exactly like events.py (same RISK_ITEMS, same rules, no AI).
  4. [CODE]     Upsert the risk events (the daily job later re-checks the full day and upserts
                the same rows: no duplicates), remember what was read, and write the time to
                pipeline_status for the website's "checked X min ago" badge.

It never writes event_days: a day only counts as "checked" once the daily job has the full index.
"""

import os
import sys
import time
from datetime import date

import psycopg
from edgar import get_all_current_filings
from edgar.exceptions import TransportError

from events import RISK_BY_KEY, RISK_ITEMS, items_of, key
from load_events import UPSERT_EVENT, UPSERT_TYPE
from status import mark_ok

MAX_FAILED = 0.05  # more than 5% unreadable headers = something is wrong
KEEP_DAYS = 5  # live_checked rows older than this are deleted
RETRY_WAITS = (30, 90)  # seconds to wait before the 2nd and 3rd try when EDGAR is slow
GRACE_HOURS = 3  # a slow EDGAR only fails the run if the last good run is older than this


def fetch_feed(conn: psycopg.Connection) -> list | None:
    """The latest-filings feed, tried 3 times. None = EDGAR is down but a recent run worked, so skip
    quietly (the next hour catches up, because the feed covers several days). If EDGAR has been
    failing for longer than GRACE_HOURS, raise so the run turns red."""
    for wait in (*RETRY_WAITS, None):
        try:
            return get_all_current_filings(form="8-K")
        except TransportError as e:
            if wait is None:
                last_ok = conn.execute(
                    "select now() - last_ok_at < make_interval(hours => %s) from pipeline_status where job = '8k-live'",
                    (GRACE_HOURS,),
                ).fetchone()
                if last_ok and last_ok[0]:
                    print(f"::warning::EDGAR feed unreachable after 3 tries, skipping this hour: {e}", flush=True)
                    return None
                raise
            print(f"EDGAR feed slow ({e}); trying again in {wait}s", flush=True)
            time.sleep(wait)
    return None


def main() -> None:
    with psycopg.connect(os.environ["DATABASE_URL"], autocommit=True) as conn:
        feed = fetch_feed(conn)
        if feed is None:
            return
        with conn.transaction(), conn.cursor() as cur:
            cur.executemany(UPSERT_TYPE, list(RISK_ITEMS.values()))
        newest = conn.execute("select max(day) from event_days").fetchone()[0] or date.min
        seen = {r[0] for r in conn.execute("select accession_no from live_checked")}

        todo = [f for f in feed if f.filing_date > newest and f.accession_no not in seen]
        print(f"Feed: {len(feed)} 8-Ks; newer than {newest} and not read yet: {len(todo)}", flush=True)

        events, read, failed = [], [], 0
        for f in todo:
            try:
                names = items_of(f)
            except Exception:  # one broken header must not stop the run; try it again next hour
                failed += 1
                continue
            read.append((f.accession_no, f.filing_date))
            risky = list(dict.fromkeys(RISK_BY_KEY[key(n)][0] for n in names if key(n) in RISK_BY_KEY))
            if risky:
                events.append((f.accession_no, int(f.cik), f.company, f.filing_date, risky, f.homepage_url))

        with conn.transaction(), conn.cursor() as cur:  # all or nothing
            cur.executemany(UPSERT_EVENT, events)
            cur.executemany(
                "insert into live_checked (accession_no, filed_at) values (%s, %s) on conflict do nothing", read
            )
            cur.execute("delete from live_checked where checked_at < now() - make_interval(days => %s)", (KEEP_DAYS,))
        print(f"  read {len(read)} headers, {len(events)} risk events, {failed} failed", flush=True)

        if todo and failed > MAX_FAILED * len(todo):
            sys.exit(f"Too many unreadable 8-K headers: {failed} of {len(todo)}")
        mark_ok(conn, "8k-live", checked=len(read), events=len(events))


if __name__ == "__main__":
    main()
