"""Copy the 8-K risk events (pipeline/events.py) into Supabase (decision 005, step 2).

Usage (from the project folder):
    uv run --env-file .env python pipeline/load_events.py              # every saved day
    uv run --env-file .env python pipeline/load_events.py 2026-11-16   # one day

[CODE] No AI, no SEC requests. Reads data/processed/events/<day>.json and fills
  event_types (from RISK_ITEMS in events.py), risk_events and event_days.
The tables must exist first (pipeline/sql/schema_events.sql).

Safe to run again (lesson 05): upserts on the SEC's IDs, and each day is ONE
transaction, so a failure never leaves half a day behind.
"""

import json
import os
import sys
from datetime import date

import psycopg

from events import OUT_DIR, RISK_ITEMS

UPSERT_TYPE = """
    insert into event_types (item, label) values (%s, %s)
    on conflict (item) do update set label = excluded.label"""
UPSERT_EVENT = """
    insert into risk_events (accession_no, cik, company, filed_at, items, url)
    values (%s, %s, %s, %s, %s, %s)
    on conflict (accession_no) do update
        set cik = excluded.cik, company = excluded.company, filed_at = excluded.filed_at,
            items = excluded.items, url = excluded.url"""
UPSERT_DAY = """
    insert into event_days (day, n_8k, n_failed, n_events) values (%s, %s, %s, %s)
    on conflict (day) do update
        set n_8k = excluded.n_8k, n_failed = excluded.n_failed, n_events = excluded.n_events"""


def load_day(cur: psycopg.Cursor, data: dict) -> int:
    day = date.fromisoformat(data["day"])
    rows = [(
        e["accession"], e["cik"], e["company"], date.fromisoformat(e["filed"]),
        # The item numbers only (e.g. ["1.02", "4.02"]); labels live in event_types.
        # dict.fromkeys drops repeats but keeps the order.
        list(dict.fromkeys(i["item"] for i in e["items"])), e["url"],
    ) for e in data["events"]]
    cur.executemany(UPSERT_EVENT, rows)
    cur.execute(UPSERT_DAY, (day, data["n_8k"], data["n_failed"], len(rows)))
    return len(rows)


def main() -> None:
    days = sys.argv[1:]
    paths = [OUT_DIR / f"{d}.json" for d in days] if days else sorted(OUT_DIR.glob("*.json"))
    with psycopg.connect(os.environ["DATABASE_URL"]) as conn:
        with conn.transaction(), conn.cursor() as cur:
            cur.executemany(UPSERT_TYPE, list(RISK_ITEMS.values()))
        for path in paths:
            data = json.loads(path.read_text(encoding="utf-8"))
            with conn.transaction(), conn.cursor() as cur:  # one day: all or nothing
                n = load_day(cur, data)
            print(f"  {data['day']}: {data['n_8k']} 8-Ks, {n} risk events loaded", flush=True)


if __name__ == "__main__":
    main()
