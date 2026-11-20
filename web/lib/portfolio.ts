// [CODE] Portfolio Risk Monitor (decision 007): the maths, no drawing, no database, no React,
// so Node can test it directly (lib/portfolio.test.mts).
//
// The visitor's portfolios live in THEIR browser (lib/portfolio-store.ts): the site has no
// accounts, so holdings are never sent to us and can never be seen by another visitor.
//
// Honesty rules:
//  - Only real data: a ticker we do not cover is "unavailable", never guessed. Its money still
//    counts in the portfolio total, so "% of portfolio value" always uses the WHOLE portfolio.
//  - Three different numbers, never mixed up:
//      companies   how many holdings report a risk (a count)
//      holdings    that count / holdings we could analyse (% of holdings)
//      value       weight of those holdings / whole portfolio (% of portfolio value)
//  - A 10-K describes risks a company says it faces. It is not a probability of losing money.
//  - We hold no share prices: in "shares" mode the visitor types the price.
//  - No imports with side effects.

/** Same threshold as lib/trends.ts: below 70% of paragraphs labelled, a missing topic may just be unread. */
export const MIN_COVERAGE = 0.7;
/** "Shared" risk: reported by at least this many analysed holdings. */
export const SHARED_MIN = 2;
/** A sector above this share of portfolio value is flagged as a concentration. */
export const SECTOR_FLAG = 0.4;
/** A 10-K filed in the last N days counts as recent. */
export const RECENT_DAYS = 120;
/** A topic's value share must move this many percentage points to count as a change. */
export const CHANGE_PP = 5;
export const MAX_HOLDINGS = 60;
export const MAX_PORTFOLIOS = 20;
export const MAX_SNAPSHOTS = 12;

// ---------------------------------------------------------------------------------------------
// The data the page gets from the database (lib/data.ts, getPortfolioUniverse)

export type UFiling = {
  year: number; // fiscal year
  filed: string | null; // SEC filing date, "2026-11-05"
  url: string | null;
  body: number; // risk paragraphs
  labelled: number; // ...with an AI topic label
  new: number; // paragraphs new vs the previous 10-K (0 when there is none)
  changed: number; // ...rewritten
  topics: Record<string, { p: number; a: number }>; // topic -> paragraphs, of which added (new)
};
export type UCompany = { ticker: string; name: string; sector: string; filings: UFiling[] }; // newest first
export type Universe = {
  companies: UCompany[];
  topics: { slug: string; name: string }[];
  emerging: { key: string; newCos: string[]; cosAfter: string[] }[];
};

// ---------------------------------------------------------------------------------------------
// The visitor's portfolios

export type Mode = "weight" | "shares";
export type Holding = { ticker: string; amount: number; price?: number }; // weight mode: % or money; shares: count (+ price)
export type Snapshot = {
  at: string; // ISO time
  key: string; // holdings + their latest filings: same key = same result
  topics: Record<string, { companies: number; value: number }>; // value 0-1
  filings: Record<string, number>; // ticker -> fiscal year of the latest 10-K at that time
  tickers?: string[]; // every holding, also the ones without data
};
export type Portfolio = {
  id: string;
  name: string;
  mode: Mode;
  holdings: Holding[];
  created: string;
  updated: string;
  snapshots: Snapshot[]; // oldest first
};
export type Store = { portfolios: Portfolio[]; active: string | null };
export const EMPTY_STORE: Store = { portfolios: [], active: null };

const TICKER = /^[A-Z][A-Z0-9]{0,5}([.-][A-Z0-9]{1,2})?$/;

/** "brk.b " -> "BRK-B" (our data writes class shares with a dash). Null when it cannot be a ticker. */
export function normalizeTicker(raw: string): string | null {
  const t = raw.trim().toUpperCase().replace(".", "-");
  return TICKER.test(t) ? t : null;
}

export type HoldingError = "ticker" | "amount" | "price" | "duplicate" | "full";

