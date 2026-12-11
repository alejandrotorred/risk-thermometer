"""Tests for compare.py layer 4 (sentences already in last year's report). No model, no network.
Run: uv run python -m unittest discover -s pipeline/tests -t pipeline
"""

import unittest

from compare import SENT_CHANGED, SENT_SAME, old_sentence_share, sentence_index, sentences

# The real case (Coca-Cola, 2024 vs 2025 10-K): last year one paragraph, this year cut in two
# mid-sentence, so the second half had no partner and was wrongly called "new".
OLD_KO = [{"text": (
    "Like most major corporations, the Company's information systems are a target of attacks. "
    "In order to address risks to our information systems, we continue to make investments in "
    "personnel, technologies and training. Data protection laws and regulations around the world "
    "often require “reasonable,” “appropriate” or “adequate” technical and "
    "organizational security measures, and the interpretation and application of those laws and "
    "regulations are often uncertain and evolving; there can be no assurance that our security "
    "measures will be deemed adequate, appropriate or reasonable by a regulator or court. Moreover, "
    "even security measures that are deemed adequate, appropriate, reasonable or in accordance with "
    "applicable legal requirements may not protect the information we maintain against increasingly "
    "sophisticated attacks. While we have purchased cybersecurity insurance in 2024, there are no "
    "assurances that the coverage would be sufficient in type or amount.")},
    {"text": "We depend on bottling partners to make and sell our products in many countries."}]
NEW_HALF = (
    "“reasonable,” “appropriate” or “adequate” technical and organizational "
    "security measures, and the interpretation and application of those laws and regulations are "
    "often uncertain and evolving; there can be no assurance that our security measures will be "
    "deemed adequate, appropriate or reasonable by a regulator or court. Moreover, even security "
    "measures that are deemed adequate, appropriate, reasonable or in accordance with applicable "
    "legal requirements may not protect the information we maintain against increasingly "
    "sophisticated attacks. While we have purchased cybersecurity insurance in 2025, there are no "
    "assurances that the coverage would be sufficient in type or amount.")


class Sentences(unittest.TestCase):
    def test_years_quotes_and_short_sentences(self):
        self.assertEqual(sentences("We may fail. Our results in fiscal 2025 could fall a lot."),
                         ["our results in fiscal YEAR could fall a lot."])
        self.assertEqual(sentences("“Safe” systems may still be attacked by others."),
                         ["safe systems may still be attacked by others."])

    def test_split_paragraph_is_found_as_old(self):
        share, i = old_sentence_share(NEW_HALF, sentence_index(OLD_KO))
        self.assertGreaterEqual(share, SENT_SAME)  # every sentence was already there
        self.assertEqual(i, 0)                     # ...in the first old paragraph

    def test_really_new_text_stays_new(self):
        text = ("Generative AI tools may let competitors copy our marketing faster than before. "
                "New rules on AI in advertising could raise our costs in several markets.")
        share, i = old_sentence_share(text, sentence_index(OLD_KO))
        self.assertEqual((share, i), (0.0, None))

    def test_half_old_half_new_is_rewritten(self):
        text = ("We depend on bottling partners to make and sell our products in many countries. "
                "A new law in one large market could force us to change how they distribute them.")
        share, i = old_sentence_share(text, sentence_index(OLD_KO))
        self.assertEqual(i, 1)
        self.assertTrue(SENT_CHANGED <= share < SENT_SAME)


if __name__ == "__main__":
    unittest.main()
