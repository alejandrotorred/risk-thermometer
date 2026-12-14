// [CODE] The numbers of the year review page (/year/2026). No AI here: the AI only labelled the
// paragraphs with topics, earlier, in the pipeline. Everything below is counting.
//
// Rising and falling: almost every company mentions almost every risk in both years, so "share of
// companies that mention it" barely moves (measured 2026-12-11). What moves is HOW MUCH they write.
// So per topic we count, like for like (only companies whose two 10-Ks are both labelled):
//   before / after = risk-section paragraphs about it, previous vs latest 10-K
//   more / fewer   = companies that wrote more / fewer paragraphs about it than the year before
// Ranking uses more - fewer (how widespread the move is), so one big company can't decide it alone.

/** A 10-K counts as labelled when the AI gave topics to at least this share of its paragraphs. */
export const LABELLED_SHARE = 0.9;

export type FilingStat = { ticker: string; rank: number; body: number; labelled: number };
export type FilingTopic = { ticker: string; rank: number; topic: string; paragraphs: number };
export type TopicShift = { slug: string; before: number; after: number; more: number; fewer: number };

/** Tickers whose latest (rank 1) and previous (rank 2) 10-Ks are both labelled. */
export function comparableTickers(stats: FilingStat[]): string[] {
  const ok = (r: FilingStat) => r.body > 0 && r.labelled >= LABELLED_SHARE * r.body;
  const now = new Set(stats.filter((r) => r.rank === 1 && ok(r)).map((r) => r.ticker));
  return [...new Set(stats.filter((r) => r.rank === 2 && ok(r) && now.has(r.ticker)).map((r) => r.ticker))].toSorted();
}

export function topicShifts(stats: FilingStat[], rows: FilingTopic[]): { companies: number; topics: TopicShift[] } {
  const tickers = comparableTickers(stats);
  const keep = new Set(tickers);
  // topic -> ticker -> [previous, latest] paragraphs
  const per = new Map<string, Map<string, [number, number]>>();
  for (const r of rows) {
    if (!keep.has(r.ticker) || (r.rank !== 1 && r.rank !== 2) || r.topic === "other") continue;
    const byCo = per.get(r.topic) ?? new Map<string, [number, number]>();
    const pair = byCo.get(r.ticker) ?? [0, 0];
    pair[r.rank === 2 ? 0 : 1] += r.paragraphs;
    byCo.set(r.ticker, pair);
    per.set(r.topic, byCo);
  }
  const topics = [...per].map(([slug, byCo]) => {
    let before = 0, after = 0, more = 0, fewer = 0;
    for (const [b, a] of byCo.values()) {
      before += b;
      after += a;
      if (a > b) more++;
      if (a < b) fewer++;
    }
    return { slug, before, after, more, fewer };
  });
  return { companies: tickers.length, topics: topics.toSorted(byMove) };
}

/** Widest rise first: net companies writing more, then the paragraph change, then the name. */
export function byMove(a: TopicShift, b: TopicShift): number {
  return b.more - b.fewer - (a.more - a.fewer) || pctChange(b) - pctChange(a) || a.slug.localeCompare(b.slug);
}

/** Paragraph change in whole %; 0 when there was nothing before. */
export function pctChange(t: { before: number; after: number }): number {
  return t.before ? Math.round((t.after / t.before - 1) * 100) : 0;
}

/** The top 3 risers and the bottom 3, never the same topic twice, never a topic that didn't move
 *  the way its list says (a "falling" topic needs more companies writing less than more). */
export function risersAndFallers(topics: TopicShift[], n = 3): { up: TopicShift[]; down: TopicShift[] } {
  const sorted = topics.toSorted(byMove);
  const up = sorted.filter((t) => t.more > t.fewer).slice(0, n);
  const down = sorted.filter((t) => t.fewer > t.more && !up.includes(t)).toReversed().slice(0, n);
  return { up, down };
}

// ---- 8-K events by month -------------------------------------------------------------------

/** Kinds that are mostly paperwork (same list as pipeline/monthly_report.py ROUTINE_8K):
 *  3.01 stock exchange notice, 1.02 ended contract, 4.01 auditor change. */
export const ROUTINE_8K = new Set(["3.01", "1.02", "4.01"]);

export type EventRow = { filed_at: string; items: string[] };
export type MonthEvents = { month: string; days: number; serious: number; routine: number };

/** Per calendar month of `year`: checked days, and 8-Ks with at least one serious item vs only
 *  routine ones. A month with no checked day is still listed (days 0), so the chart has 12 slots. */
export function eventsByMonth(year: number, events: EventRow[], days: string[]): MonthEvents[] {
  const months = Array.from({ length: 12 }, (_, i) => ({
    month: `${year}-${String(i + 1).padStart(2, "0")}`, days: 0, serious: 0, routine: 0,
  }));
  const slot = (d: string) => (d.startsWith(`${year}-`) ? months[Number(d.slice(5, 7)) - 1] : undefined);
  for (const d of days) {
    const m = slot(d);
    if (m) m.days++;
  }
  for (const e of events) {
    const m = slot(e.filed_at);
    if (!m) continue;
    if (e.items.some((i) => !ROUTINE_8K.has(i))) m.serious++;
    else m.routine++;
  }
  return months;
}

