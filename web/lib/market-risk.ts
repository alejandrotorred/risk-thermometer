// [CODE] Reading the bank VaR numbers for /bank-market-risk. No AI here.
// Data: lib/market-risk.json, written by pipeline/market_risk.py (every number is read from its
// table row by code and checked against the table's own sums). This file only picks and compares.
//
// Banks measure VaR differently (confidence level, holding period, what is included), so amounts are
// never compared between banks. Changes are compared only inside one bank, year against year.

export type Rec = {
  category: string;
  label: string | null;
  pattern: string;
  values: Record<string, number | null>;
  source: string | null;
  line: number | null;
  blanked?: boolean;
};

export type Check = { table: string; column: string; sum: number; total: number; passed: boolean };
export type Quote = { text: string; line: number };
export type Diff = {
  unchanged: number; changed: number; rewritten: number; new: number; removed: number;
  paragraphs_now: number; paragraphs_before: number;
  new_items: string[]; rewritten_items: string[]; removed_items: string[];
};
export type Bank = {
  ticker: string;
  name: string;
  filings: Record<"2025" | "2024", { url: string; filed: string }>;
  confidence: string | null;
  confidence_source: Quote | null;
  horizon: string | null;
  horizon_source: Quote | null;
  tables: Record<string, Rec[]>;
  checks: Check[];
  failed_tables: string[];
  total_line: number | null;
  why: (Quote & { no_cause: boolean }) | null;
  text: {
    section_2025: { from_line: number; to_line: number };
    section_2024: { from_line: number; to_line: number };
    diff: Diff;
  };
};

/** The five risk types the page compares, in display order. */
export const RISK_TYPES = ["interest_rate", "credit", "fx", "equity", "commodity"] as const;
export type RiskType = (typeof RISK_TYPES)[number];

/** Percent change from a to b, rounded to a whole number. null if either is missing or a is 0. */
export function pctChange(a: number | null | undefined, b: number | null | undefined): number | null {
  if (a == null || b == null || a === 0) return null;
  return Math.round((b / a - 1) * 100);
}

/** A value for one key (e.g. "2025.avg") from any table of the bank, for a record that matches. */
function pick(bank: Bank, key: string, match: (r: Rec) => boolean): { value: number; rec: Rec } | null {
  for (const recs of Object.values(bank.tables)) {
    for (const r of recs) {
      const v = r.values[key];
      if (match(r) && v != null) return { value: v, rec: r };
    }
  }
  return null;
}

/** Total average VaR, this year and last year. Morgan Stanley puts each year in its own table, so search all. */
export function totalAverages(bank: Bank): { prev: number | null; now: number | null } {
  const isTotal = (r: Rec) => r.category === "total";
  return {
    prev: pick(bank, "2024.avg", isTotal)?.value ?? null,
    now: pick(bank, "2025.avg", isTotal)?.value ?? null,
  };
}

/** The risk type whose average VaR moved most (in $ millions), among the five types the page compares. */
export function biggestMove(bank: Bank): { category: RiskType; label: string | null; prev: number; now: number; delta: number } | null {
  let best: { category: RiskType; label: string | null; prev: number; now: number; delta: number } | null = null;
  for (const cat of RISK_TYPES) {
    const match = (r: Rec) => r.category === cat;
    const prev = pick(bank, "2024.avg", match);
    const now = pick(bank, "2025.avg", match);
    if (!prev || !now) continue;
    const delta = now.value - prev.value;
    if (!best || Math.abs(delta) > Math.abs(best.delta)) {
      best = { category: cat, label: now.rec.label, prev: prev.value, now: now.value, delta };
    }
  }
  return best;
}

/** Checks that passed, out of all checks run (for the note under each table). */
export function checkSummary(bank: Bank): { passed: number; total: number } {
  return { passed: bank.checks.filter((c) => c.passed).length, total: bank.checks.length };
}
