"""Tests for how the "In short" step picks topics (no database, no internet, no AI). Run:
    uv run python -m unittest discover -s pipeline/tests -t pipeline
"""

import unittest

from risk_summary import names_early, top_topics


def para(pos: int, text: str, topics: list[str]) -> dict:
    return {"position": pos, "text": text, "topics": topics, "status": "unchanged", "wording": "common"}


CYBER = para(1, "We are targeted by threat actors that conduct cyber-attacks of our systems. "
             + "x " * 150 + "Attacks by nation state actors may grow during geopolitical conflict.",
             ["artificial-intelligence", "cybersecurity", "geopolitics"])
AI = para(2, "AI is the subject of evolving review by regulators and laws on AI are changing.",
          ["artificial-intelligence", "regulation-legal"])


class TopTopicsTest(unittest.TestCase):
    def test_a_side_label_on_a_shared_paragraph_gets_no_line(self):
        picked = top_topics([CYBER, AI])
        self.assertIn("cybersecurity", picked)      # shared, but named in the first sentence
        self.assertNotIn("geopolitics", picked)     # shared and only named at the very end

    def test_a_topic_with_its_own_paragraph_is_kept(self):
        war = para(3, "Conflicts such as the war in Ukraine could disrupt our operations.", ["geopolitics"])
        self.assertIn("geopolitics", top_topics([CYBER, AI, war]))

    def test_names_early_uses_word_boundaries(self):
        self.assertTrue(names_early("artificial-intelligence", "AI rules are changing"))
        self.assertFalse(names_early("artificial-intelligence", "We sell to retail chains"))
        self.assertFalse(names_early("energy-commodities", "boil the toil"))


if __name__ == "__main__":
    unittest.main()
