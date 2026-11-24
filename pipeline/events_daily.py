"""The daily 8-K job (decision 005, step 4): find the missing days, fetch them, load them.

Usage (from the project folder; GitHub Actions runs exactly this every morning):
    uv run --env-file .env python pipeline/events_daily.py

Why a separate script: a GitHub runner starts EMPTY every time (no data/ folder), so
"is this day already done?" must be asked to the database (event_days), not to files.

Which days:
  - every working day of the last LOOKBACK days that is not in event_days yet
    (a holiday has 0 filings, is never saved, and simply drops out of the window), and
  - the NEWEST day already loaded, once more: the SEC index is updated once a day and
    is about one working day behind, so a day read too early could be incomplete.
    Upserts make re-checking safe (lesson 05).

Exit code 1 (GitHub then emails the owner) if too many 8-K headers could not be read.
"""

import json
import os
import sys
from datetime import date, timedelta

import psycopg

from events import OUT_DIR, RISK_ITEMS, events_on
from load_events import UPSERT_TYPE, load_day
from status import mark_ok

LOOKBACK = 10  # calendar days
MAX_FAILED = 0.05  # more than 5% unreadable headers = something is wrong


def days_to_check(conn: psycopg.Connection, today: date) -> list[str]:
    window = [today - timedelta(n) for n in range(LOOKBACK, 0, -1)]  # oldest first, not today
    loaded = {r[0] for r in conn.execute("select day from event_days where day >= %s", (window[0],))}
    todo = [d for d in window if d.weekday() < 5 and d not in loaded]  # 5, 6 = weekend
    newest = conn.execute("select max(day) from event_days").fetchone()[0]
    if newest and newest not in todo:
        todo.append(newest)
    return sorted(d.isoformat() for d in todo)


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    problems = []
    # autocommit=True: a plain query (days_to_check) does not leave a transaction open.
    # Without it, that open transaction lasted the whole SEC download: every "one day"
    # block below became a part of it (saved only at the very end, all lost on a crash)
    # and it blocked other changes to the tables (found 2026-11-17).
    with psycopg.connect(os.environ["DATABASE_URL"], autocommit=True) as conn:
        with conn.transaction(), conn.cursor() as cur:
            cur.executemany(UPSERT_TYPE, list(RISK_ITEMS.values()))
        days = days_to_check(conn, date.today())
        print(f"Days to check: {', '.join(days) or 'none'}", flush=True)
        for day in days:
            result = events_on(day)
            n8k, failed = result["n_8k"], result["n_failed"]
            if not n8k:  # not published yet, or a holiday: try again next run
                print(f"  {day}: no 8-Ks in the index yet", flush=True)
                continue
            # Also save the file: GitHub keeps it as a download for a few days (debugging).
            (OUT_DIR / f"{day}.json").write_text(json.dumps(result, indent=1, ensure_ascii=False), encoding="utf-8")
            with conn.transaction(), conn.cursor() as cur:  # one day: all or nothing
                n = load_day(cur, result)
            print(f"  {day}: {n8k} 8-Ks, {n} risk events loaded, {failed} failed", flush=True)
            if failed > MAX_FAILED * n8k:
                problems.append(f"{day}: {failed} of {n8k} headers could not be read")
        if not problems:  # the website's "checked X ago" badge (pipeline/status.py)
            mark_ok(conn, "8k-daily", days=len(days))
    if problems:
        sys.exit("Too many unreadable 8-K headers:\n  " + "\n  ".join(problems))


if __name__ == "__main__":
    main()
