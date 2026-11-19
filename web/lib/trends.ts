// [CODE] Historical risk trends: pure functions, no database, no React, so they are easy to test
// (lib/trends.test.ts). The data comes from getTrendData() in lib/data.ts.
//
// Honesty rules (Feature 2 brief):
//  - Only REAL filings: a year with no usable filing is a gap (null), never interpolated.
//  - Before/after comparisons use the SAME companies on both sides (matched pairs), and shares
//    are normalised (paragraphs about a topic / labelled paragraphs), because reports have
//    different lengths and the AI has read different amounts of each.
//  - A filing counts only when the AI has labelled at least MIN_COVERAGE of its paragraphs.
//    Today many previous-year 10-Ks are below that, so the page says how many were left out.
//  - More mentions do NOT mean more real risk: these numbers describe disclosure LANGUAGE.
//  - No imports with side effects: Node runs the tests on this file directly.

export const MIN_COVERAGE = 0.7; // a filing is usable from 70% of its body paragraphs labelled
/** Rising / falling attention: at least +0.5 percentage points AND +15% relative. */
export const SHARE_PP = 0.5;
export const SHARE_REL = 0.15;
/** Stronger language: +5 percentage points, with at least 5 paragraphs in the latest reports. */
export const STRONG_PP = 5;
export const STRONG_MIN = 5;
/** Persistent: mentioned by at least 75% of the companies in both reports. */
export const PERSISTENT = 0.75;

export type TrendFiling = {
  id: number;
  ticker: string;
  name: string;
  sector: string;
  form: string; // "10-K"
  year: number; // fiscal year
  filed: string | null; // "2026-11-05", the real SEC filing date
  url: string | null; // the filing on the SEC website
  body: number; // body paragraphs in its Risk Factors section
  labelled: number; // ...with an AI topic label
};

export type TrendRow = {
  filing: number;
  topic: string;
  paragraphs: number;
  added: number; // new vs the company's previous 10-K
  changed: number;
  removed: number; // gone from the company's next 10-K
  strong: number; // using strong-severity words
};

export type TrendData = {
  filings: TrendFiling[];
  rows: TrendRow[];
  topics: { slug: string; name: string }[]; // already in the page's language
};

export type Filters = {
  from: number; // fiscal year, inclusive
  to: number;
  sector: string; // "" = all
  ticker: string; // "" = all
  topic: string; // "" = all
  form: string; // "" = all
};

export const coverage = (f: TrendFiling) => (f.body ? f.labelled / f.body : 0);
export const usable = (f: TrendFiling) => coverage(f) >= MIN_COVERAGE;

export function yearRange(data: TrendData): [number, number] {
  const years = data.filings.map((f) => f.year);
  return years.length ? [Math.min(...years), Math.max(...years)] : [0, 0];
}

export function defaultFilters(data: TrendData): Filters {
  const [from, to] = yearRange(data);
  return { from, to, sector: "", ticker: "", topic: "", form: "" };
}

/** The filings that pass the filters (usable or not). */
export function filterFilings(data: TrendData, f: Filters): TrendFiling[] {
  return data.filings.filter(
    (x) =>
      x.year >= f.from &&
      x.year <= f.to &&
      (!f.sector || x.sector === f.sector) &&
      (!f.ticker || x.ticker === f.ticker) &&
      (!f.form || x.form === f.form),
  );
}

/** One company's previous and latest filing inside the filters. */
export type Pair = { ticker: string; before: TrendFiling; after: TrendFiling };
export type Excluded = { ticker: string; reason: "one-filing" | "coverage"; filings: TrendFiling[] };

/**
 * Matched pairs: for each company, its two latest filings inside the filters. A company is left
 * out when it has only one filing there, or when either filing is under MIN_COVERAGE.
 */
export function pairsOf(filings: TrendFiling[]): { pairs: Pair[]; excluded: Excluded[] } {
  const pairs: Pair[] = [];
  const excluded: Excluded[] = [];
  const byCo = Map.groupBy(filings, (f) => f.ticker);
  for (const [ticker, list] of [...byCo].toSorted(([a], [b]) => a.localeCompare(b))) {
    const sorted = list.toSorted((a, b) => a.year - b.year);
    if (sorted.length < 2) {
      excluded.push({ ticker, reason: "one-filing", filings: sorted });
      continue;
    }
    const [before, after] = sorted.slice(-2);
    if (!usable(before) || !usable(after)) excluded.push({ ticker, reason: "coverage", filings: [before, after] });
    else pairs.push({ ticker, before, after });
  }
  return { pairs, excluded };
}

