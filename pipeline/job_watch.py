"""Watchdog: did every automatic job finish well recently? (docs/operations/hosting-and-independence.md)

[CODE] Reads pipeline_status (pipeline/sql/schema_live.sql), the same rows behind the website's
freshness badge. If a job is late, this script exits with an error, so the GitHub workflow
that runs it fails and GitHub emails the repository owner. Nobody has to look at the site
or open the laptop to notice that a job stopped.

Run in the daily 8-K job and the nightly 10-K job, so each one watches the others:
    uv run --env-file .env python pipeline/job_watch.py
"""

import os
import sys
from datetime import datetime, timedelta, timezone

import psycopg

# How old each job's last good run may be. Generous: GitHub often starts scheduled jobs late
# or skips them when busy. Measured 2026-11-28: the daily jobs ran ~8 h late (two runs 30 h
# apart, a false alarm with the old 28 h limit) and the hourly job had a 9 h gap on a weekday.
MAX_AGE = {
    "8k-daily": timedelta(hours=36),     # every day at 09:00 UTC
    "10k-nightly": timedelta(hours=36),  # every day at 10:30 UTC
    "8k-live": timedelta(hours=10),      # hourly, but only while EDGAR is open (see below)
}


def live_should_run(now: datetime) -> bool:
    """The hourly 8-K job runs 10:20-23:20 UTC on weekdays. Check it only from 13:00 to
    23:00 on Monday-Friday, so nights, weekends and US holidays' quiet mornings never alarm."""
    return now.weekday() < 5 and 13 <= now.hour <= 23


def late_jobs(rows: dict[str, datetime], now: datetime) -> list[str]:
    problems = []
    for job, limit in MAX_AGE.items():
        if job == "8k-live" and not live_should_run(now):
            continue
        last = rows.get(job)
        if last is None:
            problems.append(f"{job}: never finished well")
        elif now - last > limit:
            hours = (now - last).total_seconds() / 3600
            problems.append(f"{job}: last good run {hours:.0f} h ago (limit {limit.total_seconds() / 3600:.0f} h)")
    return problems


def main() -> None:
    now = datetime.now(timezone.utc)
    with psycopg.connect(os.environ["DATABASE_URL"], connect_timeout=30) as conn:
        rows = dict(conn.execute("select job, last_ok_at from pipeline_status").fetchall())
    problems = late_jobs(rows, now)
    for job, last in sorted(rows.items()):
        print(f"{job:12} last good run {last:%Y-%m-%d %H:%M} UTC")
    if problems:
        sys.exit("LATE (check the Actions tab on GitHub):\n  " + "\n  ".join(problems))
    print("All jobs on time.")


if __name__ == "__main__":
    main()
