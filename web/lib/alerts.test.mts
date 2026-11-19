// [CODE] Tests for lib/alerts.ts. Run: npm test.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_STATE, NO_FILTERS, groupByFrequency, parseState, priority, unreadCount, visibleAlerts, watchMatch, weekOf,
  type Alert, type UserState,
} from "./alerts.ts";

const now = new Date("2026-11-19T12:00:00Z");
const alert = (id: number, extra: Partial<Alert> = {}): Alert => ({
  id, kind: "tenk-filed", createdAt: "2026-11-19T10:00:00Z", eventDate: "2026-11-17", ticker: "DIS", company: "Disney",
  sector: "Communication", topic: null, form: "10-K", url: "https://sec.gov/x", novelty: 10, magnitude: 20, breadth: 0,
  facts: {}, ...extra,
});
const state = (patch: Partial<UserState> = {}): UserState => ({ ...DEFAULT_STATE, ...patch });

test("priority is the visible sum of its parts; watchlist and recency add points", () => {
  const a = alert(1);
  const plain = priority(a, DEFAULT_STATE.watch, now);
  assert.deepEqual(plain.parts, { novelty: 10, magnitude: 20, breadth: 0, relevance: 0, recency: 15 });
  assert.equal(plain.total, 45);
  assert.equal(plain.level, "notable");
  const followed = priority(a, { companies: ["DIS"], topics: [], sectors: ["Communication"] }, now);
  assert.equal(followed.parts.relevance, 30); // 25 + 10, capped at 30
  assert.equal(followed.level, "top");
  const old = priority(alert(2, { eventDate: "2026-01-01" }), DEFAULT_STATE.watch, now);
  assert.equal(old.parts.recency, 0);
  assert.equal(old.level, "fyi");
});

test("watchlist matches companies named inside sector and market alerts", () => {
  const m = alert(3, { kind: "market-trend", ticker: null, sector: null, topic: "tax", facts: { companies: ["A", "B"] } });
  assert.deepEqual(watchMatch(m, { companies: ["B"], topics: [], sectors: [] }), { company: "B", topic: false, sector: false });
  assert.equal(watchMatch(m, { companies: ["C"], topics: [], sectors: [] }), null);
});

test("inbox respects preferences, read and archived states", () => {
  const all = [alert(1), alert(2, { kind: "eightk-event", ticker: null, eventDate: "2026-11-18" }), alert(3, { eventDate: "2025-01-01" })];
  const s = state({ read: [1], archived: [2] });
  assert.deepEqual(visibleAlerts(all, s, NO_FILTERS, now).map((x) => x.alert.id), [1, 3]);
  assert.deepEqual(visibleAlerts(all, s, { ...NO_FILTERS, view: "archived" }, now).map((x) => x.alert.id), [2]);
  assert.deepEqual(visibleAlerts(all, s, { ...NO_FILTERS, unread: true }, now).map((x) => x.alert.id), [3]);
  const notableOnly = state({ prefs: { ...DEFAULT_STATE.prefs, minLevel: "notable" } });
  assert.deepEqual(visibleAlerts(all, notableOnly, NO_FILTERS, now).map((x) => x.alert.id), [2, 1]);
  const no8k = state({ prefs: { ...DEFAULT_STATE.prefs, kinds: ["tenk-filed"] } });
  assert.equal(unreadCount(all, no8k, now), 2);
});

test("only-watchlist inbox and filters by company, date and kind", () => {
  const all = [alert(1), alert(2, { ticker: "AAPL", sector: "Technology" })];
  const s = state({ watch: { companies: ["AAPL"], topics: [], sectors: [] }, prefs: { ...DEFAULT_STATE.prefs, onlyWatchlist: true } });
  assert.deepEqual(visibleAlerts(all, s, NO_FILTERS, now).map((x) => x.alert.id), [2]);
  assert.deepEqual(visibleAlerts(all, DEFAULT_STATE, { ...NO_FILTERS, ticker: "DIS" }, now).map((x) => x.alert.id), [1]);
  assert.deepEqual(visibleAlerts(all, DEFAULT_STATE, { ...NO_FILTERS, from: "2026-11-18" }, now), []);
  assert.deepEqual(visibleAlerts(all, DEFAULT_STATE, { ...NO_FILTERS, kind: "new-topic" }, now), []);
});

test("daily and weekly summaries group by filing day and week", () => {
  const items = ["2026-11-18", "2026-11-17", "2026-11-17", "2026-11-12"].map((d, i) => ({ alert: alert(i, { eventDate: d }) }));
  assert.deepEqual(groupByFrequency(items, "daily").map((g) => [g.key, g.items.length]), [["2026-11-18", 1], ["2026-11-17", 2], ["2026-11-12", 1]]);
  assert.deepEqual(groupByFrequency(items, "weekly").map((g) => [g.key, g.items.length]), [["2026-11-16", 3], ["2026-11-09", 1]]);
  assert.equal(weekOf("2026-11-22"), "2026-11-16"); // Sunday belongs to the week starting Monday
});

test("stored state is read defensively", () => {
  assert.deepEqual(parseState("not json"), DEFAULT_STATE);
  const s = parseState(JSON.stringify({ watch: { companies: ["AAPL", 5] }, prefs: { kinds: ["new-topic", "bogus"], minLevel: "x" }, read: [1, "2"] }));
  assert.deepEqual(s.watch.companies, ["AAPL"]);
  assert.deepEqual(s.prefs.kinds, ["new-topic"]);
  assert.equal(s.prefs.minLevel, "fyi");
  assert.deepEqual(s.read, [1]);
});