/** Checks a new or edited holding. `others` = the portfolio's other holdings. */
export function checkHolding(mode: Mode, h: { ticker: string; amount: string; price?: string }, others: Holding[]):
  { ok: true; holding: Holding } | { ok: false; error: HoldingError } {
  const ticker = normalizeTicker(h.ticker);
  if (!ticker) return { ok: false, error: "ticker" };
  if (others.some((o) => o.ticker === ticker)) return { ok: false, error: "duplicate" };
  if (others.length >= MAX_HOLDINGS) return { ok: false, error: "full" };
  const amount = Number(h.amount.replace(",", "."));
  if (!Number.isFinite(amount) || amount <= 0 || amount > 1e12) return { ok: false, error: "amount" };
  if (mode === "shares") {
    const price = Number((h.price ?? "").replace(",", "."));
    if (!Number.isFinite(price) || price <= 0 || price > 1e7) return { ok: false, error: "price" };
    return { ok: true, holding: { ticker, amount, price } };
  }
  return { ok: true, holding: { ticker, amount } };
}

const num = (x: unknown) => (typeof x === "number" && Number.isFinite(x) && x > 0 ? x : null);
const str = (x: unknown, max: number) => (typeof x === "string" ? x.slice(0, max) : null);

/** Reads saved data safely: anything broken or unexpected is dropped, never trusted. */
export function parseStore(raw: string | null): Store {
  if (!raw) return EMPTY_STORE;
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return EMPTY_STORE;
  }
  if (!data || typeof data !== "object") return EMPTY_STORE;
  const list = Array.isArray((data as Store).portfolios) ? (data as Store).portfolios : [];
  const portfolios: Portfolio[] = [];
  for (const p of list.slice(0, MAX_PORTFOLIOS) as unknown[]) {
    if (!p || typeof p !== "object") continue;
    const o = p as Record<string, unknown>;
    const id = str(o.id, 40);
    if (!id || portfolios.some((x) => x.id === id)) continue;
    const mode: Mode = o.mode === "shares" ? "shares" : "weight";
    const holdings: Holding[] = [];
    for (const h of (Array.isArray(o.holdings) ? o.holdings : []).slice(0, MAX_HOLDINGS) as unknown[]) {
      const r = (h ?? {}) as Record<string, unknown>;
      const ticker = normalizeTicker(String(r.ticker ?? ""));
      const amount = num(r.amount);
      const price = num(r.price);
      if (!ticker || !amount || holdings.some((x) => x.ticker === ticker)) continue;
      if (mode === "shares" && !price) continue;
      holdings.push(mode === "shares" ? { ticker, amount, price: price! } : { ticker, amount });
    }
    const snapshots = (Array.isArray(o.snapshots) ? o.snapshots : [])
      .filter((s): s is Snapshot => !!s && typeof s === "object" && typeof (s as Snapshot).at === "string"
        && typeof (s as Snapshot).key === "string" && !!(s as Snapshot).topics && typeof (s as Snapshot).topics === "object")
      .slice(-MAX_SNAPSHOTS);
    portfolios.push({
      id,
      name: (str(o.name, 60) ?? "").trim() || "Portfolio",
      mode,
      holdings,
      created: str(o.created, 40) ?? new Date(0).toISOString(),
      updated: str(o.updated, 40) ?? new Date(0).toISOString(),
      snapshots,
    });
  }
  const active = str((data as Store).active, 40);
  return { portfolios, active: portfolios.some((p) => p.id === active) ? active : (portfolios[0]?.id ?? null) };
}

/** The money (or %) a holding stands for. Shares: count x the price the visitor typed. */
export const valueOf = (mode: Mode, h: Holding) => (mode === "shares" ? h.amount * (h.price ?? 0) : h.amount);

// ---------------------------------------------------------------------------------------------
// Analysis

export type Coverage = "covered" | "partial" | "unavailable";

export type Row = {
  ticker: string;
  name: string | null; // null = not in our data
  sector: string | null;
  weight: number; // share of the whole portfolio value, 0-1
  coverage: Coverage;
  labelledShare: number; // labelled / body of the latest 10-K, 0-1
  latest: UFiling | null;
  previous: UFiling | null;
  topics: Record<string, { p: number; a: number; share: number }>; // share = p / labelled
  emerging: string[]; // emerging-theme keys this company started using in its latest 10-K
};

export type TopicStat = {
  slug: string;
  companies: number; // analysed holdings reporting it (count)
  holdings: number; // companies / analysed holdings, 0-1
  value: number; // weight of those holdings / whole portfolio, 0-1
  intensity: number; // value-weighted share of risk text about it, over analysed holdings, 0-1
  added: string[]; // tickers that added a NEW paragraph about it in their latest 10-K
  tickers: string[];
};

