// Tests for lib/timeline.ts (run: npm test).
import { test } from "node:test";
import assert from "node:assert/strict";
import { lanesOf, xOf, yearTicks } from "./timeline.ts";

test("forms and 8-K items go to the right lanes", () => {
  assert.deepEqual(lanesOf({ form: "10-K", items: [] }), ["annual"]);
  assert.deepEqual(lanesOf({ form: "10-Q", items: [] }), ["quarterly"]);
  assert.deepEqual(lanesOf({ form: "8-K", items: ["2.02", "9.01"] }), ["results"]);
  assert.deepEqual(lanesOf({ form: "8-K", items: ["5.02", "1.05"] }), ["risk", "leaders"]);
  assert.deepEqual(lanesOf({ form: "8-K", items: ["1.01", "2.03", "9.01"] }), ["deals"]);
  assert.deepEqual(lanesOf({ form: "8-K", items: ["9.01"] }), ["other"]);
  assert.deepEqual(lanesOf({ form: "8-K", items: ["8.01", "7.01"] }), ["other"]);
});

test("time axis: ends, middle and clamping", () => {
  assert.equal(xOf("2024-01-01", "2024-01-01", "2026-01-01"), 0);
  assert.equal(xOf("2026-01-01", "2024-01-01", "2026-01-01"), 1);
  assert.ok(Math.abs(xOf("2025-01-01", "2024-01-01", "2026-01-01") - 366 / 731) < 1e-9);
  assert.equal(xOf("2020-05-05", "2024-01-01", "2026-01-01"), 0);
  assert.deepEqual(yearTicks("2023-01-01", "2025-06-01").map((t) => t.year), [2024, 2025]);
});
