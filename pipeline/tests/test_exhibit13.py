"""Tests for exhibit13.py (no network). Run:
    uv run python -m unittest discover -s pipeline/tests -t pipeline
"""

import unittest

from exhibit13 import is_reference_note, risk_factors_from_exhibit

NOTE = ("ITEM 1A.  RISK FACTORS\n\nInformation in response to this Item 1A can be found in the "
        "2025 Annual Report to Shareholders under “Financial Review - Risk Factors.” That "
        "information is incorporated into this item by reference.")

CUT = ("A weakening in business conditions can reduce demand for our products and our ability "
       "to raise funds in domestic money")


def page(*lines: str) -> str:
    return "".join(f"<p>{line}</p>" for line in lines)


EXHIBIT = page(
    "Risk Factors | 134", "Controls and Procedures | 144",  # table of contents
    "Risk Factors", "An investment in the Company involves risk.", "CREDIT RISKS", CUT,
    "62", "| Wells Fargo &amp; Company |", "Risk Factors (continued)",
    "FHLB and other sources.", "* * *",
    "Any factor described in this Report could affect us.", "Controls and Procedures",
    "Not part of the risks.")


class Exhibit13(unittest.TestCase):
    def test_note_is_recognised_and_real_text_is_not(self):
        self.assertTrue(is_reference_note(NOTE))
        self.assertFalse(is_reference_note("Our risks. " * 500))

    def test_section_without_page_noise_and_cut_sentence_joined(self):
        self.assertEqual(risk_factors_from_exhibit(EXHIBIT).split("\n\n"), [
            "An investment in the Company involves risk.", "CREDIT RISKS",
            CUT + " FHLB and other sources.",
            "Any factor described in this Report could affect us."])

    def test_missing_end_or_closing_paragraph_gives_nothing(self):
        self.assertIsNone(risk_factors_from_exhibit(
            EXHIBIT.replace("<p>Controls and Procedures</p>", "")))
        self.assertIsNone(risk_factors_from_exhibit(EXHIBIT.replace("Any factor", "A factor")))
        self.assertIsNone(risk_factors_from_exhibit(page("Another bank's layout")))


if __name__ == "__main__":
    unittest.main()
