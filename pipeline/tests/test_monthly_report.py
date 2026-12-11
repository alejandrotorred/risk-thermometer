"""Tests for monthly_report.py (no database, no internet). Run:
    uv run python -m unittest discover -s pipeline/tests -t pipeline
"""

import unittest
from datetime import date

from monthly_report import (build_facts, check_summary, code_summary, facts_hash, numbers_in,
                            prev_month, tidy_name)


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
        event_days=9, prev_events=0, prev_days=0, prev_items=[], ours={1: "Acme Corp"},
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
        f = build_facts(raw(prev_events=30, prev_days=20, prev_items=[["1.05"]] * 10 + [["3.01"]] * 20))
        vs = next(x for x in f["items"] if x["key"] == "eightk-vs")
        self.assertIn("0.1 serious reports per checked day, against 0.5", vs["en"])
        self.assertIn("0,5", vs["es"])  # Spanish decimal comma

    def test_serious_and_routine_are_counted_apart(self):
        f = build_facts(raw())
        total = next(x for x in f["items"] if x["key"] == "eightk-total")
        self.assertIn("3 reports", total["en"])
        self.assertIn("1 about serious problems and 2 mostly routine", total["en"])
        self.assertEqual((f["eightk"]["serious"], f["eightk"]["routine"]), (1, 2))
        types = next(x for x in f["items"] if x["key"] == "eightk-types")
        self.assertNotIn("Listing problem", types["en"])  # routine kinds are not "serious ones"

    def test_moves_need_enough_days_and_reports(self):
        ev = lambda item, n: [{"cik": 9, "company": "X", "items": [item], "filed": "2026-11-10", "url": f"{item}{i}"} for i in range(n)]  # noqa: E731
        base = dict(events=ev("2.05", 12) + ev("4.02", 1) + ev("3.01", 40), event_days=10, prev_days=10,
                    prev_items=[["2.05"]] * 4 + [["4.02"]] * 9 + [["3.01"]] * 5,
                    event_names={"2.05": "Restructuring", "4.02": "Bad accounts", "3.01": "Listing"})
        f = build_facts(raw(**base))
        moves = [(m["item"], m["dir"]) for m in f["eightk"]["moves"]]
        self.assertEqual(moves, [("2.05", "up"), ("4.02", "down")])  # 3.01 is routine: never a move
        up = next(x for x in f["items"] if x["key"] == "eightk-up")
        self.assertIn("1.2 per checked day in November 2026 (12 reports), against 0.4 in October 2026 (4 reports)", up["en"])
        down = next(x for x in f["items"] if x["key"] == "eightk-down")
        self.assertIn("(1 report)", down["en"])
        self.assertEqual(build_facts(raw(**{**base, "prev_days": 4}))["eightk"]["moves"], [])

    def test_company_names_are_tidied(self):
        self.assertEqual(tidy_name("VISIUM TECHNOLOGIES, INC."), "Visium Technologies")
        self.assertEqual(tidy_name("Dermata Therapeutics, Inc."), "Dermata Therapeutics")
        self.assertEqual(tidy_name("AMERICAS CARMART INC"), "Americas Carmart")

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
