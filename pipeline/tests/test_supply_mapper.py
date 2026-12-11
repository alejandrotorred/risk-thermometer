"""Tests for supply_mapper.py: the code checks around the AI (no model calls)."""

import unittest

from supply_mapper import Mapper, canonical, looks_proper, name_in

P1 = ("We rely on Taiwan Semiconductor Manufacturing Company Limited as the sole source of our "
      "processors. Our suppliers are located in Asia.")
P2 = "Broadcom is the predominant vendor of our merchant switching chips. We also buy parts from Acme Corp."


def link(**kw):
    base = {"kind": "manufacturer", "name": "Taiwan Semiconductor Manufacturing Company Limited",
            "dependency": "sole", "role_en": "Makes our processors", "role_es": "Fabrica nuestros procesadores",
            "paragraph_id": 1, "quote": P1.split(". ")[0] + "."}
    return {**base, **kw}


class SupplyMapperTest(unittest.TestCase):
    def setUp(self):
        self.m = Mapper("Example Inc.", [(1, P1, True), (2, P2, False), (3, "Example Inc. builds chips.", False)])
        self.m.seen = {1: P1, 2: P2, 3: "Example Inc. builds chips."}

    def test_canonical(self):
        self.assertEqual(canonical("Taiwan Semiconductor Manufacturing Company Limited"), "TSMC")
        self.assertEqual(canonical("Acme Corp."), "Acme")
        self.assertEqual(canonical("ASML Holding N.V"), "ASML")
        self.assertEqual(canonical("rare earth elements"), "rare earths")
        self.assertEqual(canonical("Taiwan Semiconductor Manufacturing Company (TSMC"), "TSMC")
        self.assertEqual(canonical("Taiwan Semiconductor Manufacturing Company Limited (\"TSMC\")"), "TSMC")
        self.assertEqual(canonical("Hon Hai Precision Industry Co., Ltd."), "Foxconn")
        self.assertEqual(canonical("China mainland"), "China")
        self.assertEqual(canonical("the People's Republic of China"), "China")

    def test_name_and_proper(self):
        self.assertTrue(name_in("Broadcom", P2))
        self.assertTrue(name_in("Acme Corporation", P2))  # short form "Acme" is in the text
        self.assertFalse(name_in("Samsung", P2))
        self.assertFalse(looks_proper("our suppliers"))
        self.assertTrue(looks_proper("Broadcom"))

    def test_good_sole_link(self):
        ok, problem = self.m.check_link(link())
        self.assertIsNone(problem)
        self.assertEqual((ok["entity"], ok["dependency"]), ("TSMC", "sole"))

    def test_unsupported_sole_is_lowered(self):
        ok, _ = self.m.check_link(link(kind="supplier", name="Broadcom", paragraph_id=2, role_en="Sells switching chips",
                                       role_es="Vende chips de conmutación", quote=P2.split(". ")[0] + "."))
        self.assertEqual(ok["dependency"], "key")  # "predominant" is key, not sole
        ok, _ = self.m.check_link(link(kind="supplier", name="Acme Corp", paragraph_id=2, role_en="Sells parts",
                                       role_es="Vende piezas", quote="We also buy parts from Acme Corp."))
        self.assertEqual(ok["dependency"], "named")

    def test_rejections(self):
        cases = [
            link(paragraph_id=99),                                   # never shown
            link(quote="TSMC makes every chip we have ever sold."),  # not in the paragraph
            link(name="Samsung"),                                    # name not in the quote
            link(kind="supplier", name="Our suppliers", quote="Our suppliers are located in Asia."),
            link(role_en="Makes 90% of our chips"),                  # invented number
            link(kind="planet"),
            link(kind="supplier", name="Example", paragraph_id=3, quote="Example Inc. builds chips."),  # itself
        ]
        for c in cases:
            ok, problem = self.m.check_link(c)
            self.assertIsNone(ok, c)
            self.assertTrue(problem)

    def test_place_must_be_about_supply(self):
        m = Mapper("Example Inc.", [(5, "California may impose windfall profit taxes on refiners. Our plants are in Mexico.", False)])
        m.seen = {5: m.all[5]}
        base = dict(kind="place", dependency="named", role_en="Has taxes", role_es="Tiene impuestos", paragraph_id=5)
        _, problem = m.check_link(link(**base, name="California", quote="California may impose windfall profit taxes on refiners."))
        self.assertIn("not about supply", problem)
        ok, _ = m.check_link(link(**{**base, "role_en": "Where our plants are", "role_es": "Donde están nuestras plantas"},
                                  name="Mexico", quote="Our plants are in Mexico."))
        self.assertEqual(ok["entity"], "Mexico")

    def test_check_warns_once_then_drops(self):
        answer = {"links": [link(), link(name="Samsung")]}
        self.assertIn("link 2", self.m.check(answer))
        self.assertIsNone(self.m.check(answer))
        self.assertEqual((len(self.m.kept), self.m.dropped), (1, 1))

    def test_last_resort_keeps_good_links(self):
        self.assertIsNone(self.m.last_resort({"links": [link(), link(name="Samsung")]}))
        self.assertEqual((len(self.m.kept), self.m.dropped), (1, 1))

    def test_duplicates_merged(self):
        self.m.warned_once = True
        self.m.check({"links": [link(), link(name="Taiwan Semiconductor Manufacturing Company Limited")]})
        self.assertEqual(len(self.m.kept), 1)

    def test_find(self):
        found = self.m.find("Broadcom, nothing-here")
        self.assertEqual([f["id"] for f in found], [2])


if __name__ == "__main__":
    unittest.main()