/** Serious 8-Ks per checked day, one decimal (months with more checked days compare fairly). */
export function perDay(m: MonthEvents): number {
  return m.days ? Math.round((m.serious / m.days) * 10) / 10 : 0;
}

/** Count of each serious item over the year, biggest first (e.g. how many cyberattack 8-Ks). */
export function seriousItems(events: EventRow[]): { item: string; n: number }[] {
  const n = new Map<string, number>();
  for (const e of events) for (const i of new Set(e.items)) if (!ROUTINE_8K.has(i)) n.set(i, (n.get(i) ?? 0) + 1);
  return [...n].map(([item, k]) => ({ item, n: k })).toSorted((a, b) => b.n - a.n || a.item.localeCompare(b.item));
}

// ---- The rarest new sentence ----------------------------------------------------------------

export type RareCandidate = {
  id: number; ticker: string; text: string; status: string | null; topics: string[]; maxSim: number;
};

/** The most specific NEW paragraph (no other company writes anything close), from a rising topic
 *  when possible, of a readable length. Lowest similarity to any other company wins. */
export function rarest(cands: RareCandidate[], rising: string[]): RareCandidate | null {
  const readable = cands.filter((c) => c.status === "new" && c.text.length >= 200 && c.text.length <= 700);
  const order = (a: RareCandidate, b: RareCandidate) => a.maxSim - b.maxSim || a.id - b.id;
  const fromRising = readable.filter((c) => c.topics.some((t) => rising.includes(t))).toSorted(order);
  return fromRising[0] ?? readable.toSorted(order)[0] ?? null;
}

// ---- The 2026 story page: AI spotlight, report calendar, warned vs happened -----------------

export type FiledRow = { ticker: string; form: string; filed_at: string; items: string[]; url: string };
export type YearCompany = { ticker: string; name: string; sector: string };
export type CoChange = { ticker: string; name: string; before: number; after: number };

/** Risk 8-K items (pipeline/events.py RISK_ITEMS, same as lib/timeline.ts). Serious = not routine. */
export const RISK_8K = new Set(["1.02", "1.03", "1.05", "2.04", "2.05", "2.06", "3.01", "4.01", "4.02"]);
export const isSerious = (items: string[]) => items.some((i) => RISK_8K.has(i) && !ROUTINE_8K.has(i));
/** Sectors shown as "tech and internet" in the AI spotlight. */
export const TECH_SECTORS = new Set(["Technology", "Communication"]);
const AI = "artificial-intelligence";

/** One topic's paragraphs per comparable company: previous vs newest 10-K. */
export function perCompany(stats: FilingStat[], rows: FilingTopic[], topic: string, companies: YearCompany[]): CoChange[] {
  const keep = new Set(comparableTickers(stats));
  const nameOf = new Map(companies.map((c) => [c.ticker, c.name]));
  const pairs = new Map<string, [number, number]>([...keep].map((t) => [t, [0, 0]]));
  for (const r of rows) {
    const p = pairs.get(r.ticker);
    if (!p || r.topic !== topic || (r.rank !== 1 && r.rank !== 2)) continue;
    p[r.rank === 2 ? 0 : 1] += r.paragraphs;
  }
  return [...pairs].map(([ticker, [before, after]]) => ({ ticker, name: nameOf.get(ticker) ?? ticker, before, after }));
}

export type AiSpotlight = {
  before: number; after: number; more: number; fewer: number; comparable: number;
  mentionNow: number; total: number; tech: CoChange[]; rest: CoChange[];
};

/** The AI section: totals at comparable companies, how many mention AI now, and the companies to
 *  draw (tech: the biggest AI writers; everyone else: the biggest risers). */
export function aiSpotlight(stats: FilingStat[], rows: FilingTopic[], companies: YearCompany[]): AiSpotlight {
  const cos = perCompany(stats, rows, AI, companies);
  const sectorOf = new Map(companies.map((c) => [c.ticker, c.sector]));
  const mentioning = new Set(rows.filter((r) => r.rank === 1 && r.topic === AI && r.paragraphs > 0).map((r) => r.ticker));
  const moved = cos.filter((c) => c.after !== c.before);
  const isTech = (c: CoChange) => TECH_SECTORS.has(sectorOf.get(c.ticker) ?? "");
  return {
    before: cos.reduce((s, c) => s + c.before, 0),
    after: cos.reduce((s, c) => s + c.after, 0),
    more: cos.filter((c) => c.after > c.before).length,
    fewer: cos.filter((c) => c.after < c.before).length,
    comparable: cos.length,
    mentionNow: mentioning.size,
    total: new Set(stats.filter((s) => s.rank === 1).map((s) => s.ticker)).size,
    tech: moved.filter(isTech).toSorted((a, b) => Math.max(b.before, b.after) - Math.max(a.before, a.after)).slice(0, 8),
    rest: moved.filter((c) => !isTech(c)).toSorted((a, b) => b.after - b.before - (a.after - a.before) || b.after - a.after).slice(0, 9),
  };
}

