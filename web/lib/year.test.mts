// Tests for lib/year.ts (run: npm test).
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  aiSpotlight, comparableTickers, eventsByMonth, newsYear, perDay, rarest, risersAndFallers, seriousItems, tenkCalendar, topicShifts, warnedHappened, warnedPairs,
} from "./year.ts";

const STATS = [
  { ticker: "A", rank: 1, body: 100, labelled: 100 },
  { ticker: "A", rank: 2, body: 100, labelled: 95 },
  { ticker: "B", rank: 1, body: 100, labelled: 100 },
  { ticker: "B", rank: 2, body: 100, labelled: 40 }, // old 10-K not labelled: left out
  { ticker: "C", rank: 1, body: 50, labelled: 50 },
  { ticker: "C", rank: 2, body: 50, labelled: 50 },
];

test("only companies with both 10-Ks labelled are compared", () => {
  assert.deepEqual(comparableTickers(STATS), ["A", "C"]);
});

test("topic shifts count paragraphs and companies writing more or fewer", () => {
  const rows = [
    { ticker: "A", rank: 2, topic: "ai", paragraphs: 1 },
    { ticker: "A", rank: 1, topic: "ai", paragraphs: 4 },
    { ticker: "C", rank: 1, topic: "ai", paragraphs: 2 }, // new topic for C: 0 -> 2
    { ticker: "B", rank: 1, topic: "ai", paragraphs: 9 }, // not comparable: ignored
    { ticker: "A", rank: 2, topic: "tax", paragraphs: 3 },
    { ticker: "A", rank: 1, topic: "tax", paragraphs: 1 },
    { ticker: "C", rank: 1, topic: "other", paragraphs: 5 }, // internal topic: ignored
  ];
  const { companies, topics } = topicShifts(STATS, rows);
  assert.equal(companies, 2);
  assert.deepEqual(topics, [
    { slug: "ai", before: 1, after: 6, more: 2, fewer: 0 },
    { slug: "tax", before: 3, after: 1, more: 0, fewer: 1 },
  ]);
  const { up, down } = risersAndFallers(topics);
  assert.deepEqual(up.map((t) => t.slug), ["ai"]);
  assert.deepEqual(down.map((t) => t.slug), ["tax"]);
});

test("a flat topic is neither rising nor falling", () => {
  const { up, down } = risersAndFallers([{ slug: "x", before: 5, after: 5, more: 1, fewer: 1 }]);
  assert.equal(up.length + down.length, 0);
});

test("8-Ks by month split serious from routine and keep 12 slots", () => {
  const events = [
    { filed_at: "2026-01-05", items: ["1.05"] },
    { filed_at: "2026-01-06", items: ["3.01"] },
    { filed_at: "2026-01-07", items: ["3.01", "2.06"] }, // one serious item = serious
    { filed_at: "2025-12-31", items: ["1.05"] }, // other year: ignored
  ];
  const months = eventsByMonth(2026, events, ["2026-01-05", "2026-01-06", "2026-01-07", "2026-01-08"]);
  assert.equal(months.length, 12);
  assert.deepEqual(months[0], { month: "2026-01", days: 4, serious: 2, routine: 1 });
  assert.equal(perDay(months[0]), 0.5);
  assert.equal(perDay(months[5]), 0);
  assert.deepEqual(seriousItems(events), [{ item: "1.05", n: 2 }, { item: "2.06", n: 1 }]);
});

test("the rarest sentence is new, readable and from a rising topic when one exists", () => {
  const long = "x".repeat(300);
  const cands = [
    { id: 1, ticker: "A", text: long, status: "new", topics: ["tax"], maxSim: 0.2 },
    { id: 2, ticker: "B", text: long, status: "new", topics: ["ai"], maxSim: 0.4 },
    { id: 3, ticker: "C", text: long, status: "unchanged", topics: ["ai"], maxSim: 0.1 },
    { id: 4, ticker: "D", text: "short", status: "new", topics: ["ai"], maxSim: 0.1 },
  ];
  assert.equal(rarest(cands, ["ai"])?.id, 2);
  assert.equal(rarest(cands, [])?.id, 1);
  assert.equal(rarest([], ["ai"]), null);
});

