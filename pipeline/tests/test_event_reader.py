"""Tests for the code checks of the 8-K reader agent (no database, no internet, no AI). Run:
    uv run python -m unittest discover -s pipeline/tests -t pipeline
"""

import unittest

from event_reader import denies_warning, match_quote, numbers_ok

DOC = (
    "Item 4.02. On February 26, 2026, the Audit Committee concluded that the financial statements "
    "should no longer be relied upon. The restatement results in a decrease to income tax benefit, "
    "net and deferred income taxes by $195 million in the consolidated statements.\n\n"
    "Item 9.01. Financial Statements and Exhibits."
)


class MatchQuote(unittest.TestCase):
    def test_returns_the_source_words_when_the_copy_is_slightly_off(self):
        got = match_quote("The restatement results in a decrease of income tax benefit and deferred income taxes by $195 million", DOC)
        self.assertTrue(got.startswith("The restatement results in a decrease to income tax benefit, net"))

    def test_curly_quotes_and_line_breaks_do_not_matter(self):
        self.assertIsNotNone(match_quote("the Audit Committee concluded that the financial\nstatements should no longer be relied upon", DOC))

    def test_invented_text_is_rejected(self):
        self.assertIsNone(match_quote("The company expects revenue to grow strongly next year in all markets", DOC))

    def test_too_short_is_rejected(self):
        self.assertIsNone(match_quote("the restatement", DOC))


class NumbersOk(unittest.TestCase):
    def test_numbers_from_the_document_pass_in_both_languages(self):
        self.assertIsNone(numbers_ok("A $195 million correction on February 26, 2026.", DOC))
        self.assertIsNone(numbers_ok("Una corrección de 195 millones el 26 de febrero de 2026.", DOC))

    def test_an_invented_number_fails(self):
        self.assertIn("250", numbers_ok("A $250 million correction.", DOC))


if __name__ == "__main__":
    unittest.main()


class DeniesWarningTest(unittest.TestCase):
    def test_the_nike_explanation_is_caught(self):
        self.assertTrue(denies_warning(
            "The 10‑K discusses the importance of retaining employees, but it does not specifically "
            "warn about restructuring-related layoffs or severance costs."))

    def test_other_denials_are_caught(self):
        self.assertTrue(denies_warning("The 10-K did not mention a cyberattack."))
        self.assertTrue(denies_warning("There is no specific warning about auditor changes."))

    def test_a_real_warning_passes(self):
        self.assertFalse(denies_warning("The 10-K warned that a cyberattack could disrupt operations."))
        self.assertFalse(denies_warning("It said restructuring may not achieve the expected savings."))
