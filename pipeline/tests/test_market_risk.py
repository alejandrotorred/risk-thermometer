"""Tests for market_risk.py (VaR table reading, sum checks, text comparison). No network.
Run: uv run python -m unittest discover -s pipeline/tests -t pipeline
"""

import unittest

from market_risk import check_tables, classify, parse_value, row_values, table_rows


class ParseTests(unittest.TestCase):
    def test_numbers_and_brackets(self):
        self.assertEqual(parse_value("1,234"), 1234)
        self.assertEqual(parse_value("(51)"), -51)
        self.assertIsNone(parse_value("NM"))
        self.assertIsNone(parse_value("n/a"))
        with self.assertRaises(ValueError):
            parse_value("2025 Average")

    def test_row_drops_dollar_and_footnote_cells(self):
        label, values = row_values("Equities | 17 | 7 | 138 | (e) | 8 | 4 | 15 |")
        self.assertEqual(label, "Equities")
        self.assertEqual(values, [17, 7, 138, 8, 4, 15])

    def test_row_with_dollar_signs_and_negatives(self):
        label, values = row_values("Total VaR | $ | 40 | $ | 25 | $ | 136 |")
        self.assertEqual(values, [40, 25, 136])
        _, div = row_values("Diversification benefit to CIB trading VaR (a) | (51) | NM | NM |")
        self.assertEqual(div, [-51, None, None])


class RowJoinTests(unittest.TestCase):
    def test_label_line_joins_with_its_numbers(self):
        rows = table_rows(["Credit Portfolio VaR(b)", " | 21 | 16 | 27 |"])
        self.assertEqual(len(rows), 1)
        self.assertEqual(row_values(rows[0][1])[1], [21, 16, 27])

    def test_numbers_line_is_not_joined_to_a_full_row(self):
        rows = table_rows(["Total Management VaR | $ | 44 | $ | 52 | $ | 64 | $ | 38 |", "| 2024 |"])
        self.assertEqual(len(rows), 2)


class CheckTests(unittest.TestCase):
    def rec(self, category, values):
        return {"category": category, "label": category, "values": {"2025.avg": values}}

    def test_components_plus_diversification_must_equal_total(self):
        tables = {"toy": [self.rec("interest_rate", 10), self.rec("fx", 5), self.rec("subtotal", -3), self.rec("total", 12)]}
        # Only the CHECKS table names are run, so use a real name with the same layout as GS average.
        tables = {"GS average": [self.rec("interest_rate", 10), self.rec("equity", 5), self.rec("fx", 4),
                                 self.rec("commodity", 1), self.rec("subtotal", -3), self.rec("total", 17)]}
        results, failed = check_tables(tables)
        self.assertEqual(len(results), 1)
        self.assertTrue(results[0]["passed"])
        self.assertEqual(failed, set())

    def test_failed_sum_is_reported(self):
        tables = {"GS average": [self.rec("interest_rate", 10), self.rec("equity", 5), self.rec("fx", 4),
                                 self.rec("commodity", 1), self.rec("subtotal", -3), self.rec("total", 99)]}
        results, failed = check_tables(tables)
        self.assertFalse(results[0]["passed"])
        self.assertEqual(failed, {"GS average"})


class ClassifyTests(unittest.TestCase):
    def test_same_text_is_unchanged_new_text_is_new(self):
        old = ["The bank can lose money when interest rates move sharply and the market turns against its positions, in ways it cannot predict."]
        new = old + ["A brand new risk about data centre power prices that the bank did not mention at all in the previous annual report at all."]
        out = classify(new, old)
        self.assertEqual(out["unchanged"], 1)
        self.assertEqual(out["new"], 1)
        self.assertEqual(out["removed"], 0)

    def test_dropped_text_is_removed(self):
        old = ["A risk paragraph that the bank had last year and that it has now dropped from its report completely, with several words."]
        out = classify([], old)
        self.assertEqual(out["removed"], 1)


if __name__ == "__main__":
    unittest.main()
