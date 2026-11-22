// [CODE] Tests for lib/reports.ts. Run: npm test.
import { test } from "node:test";
import assert from "node:assert/strict";
import { citedFacts, isMonth, monthName, type Fact } from "./reports.ts";

test("isMonth accepts only YYYY-MM", () => {
  assert.equal(isMonth("2026-11"), true);
  for (const bad of ["2026-13", "2026-1", "2026-11-01", "../x", "", "2026-00"]) assert.equal(isMonth(bad), false, bad);
});

test("monthName in both languages", () => {
  assert.equal(monthName("en", "2026-11"), "November 2026");
  assert.match(monthName("es", "2026-11"), /noviembre/);
});

test("citedFacts keeps known ids, once, in order of first use", () => {
  const facts = ["F1", "F2", "F3"].map((id) => ({ id, key: "k", en: "", es: "" })) as Fact[];
  const summary = { headline: "h", sentences: [{ text: "a", facts: ["F3", "F9"] }, { text: "b", facts: ["F1", "F3"] }] };
  assert.deepEqual(citedFacts(summary, facts), ["F3", "F1"]);
});
