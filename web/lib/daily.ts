// [CODE] "Risk of the day" (docs/research-live-and-for-everyone.md, idea 5): one risk a day,
// picked by the date from our own data, so the homepage has a visible daily rhythm.
// No AI text: the headline is a template filled with live numbers, the explanation is the
// same reviewed copy as the Topics and Emerging pages. So no "AI-drafted" label is needed.
//
// How the pick works:
//   1. If the newest day of 8-K events has a cybersecurity incident (item 1.05), that is the
//      risk of the day: it is the most "this just happened" fact we have.
//   2. Otherwise the date chooses from a fixed rotation that mixes topics and word themes,
//      so two days in a row are never the same kind, and every risk gets its turn.
// Same date = same card for every visitor (UTC day).

export type DailyTopic = { slug: string; mentions: number; added: number };
export type DailyTheme = { key: string; before: number; after: number; cosBefore: number; cosAfter: number };
export type DailyEvent = { company: string; ticker: string | null; filed: string; items: string[]; url: string };

export type RiskOfDay =
  | { kind: "topic"; slug: string; mentions: number; added: number; total: number }
  | { kind: "theme"; key: string; before: number; after: number; cosBefore: number; cosAfter: number; companies: number }
  | { kind: "cyber"; day: string; events: DailyEvent[] };

export const CYBER_ITEM = "1.05"; // 8-K item: "Material Cybersecurity Incidents"

/** Days since 1 Jan 1970 (UTC): the same number for every visitor all day. */
export const dayNumber = (d: Date) => Math.floor(d.getTime() / 86_400_000);

export function pickRiskOfDay(
  today: Date,
  topics: DailyTopic[],
  themes: DailyTheme[],
  events: DailyEvent[],
  total: number,
  companies: number,
): RiskOfDay | null {
  // 1. A cyber incident on the newest day with events (events are newest first).
  const newest = events[0]?.filed;
  const cyber = events.filter((e) => e.filed === newest && e.items.includes(CYBER_ITEM));
  if (cyber.length > 0) return { kind: "cyber", day: newest!, events: cyber };

  // 2. The rotation: topics someone mentions, and themes whose numbers moved, interleaved.
  //    Sorted by key, so the order does not depend on the database's row order.
  const ts = topics.filter((t) => t.mentions > 0).toSorted((a, b) => a.slug.localeCompare(b.slug));
  const hs = themes.filter((t) => t.before !== t.after).toSorted((a, b) => a.key.localeCompare(b.key));
  const pool: RiskOfDay[] = [];
  for (let i = 0; i < Math.max(ts.length, hs.length); i++) {
    if (ts[i]) pool.push({ kind: "topic", ...ts[i], total });
    if (hs[i]) pool.push({ kind: "theme", ...hs[i], companies });
  }
  if (pool.length === 0) return null;
  return pool[dayNumber(today) % pool.length];
}

/** "n of total companies mention it, up from prev last year" for one topic. Only companies whose
 *  latest AND previous 10-K both have AI topic labels count, so the two years compare like with
 *  like (an unlabelled older report would look like "no mention" and fake a rise). */
export type MentionYoY = { n: number; prev: number; total: number };
export function mentionsYoY(
  filings: { id: number; ticker: string; form: string; year: number; labelled: number }[],
  rows: { filing: number; topic: string; paragraphs: number }[],
  slug: string,
): MentionYoY {
  const has = new Set(rows.filter((r) => r.topic === slug && r.paragraphs > 0).map((r) => r.filing));
  const byCo = new Map<string, { id: number; year: number; labelled: number }[]>();
  for (const f of filings) if (f.form === "10-K") byCo.set(f.ticker, [...(byCo.get(f.ticker) ?? []), f]);
  let n = 0, prev = 0, total = 0;
  for (const fs of byCo.values()) {
    const [now, before] = fs.toSorted((a, b) => b.year - a.year);
    if (!now?.labelled || !before?.labelled) continue;
    total++;
    if (has.has(now.id)) n++;
    if (has.has(before.id)) prev++;
  }
  return { n, prev, total };
}

/** The year-over-year line may speak for the whole site only when it covers nearly all of it.
 *  Today 44 of 58 companies have an unlabelled older 10-K, so the like-for-like count covers 14
 *  and read as "14 of 14 companies" next to "our 58" (Criterio, 2026-12-07). Below 90% the
 *  homepage falls back to this year's count over every company. */
export const YOY_MIN_SHARE = 0.9;
export function yoyCoversSite(yoy: MentionYoY | undefined, companies: number): yoy is MentionYoY {
  return !!yoy && companies > 0 && yoy.total >= YOY_MIN_SHARE * companies;
}
