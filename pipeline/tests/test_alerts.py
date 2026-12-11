"""Tests for alerts.py (no database, no internet). Run:
    uv run python -m unittest discover -s pipeline/tests -t pipeline
"""

import unittest
from datetime import date

from alerts import (Pair, cluster_alerts, company_alerts, eightk_alerts, spread_alerts)


def pair(ticker="A", sector="Tech", topics=None, old_topics=None, labelled=100, filed=date(2026, 2, 1), **kw):
    base = dict(ticker=ticker, company=ticker, sector=sector, accession=f"acc-{ticker}", url=f"https://sec/{ticker}",
                filed=filed, year=2025, old_year=2024, body=100, labelled=labelled, new=10, changed=5,
                removed=3, old_body=100, old_labelled=100, topics=topics or {}, old_topics=old_topics or {})
    return Pair(**{**base, **kw})


def kinds(alerts):
    return sorted((a.kind, a.topic or "") for a in alerts)


class CompanyAlerts(unittest.TestCase):
    def test_every_new_10k_gets_one_filing_alert_with_its_numbers(self):
        a = company_alerts(pair())
        self.assertEqual(kinds(a), [("tenk-filed", "")])
        self.assertEqual(a[0].dedup_key, "tenk-filed:acc-A")
        self.assertEqual(a[0].facts["share_moved"], 0.15)
        self.assertEqual(a[0].magnitude, 9)  # 60 * 0.15

    def test_no_date_no_alert(self):
        self.assertEqual(company_alerts(pair(filed=None)), [])

    def test_new_topic_needs_both_reports_labelled(self):
        topics = {"ai": (2, 2, 0)}
        self.assertIn(("new-topic", "ai"), kinds(company_alerts(pair(topics=topics))))
        # Only 50% labelled: "absent last year" could just mean "not labelled yet".
        self.assertEqual(kinds(company_alerts(pair(topics=topics, labelled=50))), [("tenk-filed", "")])
        self.assertEqual(kinds(company_alerts(pair(topics=topics, old_labelled=10))), [("tenk-filed", "")])

    def test_rewrites_need_size_and_share_and_are_capped(self):
        topics = {"a": (4, 2, 2), "b": (10, 3, 0), "c": (6, 5, 1), "d": (4, 1, 3), "e": (2, 1, 1)}
        old = {t: 5 for t in topics}
        got = kinds(company_alerts(pair(topics=topics, old_topics=old)))
        # b: 3 of 10 is under half; e: only 2 moved. a, c, d qualify; the 2 biggest win (c=6, then a/d=4 -> a).
        self.assertEqual(got, [("tenk-filed", ""), ("topic-rewrite", "a"), ("topic-rewrite", "c")])


class SpreadAlerts(unittest.TestCase):
    def test_sector_spread_from_two_starters_and_key_names_them(self):
        ps = [pair("A", topics={"ai": (1, 1, 0)}), pair("B", topics={"ai": (2, 2, 0)}), pair("C", topics={})]
        a = [x for x in spread_alerts(ps) if x.kind == "sector-spread"]
        self.assertEqual(len(a), 1)
        self.assertEqual(a[0].dedup_key, "sector-spread:Tech:ai:A,B")
        self.assertEqual(a[0].facts["sample"], 3)

    def test_one_starter_is_not_a_trend_and_uncovered_companies_do_not_count(self):
        ps = [pair("A", topics={"ai": (1, 1, 0)}), pair("B", topics={"ai": (1, 1, 0)}, labelled=10)]
        self.assertEqual(spread_alerts(ps), [])

    def test_market_trend_needs_sample_count_and_share(self):
        ps = [pair(t, sector=s, topics={"ai": (1, 1, 0)} if t in "ABC" else {})
              for t, s in zip("ABCDEFGHIJ", ["X", "Y", "Z"] * 4)]
        m = [x for x in spread_alerts(ps) if x.kind == "market-trend"]
        self.assertEqual(len(m), 1)  # 3 of 10 = 30%
        self.assertEqual(m[0].facts["companies"], ["A", "B", "C"])
        many = ps + [pair(t, topics={}) for t in "KLMNOPQRSTU"]  # 3 of 21 = 14% < 20%
        self.assertEqual([x for x in spread_alerts(many) if x.kind == "market-trend"], [])


class EightK(unittest.TestCase):
    today = date(2026, 11, 19)

    def ev(self, acc, cik, items, filed=date(2026, 11, 18)):
        return {"accession_no": acc, "cik": cik, "company": f"CO {cik}", "filed_at": filed, "items": items,
                "url": f"https://sec/{acc}"}

    def test_ours_any_item_others_only_severe_and_not_too_old(self):
        ours = {1: ("AAA", "Alpha", "Tech")}
        events = [self.ev("a", 1, ["1.02"]), self.ev("b", 2, ["1.02"]), self.ev("c", 3, ["1.05", "2.05"]),
                  self.ev("d", 4, ["4.02"], filed=date(2026, 9, 1))]
        got = {a.accession_no: a for a in eightk_alerts(events, ours, {"1.05": "Cyber"}, self.today)}
        self.assertEqual(sorted(got), ["a", "c"])
        self.assertEqual((got["a"].ticker, got["a"].novelty), ("AAA", 15))
        self.assertEqual((got["c"].ticker, got["c"].novelty, got["c"].facts["severe"]), (None, 30, ["1.05"]))

    def test_cluster_needs_history_and_a_real_jump(self):
        counts = {"3.01": (12, 9), "1.02": (6, 15)}  # 3.01: 12 vs usual 3 = 4x; 1.02: 6 vs 5
        self.assertEqual(cluster_alerts(counts, 30, {}, self.today), [])  # no usual rate yet
        got = cluster_alerts(counts, 200, {}, self.today)
        self.assertEqual([a.facts["item"] for a in got], ["3.01"])
        self.assertEqual(got[0].dedup_key, "market-trend:8-K:3.01:2026-11-16")  # one per week


if __name__ == "__main__":
    unittest.main()
