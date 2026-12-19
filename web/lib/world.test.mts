// Tests for lib/world.ts (run: npm test).
import { test } from "node:test";
import assert from "node:assert/strict";
import { agreement, change, corner, prediction, seriesChange, sharesChange, yearAvg } from "./world.ts";

const MONTHS = ["2024-01", "2024-02", "2025-01", "2025-02"];

test("yearAvg skips missing months", () => {
  assert.equal(yearAvg([1, 3, 4, null], MONTHS, 2024), 2);
  assert.equal(yearAvg([1, 3, 4, null], MONTHS, 2025), 4);
  assert.equal(yearAvg([1, 3, null, null], MONTHS, 2025), 0);
});

test("change and seriesChange in whole %", () => {
  assert.equal(change(2, 3), 50);
  assert.equal(change(0, 3), null);
  assert.equal(seriesChange([1, 3, 4, 4], MONTHS, 2025), 100);
  assert.equal(seriesChange([1, 3, null, null], MONTHS, 2025), null);
  assert.equal(sharesChange({ 2024: 0.01, 2025: 0.047 }, 2025), 370);
  assert.equal(sharesChange({ 2024: 0.01 }, 2025), null);
});

test("agreement: all, most, split, too few", () => {
  assert.equal(agreement([10, 20, 5]), "all");
  assert.equal(agreement([-1, -2]), "all");
  assert.equal(agreement([10, 20, -5]), "most");
  assert.equal(agreement([10, -5, null, 3, 4]), "most");
  assert.equal(agreement([10, -5]), "split");
  assert.equal(agreement([10, null]), null);
});

test("corner of the chart", () => {
  assert.equal(corner(20, 5), "both");
  assert.equal(corner(20, 0), "newsAhead");
  assert.equal(corner(-3, 5), "companiesAhead");
  assert.equal(corner(0, -1), "quiet");
});

test("prediction: top risers and fallers, never both", () => {
  const rows = [{ s: "a", news26: 200 }, { s: "b", news26: 5 }, { s: "c", news26: -10 }, { s: "d", news26: -50 }, { s: "e", news26: 0 }];
  const p = prediction(rows, 2);
  assert.deepEqual(p.up.map((r) => r.s), ["a", "b"]);
  assert.deepEqual(p.down.map((r) => r.s), ["d", "c"]);
});
