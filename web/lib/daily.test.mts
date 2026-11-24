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
