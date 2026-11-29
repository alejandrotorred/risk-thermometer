// Run: node --test timer/src/schedule.test.ts  (Node 22.18+ runs TypeScript directly)
import { test } from "node:test";
import assert from "node:assert/strict";
import { dueWorkflows } from "./schedule.ts";

const utc = (s: string) => new Date(`${s}Z`);

test("daily jobs at their minute only", () => {
  assert.deepEqual(dueWorkflows(utc("2026-12-01T09:00")), ["events-daily.yml"]);
  assert.deepEqual(dueWorkflows(utc("2026-12-01T10:30")), ["tenk-nightly.yml"]);
  assert.deepEqual(dueWorkflows(utc("2026-12-01T09:10")), []);
});

test("backup only on Sunday", () => {
  assert.deepEqual(dueWorkflows(utc("2026-11-29T06:00")), ["backup-weekly.yml"]); // Sunday
  assert.deepEqual(dueWorkflows(utc("2026-11-30T06:00")), []); // Monday
});

test("hourly job follows EDGAR's opening hours", () => {
  assert.deepEqual(dueWorkflows(utc("2026-11-30T10:20")), ["events-live.yml"]); // Mon 10:20
  assert.deepEqual(dueWorkflows(utc("2026-11-30T23:20")), ["events-live.yml"]); // Mon 23:20
  assert.deepEqual(dueWorkflows(utc("2026-12-01T03:20")), ["events-live.yml"]); // Tue 03:20 (Mon evening NY)
  assert.deepEqual(dueWorkflows(utc("2026-11-30T03:20")), []); // Mon 03:20 = Sunday evening NY
  assert.deepEqual(dueWorkflows(utc("2026-12-05T03:20")), ["events-live.yml"]); // Sat 03:20 (Fri evening NY)
  assert.deepEqual(dueWorkflows(utc("2026-12-05T10:20")), []); // Saturday
  assert.deepEqual(dueWorkflows(utc("2026-11-30T05:20")), []); // night
  assert.deepEqual(dueWorkflows(utc("2026-11-30T10:40")), []); // wrong minute
});
