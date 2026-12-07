// Tests for lib/daily.ts (run: npm test).
import { test } from "node:test";
import assert from "node:assert/strict";
import { CYBER_ITEM, dayNumber, pickRiskOfDay, type DailyEvent } from "./daily.ts";

const topics = [
  { slug: "tariffs", mentions: 40, added: 12 },
  { slug: "cybersecurity", mentions: 58, added: 9 },
  { slug: "pandemic", mentions: 0, added: 0 }, // nobody mentions it: never picked
];
const themes = [
  { key: "agentic", before: 10, after: 38, cosBefore: 3, cosAfter: 14 },
  { key: "flat", before: 5, after: 5, cosBefore: 2, cosAfter: 2 }, // no change: never picked
];
const day = (iso: string) => new Date(`${iso}T12:00:00Z`);
const ev = (filed: string, items: string[]): DailyEvent => ({ company: "X", ticker: null, filed, items, url: "u" });

test("same day, same card; the next day, a different one", () => {
  const a = pickRiskOfDay(day("2026-11-24"), topics, themes, [], 58, 58);
  const b = pickRiskOfDay(day("2026-11-24"), topics, themes, [], 58, 58);
  const c = pickRiskOfDay(day("2026-11-25"), topics, themes, [], 58, 58);
  assert.deepEqual(a, b);
  assert.notDeepEqual(a, c);
});

test("every live risk gets a turn, empty ones never", () => {
  const seen = new Set<string>();
  const start = dayNumber(day("2026-11-24"));
  for (let i = 0; i < 6; i++) {
    const r = pickRiskOfDay(new Date((start + i) * 86_400_000), topics, themes, [], 58, 58)!;
    seen.add(r.kind === "topic" ? r.slug : r.kind === "theme" ? r.key : "cyber");
  }
  assert.deepEqual([...seen].toSorted(), ["agentic", "cybersecurity", "tariffs"]);
});

test("a cyber incident on the newest day wins", () => {
  const events = [ev("2026-11-23", [CYBER_ITEM]), ev("2026-11-23", ["2.02"]), ev("2026-11-20", [CYBER_ITEM])];
  const r = pickRiskOfDay(day("2026-11-24"), topics, themes, events, 58, 58);
  assert.equal(r?.kind, "cyber");
  assert.equal(r?.kind === "cyber" && r.events.length, 1);
});

test("an older cyber incident does not", () => {
  const events = [ev("2026-11-23", ["2.02"]), ev("2026-11-20", [CYBER_ITEM])];
  assert.notEqual(pickRiskOfDay(day("2026-11-24"), topics, themes, events, 58, 58)?.kind, "cyber");
});

test("no data, no card", () => {
  assert.equal(pickRiskOfDay(day("2026-11-24"), [], [], [], 58, 58), null);
});

test("mentionsYoY: only companies with both years labelled count", async () => {
  const { mentionsYoY } = await import("./daily.ts");
  const f = (id: number, ticker: string, year: number, labelled = 10) => ({ id, ticker, form: "10-K", year, labelled });
  const filings = [f(1, "A", 2026), f(2, "A", 2025), f(3, "B", 2026), f(4, "B", 2025), f(5, "C", 2026), f(6, "C", 2025, 0)];
  const rows = [
    { filing: 1, topic: "ai", paragraphs: 2 },
    { filing: 3, topic: "ai", paragraphs: 1 },
    { filing: 4, topic: "ai", paragraphs: 1 },
    { filing: 5, topic: "ai", paragraphs: 3 }, // C's old report is unlabelled: C is left out
  ];
  assert.deepEqual(mentionsYoY(filings, rows, "ai"), { n: 2, prev: 1, total: 2 });
});

test("yoyCoversSite: the year-over-year line needs 90% of the companies", async () => {
  const { yoyCoversSite } = await import("./daily.ts");
  assert.equal(yoyCoversSite({ n: 14, prev: 12, total: 14 }, 58), false); // the 2026-12-07 bug
  assert.equal(yoyCoversSite({ n: 40, prev: 35, total: 53 }, 58), true); // 53/58 = 91%
  assert.equal(yoyCoversSite({ n: 40, prev: 35, total: 52 }, 58), false); // 52/58 = 90% minus
  assert.equal(yoyCoversSite(undefined, 58), false);
  assert.equal(yoyCoversSite({ n: 0, prev: 0, total: 0 }, 0), false);
});
