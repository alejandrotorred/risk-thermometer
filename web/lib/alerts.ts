// [CODE] Smart Risk Alerts (decision 006): the maths of the notification center, no drawing.
// Alerts are made by pipeline/alerts.py from real filings and are the same for everyone.
// What each visitor follows, has read or archived lives in THEIR browser (lib/alert-store.ts):
// the site has no accounts. Tested in lib/alerts.test.mts.
//
// Priority is a sum of points the visitor can see, never an AI score:
//   novelty + magnitude + breadth   fixed rules in pipeline/alerts.py (stored with the alert)
//   relevance                       your watchlist (here)
//   recency                         days since the filing (here)
// It says how much changed and how relevant it is to YOU, not how risky a company is.

export const KINDS = ["new-topic", "topic-rewrite", "sector-spread", "tenk-filed", "eightk-event", "market-trend"] as const;
export type Kind = (typeof KINDS)[number];

export type Alert = {
  id: number;
  kind: Kind;
  createdAt: string; // when the pipeline made it (ISO time)
  eventDate: string; // the filing date at the SEC, "2026-11-17"
  ticker: string | null;
  company: string | null;
  sector: string | null;
  topic: string | null;
  form: "10-K" | "8-K" | null;
  url: string | null;
  novelty: number;
  magnitude: number;
  breadth: number;
  facts: Record<string, unknown>;
};

export type Watchlist = { companies: string[]; topics: string[]; sectors: string[] };
export type Frequency = "instant" | "daily" | "weekly";
export type Prefs = {
  kinds: Kind[]; // alert types to show
  minLevel: Level; // hide alerts below this priority
  frequency: Frequency; // in-app: one list, or one summary per day / week
  onlyWatchlist: boolean;
};
export type UserState = { watch: Watchlist; prefs: Prefs; read: number[]; archived: number[] };

export const DEFAULT_STATE: UserState = {
  watch: { companies: [], topics: [], sectors: [] },
  prefs: { kinds: [...KINDS], minLevel: "fyi", frequency: "instant", onlyWatchlist: false },
  read: [],
  archived: [],
};

export type Level = "top" | "notable" | "fyi";
export const LEVELS: Level[] = ["top", "notable", "fyi"];
export const LEVEL_FROM: Record<Level, number> = { top: 60, notable: 35, fyi: 0 };

/** Companies named inside a sector / market alert (facts.companies). */
export const companiesOf = (a: Alert): string[] =>
  Array.isArray(a.facts.companies) ? (a.facts.companies as string[]) : a.ticker ? [a.ticker] : [];

export type Match = { company: string | null; topic: boolean; sector: boolean };

/** Why an alert concerns your watchlist (null = it does not). */
export function watchMatch(a: Alert, w: Watchlist): Match | null {
  const company = companiesOf(a).find((t) => w.companies.includes(t)) ?? null;
  const topic = !!a.topic && w.topics.includes(a.topic);
  const sector = !!a.sector && w.sectors.includes(a.sector);
  return company || topic || sector ? { company, topic, sector } : null;
}

export const daysBetween = (from: string, to: Date) =>
  Math.max(0, Math.floor((to.getTime() - new Date(`${from}T00:00:00Z`).getTime()) / 86_400_000));

export type Priority = {
  total: number;
  level: Level;
  parts: { novelty: number; magnitude: number; breadth: number; relevance: number; recency: number };
};

export function priority(a: Alert, w: Watchlist, now: Date): Priority {
  const m = watchMatch(a, w);
  const relevance = m ? Math.min(30, (m.company ? 25 : 0) + (m.topic ? 15 : 0) + (m.sector ? 10 : 0)) : 0;
  const age = daysBetween(a.eventDate, now);
  const recency = age <= 7 ? 15 : age <= 30 ? 8 : age <= 90 ? 3 : 0;
  const parts = { novelty: a.novelty, magnitude: a.magnitude, breadth: a.breadth, relevance, recency };
  const total = Object.values(parts).reduce((s, x) => s + x, 0);
  const level: Level = total >= LEVEL_FROM.top ? "top" : total >= LEVEL_FROM.notable ? "notable" : "fyi";
  return { total, level, parts };
}

