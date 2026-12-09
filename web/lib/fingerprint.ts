// [CODE] The risk fingerprint: one petal per risk topic, always in the same place, so two
// companies can be compared in one look. Length = this company's new + rewritten paragraphs
// on the topic this year; colour = the topic's heat across all companies (lib/heat.ts).

export type Petal = {
  slug: string;
  name: string;
  fresh: number; // new + rewritten paragraphs on this topic in the latest 10-K
  total: number; // all paragraphs on this topic in the latest 10-K
  step: 1 | 2 | 3 | 4 | 5; // heat of the topic across all companies
};

type BodyParagraph = { status: string | null; topics: string[] };
type TopicInfo = { slug: string; name: string; step: 1 | 2 | 3 | 4 | 5 };

/** One petal per topic, in a fixed order (by slug), so every company's shape lines up. */
export function petalsOf(body: BodyParagraph[], topics: TopicInfo[]): Petal[] {
  const fresh = new Map<string, number>();
  const total = new Map<string, number>();
  for (const p of body) {
    const isFresh = p.status === "new" || p.status === "changed";
    for (const t of p.topics) {
      total.set(t, (total.get(t) ?? 0) + 1);
      if (isFresh) fresh.set(t, (fresh.get(t) ?? 0) + 1);
    }
  }
  return topics
    .toSorted((a, b) => a.slug.localeCompare(b.slug))
    .map((t) => ({ ...t, fresh: fresh.get(t.slug) ?? 0, total: total.get(t.slug) ?? 0 }));
}

/** The longest petal's count: pass the bigger of two companies to draw both on one scale. */
export const maxFresh = (petals: Petal[]) => Math.max(0, ...petals.map((p) => p.fresh));

/**
 * Petal length from 0 to 1. Square root, so one topic with 20 new paragraphs does not
 * shrink every other petal to nothing. 0 new paragraphs = 0 (drawn as a dot if mentioned).
 */
export function petalLength(fresh: number, max: number): number {
  if (fresh <= 0 || max <= 0) return 0;
  return 0.18 + 0.82 * Math.sqrt(Math.min(fresh, max) / max);
}

/** The topics with the longest petals, for the caption ("longest: AI, supply chain"). */
export function longest(petals: Petal[], n = 3): Petal[] {
  return petals.filter((p) => p.fresh > 0).toSorted((a, b) => b.fresh - a.fresh || b.step - a.step).slice(0, n);
}
