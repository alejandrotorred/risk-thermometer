// Tests for lib/market-risk.ts (run: npm test). Uses the real lib/market-risk.json.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { biggestMove, checkSummary, pctChange, totalAverages, type Bank } from "./market-risk.ts";

const banks = JSON.parse(readFileSync(new URL("./market-risk.json", import.meta.url), "utf8")).banks as Bank[];
const byTicker = (t: string) => banks.find((b) => b.ticker === t) as Bank;

test("pctChange rounds and handles missing values", () => {
  assert.equal(pctChange(40, 47), 18);
  assert.equal(pctChange(47, 40), -15);
  assert.equal(pctChange(null, 40), null);
  assert.equal(pctChange(0, 40), null);
});

test("every bank has a total average for both years", () => {
  for (const b of banks) {
    const { prev, now } = totalAverages(b);
    assert.notEqual(prev, null, `${b.ticker} 2024`);
    assert.notEqual(now, null, `${b.ticker} 2025`);
  }
});

test("JPM total average VaR is 40 (2025) and 47 (2024), from the table", () => {
  assert.deepEqual(totalAverages(byTicker("JPM")), { prev: 47, now: 40 });
});

test("every table check that ran passed (no table is shown wrong)", () => {
  for (const b of banks) {
    const s = checkSummary(b);
    assert.equal(s.passed, s.total, `${b.ticker}`);
    assert.deepEqual(b.failed_tables, [], `${b.ticker} failed tables`);
  }
});

test("biggest move is a real risk type with a delta", () => {
  const m = biggestMove(byTicker("GS"));
  assert.ok(m);
  assert.equal(m.delta, m.now - m.prev);
});
