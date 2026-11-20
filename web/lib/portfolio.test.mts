// [CODE] Tests for lib/portfolio.ts. Run: npm test.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  analyse, checkHolding, history, largestAllocations, normalizeTicker, parseStore, sinceLast, snapshotOf,
  themeStat, withSnapshot, type Portfolio, type UFiling, type Universe,
} from "./portfolio.ts";

const now = new Date("2026-11-20T12:00:00Z");
const filing = (year: number, topics: Record<string, [number, number]>, extra: Partial<UFiling> = {}): UFiling => ({
  year, filed: `${year}-10-30`, url: "https://sec.gov/x", body: 100, labelled: 100, new: 5, changed: 3,
  topics: Object.fromEntries(Object.entries(topics).map(([k, [p, a]]) => [k, { p, a }])), ...extra,
});

const U: Universe = {
  topics: [{ slug: "cybersecurity", name: "Cyber" }, { slug: "supply-chain", name: "Supply" }, { slug: "artificial-intelligence", name: "AI" }],
  companies: [
    { ticker: "AAPL", name: "Apple", sector: "Technology", filings: [
      filing(2026, { cybersecurity: [10, 2], "supply-chain": [20, 0], "artificial-intelligence": [5, 5] }),
      filing(2025, { cybersecurity: [8, 0], "supply-chain": [20, 0] }),
    ] },
    { ticker: "MSFT", name: "Microsoft", sector: "Technology", filings: [
      filing(2026, { cybersecurity: [30, 0], "artificial-intelligence": [10, 1] }, { filed: "2026-07-30" }),
      filing(2025, { cybersecurity: [25, 0] }, { labelled: 20 }), // previous 10-K barely labelled
    ] },
    { ticker: "KO", name: "Coca-Cola", sector: "Consumer Staples", filings: [
      filing(2026, { "supply-chain": [12, 0] }, { filed: "2026-02-20" }),
    ] },
    { ticker: "XOM", name: "Exxon", sector: "Energy", filings: [filing(2026, { "supply-chain": [3, 0] }, { labelled: 30 })] },
  ],
  emerging: [{ key: "agentic", newCos: ["MSFT"], cosAfter: ["MSFT", "AAPL"] }],
};

const P = (holdings: Portfolio["holdings"], mode: Portfolio["mode"] = "weight") => ({ mode, holdings });

test("tickers are normalised and validated", () => {
  assert.equal(normalizeTicker(" brk.b "), "BRK-B");
  assert.equal(normalizeTicker("aapl"), "AAPL");
  assert.equal(normalizeTicker("1ABC"), null);
  assert.equal(normalizeTicker("TOOLONGX"), null);
  assert.equal(normalizeTicker("<script>"), null);
});

test("holdings are checked: ticker, amount, price, duplicates", () => {
  assert.deepEqual(checkHolding("weight", { ticker: "aapl", amount: "25" }, []), { ok: true, holding: { ticker: "AAPL", amount: 25 } });
  assert.deepEqual(checkHolding("weight", { ticker: "AAPL", amount: "0" }, []), { ok: false, error: "amount" });
  assert.deepEqual(checkHolding("weight", { ticker: "AAPL", amount: "abc" }, []), { ok: false, error: "amount" });
  assert.deepEqual(checkHolding("weight", { ticker: "AAPL", amount: "5" }, [{ ticker: "AAPL", amount: 1 }]), { ok: false, error: "duplicate" });
  assert.deepEqual(checkHolding("shares", { ticker: "AAPL", amount: "10", price: "" }, []), { ok: false, error: "price" });
  assert.deepEqual(checkHolding("shares", { ticker: "AAPL", amount: "10", price: "180,5" }, []), { ok: true, holding: { ticker: "AAPL", amount: 10, price: 180.5 } });
});

test("count, % of holdings and % of portfolio value are three different numbers", () => {
  // AAPL 60%, MSFT 20%, ZZZZ (not covered) 20%.
  const a = analyse(P([{ ticker: "AAPL", amount: 60 }, { ticker: "MSFT", amount: 20 }, { ticker: "ZZZZ", amount: 20 }]), U, now);
  const ai = a.topics.find((t) => t.slug === "artificial-intelligence")!;
  assert.equal(ai.companies, 2);
  assert.equal(ai.holdings, 1); // 2 of the 2 analysed holdings
  assert.ok(Math.abs(ai.value - 0.8) < 1e-9); // 80% of the WHOLE portfolio: the unknown 20% is not hidden
  const supply = a.topics.find((t) => t.slug === "supply-chain")!;
  assert.equal(supply.companies, 1);
  assert.equal(supply.holdings, 0.5);
  assert.ok(Math.abs(supply.value - 0.6) < 1e-9);
  assert.equal(a.unavailable.map((r) => r.ticker).join(), "ZZZZ");
  assert.ok(Math.abs(a.analysedValue - 0.8) < 1e-9);
});

test("weighted intensity uses each company's share of risk text, weighted by value", () => {
  const a = analyse(P([{ ticker: "AAPL", amount: 50 }, { ticker: "MSFT", amount: 50 }]), U, now);
  const cyber = a.topics.find((t) => t.slug === "cybersecurity")!;
  assert.ok(Math.abs(cyber.intensity - (0.5 * 0.1 + 0.5 * 0.3)) < 1e-9);
});