/** Newest 10-K per company, by filing month: 13 slots, December of the year before to December. */
export function tenkCalendar(filed: FiledRow[], year: number): { month: string; tickers: string[] }[] {
  const newest = new Map<string, string>();
  for (const f of filed) if (f.form === "10-K" && f.filed_at > (newest.get(f.ticker) ?? "")) newest.set(f.ticker, f.filed_at);
  const slots = [`${year - 1}-12`, ...Array.from({ length: 12 }, (_, i) => `${year}-${String(i + 1).padStart(2, "0")}`)];
  return slots.map((month) => ({
    month,
    tickers: [...newest].filter(([, d]) => d.startsWith(month)).toSorted((a, b) => a[1].localeCompare(b[1])).map(([t]) => t),
  }));
}

export type SeriousFiling = { ticker: string; name: string; filed_at: string; items: string[]; url: string };
/** Per month of `year`: our companies' 10-Ks and 8-Ks, and the serious 8-Ks themselves. */
export function warnedHappened(filed: FiledRow[], year: number, companies: YearCompany[]) {
  const nameOf = new Map(companies.map((c) => [c.ticker, c.name]));
  const months = Array.from({ length: 12 }, (_, i) => ({ month: `${year}-${String(i + 1).padStart(2, "0")}`, tenk: 0, eightK: 0, serious: [] as SeriousFiling[] }));
  let routine = 0;
  for (const f of filed) {
    if (!f.filed_at.startsWith(`${year}-`)) continue;
    const m = months[Number(f.filed_at.slice(5, 7)) - 1];
    if (f.form === "10-K") m.tenk++;
    if (f.form !== "8-K") continue;
    m.eightK++;
    if (isSerious(f.items)) m.serious.push({ ticker: f.ticker, name: nameOf.get(f.ticker) ?? f.ticker, filed_at: f.filed_at, items: f.items, url: f.url });
    else if (f.items.some((i) => ROUTINE_8K.has(i))) routine++;
  }
  return { months, routine, total8k: months.reduce((s, m) => s + m.eightK, 0), serious: months.flatMap((m) => m.serious) };
}

/** The topic an annual report would warn under for a serious 8-K item (none for restructuring). */
export const ITEM_TOPIC: Record<string, string> = {
  "1.05": "cybersecurity", "4.02": "financial", "2.06": "financial", "1.03": "financial", "2.04": "financial",
};

export type WarnedPair = { event: SeriousFiling; item: string; topic: string; paragraphs: number; total: number; tenkFiled: string };
/** "Warned vs happened": for each serious 8-K, the annual report (10-K) the company filed before (not on the day of)
 *  the event (its newest one, or the one before) and how many of its risk paragraphs were on the
 *  matching topic. Only fully labelled reports, and only if the topic was there (it warned). */
export function warnedPairs(serious: SeriousFiling[], filed: FiledRow[], stats: FilingStat[], rows: FilingTopic[]): WarnedPair[] {
  const out: WarnedPair[] = [];
  for (const e of serious) {
    const item = e.items.find((i) => ITEM_TOPIC[i]);
    if (!item) continue;
    const tenks = filed.filter((f) => f.ticker === e.ticker && f.form === "10-K").map((f) => f.filed_at).toSorted().toReversed();
    const rank = tenks[0] && tenks[0] < e.filed_at ? 1 : tenks[1] && tenks[1] < e.filed_at ? 2 : 0; // filed the same day is not a warning
    const st = stats.find((r) => r.ticker === e.ticker && r.rank === rank);
    if (!rank || !st || st.body === 0 || st.labelled < LABELLED_SHARE * st.body) continue;
    const topic = ITEM_TOPIC[item];
    const paragraphs = rows.filter((r) => r.ticker === e.ticker && r.rank === rank && r.topic === topic).reduce((s, r) => s + r.paragraphs, 0);
    if (paragraphs > 0) out.push({ event: e, item, topic, paragraphs, total: st.body, tenkFiled: tenks[rank - 1] });
  }
  return out.toSorted((a, b) => b.paragraphs / b.total - a.paragraphs / a.total);
}

/** World news per risk (lib/world-news.json, GDELT share of all articles, one value per month).
 *  pct = this year's monthly average vs last year's, in whole %; peak = index of the loudest month of the
 *  whole series (all years), so a risk that peaked before this year shows its peak in the grey part. */
export function newsYear(monthly: (number | null)[], months: string[], year: number): { pct: number; peak: number } | null {
  const avg = (y: number) => {
    const v = months.flatMap((m, i) => (m.startsWith(`${y}-`) && monthly[i] != null ? [monthly[i] as number] : []));
    return v.length ? v.reduce((s, x) => s + x, 0) / v.length : 0;
  };
  const before = avg(year - 1), now = avg(year);
  if (!before || !now) return null;
  let peak = -1;
  months.forEach((_, i) => {
    if (monthly[i] != null && (peak < 0 || (monthly[i] as number) > (monthly[peak] as number))) peak = i;
  });
  return { pct: Math.round((now / before - 1) * 100), peak };
}
