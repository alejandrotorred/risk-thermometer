// [CODE] Tests for lib/trends.ts. Run: npm test (Node's built-in test runner, no install).
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  companyTimeline, defaultFilters, emergingHighlights, filterFilings, pairsOf, sectorBreakdown,
  topicChanges, yearSeries, type TrendData, type TrendFiling, type TrendRow,
} from "./trends.ts";

const filing = (id: number, ticker: string, year: number, sector = "Tech", labelled = 100, body = 100): TrendFiling => ({
  id, ticker, name: ticker, sector, form: "10-K", year, filed: `${year}-02-01`, url: `https://sec.gov/${id}`, body, labelled,
});
const row = (f: number, topic: string, paragraphs: number, extra: Partial<TrendRow> = {}): TrendRow => ({
  filing: f, topic, paragraphs, added: 0, changed: 0, removed: 0, strong: 0, ...extra,
});

// A: 2024 -> 2025, B: 2025 -> 2026, C: one filing only, D: previous report barely labelled.
const data: TrendData = {
  topics: [{ slug: "ai", name: "AI" }, { slug: "tariffs", name: "Tariffs" }, { slug: "old", name: "Old" }],
  filings: [
    filing(1, "A", 2024), filing(2, "A", 2025),
    filing(3, "B", 2025, "Energy"), filing(4, "B", 2026, "Energy"),
    filing(5, "C", 2026),
    filing(6, "D", 2025, "Tech", 10), filing(7, "D", 2026),
  ],
  rows: [
    row(1, "tariffs", 10, { strong: 1 }), row(2, "tariffs", 10, { strong: 5 }), row(2, "ai", 4, { added: 4 }),
    row(3, "tariffs", 10, { strong: 2 }), row(4, "tariffs", 10, { strong: 6 }), row(4, "ai", 6, { added: 5 }),
    row(1, "old", 5, { removed: 5 }), row(3, "old", 5, { removed: 2 }), row(4, "old", 1),
    row(5, "ai", 9),
  ],
};

test("pairs keep only companies with two usable filings, and say why the rest are out", () => {
  const { pairs, excluded } = pairsOf(filterFilings(data, defaultFilters(data)));
  assert.deepEqual(pairs.map((p) => [p.ticker, p.before.year, p.after.year]), [["A", 2024, 2025], ["B", 2025, 2026]]);
  assert.deepEqual(excluded.map((e) => [e.ticker, e.reason]), [["C", "one-filing"], ["D", "coverage"]]);
});

test("filters by year range and sector", () => {
  const f = { ...defaultFilters(data), from: 2025, to: 2026, sector: "Tech" };
  assert.deepEqual(filterFilings(data, f).map((x) => x.id), [2, 5, 6, 7]);
});

test("topic changes are normalised and classified", () => {
  const { pairs } = pairsOf(data.filings);
  const by = Object.fromEntries(topicChanges(data, pairs).map((c) => [c.slug, c]));

  // AI: absent before, in both companies after -> new topic + more attention = emerging.
  assert.deepEqual(by.ai.cosBefore, []);
  assert.deepEqual(by.ai.newCos, ["A", "B"]);
  assert.equal(by.ai.shareAfter, 5); // 10 of 200 labelled paragraphs
  assert.deepEqual(by.ai.signals, ["frequency", "new-topic"]);
  assert.equal(by.ai.status, "emerging");

  // Tariffs: same share, but strong language 15% -> 55%.
  assert.equal(by.tariffs.shareBefore, by.tariffs.shareAfter);
  assert.deepEqual(by.tariffs.signals, ["severity"]);
  assert.deepEqual(by.tariffs.persistentCos, ["A", "B"]);

  // Old: dropped by A, shrank at B -> declining; removed paragraphs come from the previous reports.
  assert.deepEqual(by.old.droppedCos, ["A"]);
  assert.equal(by.old.removed, 7);
  assert.equal(by.old.status, "declining");

  assert.deepEqual(emergingHighlights(Object.values(by)).map((c) => c.slug), ["ai", "tariffs"]);
});

test("year series never invents a year: gaps are null, samples are counted", () => {
  const withGap: TrendData = { ...data, filings: [...data.filings, filing(8, "E", 2022)] };
  const pts = yearSeries(withGap, withGap.filings, "ai");
  assert.deepEqual(pts.map((p) => p.year), [2022, 2023, 2024, 2025, 2026]);
  assert.equal(pts[1].filings, 0);
  assert.equal(pts[1].mentioning, null); // 2023: no filing at all
  assert.equal(pts[1].share, null);
  const y2026 = pts[4]; // B (has a 2025 report) + C (first report) + D (has a 2025 report)
  assert.equal(y2026.filings, 3);
  assert.equal(y2026.added, 5);
  assert.equal(y2026.recurring, 1);
  assert.equal(y2026.firstSeen, 9); // C: no earlier report, so new vs recurring is unknown
  assert.equal(yearSeries(data, data.filings, "")[0].share, null); // "all topics" has no share
});

test("sector breakdown and company timeline", () => {
  const { pairs } = pairsOf(data.filings);
  assert.deepEqual(sectorBreakdown(data, pairs, "ai"), [
    { sector: "Energy", companies: 1, before: 0, after: 1 },
    { sector: "Tech", companies: 1, before: 0, after: 1 },
  ]);
  const tl = companyTimeline(data, "D");
  assert.deepEqual(tl.map((x) => [x.filing.year, x.usable]), [[2025, false], [2026, true]]);
});