test("shares mode multiplies count by the price the visitor typed", () => {
  const a = analyse(P([{ ticker: "AAPL", amount: 10, price: 100 }, { ticker: "KO", amount: 30, price: 100 }], "shares"), U, now);
  assert.equal(a.rows[0].ticker, "KO");
  assert.equal(a.rows[0].weight, 0.75);
});

test("partial labelling is flagged; unknown tickers are unavailable, never guessed", () => {
  const a = analyse(P([{ ticker: "XOM", amount: 1 }, { ticker: "NOPE", amount: 1 }]), U, now);
  assert.equal(a.rows.find((r) => r.ticker === "XOM")!.coverage, "partial");
  const nope = a.rows.find((r) => r.ticker === "NOPE")!;
  assert.equal(nope.coverage, "unavailable");
  assert.equal(nope.name, null);
  assert.deepEqual(nope.topics, {});
});

test("sector concentration, shared risks, emerging, recent filings and new disclosures", () => {
  const a = analyse(P([{ ticker: "AAPL", amount: 40 }, { ticker: "MSFT", amount: 40 }, { ticker: "KO", amount: 20 }]), U, now);
  assert.equal(a.topSector!.sector, "Technology");
  assert.ok(Math.abs(a.topSector!.weight - 0.8) < 1e-9);
  assert.equal(a.concentrated, true);
  assert.ok(Math.abs(a.hhi - (0.8 ** 2 + 0.2 ** 2)) < 1e-9);
  assert.deepEqual(a.shared.map((t) => t.slug).toSorted(), ["artificial-intelligence", "cybersecurity", "supply-chain"]);
  assert.deepEqual(a.emerging, [{ key: "agentic", tickers: ["MSFT"], value: 0.4 }]);
  assert.deepEqual(a.recent.map((r) => r.ticker), ["AAPL", "MSFT"]); // KO filed in February: older than 120 days
  // AAPL added cyber + AI paragraphs; MSFT added AI; KO has no previous 10-K, so "new" means nothing.
  assert.deepEqual(a.newlyDisclosed, [
    { ticker: "AAPL", topics: ["cybersecurity", "artificial-intelligence"] },
    { ticker: "MSFT", topics: ["artificial-intelligence"] },
  ]);
  assert.deepEqual(largestAllocations(a, 1)[0].top, ["supply-chain", "cybersecurity", "artificial-intelligence"]);
  const geo = themeStat(a, ["cybersecurity", "supply-chain"]);
  assert.equal(geo.companies, 3);
});

test("history compares only holdings with two well-labelled 10-Ks", () => {
  const a = analyse(P([{ ticker: "AAPL", amount: 50 }, { ticker: "MSFT", amount: 25 }, { ticker: "KO", amount: 25 }]), U, now);
  const h = history(a, U.topics.map((t) => t.slug));
  assert.deepEqual(h.matched, ["AAPL"]);
  assert.deepEqual(h.excluded.map((e) => e.reason).toSorted(), ["coverage", "one-filing"]);
  const ai = h.topics.find((t) => t.slug === "artificial-intelligence")!;
  assert.deepEqual([ai.before, ai.after, ai.companiesAfter], [0, 0.5, 1]);
  assert.equal(h.topics[0].slug, "artificial-intelligence"); // biggest move first
});

test("snapshots: saved only when the result changes; differences since last time", () => {
  const base: Portfolio = { id: "p1", name: "Test", mode: "weight", holdings: [{ ticker: "AAPL", amount: 1 }], created: "", updated: "", snapshots: [] };
  const s1 = snapshotOf(base, analyse(base, U, now), now);
  const p1 = withSnapshot(base, s1);
  assert.equal(withSnapshot(p1, s1).snapshots.length, 1); // same result: nothing new
  assert.equal(sinceLast(p1, s1), null);

  const p2 = { ...p1, holdings: [...p1.holdings, { ticker: "KO", amount: 1 }] };
  const s2 = snapshotOf(p2, analyse(p2, U, now), now);
  const diff = sinceLast(p2, s2)!;
  assert.deepEqual(diff.added, ["KO"]);
  const ai = diff.topics.find((t) => t.slug === "artificial-intelligence")!;
  assert.deepEqual([ai.before, ai.after], [1, 0.5]);

  // A holding with no data still shows up as added.
  const p3 = { ...p2, snapshots: [...p2.snapshots, s2], holdings: [...p2.holdings, { ticker: "NOPE", amount: 1 }] };
  assert.deepEqual(sinceLast(p3, snapshotOf(p3, analyse(p3, U, now), now))!.added, ["NOPE"]);
});

test("saved data is parsed defensively", () => {
  assert.deepEqual(parseStore(null), { portfolios: [], active: null });
  assert.deepEqual(parseStore("{not json"), { portfolios: [], active: null });
  const s = parseStore(JSON.stringify({
    active: "missing",
    portfolios: [
      { id: "a", name: "  ", mode: "shares", holdings: [{ ticker: "aapl", amount: 3, price: 10 }, { ticker: "MSFT", amount: 3 }, { ticker: "<x>", amount: 1, price: 1 }] },
      { id: "a", name: "duplicate id" },
      "garbage",
    ],
  }));
  assert.equal(s.portfolios.length, 1);
  assert.equal(s.portfolios[0].name, "Portfolio");
  assert.deepEqual(s.portfolios[0].holdings, [{ ticker: "AAPL", amount: 3, price: 10 }]); // MSFT had no price
  assert.equal(s.active, "a");
});
