// [CODE] The shape of a monthly report (table monthly_reports, made by
// pipeline/monthly_report.py) and small helpers for its page. No AI here.
import type { Locale } from "./i18n";

export type Fact = { id: string; key: string; en: string; es: string };
export type Sentence = { text: string; facts: string[] };
export type Summary = { headline: string; sentences: Sentence[] };

export type ReportFiling = {
  ticker: string;
  company: string;
  sector: string;
  filed: string;
  url: string;
  share_moved: number;
  new: number;
  changed: number;
  body: number;
};
export type ReportEvent = { company: string; items: string[]; filed: string; url: string };
/** One 8-K kind's rate per checked day, this month vs last month. */
export type EventMove = { item: string; now: number; prev: number; now_rate: number; prev_rate: number; dir: "up" | "down" };
export type ReportTopicChange = {
  company: string;
  ticker: string;
  topic: string;
  new: number;
  changed: number;
  paragraphs: number;
};

export type ReportFacts = {
  month: string; // "2026-11-01"
  items: Fact[];
  filings: ReportFiling[];
  rewrites: ReportTopicChange[];
  new_topics: ReportTopicChange[];
  eightk: {
    days: number;
    total: number;
    types: [string, number][];
    severe: ReportEvent[];
    ours: ReportEvent[];
    prev_total: number;
    prev_days: number;
    // Added 2026-12-08 (older reports may lack them):
    serious?: number; // reports with at least one non-routine item
    routine?: number;
    routine_items?: string[]; // "3.01", "1.02", "4.01": mostly paperwork
    moves?: EventMove[]; // serious kinds that grew or fell clearly since last month
  };
  topics: { topic: string; added: number; mention: number }[];
  companies: number;
  read: number; // share of the latest 10-Ks' risk paragraphs with an AI label (0-1)
};

export type Report = {
  month: string; // "2026-11"
  status: "draft" | "final";
  generated_at: string;
  facts: ReportFacts;
  summary: Record<Locale, Summary>;
  writer: "ai" | "code";
  model: string | null;
};

export type ReportListItem = { month: string; status: Report["status"]; headline: Record<Locale, string> };

/** "2026-11" -> true. Anything else (a typo, a path trick) -> false. */
export const isMonth = (s: string) => /^\d{4}-(0[1-9]|1[0-2])$/.test(s);

/** "2026-11" -> "November 2026" / "noviembre de 2026". */
export function monthName(lang: Locale, month: string): string {
  const d = new Date(`${month}-01T00:00:00Z`);
  return d.toLocaleDateString(lang === "en" ? "en" : "es-419", { month: "long", year: "numeric", timeZone: "UTC" });
}

/** Fact ids cited in the summary that really exist, in order of first use (F2 -> 1, F5 -> 2...). */
export function citedFacts(summary: Summary, facts: Fact[]): string[] {
  const known = new Set(facts.map((f) => f.id));
  const out: string[] = [];
  for (const s of summary.sentences) for (const id of s.facts) if (known.has(id) && !out.includes(id)) out.push(id);
  return out;
}
