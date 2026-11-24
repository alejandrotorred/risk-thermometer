// [CODE] "Which risks affect me?" (docs/research-live-and-for-everyone.md, idea 2). Pure functions,
// tested in lib/affects.test.mts. Runs in the visitor's browser: their choices are never sent.
//
// The visitor picks the sector they work in and/or companies in their life. We count, among those
// companies, which risks they ADDED new text about in their latest annual report (the site's heat,
// design.md section 3), and compare with all the companies we follow.
//
// Honesty rules (research doc, section 5):
//  - Counts of what companies WROTE, never a probability that something happens to the visitor.
//  - Relative words ("more than most", "about the same") only, always next to the real counts.
//  - No holdings, amounts or "safer / riskier company" rankings.

export type GridLike = {
  companies: { ticker: string; name: string; sector: string }[];
  topics: { slug: string; name: string }[];
  mentions: Record<string, string[]>; // topic -> tickers that mention it (latest 10-K)
  added: Record<string, string[]>; // topic -> tickers that added new text about it
};

export type Level = "more" | "same" | "less";

export type TopicResult = {
  slug: string;
  name: string;
  added: number; // companies in the group that added new text
  mentioned: number; // ...that mention it at all
  group: number; // companies in the group
  share: number; // added / group
  allShare: number; // the same share across every company we follow
  level: Level;
  addedBy: string[]; // tickers, for "including Apple, Nike"
};

/** A difference of 15 points or more counts as "more" or "less"; below that, "about the same". */
export const LEVEL_GAP = 0.15;
/** Below this many companies a result is a small sample: the page says so. */
export const SMALL_GROUP = 5;
export const MAX_PICKS = 5;

/** The companies that stand for the visitor: every company in their sector + the ones they picked. */
export function groupOf(grid: GridLike, sector: string | null, picked: string[]): string[] {
  const set = new Set(grid.companies.filter((c) => c.sector === sector).map((c) => c.ticker));
  for (const t of picked.slice(0, MAX_PICKS)) if (grid.companies.some((c) => c.ticker === t)) set.add(t);
  return [...set].toSorted();
}

export function levelOf(share: number, allShare: number): Level {
  if (share - allShare >= LEVEL_GAP) return "more";
  if (allShare - share >= LEVEL_GAP) return "less";
  return "same";
}

/** Every topic for this group, the most-added first (ties: more mentions, then A to Z). */
export function affects(grid: GridLike, group: string[]): TopicResult[] {
  if (group.length === 0) return [];
  const g = new Set(group);
  const all = grid.companies.length || 1;
  return grid.topics
    .filter((t) => t.slug !== "other")
    .map((t) => {
      const addedBy = (grid.added[t.slug] ?? []).filter((x) => g.has(x)).toSorted();
      const mentioned = (grid.mentions[t.slug] ?? []).filter((x) => g.has(x)).length;
      const share = addedBy.length / group.length;
      const allShare = (grid.added[t.slug]?.length ?? 0) / all;
      return {
        slug: t.slug, name: t.name, added: addedBy.length, mentioned, group: group.length,
        share, allShare, level: levelOf(share, allShare), addedBy,
      };
    })
    .toSorted((a, b) => b.added - a.added || b.mentioned - a.mentioned || a.slug.localeCompare(b.slug));
}

/** The topics a country is named with: its top `n` AI topic labels by paragraphs. */
export function countryTopics(topics: Record<string, number>, n = 2): string[] {
  return Object.entries(topics)
    .filter(([slug]) => slug !== "other")
    .toSorted((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, n)
    .map(([slug]) => slug);
}
