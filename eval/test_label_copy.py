"""Tests for eval/label_copy_test.py (no database).

Run:  uv run python -m unittest discover -s eval -p "test_*.py"
"""

import unittest

import numpy as np

from label_copy_test import agreement, evaluate, nearest_other_company


class LabelCopyTest(unittest.TestCase):
    def test_nearest_never_picks_the_same_company(self):
        tickers = np.array(["A", "A", "B"])
        vectors = np.array([[1.0, 0.0], [1.0, 0.0], [0.6, 0.8]], dtype=np.float32)
        best, sim = nearest_other_company(tickers, vectors)
        self.assertEqual(best.tolist(), [2, 2, 0])  # paragraph 0's twin at A is not allowed
        self.assertAlmostEqual(float(sim[0]), 0.6, places=5)

    def test_agreement_measures(self):
        pairs = [(["a", "b"], ["a", "b"]), (["a"], ["a", "c"]), (["x"], ["y"])]
        r = agreement(pairs)
        self.assertEqual(r["exact_same_topics_pct"], 33.3)
        self.assertEqual(r["at_least_one_shared_pct"], 66.7)
        self.assertEqual(r["avg_jaccard"], 0.5)  # (1 + 0.5 + 0) / 3
        self.assertEqual(agreement([]), {"paragraphs": 0})

    def test_evaluate_skips_short_and_far_paragraphs(self):
        labels = [["a"], ["a"], ["b"]]
        lengths = np.array([500, 50, 500])  # paragraph 1 is a heading
        best, sim = np.array([1, 0, 0]), np.array([0.99, 0.99, 0.5])
        row = next(r for r in evaluate(labels, lengths, best, sim) if r["threshold"] == 0.98)
        self.assertEqual(row["paragraphs"], 1)
        self.assertEqual(row["copied_pct"], 33.3)


if __name__ == "__main__":
    unittest.main()