export type SectorStat = { sector: string | null; weight: number; tickers: string[] }; // null = unavailable

export type Analysis = {
  rows: Row[]; // biggest weight first
  total: number; // sum of values as typed
  analysed: Row[]; // covered + partial
  analysedValue: number; // their share of portfolio value, 0-1
  unavailable: Row[];
  partial: Row[];
  topics: TopicStat[]; // most companies first
  shared: TopicStat[];
  sectors: SectorStat[];
  topSector: SectorStat | null;
  concentrated: boolean;
  hhi: number; // sum of squared sector weights (0-1); 1 = everything in one sector
  emerging: { key: string; tickers: string[]; value: number }[];
  recent: Row[]; // latest 10-K filed in the last RECENT_DAYS, newest first
  newlyDisclosed: { ticker: string; topics: string[] }[]; // topics with new paragraphs, per holding
};

export function analyse(p: Pick<Portfolio, "mode" | "holdings">, u: Universe, now: Date): Analysis {
  const byTicker = new Map(u.companies.map((c) => [c.ticker, c]));
  const values = p.holdings.map((h) => valueOf(p.mode, h));
  const total = values.reduce((s, v) => s + v, 0);

  const rows: Row[] = p.holdings.map((h, i): Row => {
    const c = byTicker.get(h.ticker);
    const weight = total > 0 ? values[i] / total : 0;
    const latest = c?.filings[0] ?? null;
    if (!c || !latest) {
      return { ticker: h.ticker, name: c?.name ?? null, sector: c?.sector ?? null, weight, coverage: "unavailable",
        labelledShare: 0, latest: null, previous: null, topics: {}, emerging: [] };
    }
    const labelledShare = latest.body ? latest.labelled / latest.body : 0;
    const topics = Object.fromEntries(Object.entries(latest.topics).filter(([, t]) => t.p > 0).map(([slug, t]) =>
      [slug, { ...t, share: latest.labelled ? t.p / latest.labelled : 0 }]));
    return {
      ticker: h.ticker, name: c.name, sector: c.sector, weight, latest, previous: c.filings[1] ?? null,
      coverage: labelledShare >= MIN_COVERAGE ? "covered" : latest.labelled > 0 ? "partial" : "unavailable",
      labelledShare, topics,
      emerging: u.emerging.filter((e) => e.newCos.includes(h.ticker)).map((e) => e.key),
    };
  }).toSorted((a, b) => b.weight - a.weight || a.ticker.localeCompare(b.ticker));

  const analysed = rows.filter((r) => r.coverage !== "unavailable");
  const analysedValue = analysed.reduce((s, r) => s + r.weight, 0);

  const topics: TopicStat[] = u.topics.map(({ slug }) => {
    const having = analysed.filter((r) => r.topics[slug]);
    return {
      slug,
      companies: having.length,
      holdings: analysed.length ? having.length / analysed.length : 0,
      value: having.reduce((s, r) => s + r.weight, 0),
      intensity: analysedValue ? analysed.reduce((s, r) => s + r.weight * (r.topics[slug]?.share ?? 0), 0) / analysedValue : 0,
      added: having.filter((r) => r.topics[slug].a > 0 && r.previous).map((r) => r.ticker),
      tickers: having.map((r) => r.ticker),
    };
    // Ties are common (most 10-Ks mention most risks), so emphasis (text share) breaks them.
  }).toSorted((a, b) => b.companies - a.companies || b.value - a.value || b.intensity - a.intensity || a.slug.localeCompare(b.slug));

  const sectorMap = new Map<string | null, SectorStat>();
  for (const r of rows) {
    const key = r.name ? r.sector : null;
    const s = sectorMap.get(key) ?? { sector: key, weight: 0, tickers: [] };
    s.weight += r.weight;
    s.tickers.push(r.ticker);
    sectorMap.set(key, s);
  }
  const sectors = [...sectorMap.values()].toSorted((a, b) => b.weight - a.weight);
  const known = sectors.filter((s) => s.sector !== null);
  const topSector = known[0] ?? null;

  const today = now.getTime();
  const recent = analysed
    .filter((r) => r.latest?.filed && (today - Date.parse(`${r.latest.filed}T12:00:00Z`)) / 86_400_000 <= RECENT_DAYS)
    .toSorted((a, b) => (b.latest!.filed ?? "").localeCompare(a.latest!.filed ?? ""));

  return {
    rows, total, analysed, analysedValue,
    unavailable: rows.filter((r) => r.coverage === "unavailable"),
    partial: rows.filter((r) => r.coverage === "partial"),
    topics,
    shared: topics.filter((t) => t.companies >= SHARED_MIN),
    sectors,
    topSector,
    concentrated: !!topSector && known.length > 0 && topSector.weight > SECTOR_FLAG,
    hhi: known.reduce((s, x) => s + x.weight ** 2, 0),
    emerging: u.emerging
      .map((e) => {
        const tickers = analysed.filter((r) => r.emerging.includes(e.key)).map((r) => r.ticker);
        return { key: e.key, tickers, value: analysed.filter((r) => tickers.includes(r.ticker)).reduce((s, r) => s + r.weight, 0) };
      })
      .filter((e) => e.tickers.length)
      .toSorted((a, b) => b.tickers.length - a.tickers.length || b.value - a.value),
    recent,
    newlyDisclosed: analysed
      .filter((r) => r.previous)
      .map((r) => ({ ticker: r.ticker, topics: Object.entries(r.topics).filter(([, t]) => t.a > 0).map(([s]) => s) }))
      .filter((x) => x.topics.length),
  };
}

