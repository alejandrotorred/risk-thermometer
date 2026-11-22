"""Tests for monthly_report.py (no database, no internet). Run:
    uv run python -m unittest discover -s pipeline -p "test_*.py"
"""

import unittest
from datetime import date

from monthly_report import (build_facts, check_summary, code_summary, facts_hash, numbers_in,
                            prev_month)


def raw(**kw):
    base = dict(
        month=date(2026, 11, 1), companies=58, compared=50,
        filings=[{"ticker": "V", "company": "Visa", "sector": "Financials", "filed": "2026-11-05",
                  "url": "u", "share_moved": 0.745, "new": 9, "changed": 26, "body": 47},
                 {"ticker": "DIS", "company": "Disney", "sector": "Communication", "filed": "2026-11-17",
                  "url": "u", "share_moved": 0.489, "new": 1, "changed": 21, "body": 45}],
        rewrites=[{"company": "Disney", "ticker": "DIS", "topic": "competition", "new": 0, "changed": 5,
                   "paragraphs": 9}],
        new_topics=[],
        events=[{"cik": 1, "company": "Acme", "items": ["1.05"], "filed": "2026-11-10", "url": "e1"},
                {"cik": 2, "company": "Beta", "items": ["3.01"], "filed": "2026-11-11", "url": "e2"},
                {"cik": 2, "company": "Beta", "items": ["3.01"], "filed": "2026-11-12", "url": "e3"}],
        event_days=9, prev_events=0, prev_days=0, ours={1: "Acme Corp"},
        event_names={"1.05": "Material cyberattack", "3.01": "Listing problem"},
        topics=[{"topic": "tax", "added": 12, "mention": 40}, {"topic": "geopolitics", "added": 20, "mention": 50}],
        topic_names={"tax": "Tax", "geopolitics": "Wars and political tension", "competition": "Competition"},
        read=0.62)
    return {**base, **kw}


def keys(facts):
    return [f["key"] for f in facts["items"]]


class Facts(unittest.TestCase):
    def test_counts_and_order(self):
        f = build_facts(raw())
        self.assertEqual(keys(f), ["coverage", "tenk-count", "tenk-filing", "tenk-filing", "rewrite",
                                   "eightk-total", "eightk-types", "eightk-severe", "eightk-ours",
                                   "market-top", "read"])
        self.assertEqual([x["id"] for x in f["items"]][:3], ["F1", "F2", "F3"])
        self.assertIn("2 companies", f["items"][1]["en"])
        self.assertIn("Visa (V)", f["items"][2]["en"])  # the most rewritten 10-K first
        self.assertIn("75%", f["items"][2]["en"])
        self.assertIn("5 of 9", f["items"][4]["en"])
        self.assertEqual(f["eightk"]["types"], [("3.01", 2), ("1.05", 1)])
        self.assertEqual(f["topics"][0]["topic"], "geopolitics")

    def test_quiet_month(self):
        f = build_facts(raw(filings=[], rewrites=[], events=[], event_days=0, topics=[]))
        self.assertEqual(keys(f), ["coverage", "tenk-count", "eightk-none", "read"])
        self.assertIn("No company", f["items"][1]["en"])

    def test_comparison_with_last_month_only_when_it_had_data(self):
        self.assertNotIn("eightk-vs", keys(build_facts(raw())))
        f = build_facts(raw(prev_events=30, prev_days=20))
        vs = next(x for x in f["items"] if x["key"] == "eightk-vs")
        self.assertIn("0.3 per checked day, against 1.5", vs["en"])
        self.assertIn("0,3".replace(",", "."), vs["es"])  # same numbers in both languages

    def test_spanish_names(self):
        f = build_facts(raw())
        self.assertIn("«Competencia»", f["items"][4]["es"])
        self.assertIn("noviembre 2026", f["items"][1]["es"])

    def test_hash_changes_with_facts(self):
        self.assertEqual(facts_hash(build_facts(raw())), facts_hash(build_facts(raw())))
        self.assertNotEqual(facts_hash(build_facts(raw())), facts_hash(build_facts(raw(companies=59))))

    def test_prev_month_wraps_the_year(self):
        self.assertEqual(prev_month(date(2027, 1, 1)), date(2026, 12, 1))


class Checks(unittest.TestCase):
    def setUp(self):
        self.facts = build_facts(raw())  # F2 = "2 companies", F3 = Visa 75%

    def answer(self, sentences, headline="Two big rewrites in November"):
        return {"en": {"headline": headline, "sentences": sentences}}

    def test_numbers_in(self):
        self.assertEqual(numbers_in("1,277 vectors, 4.5 a day, 4,5 al día, 75%"), {"1277", "4.5", "75"})

    def test_good_sentences_are_kept(self):
        out = check_summary(self.answer([{"text": "2 companies filed.", "facts": ["F2"]},
                                         {"text": "Visa rewrote 75% of its risks.", "facts": ["F3"]}]),
                            self.facts, "en")
        self.assertEqual(len(out["sentences"]), 2)

    def test_number_not_in_cited_fact_is_dropped(self):
        out = check_summary(self.answer([{"text": "2 companies filed.", "facts": ["F2"]},
                                         {"text": "Visa rewrote 80% of its risks.", "facts": ["F3"]},
                                         {"text": "Visa rewrote 75%.", "facts": ["F2"]},  # wrong fact
                                         {"text": "Visa rewrote 75% of its risks.", "facts": ["F3"]}]),
                            self.facts, "en")
        self.assertEqual([s["text"] for s in out["sentences"]], ["2 companies filed.", "Visa rewrote 75% of its risks."])

    def test_no_citation_or_unknown_fact_is_dropped(self):
        out = check_summary(self.answer([{"text": "2 companies filed.", "facts": []},
                                         {"text": "2 companies filed.", "facts": ["F99"]},
                                         {"text": "2 companies filed.", "facts": ["F2"]}]), self.facts, "en")
        self.assertIsNone(out)  # only one good sentence left

    def test_bad_headline_or_shape(self):
        ok = [{"text": "2 companies filed.", "facts": ["F2"]}, {"text": "Visa: 75%.", "facts": ["F3"]}]
        self.assertIsNone(check_summary(self.answer(ok, headline="99 companies panic"), self.facts, "en"))
        self.assertIsNone(check_summary({"en": "text"}, self.facts, "en"))
        self.assertIsNone(check_summary(self.answer(ok), self.facts, "es"))

    def test_code_summary_uses_fact_sentences(self):
        s = code_summary(self.facts, "es")
        self.assertEqual(s["headline"], "Informe de riesgos: noviembre 2026")
        self.assertTrue(all(len(x["facts"]) == 1 for x in s["sentences"]))
        self.assertEqual(sum(1 for x in s["sentences"] if "10-K el" in x["text"]), 1)  # one filing only


if __name__ == "__main__":
    unittest.main()