const COS = [
  { ticker: "A", name: "Alpha", sector: "Technology" },
  { ticker: "B", name: "Beta", sector: "Energy" },
  { ticker: "C", name: "Gamma", sector: "Energy" },
];
const AI_ROWS = [
  { ticker: "A", rank: 2, topic: "artificial-intelligence", paragraphs: 5 },
  { ticker: "A", rank: 1, topic: "artificial-intelligence", paragraphs: 17 },
  { ticker: "C", rank: 1, topic: "artificial-intelligence", paragraphs: 1 },
  { ticker: "B", rank: 1, topic: "artificial-intelligence", paragraphs: 3 }, // B not comparable, but mentions AI now
  { ticker: "C", rank: 2, topic: "cybersecurity", paragraphs: 6 },
  { ticker: "C", rank: 1, topic: "cybersecurity", paragraphs: 12 },
];

test("AI spotlight: totals at comparable companies, tech vs the rest", () => {
  const s = aiSpotlight(STATS, AI_ROWS, COS);
  assert.deepEqual([s.before, s.after, s.more, s.fewer, s.comparable, s.mentionNow, s.total], [5, 18, 2, 0, 2, 3, 3]);
  assert.deepEqual(s.tech.map((c) => c.ticker), ["A"]);
  assert.deepEqual(s.rest.map((c) => [c.ticker, c.before, c.after]), [["C", 0, 1]]);
});

const FILED = [
  { ticker: "A", form: "10-K", filed_at: "2025-12-03", items: [], url: "u0" },
  { ticker: "C", form: "10-K", filed_at: "2026-02-20", items: [], url: "u1" },
  { ticker: "C", form: "8-K", filed_at: "2026-07-31", items: ["1.05", "9.01"], url: "u2" },
  { ticker: "C", form: "8-K", filed_at: "2026-08-02", items: ["2.02"], url: "u3" },
  { ticker: "A", form: "8-K", filed_at: "2026-03-01", items: ["1.02"], url: "u4" },
];

test("10-K calendar puts each company's newest 10-K in its month, Dec of last year first", () => {
  const cal = tenkCalendar(FILED, 2026);
  assert.equal(cal.length, 13);
  assert.deepEqual(cal[0], { month: "2025-12", tickers: ["A"] });
  assert.deepEqual(cal[2].tickers, ["C"]);
});

test("warned vs happened counts 8-Ks per month and keeps only serious ones", () => {
  const w = warnedHappened(FILED, 2026, COS);
  assert.equal(w.total8k, 3);
  assert.equal(w.routine, 1);
  assert.deepEqual(w.serious.map((e) => e.ticker), ["C"]);
  assert.equal(w.months[6].eightK, 1);
  const pairs = warnedPairs(w.serious, FILED, STATS, AI_ROWS);
  assert.deepEqual(pairs.map((p) => [p.event.ticker, p.topic, p.paragraphs, p.total, p.tenkFiled]), [["C", "cybersecurity", 12, 50, "2026-02-20"]]);
  // the 10-K came after the event: use the one before it (here not in the list, so no pair)
  const late = [...FILED.filter((f) => f.form !== "10-K"), { ticker: "C", form: "10-K", filed_at: "2026-09-01", items: [], url: "u5" }];
  assert.deepEqual(warnedPairs(w.serious, late, STATS, AI_ROWS), []);
});

test("news year: average vs last year, loudest month of the whole series", () => {
  const months = ["2025-01", "2025-02", "2026-01", "2026-02"];
  assert.deepEqual(newsYear([1, 1, 1.5, 2.5], months, 2026), { pct: 100, peak: 3 });
  assert.deepEqual(newsYear([4, 2, 1.5, 1.5], months, 2026), { pct: -50, peak: 0 }); // peaked last year
  assert.deepEqual(newsYear([2, null, 1, null], months, 2026), { pct: -50, peak: 0 }); // missing months skipped
  assert.equal(newsYear([null, null, 1, 1], months, 2026), null); // nothing to compare with
});
