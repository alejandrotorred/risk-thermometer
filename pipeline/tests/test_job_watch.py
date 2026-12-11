"""Tests for job_watch.py (no database). Run:
    uv run python -m unittest discover -s pipeline/tests -t pipeline
"""

import unittest
from datetime import datetime, timedelta, timezone

from job_watch import late_jobs

TUE = datetime(2026, 11, 24, 15, 0, tzinfo=timezone.utc)  # the hourly job should be running
SUN = datetime(2026, 11, 22, 15, 0, tzinfo=timezone.utc)


def fresh(now):
    return {"8k-daily": now - timedelta(hours=6), "10k-nightly": now - timedelta(hours=5),
            "8k-live": now - timedelta(minutes=40)}


class LateJobs(unittest.TestCase):
    def test_all_on_time(self):
        self.assertEqual(late_jobs(fresh(TUE), TUE), [])

    def test_daily_job_late(self):
        rows = fresh(TUE) | {"8k-daily": TUE - timedelta(hours=37)}
        self.assertEqual([p.split(":")[0] for p in late_jobs(rows, TUE)], ["8k-daily"])

    def test_github_delay_is_not_an_alarm(self):
        # 2026-11-28: two nightly runs 30 h apart because GitHub started one 8 h late.
        rows = fresh(TUE) | {"10k-nightly": TUE - timedelta(hours=30), "8k-live": TUE - timedelta(hours=9)}
        self.assertEqual(late_jobs(rows, TUE), [])

    def test_live_job_ignored_on_sunday(self):
        rows = fresh(SUN) | {"8k-live": SUN - timedelta(days=2)}
        self.assertEqual(late_jobs(rows, SUN), [])

    def test_missing_job(self):
        rows = fresh(TUE)
        del rows["10k-nightly"]
        self.assertEqual(late_jobs(rows, TUE), ["10k-nightly: never finished well"])


if __name__ == "__main__":
    unittest.main()