/** Topics of the biggest holdings: which risks sit on most of the money. */
export function largestAllocations(a: Analysis, n = 5): { row: Row; top: string[] }[] {
  return a.analysed.slice(0, n).map((row) => ({
    row,
    top: Object.entries(row.topics).toSorted((x, y) => y[1].p - x[1].p).slice(0, 3).map(([s]) => s),
  }));
}

// ---------------------------------------------------------------------------------------------
// History 1: previous 10-K vs latest 10-K, same holdings, today's weights

export type HistoryTopic = { slug: string; before: number; after: number; companiesBefore: number; companiesAfter: number };
export type History = {
  matched: string[]; // holdings with two usable 10-Ks
  excluded: { ticker: string; reason: "one-filing" | "coverage" | "unavailable" }[];
  value: number; // share of portfolio value in `matched`
  topics: HistoryTopic[]; // before / after = share of portfolio value reporting it, 0-1
};

const usable = (f: UFiling | null) => !!f && f.body > 0 && f.labelled / f.body >= MIN_COVERAGE;

export function history(a: Analysis, topicSlugs: string[]): History {
  const matched: Row[] = [];
  const excluded: History["excluded"] = [];
  for (const r of a.rows) {
    if (r.coverage === "unavailable") excluded.push({ ticker: r.ticker, reason: "unavailable" });
    else if (!r.previous) excluded.push({ ticker: r.ticker, reason: "one-filing" });
    else if (!usable(r.latest) || !usable(r.previous)) excluded.push({ ticker: r.ticker, reason: "coverage" });
    else matched.push(r);
  }
  const has = (f: UFiling | null, slug: string) => (f?.topics[slug]?.p ?? 0) > 0;
  const topics = topicSlugs.map((slug) => {
    const b = matched.filter((r) => has(r.previous, slug));
    const af = matched.filter((r) => has(r.latest, slug));
    return {
      slug,
      before: b.reduce((s, r) => s + r.weight, 0),
      after: af.reduce((s, r) => s + r.weight, 0),
      companiesBefore: b.length,
      companiesAfter: af.length,
    };
  }).toSorted((x, y) => Math.abs(y.after - y.before) - Math.abs(x.after - x.before) || y.after - x.after);
  return { matched: matched.map((r) => r.ticker), excluded, value: matched.reduce((s, r) => s + r.weight, 0), topics };
}

// ---------------------------------------------------------------------------------------------
// History 2: changes since the visitor's previous analysis (snapshots kept in the browser)

