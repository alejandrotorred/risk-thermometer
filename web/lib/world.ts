// [CODE] The numbers of the "companies vs the world" chapter (/year/2026/world). No AI here.
// News data: lib/world-news.json (pipeline/world_export.py). Company data: lib/year.ts topicShifts.
//
// Timing rule (docs/proposals/2026-12-year-in-risk.md): a 10-K filed in early 2026 was written about
// 2025. So the fair comparison is 2025 news (vs 2024) with the newest 10-Ks (vs the ones before),
// and 2026 news (vs 2025) becomes a prediction for the next 10-Ks (most arrive in Feb 2027).

/** Average of the monthly values of one year (missing months skipped); 0 if none. */
export function yearAvg(values: (number | null)[], months: string[], year: number): number {
  const v = months.flatMap((m, i) => (m.startsWith(`${year}-`) && values[i] != null ? [values[i] as number] : []));
  return v.length ? v.reduce((s, x) => s + x, 0) / v.length : 0;
}

/** Change from a to b in whole %; null when a or b is missing. */
export function change(a: number | undefined, b: number | undefined): number | null {
  return a && b ? Math.round((b / a - 1) * 100) : null;
}

/** One source's change for one year vs the year before: monthly series (GDELT, indices) or one share per year. */
export function seriesChange(values: (number | null)[], months: string[], year: number): number | null {
  return change(yearAvg(values, months, year - 1), yearAvg(values, months, year));
}
export function sharesChange(byYear: Record<string, number>, year: number): number | null {
  return change(byYear[String(year - 1)], byYear[String(year)]);
}

export type Agreement = "all" | "most" | "split";
/** Do the sources agree on the direction of the change? all = every one up (or every one down);
 *  most = a clear majority; split = a tie, so the page makes no claim. Needs 2+ sources. */
export function agreement(changes: (number | null)[]): Agreement | null {
  const v = changes.filter((x): x is number => x != null);
  if (v.length < 2) return null;
  const up = v.filter((x) => x > 0).length;
  if (up === v.length || up === 0) return "all";
  return up * 2 === v.length ? "split" : "most";
}

export type Corner = "both" | "companiesAhead" | "newsAhead" | "quiet";
/** Which corner of the chart a risk sits in: news change (x) vs company text change (y). */
export function corner(news: number, tenk: number): Corner {
  if (news > 0) return tenk > 0 ? "both" : "newsAhead";
  return tenk > 0 ? "companiesAhead" : "quiet";
}

/** The prediction: the risks that got louder in the latest news year (top n), and the ones that got
 *  quieter (most negative first). A risk never appears in both lists. */
export function prediction<T extends { news26: number }>(rows: T[], n = 3): { up: T[]; down: T[] } {
  const sorted = rows.toSorted((a, b) => b.news26 - a.news26);
  return {
    up: sorted.filter((r) => r.news26 > 0).slice(0, n),
    down: sorted.filter((r) => r.news26 < 0).toReversed().slice(0, n),
  };
}