/** rows indexed by filing id, then topic slug. */
export function indexRows(rows: TrendRow[]): Map<number, Map<string, TrendRow>> {
  const out = new Map<number, Map<string, TrendRow>>();
  for (const r of rows) {
    if (!out.has(r.filing)) out.set(r.filing, new Map());
    out.get(r.filing)!.set(r.topic, r);
  }
  return out;
}

export type Signal = "frequency" | "severity" | "new-topic" | "spreading";
export type Status = "emerging" | "rising" | "declining" | "persistent" | "stable";

export type TopicChange = {
  slug: string;
  name: string;
  companies: number; // matched companies (the denominator)
  cosBefore: string[]; // companies mentioning it in the previous report
  cosAfter: string[]; // ...in the latest report
  newCos: string[]; // latest but not previous
  droppedCos: string[]; // previous but not latest
  persistentCos: string[]; // both
  shareBefore: number; // % of labelled paragraphs about the topic, previous reports
  shareAfter: number;
  strongBefore: number | null; // % of the topic's paragraphs with strong-severity words
  strongAfter: number | null;
  paragraphsBefore: number;
  paragraphsAfter: number;
  added: number; // new paragraphs in the latest reports
  changed: number; // rewritten paragraphs in the latest reports
  removed: number; // previous paragraphs gone from the latest reports (labelled ones only)
  signals: Signal[];
  status: Status;
  score: number; // for sorting the Emerging highlights; higher = more rising evidence
};

const pct = (n: number, d: number) => (d ? (n / d) * 100 : 0);

/** Every topic, previous vs latest report, over the matched pairs only. */
export function topicChanges(data: TrendData, pairs: Pair[]): TopicChange[] {
  const idx = indexRows(data.rows);
  const labelledBefore = pairs.reduce((s, p) => s + p.before.labelled, 0);
  const labelledAfter = pairs.reduce((s, p) => s + p.after.labelled, 0);
  const n = pairs.length;

  return data.topics.map(({ slug, name }) => {
    const get = (f: TrendFiling) => idx.get(f.id)?.get(slug);
    const cosBefore = pairs.filter((p) => (get(p.before)?.paragraphs ?? 0) > 0).map((p) => p.ticker);
    const cosAfter = pairs.filter((p) => (get(p.after)?.paragraphs ?? 0) > 0).map((p) => p.ticker);
    const before = new Set(cosBefore);
    const after = new Set(cosAfter);
    const sum = (side: "before" | "after", k: keyof Omit<TrendRow, "filing" | "topic">) =>
      pairs.reduce((s, p) => s + (get(p[side])?.[k] ?? 0), 0);

    const paragraphsBefore = sum("before", "paragraphs");
    const paragraphsAfter = sum("after", "paragraphs");
    const shareBefore = pct(paragraphsBefore, labelledBefore);
    const shareAfter = pct(paragraphsAfter, labelledAfter);
    const strongBefore = paragraphsBefore ? pct(sum("before", "strong"), paragraphsBefore) : null;
    const strongAfter = paragraphsAfter ? pct(sum("after", "strong"), paragraphsAfter) : null;
    const newCos = cosAfter.filter((t) => !before.has(t));
    const droppedCos = cosBefore.filter((t) => !after.has(t));

    const diffPP = shareAfter - shareBefore;
    const rel = shareBefore ? diffPP / shareBefore : shareAfter > 0 ? 1 : 0;
    const signals: Signal[] = [];
    if (diffPP >= SHARE_PP && rel >= SHARE_REL) signals.push("frequency");
    if (strongBefore !== null && strongAfter !== null && paragraphsAfter >= STRONG_MIN && strongAfter - strongBefore >= STRONG_PP)
      signals.push("severity");
    if (cosBefore.length === 0 && cosAfter.length > 0) signals.push("new-topic");
    else if (newCos.length >= 2 && cosAfter.length > cosBefore.length) signals.push("spreading");

    const falling = diffPP <= -SHARE_PP && rel <= -SHARE_REL;
    const fewer = cosAfter.length < cosBefore.length;
    let status: Status = "stable";
    if (signals.length >= 2) status = "emerging";
    else if (signals.length === 1) status = "rising";
    else if (falling || (fewer && diffPP < 0)) status = "declining";
    else if (n > 0 && cosBefore.length / n >= PERSISTENT && cosAfter.length / n >= PERSISTENT) status = "persistent";

    const score =
      signals.length * 10 +
      Math.max(0, newCos.length - droppedCos.length) * 2 +
      Math.max(0, diffPP) +
      Math.max(0, (strongAfter ?? 0) - (strongBefore ?? 0)) / 10;

    return {
      slug, name, companies: n, cosBefore, cosAfter, newCos, droppedCos,
      persistentCos: cosAfter.filter((t) => before.has(t)),
      shareBefore, shareAfter, strongBefore, strongAfter, paragraphsBefore, paragraphsAfter,
      added: sum("after", "added"), changed: sum("after", "changed"), removed: sum("before", "removed"),
      signals, status, score,
    };
  });
}