export function snapshotOf(p: Pick<Portfolio, "mode" | "holdings">, a: Analysis, now: Date): Snapshot {
  const filings = Object.fromEntries(a.rows.filter((r) => r.latest).map((r) => [r.ticker, r.latest!.year]));
  const holdings = p.holdings.map((h) => `${h.ticker}:${valueOf(p.mode, h)}`).toSorted().join(",");
  const topics = Object.fromEntries(a.topics.map((t) => [t.slug, { companies: t.companies, value: round4(t.value) }]));
  return {
    at: now.toISOString(),
    key: `${holdings}|${Object.entries(filings).map(([t, y]) => `${t}:${y}`).toSorted().join(",")}|${a.analysed.map((r) => `${r.ticker}:${r.coverage}`).toSorted().join(",")}`,
    topics,
    filings,
    tickers: a.rows.map((r) => r.ticker).toSorted(),
  };
}
const round4 = (x: number) => Math.round(x * 10_000) / 10_000;

/** Adds a snapshot only when the result changed (same key = nothing to record). */
export function withSnapshot(p: Portfolio, s: Snapshot): Portfolio {
  const last = p.snapshots.at(-1);
  if (last && last.key === s.key) return p;
  return { ...p, snapshots: [...p.snapshots, s].slice(-MAX_SNAPSHOTS) };
}

export type SinceLast = {
  at: string; // when the previous analysis was saved
  topics: { slug: string; before: number; after: number; companiesBefore: number; companiesAfter: number }[];
  added: string[]; // tickers added since
  removed: string[];
  newFilings: { ticker: string; year: number }[]; // a newer 10-K arrived since
};

/** Compares the current result with the most recent snapshot that differs from it. */
export function sinceLast(p: Portfolio, now: Snapshot): SinceLast | null {
  const prev = p.snapshots.toReversed().find((s) => s.key !== now.key);
  if (!prev) return null;
  const tickersBefore = prev.tickers ?? Object.keys(prev.filings);
  const tickersNow = now.tickers ?? Object.keys(now.filings);
  const slugs = [...new Set([...Object.keys(prev.topics), ...Object.keys(now.topics)])];
  return {
    at: prev.at,
    topics: slugs
      .map((slug) => ({
        slug,
        before: prev.topics[slug]?.value ?? 0,
        after: now.topics[slug]?.value ?? 0,
        companiesBefore: prev.topics[slug]?.companies ?? 0,
        companiesAfter: now.topics[slug]?.companies ?? 0,
      }))
      .filter((t) => Math.abs(t.after - t.before) * 100 >= CHANGE_PP || t.companiesAfter !== t.companiesBefore)
      .toSorted((x, y) => Math.abs(y.after - y.before) - Math.abs(x.after - x.before)),
    added: tickersNow.filter((t) => !tickersBefore.includes(t)),
    removed: tickersBefore.filter((t) => !tickersNow.includes(t)),
    newFilings: Object.keys(now.filings)
      .filter((t) => prev.filings[t] !== undefined && now.filings[t] > prev.filings[t])
      .map((t) => ({ ticker: t, year: now.filings[t] })),
  };
}

// ---------------------------------------------------------------------------------------------
// Themes the brief asks for, mapped to our fixed topic list (decision 002). Interest rates are
// not a topic of their own: they sit inside "The economy" (macroeconomy), and the page says so.

export const THEMES: { key: string; topics: string[] }[] = [
  { key: "ai", topics: ["artificial-intelligence"] },
  { key: "cyber", topics: ["cybersecurity"] },
  { key: "supply", topics: ["supply-chain"] },
  { key: "rates", topics: ["macroeconomy"] },
  { key: "regulation", topics: ["regulation-legal"] },
  { key: "geopolitics", topics: ["geopolitics", "tariffs-trade"] },
  { key: "competition", topics: ["competition"] },
  { key: "climate", topics: ["climate-environment"] },
];

/** A theme that spans several topics: a holding counts once if it reports ANY of them. */
export function themeStat(a: Analysis, topics: string[]): { companies: number; holdings: number; value: number; tickers: string[] } {
  const having = a.analysed.filter((r) => topics.some((t) => r.topics[t]));
  return {
    companies: having.length,
    holdings: a.analysed.length ? having.length / a.analysed.length : 0,
    value: having.reduce((s, r) => s + r.weight, 0),
    tickers: having.map((r) => r.ticker),
  };
}

export function newId(): string {
  return `p${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}
