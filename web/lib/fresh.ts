// [CODE] Two homepage blocks built from data we already have (ideas 1 and 2 in
// docs/research/ideas-from-similar-sites.md):
// - "Just filed": the newest annual reports, with how much of their risk section is new.
// - "Cooling down" uses the fading themes of the Emerging page (fadingThemes in lib/data.ts):
//   word patterns, so every company counts, not only the ones with AI labels in both years.
import type { TrendData } from "./trends";

export type FreshFiling = {
  ticker: string;
  name: string;
  form: string;
  year: number;
  filed: string; // "2026-11-05"
  newParas: number;
  changedParas: number;
  hasPrevious: boolean; // false = first report we have for this company (nothing to compare)
};

/** The n most recently filed reports, newest first. */
export function justFiled(
  data: TrendData,
  changes: Record<number, { new: number; changed: number }>,
  n = 5,
): FreshFiling[] {
  const firstYear = new Map<string, number>();
  for (const f of data.filings) firstYear.set(f.ticker, Math.min(firstYear.get(f.ticker) ?? f.year, f.year));
  return data.filings
    .filter((f): f is typeof f & { filed: string } => !!f.filed)
    .toSorted((a, b) => b.filed.localeCompare(a.filed) || a.name.localeCompare(b.name))
    .slice(0, n)
    .map((f) => ({
      ticker: f.ticker,
      name: f.name,
      form: f.form,
      year: f.year,
      filed: f.filed,
      newParas: changes[f.id]?.new ?? 0,
      changedParas: changes[f.id]?.changed ?? 0,
      hasPrevious: (firstYear.get(f.ticker) ?? f.year) < f.year,
    }));
}
