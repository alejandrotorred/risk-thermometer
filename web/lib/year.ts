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
