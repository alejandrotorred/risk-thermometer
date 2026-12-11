// Tests for lib/year.ts (run: npm test).
import { test } from "node:test";
import assert from "node:assert/strict";
import { comparableTickers, eventsByMonth, perDay, rarest, risersAndFallers, seriousItems, topicShifts } from "./year.ts";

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
