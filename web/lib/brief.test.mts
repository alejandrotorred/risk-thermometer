// Tests for lib/brief.ts (run: npm test).
import { test } from "node:test";
import assert from "node:assert/strict";
import { daysBefore, EVENT_LABEL, eventItems, latestEvent, newTextTopics } from "./brief.ts";

const TODAY = "2026-11-30";

test("daysBefore counts calendar days in UTC", () => {
  assert.equal(daysBefore(TODAY, 1), "2026-11-29");
  assert.equal(daysBefore("2026-03-01", 1), "2026-02-28");
});

test("an AI-read risk 8-K wins over a newer routine one", () => {
  const filings = [
    { form: "8-K", filed: "2026-11-20", items: ["5.02"] },
    { form: "10-Q", filed: "2026-11-01", items: [] },
    { form: "8-K", filed: "2026-06-01", items: ["1.05", "9.01"], reading: {} },
  ];
  assert.equal(latestEvent(filings, TODAY)?.filed, "2026-06-01");
});

test("without a reading: the newest notable 8-K, only if recent", () => {
  const recent = [
    { form: "8-K", filed: "2026-11-10", items: ["2.02", "9.01"] }, // results: not shown
    { form: "8-K", filed: "2026-10-01", items: ["1.01"] },
  ];
  assert.equal(latestEvent(recent, TODAY)?.filed, "2026-10-01");
  assert.equal(latestEvent([{ form: "8-K", filed: "2026-11-20", items: ["5.02"] }], TODAY), null); // routine
  const old = [{ form: "8-K", filed: "2026-05-01", items: ["1.01"] }];
  assert.equal(latestEvent(old, TODAY), null);
  const oldReading = [{ form: "8-K", filed: "2025-10-01", items: ["1.05"], reading: {} }];
  assert.equal(latestEvent(oldReading, TODAY), null);
});

test("eventItems keeps risk items first and drops exhibits and results", () => {
  assert.deepEqual(eventItems(["1.01", "9.01", "2.05", "5.02"]), ["2.05", "1.01"]);
  assert.deepEqual(eventItems(["2.02", "9.01"]), []);
});

test("newTextTopics: top 2 topics of new and rewritten text, at least 2 paragraphs each", () => {
  const paras = [
    { topics: ["laws", "ai"], status: "new" },
    { topics: ["laws"], status: "changed" },
    { topics: ["ai"], status: "new" },
    { topics: ["laws"], status: "new" },
    { topics: ["cyber"], status: "new" }, // only one paragraph
    { topics: ["cyber", "cyber-2"], status: "unchanged" }, // not new text
  ];
  assert.deepEqual(newTextTopics(paras), ["laws", "ai"]);
  assert.deepEqual(newTextTopics([{ topics: ["a"], status: "new" }]), []);
  // a tie follows the page's topic order
  const tie = [
    { topics: ["b", "a"], status: "new" },
    { topics: ["a", "b"], status: "changed" },
  ];
  assert.deepEqual(newTextTopics(tie, ["b", "a"]), ["b", "a"]);
});

test("the label says 'big event': a newer routine filing is not the event", () => {
  const filings = [
    { form: "8-K", filed: "2026-11-23", items: ["2.02", "9.01"] }, // results: on the timeline, not the event
    { form: "8-K", filed: "2026-08-17", items: ["1.01"] },
  ];
  const event = latestEvent(filings, TODAY);
  assert.equal(event?.filed, "2026-08-17");
  assert.equal(EVENT_LABEL.en("Aug 17, 2026"), "Latest big event · Aug 17, 2026");
  assert.equal(EVENT_LABEL.es("17 ago 2026"), "Último hecho importante · 17 ago 2026");
});
