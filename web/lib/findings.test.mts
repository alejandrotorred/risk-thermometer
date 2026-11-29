// Tests for lib/findings.ts (run: npm test).
import { test } from "node:test";
import assert from "node:assert/strict";
import { buildFindings, daysBefore, type FindingEvent, type FindingFiling, type FindingTheme } from "./findings.ts";

const ev = (company: string, filed: string, items: string[]): FindingEvent => ({ company, ticker: null, filed, items, url: `u/${company}` });
const filing = (ticker: string, filed: string, newParas: number, changedParas: number, hasPrevious = true): FindingFiling => ({
  ticker, name: ticker, form: "10-K", year: 2026, filed, newParas, changedParas, hasPrevious,
});
const theme = (key: string, cosBefore: string[], cosAfter: string[]): FindingTheme => ({
  key, before: cosBefore.length * 2, after: cosAfter.length * 2, cosBefore, cosAfter,
  newCos: cosAfter.filter((t) => !cosBefore.includes(t)),
});
const empty = { events: [], lastChecked: null, filings: [], rising: [], fading: [] };

test("daysBefore counts back in UTC days", () => {
  assert.equal(daysBefore("2026-11-28", 6), "2026-11-22");
  assert.equal(daysBefore("2026-03-01", 1), "2026-02-28");
});

test("8-K kinds need 2+ companies in the last 7 checked days; one company counts once", () => {
  const out = buildFindings({
    ...empty,
    lastChecked: "2026-11-28",
    events: [
      ev("A", "2026-11-28", ["4.02"]),
      ev("A", "2026-11-27", ["4.02"]), // same company again: still 1
      ev("B", "2026-11-25", ["2.05"]),
      ev("C", "2026-11-24", ["2.05", "4.02"]),
      ev("D", "2026-11-20", ["2.05"]), // older than the window
    ],
  });
  assert.deepEqual(
    out.map((f) => f.kind === "events" && [f.item, f.companies, f.date, f.from]),
    [["4.02", 2, "2026-11-28", "2026-11-22"], ["2.05", 2, "2026-11-25", "2026-11-22"]],
  );
});

test("each cyberattack is its own finding, listed first on its day", () => {
  const out = buildFindings({
    ...empty,
    lastChecked: "2026-11-28",
    events: [ev("A", "2026-11-28", ["1.05"]), ev("B", "2026-11-28", ["2.05"]), ev("C", "2026-11-28", ["2.05"])],
    filings: [filing("X", "2026-11-28", 3, 1)],
  });
  assert.deepEqual(out.map((f) => f.kind), ["cyber", "events", "filing"]);
});

test("filings: only ones that changed something and have a previous report", () => {
  const out = buildFindings({
    ...empty,
    filings: [filing("NEW", "2026-11-26", 9, 0, false), filing("SAME", "2026-11-25", 0, 0), filing("OK", "2026-11-24", 2, 5)],
  });
  assert.deepEqual(out.map((f) => f.kind === "filing" && f.ticker), ["OK"]);
});

test("rising needs more companies than last year; fading counts who stopped", () => {
  const out = buildFindings({
    ...empty,
    rising: [theme("agentic", ["a"], ["a", "b", "c"]), theme("flat", ["a", "b"], ["a", "b"])],
    fading: [theme("covid", ["a", "b", "c"], ["a"])],
  });
  assert.deepEqual(out, [
    { kind: "rising", key: "agentic", cosBefore: 1, cosAfter: 3, newCos: 2 },
    { kind: "fading", key: "covid", before: 6, after: 2, stopped: 2 },
  ]);
});
