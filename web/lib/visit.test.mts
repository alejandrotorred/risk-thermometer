// Tests for lib/visit.ts (run: npm test).
import { test } from "node:test";
import assert from "node:assert/strict";
import { nextVisit, parseVisit, whatsNew } from "./visit.ts";

const t0 = new Date("2026-11-24T09:00:00Z");
const later = (min: number) => new Date(t0.getTime() + min * 60_000);

test("first visit: nothing to compare yet", () => {
  const v = nextVisit(null, ["a", "b"], t0);
  assert.equal(v.prevAt, null);
  assert.equal(whatsNew(v, [{ key: "a", ticker: null }], [], []), null);
});

test("a later visit counts only what was not shown before", () => {
  const v1 = nextVisit(null, ["a", "b", "r:AAPL-2026"], t0);
  const v2 = nextVisit(v1, ["a", "b", "c", "d", "r:AAPL-2026", "r:MSFT-2026"], later(600));
  assert.equal(v2.prevAt, t0.toISOString());
  const n = whatsNew(
    v2,
    [{ key: "a", ticker: null }, { key: "b", ticker: null }, { key: "c", ticker: "MSFT" }, { key: "d", ticker: null }],
    [{ key: "r:AAPL-2026", ticker: "AAPL" }, { key: "r:MSFT-2026", ticker: "MSFT" }],
    ["MSFT"],
  );
  assert.deepEqual(n, { events: 2, reports: 1, followed: 2, since: t0.toISOString() });
});

test("a reload within 30 minutes keeps the same previous visit", () => {
  const v1 = nextVisit(null, ["a"], t0);
  const v2 = nextVisit(v1, ["a", "b"], later(600));
  const v3 = nextVisit(v2, ["a", "b", "c"], later(610));
  assert.equal(v3.prevAt, v2.prevAt);
  assert.deepEqual(v3.seen, ["a"]);
  assert.deepEqual(v3.current, ["a", "b", "c"]);
});

test("broken storage is ignored", () => {
  assert.equal(parseVisit("{oops"), null);
  assert.equal(parseVisit(JSON.stringify({ last: "not a date" })), null);
  assert.deepEqual(parseVisit(JSON.stringify({ last: t0.toISOString(), seen: ["a", 3] }))?.seen, ["a"]);
});