/** The Emerging Risk Trend indicator: topics with rising evidence, strongest first. */
export const emergingHighlights = (changes: TopicChange[], max = 3) =>
  changes
    .filter((c) => c.status === "emerging" || c.status === "rising")
    .toSorted((a, b) => b.score - a.score || a.name.localeCompare(b.name))
    .slice(0, max);

/** One fiscal year of the history chart. null values = no usable filing that year (a gap). */
export type YearPoint = {
  year: number;
  filings: number; // usable filings that year (the sample)
  companies: number; // companies behind them (= filings: one 10-K per company per year)
  mentioning: number | null; // % of those companies mentioning the topic
  share: number | null; // % of labelled paragraphs about the topic
  added: number; // new paragraphs (only filings that HAVE a previous 10-K in our data)
  recurring: number; // paragraphs carried over (unchanged, minor or rewritten)
  firstSeen: number; // paragraphs in filings with no previous 10-K in our data (new vs old unknown)
};

/**
 * Per fiscal year, over the usable filings that pass the filters. topic "" = all topics.
 * Each year can hold DIFFERENT companies, so the page shows `filings` under every point.
 */
export function yearSeries(data: TrendData, filings: TrendFiling[], topic: string): YearPoint[] {
  const idx = indexRows(data.rows);
  const firstYear = new Map<string, number>(); // first fiscal year we have per company (unfiltered)
  for (const f of data.filings) firstYear.set(f.ticker, Math.min(firstYear.get(f.ticker) ?? f.year, f.year));
  const [lo, hi] = filings.length
    ? [Math.min(...filings.map((f) => f.year)), Math.max(...filings.map((f) => f.year))]
    : [0, -1];

  const out: YearPoint[] = [];
  for (let year = lo; year <= hi; year++) {
    const list = filings.filter((f) => f.year === year && usable(f));
    const rowsOf = (f: TrendFiling) =>
      topic ? [idx.get(f.id)?.get(topic)].filter((r): r is TrendRow => !!r) : [...(idx.get(f.id)?.values() ?? [])];
    let paragraphs = 0, labelled = 0, added = 0, recurring = 0, firstSeen = 0, mentioning = 0;
    for (const f of list) {
      const rs = rowsOf(f);
      const p = rs.reduce((s, r) => s + r.paragraphs, 0);
      const a = rs.reduce((s, r) => s + r.added, 0);
      paragraphs += p;
      labelled += f.labelled;
      if (p > 0) mentioning++;
      if (firstYear.get(f.ticker)! < f.year) {
        added += a;
        recurring += p - a;
      } else firstSeen += p;
    }
    out.push({
      year,
      filings: list.length,
      companies: new Set(list.map((f) => f.ticker)).size,
      mentioning: list.length ? pct(mentioning, list.length) : null,
      // "All topics" counts a paragraph once per label, so its share can pass 100%: not shown.
      share: list.length && topic ? pct(paragraphs, labelled) : null,
      added, recurring, firstSeen,
    });
  }
  return out;
}

/** Per sector, for one topic: companies mentioning it, previous vs latest (matched pairs). */
export type SectorPoint = { sector: string; companies: number; before: number; after: number };

export function sectorBreakdown(data: TrendData, pairs: Pair[], topic: string): SectorPoint[] {
  const idx = indexRows(data.rows);
  const has = (f: TrendFiling) => (idx.get(f.id)?.get(topic)?.paragraphs ?? 0) > 0;
  return [...Map.groupBy(pairs, (p) => p.after.sector)]
    .map(([sector, list]) => ({
      sector,
      companies: list.length,
      before: list.filter((p) => has(p.before)).length,
      after: list.filter((p) => has(p.after)).length,
    }))
    .toSorted((a, b) => b.companies - a.companies || a.sector.localeCompare(b.sector));
}

/** One company's history: every filing we have, oldest first, with its rows by topic. */
export function companyTimeline(data: TrendData, ticker: string) {
  const idx = indexRows(data.rows);
  return data.filings
    .filter((f) => f.ticker === ticker)
    .toSorted((a, b) => a.year - b.year)
    .map((f) => ({ filing: f, usable: usable(f), rows: idx.get(f.id) ?? new Map<string, TrendRow>() }));
}
