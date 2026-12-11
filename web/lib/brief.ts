// [CODE] The company brief (docs/proposals/2026-12-product-direction.md, step 2): two facts at the top of a
// company page, before the risk cards. What most of this year's new risk text is about, and the
// latest event worth knowing (an 8-K), with the AI reading "did they warn about it?" when there is one.
// No AI here: it picks from data the page already loads (the 10-K paragraphs and the timeline).
// Self-contained types (like lib/findings.ts), so the tests need no database.

export type BriefParagraph = { topics: string[]; status: string | null };
export type BriefFiling = { form: string; filed: string; items: string[]; reading?: unknown };

/** 8-K items that are risk events (pipeline/events.py RISK_ITEMS, same as lib/timeline.ts). */
const RISK = new Set(["1.02", "1.03", "1.05", "2.04", "2.05", "2.06", "3.01", "4.01", "4.02"]);
/** Other 8-K items worth a line: big agreements, buying or selling a business. Not 5.02 (a director
 *  or manager joined or left): ~1 in 4 of all 8-Ks, mostly routine, and it hid better lines. */
const NOTABLE = new Set(["1.01", "2.01"]);

export const READ_DAYS = 365; // an AI-read risk 8-K counts for a year
export const NOTABLE_DAYS = 120; // any other notable 8-K only while recent

/** The event line's label. "Big", not "latest": latestEvent skips routine filings (results,
 *  10-Qs, people changes), so a newer filing can sit on the timeline (NVDA, 2026-12-04). */
export const EVENT_LABEL = {
  en: (day: string) => `Latest big event · ${day}`,
  es: (day: string) => `Último hecho importante · ${day}`,
};

/** The day `n` days before `iso` ("2026-11-30"), as "YYYY-MM-DD" (UTC). */
export function daysBefore(iso: string, n: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - n);
  return d.toISOString().slice(0, 10);
}

/**
 * The 8-K to show (`filings` newest first): the newest risk 8-K the AI read in the last year;
 * otherwise the newest risk or notable 8-K of the last 120 days; otherwise null (no line).
 */
export function latestEvent<F extends BriefFiling>(filings: F[], today: string): F | null {
  const eightKs = filings.filter((f) => f.form === "8-K");
  const read = eightKs.find(
    (f) => f.reading && f.filed >= daysBefore(today, READ_DAYS) && f.items.some((i) => RISK.has(i)),
  );
  if (read) return read;
  return (
    eightKs.find(
      (f) => f.filed >= daysBefore(today, NOTABLE_DAYS) && f.items.some((i) => RISK.has(i) || NOTABLE.has(i)),
    ) ?? null
  );
}

/** The item numbers to describe, risk items first (an 8-K often lists 9.01 "exhibits" too). */
export function eventItems(items: string[]): string[] {
  const risk = items.filter((i) => RISK.has(i));
  const notable = items.filter((i) => NOTABLE.has(i));
  return [...risk, ...notable];
}

/**
 * The topics most of the new and rewritten paragraphs are about: the top 2 by paragraph count,
 * each with at least 2 paragraphs (one paragraph is not "most"). Ties keep the order of `order`
 * (the page's topic order), so the result is stable.
 */
export function newTextTopics(paras: BriefParagraph[], order: string[] = []): string[] {
  const count = new Map<string, number>();
  for (const p of paras) {
    if (p.status !== "new" && p.status !== "changed") continue;
    for (const t of p.topics) count.set(t, (count.get(t) ?? 0) + 1);
  }
  const rank = (t: string) => (order.includes(t) ? order.indexOf(t) : order.length);
  return [...count]
    .filter(([, n]) => n >= 2)
    .sort((a, b) => b[1] - a[1] || rank(a[0]) - rank(b[0]) || a[0].localeCompare(b[0]))
    .slice(0, 2)
    .map(([t]) => t);
}
