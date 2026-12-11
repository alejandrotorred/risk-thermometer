"""Tests for the auditor's answer check (no database, no internet, no AI). Run:
    uv run python -m unittest discover -s pipeline/tests -t pipeline
"""

import unittest

from ai_audit import build_prompt, check


class Check(unittest.TestCase):
    def test_keeps_valid_entries_only(self):
        answer = {"items": [
            {"id": "1", "verdict": "ok", "reason": "All labels fit the text."},
            {"id": 2, "verdict": "wrong", "reason": "Geopolitics is not mentioned."},
            {"id": "3", "verdict": "maybe", "reason": "Not a verdict we allow."},
            {"id": "9", "verdict": "ok", "reason": "An id we never sent."},
            {"id": "1", "verdict": "wrong", "reason": "A second answer for the same id."},
            {"id": "x", "verdict": "ok", "reason": "Not a number."},
        ]}
        self.assertEqual(check(answer, 3), {1: ("ok", "All labels fit the text."), 2: ("wrong", "Geopolitics is not mentioned.")})

    def test_not_a_dict_gives_nothing(self):
        self.assertEqual(check(["ok"], 2), {})
        self.assertEqual(check({"items": "ok"}, 2), {})

    def test_prompt_numbers_the_items(self):
        p = build_prompt("Task.", [{"source": "S1", "output": "O1"}, {"source": "S2", "output": "O2"}])
        self.assertIn('### id "1"', p)
        self.assertIn('### id "2"', p)


if __name__ == "__main__":
    unittest.main()
