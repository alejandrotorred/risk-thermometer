// [CODE] "Since your last visit" (docs/research-live-and-for-everyone.md, idea 4): what is new
// in our data since this browser last opened the homepage. Pure functions, tested in
// lib/visit.test.mts. The memory lives ONLY in this browser (localStorage, see VisitBanner).
//
// We remember WHICH events and reports were on the page, not dates: an 8-K added by the hourly
// job this afternoon has the same date as one seen this morning, so a date alone would hide it.

export type Visit = {
  last: string; // ISO time of the latest page view
  prevAt: string | null; // ISO time of the visit before this one (null = first visit)
  seen: string[]; // event accession numbers + report keys shown at the PREVIOUS visit
  current: string[]; // ...shown now (becomes `seen` at the next visit)
};

/** A new visit starts after 30 minutes away; reloads inside that time keep the same "previous". */
export const SESSION_MS = 30 * 60_000;
const MAX_KEYS = 600;

export function parseVisit(raw: string | null): Visit | null {
  if (!raw) return null;
  try {
    const x = JSON.parse(raw);
    const list = (v: unknown) => (Array.isArray(v) ? v.filter((s): s is string => typeof s === "string").slice(0, MAX_KEYS) : []);
    if (typeof x?.last !== "string" || Number.isNaN(Date.parse(x.last))) return null;
    return {
      last: x.last,
      prevAt: typeof x.prevAt === "string" && !Number.isNaN(Date.parse(x.prevAt)) ? x.prevAt : null,
      seen: list(x.seen),
      current: list(x.current),
    };
  } catch {
    return null;
  }
}

/** The state after this page view. `keys` = what the page shows now. */
export function nextVisit(old: Visit | null, keys: string[], now: Date): Visit {
  const k = keys.slice(0, MAX_KEYS);
  if (!old) return { last: now.toISOString(), prevAt: null, seen: [], current: k };
  if (now.getTime() - Date.parse(old.last) < SESSION_MS) {
    // Same visit (a reload): keep comparing with the visit before, but remember what is shown now.
    return { ...old, last: now.toISOString(), current: [...new Set([...old.current, ...k])].slice(0, MAX_KEYS) };
  }
  return { last: now.toISOString(), prevAt: old.last, seen: old.current, current: k };
}

export type Item = { key: string; ticker: string | null };

/** What is new compared with the previous visit, and how much of it concerns followed companies. */
export function whatsNew(v: Visit, events: Item[], reports: Item[], followed: string[]) {
  if (!v.prevAt) return null;
  const seen = new Set(v.seen);
  const f = new Set(followed);
  const newEvents = events.filter((e) => !seen.has(e.key));
  const newReports = reports.filter((r) => !seen.has(r.key));
  const followedN = [...newEvents, ...newReports].filter((x) => x.ticker && f.has(x.ticker)).length;
  return { events: newEvents.length, reports: newReports.length, followed: followedN, since: v.prevAt };
}