export type View = "inbox" | "following" | "archived";
export type Filters = { view: View; unread: boolean; ticker: string; sector: string; topic: string; kind: string; from: string; to: string };
export const NO_FILTERS: Filters = { view: "inbox", unread: false, ticker: "", sector: "", topic: "", kind: "", from: "", to: "" };

/** Alerts to show, newest filing first; your preferences apply to the inbox, not to search. */
export function visibleAlerts(all: Alert[], s: UserState, f: Filters, now: Date): { alert: Alert; p: Priority }[] {
  const archived = new Set(s.archived);
  const read = new Set(s.read);
  return all
    .filter((a) => (f.view === "archived" ? archived.has(a.id) : !archived.has(a.id)))
    .filter((a) => f.view !== "following" || watchMatch(a, s.watch))
    .filter((a) => f.view !== "inbox" || !s.prefs.onlyWatchlist || watchMatch(a, s.watch))
    .filter((a) => f.view === "archived" || s.prefs.kinds.includes(a.kind))
    .filter((a) => !f.unread || !read.has(a.id))
    .filter((a) => !f.ticker || companiesOf(a).includes(f.ticker))
    .filter((a) => !f.sector || a.sector === f.sector || companySectorMatch(a, f.sector))
    .filter((a) => !f.topic || a.topic === f.topic)
    .filter((a) => !f.kind || a.kind === f.kind)
    .filter((a) => !f.from || a.eventDate >= f.from)
    .filter((a) => !f.to || a.eventDate <= f.to)
    .map((alert) => ({ alert, p: priority(alert, s.watch, now) }))
    .filter(({ p }) => f.view === "archived" || p.total >= LEVEL_FROM[s.prefs.minLevel])
    .toSorted((x, y) => y.alert.eventDate.localeCompare(x.alert.eventDate) || y.p.total - x.p.total || y.alert.id - x.alert.id);
}

// Market alerts list their sectors in facts.sectors.
const companySectorMatch = (a: Alert, sector: string) =>
  Array.isArray(a.facts.sectors) && (a.facts.sectors as string[]).includes(sector);

/** Unread alerts that pass your preferences (the number on the bell). */
export function unreadCount(all: Alert[], s: UserState, now: Date): number {
  return visibleAlerts(all, s, { ...NO_FILTERS, unread: true }, now).length;
}

/** Monday of the week of a date, "2026-11-16". */
export function weekOf(day: string): string {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
}

export type Group<T> = { key: string; items: T[] };

/** "instant" = one list; "daily" / "weekly" = one summary per filing day / week. */
export function groupByFrequency<T extends { alert: Alert }>(items: T[], f: Frequency): Group<T>[] {
  if (f === "instant") return [{ key: "all", items }];
  const out: Group<T>[] = [];
  for (const it of items) {
    const key = f === "daily" ? it.alert.eventDate : weekOf(it.alert.eventDate);
    const g = out.at(-1);
    if (g && g.key === key) g.items.push(it);
    else out.push({ key, items: [it] });
  }
  return out;
}

/** Read stored state safely: anything missing or malformed falls back to the defaults. */
export function parseState(raw: string | null): UserState {
  if (!raw) return DEFAULT_STATE;
  try {
    const x = JSON.parse(raw);
    const list = (v: unknown) => (Array.isArray(v) ? v.filter((i) => typeof i === "string") : []);
    const nums = (v: unknown) => (Array.isArray(v) ? v.filter((i) => Number.isInteger(i)) : []);
    const p = x?.prefs ?? {};
    return {
      watch: { companies: list(x?.watch?.companies), topics: list(x?.watch?.topics), sectors: list(x?.watch?.sectors) },
      prefs: {
        kinds: Array.isArray(p.kinds) ? KINDS.filter((k) => p.kinds.includes(k)) : DEFAULT_STATE.prefs.kinds,
        minLevel: LEVELS.includes(p.minLevel) ? p.minLevel : "fyi",
        frequency: ["instant", "daily", "weekly"].includes(p.frequency) ? p.frequency : "instant",
        onlyWatchlist: p.onlyWatchlist === true,
      },
      read: nums(x?.read),
      archived: nums(x?.archived),
    };
  } catch {
    return DEFAULT_STATE;
  }
}

export const toggle = <T>(list: T[], v: T): T[] => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
