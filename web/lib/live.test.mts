// Tests for lib/live.ts (run: npm test).
import { test } from "node:test";
import assert from "node:assert/strict";
import { ago, freshness, secOpen } from "./live.ts";

// 2026-11-24 is a Tuesday. New York is UTC-5 in November.
test("secOpen follows New York time and weekdays", () => {
  assert.equal(secOpen(new Date("2026-11-24T15:00:00Z")), true); // Tue 10:00 NY
  assert.equal(secOpen(new Date("2026-11-24T10:59:00Z")), false); // Tue 05:59 NY
  assert.equal(secOpen(new Date("2026-11-25T02:59:00Z")), true); // Tue 21:59 NY
  assert.equal(secOpen(new Date("2026-11-25T03:00:00Z")), false); // Tue 22:00 NY
  assert.equal(secOpen(new Date("2026-11-28T15:00:00Z")), false); // Saturday
});

test("freshness: hourly job is late after 2.5 h while open, closed at night", () => {
  const now = new Date("2026-11-24T15:00:00Z"); // open
  assert.equal(freshness({ job: "8k-live", lastOk: "2026-11-24T14:20:00Z" }, now), "ok");
  assert.equal(freshness({ job: "8k-live", lastOk: "2026-11-24T12:00:00Z" }, now), "late");
  const night = new Date("2026-11-25T08:00:00Z"); // 03:00 NY
  assert.equal(freshness({ job: "8k-live", lastOk: "2026-11-25T02:20:00Z" }, night), "closed");
  assert.equal(freshness({ job: "8k-live", lastOk: "2026-11-20T02:20:00Z" }, night), "late");
});

test("freshness: daily jobs are late after 30 h", () => {
  const now = new Date("2026-11-24T15:00:00Z");
  assert.equal(freshness({ job: "8k-daily", lastOk: "2026-11-24T09:40:00Z" }, now), "ok");
  assert.equal(freshness({ job: "10k-nightly", lastOk: "2026-11-23T05:00:00Z" }, now), "late");
});

test("ago picks a readable unit", () => {
  const now = new Date("2026-11-24T15:00:00Z");
  assert.deepEqual(ago("2026-11-24T14:59:40Z", now), { n: 0, unit: "now" });
  assert.deepEqual(ago("2026-11-24T14:46:00Z", now), { n: 14, unit: "min" });
  assert.deepEqual(ago("2026-11-24T12:00:00Z", now), { n: 3, unit: "h" });
  assert.deepEqual(ago("2026-11-20T15:00:00Z", now), { n: 4, unit: "d" });
});
