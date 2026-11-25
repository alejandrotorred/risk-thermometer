// [CODE] The company event timeline (research idea #11): every 10-K, 10-Q and 8-K a company
// filed since 2023, sorted into lanes. Data: company_filings (pipeline/timeline.py) + the
// risk-section change counts of our 10-Ks. No prices, and never "caused": only "filed on".

export type TimelineFiling = {
  accession: string;
  form: "10-K" | "10-Q" | "8-K";
  filed: string; // "2026-10-31"
  items: string[]; // 8-K item numbers
  url: string;
  // 10-Ks we compared: risk paragraphs that are new or rewritten vs the year before.
  change?: { added: number; changed: number; body: number };
  // Risk 8-Ks read by the AI agent (pipeline/event_reader.py, table event_readings).
  reading?: EventReading;
};

export type Bi = { en: string; es: string };
export type ReadingStep = { tool: string; ok: boolean; doc?: string; query?: string };
export type EventReading = {
  what: Bi;
  why: Bi;
  quote: string; // exact words from the 8-K (code-checked)
  quoteUrl: string;
  warned: "yes" | "partly" | "no" | null; // null: no 10-K of ours before the event
  warnedText: Bi | null;
  tenkQuote: string | null; // exact words from the 10-K paragraph (code-checked)
  tenkYear: number | null;
  tenkUrl: string | null;
  steps: ReadingStep[];
};

export type Lane = "annual" | "quarterly" | "risk" | "results" | "leaders" | "deals" | "other";
export const LANES: Lane[] = ["annual", "quarterly", "risk", "results", "leaders", "deals", "other"];

// The risk 8-K items of the live feed (pipeline/events.py, RISK_ITEMS).
export const RISK_ITEMS = new Set(["1.02", "1.03", "1.05", "2.04", "2.05", "2.06", "3.01", "4.01", "4.02"]);
const DEALS = new Set(["1.01", "2.01", "2.03", "3.02"]);
// 9.01 = "exhibits attached": on almost every 8-K, it says nothing by itself.
const IGNORE = new Set(["9.01"]);

/** The lanes one filing shows in. An 8-K with several items can be in several lanes. */
export function lanesOf(f: Pick<TimelineFiling, "form" | "items">): Lane[] {
  if (f.form === "10-K") return ["annual"];
  if (f.form === "10-Q") return ["quarterly"];
  const out = new Set<Lane>();
  for (const i of f.items) {
    if (IGNORE.has(i)) continue;
    if (RISK_ITEMS.has(i)) out.add("risk");
    else if (i === "2.02") out.add("results");
    else if (i === "5.02") out.add("leaders");
    else if (DEALS.has(i)) out.add("deals");
    else out.add("other");
  }
  if (out.size === 0) out.add("other"); // an 8-K with only exhibits or no items listed
  return LANES.filter((l) => out.has(l));
}

/** Position of a date on the time axis, 0..1 (start = 0, end = 1). Dates are read in UTC. */
export function xOf(day: string, start: string, end: string): number {
  const t = (d: string) => Date.parse(`${d}T00:00:00Z`);
  const span = t(end) - t(start);
  if (span <= 0) return 1;
  return Math.min(1, Math.max(0, (t(day) - t(start)) / span));
}

/** 1 January of each year inside the axis, for the year ticks. */
export function yearTicks(start: string, end: string): { year: number; x: number }[] {
  const out = [];
  for (let y = Number(start.slice(0, 4)) + 1; y <= Number(end.slice(0, 4)); y++) {
    out.push({ year: y, x: xOf(`${y}-01-01`, start, end) });
  }
  return out;
}
