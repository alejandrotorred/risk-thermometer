"""Tests for the growth pick of tenk_nightly.py (no database, no network). Run:
    uv run python -m unittest discover -s pipeline/tests -t pipeline
"""

import unittest
from datetime import date

from tenk_nightly import GROW_PER_NIGHT, pick_growth

MISSING = ["GEV", "ROK", "ZBRA", "ISRG", "EQIX"]
DAY = date(2026, 12, 6)


class PickGrowth(unittest.TestCase):
    def test_takes_free_slots(self):
        picked = pick_growth(MISSING, 0, DAY)
        self.assertEqual(len(picked), GROW_PER_NIGHT)
        self.assertTrue(set(picked) <= set(MISSING))

    def test_new_10ks_use_the_slots_first(self):
        self.assertEqual(pick_growth(MISSING, GROW_PER_NIGHT, DAY), [])
        self.assertEqual(pick_growth(MISSING, GROW_PER_NIGHT + 5, DAY), [])

    def test_nothing_missing(self):
        self.assertEqual(pick_growth([], 0, DAY), [])

    def test_start_moves_each_day_and_covers_everyone(self):
        seen = set()
        for i in range(len(MISSING)):
            seen.update(pick_growth(MISSING, 0, date.fromordinal(DAY.toordinal() + i)))
        self.assertEqual(seen, set(MISSING))

    def test_wraps_around_the_end(self):
        last = date.fromordinal(len(MISSING) * 1000 + len(MISSING) - 1)  # start = last item
        self.assertEqual(pick_growth(MISSING, 0, last)[:2], ["EQIX", "GEV"][:GROW_PER_NIGHT])


if __name__ == "__main__":
    unittest.main()
