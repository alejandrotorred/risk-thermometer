// [CODE] The Compare page: two companies side by side, risk by risk. Pure counting on
// two company reports (getCompanyReport, already cached), so no new database query.
import type { Company, CompanyReport, Paragraph } from "./data";

export type State = "added" | "mentions" | "none"; // same three states as the Sectors treemap

/** One company's side of one risk. */
export type Side = {
  state: State;
  paragraphs: number; // body paragraphs labelled with this risk in the latest 10-K
  added: number; // ...of which are new this year
  quote: Paragraph | null; // the best new paragraph about it (only when state = "added")
};

export type RiskRow = { slug: string; name: string; a: Side; b: Side };

export type Pair = {
  rows: RiskRow[]; // both added first, then only one, then the rest
  onlyA: RiskRow[]; // A added new text, B did not
  onlyB: RiskRow[];
  both: RiskRow[];
};

/** Suggested pairs (same industry). Only the ones whose two companies are in the database are shown. */
export const SUGGESTED: [string, string][] = [
  ["NVDA", "AMD"], ["KO", "PG"], ["AAPL", "MSFT"], ["XOM", "CVX"], ["GOOGL", "META"],
  ["JPM", "GS"], ["PFE", "JNJ"], ["NFLX", "DIS"], ["AMZN", "WMT"], ["INTC", "AMD"],
  ["QCOM", "AVGO"], ["BA", "CAT"],
];

/** Who to compare a company with: its suggested partner, else the first company in its sector. */
export function peerOf(ticker: string, sector: string, companies: Company[]): Company | undefined {
  const have = new Map(companies.map((c) => [c.ticker, c]));
  for (const [a, b] of SUGGESTED) {
    if (a === ticker && have.has(b)) return have.get(b);
    if (b === ticker && have.has(a)) return have.get(a);
  }
  return companies.toSorted((x, y) => x.ticker.localeCompare(y.ticker)).find((c) => c.sector === sector && c.ticker !== ticker);
}

/** "nvda-vs-amd" <-> ["NVDA", "AMD"]. Lower case in the address, like most sites. */
export const pairSlug = (a: string, b: string) => `${a}-vs-${b}`.toLowerCase();
export function parsePair(slug: string): [string, string] | null {
  const m = /^([a-z.]{1,6})-vs-([a-z.]{1,6})$/.exec(slug.toLowerCase());
  return m && m[1] !== m[2] ? [m[1].toUpperCase(), m[2].toUpperCase()] : null;
}

// Best quote first: a whole sentence (starts with a capital letter, not a page-break fragment
// like ", or Groq"), not the 10-K's bullet-point summary, then readable length (as in
// schema_views.sql), then the earliest.
const readable = (p: Paragraph) =>
  (/^[“"]?[A-Z]/.test(p.text) ? 0 : 4) + (p.text.includes("•") ? 2 : 0) + (p.text.length >= 250 && p.text.length <= 900 ? 0 : 1);

/** used: paragraphs already quoted on this page, so one paragraph about two risks is shown once. */
function side(report: CompanyReport, slug: string, used: Set<number>): Side {
  const about = report.paragraphs.filter((p) => p.kind === "body" && p.topics.includes(slug));
  const fresh = about.filter((p) => p.status === "new");
  const best = fresh.toSorted((x, y) => readable(x) - readable(y) || x.position - y.position);
  const quote = best.find((p) => !used.has(p.position)) ?? best[0] ?? null;
  if (quote) used.add(quote.position);
  return {
    state: fresh.length ? "added" : about.length ? "mentions" : "none",
    paragraphs: about.length,
    added: fresh.length,
    quote,
  };
}

/** topics: every risk shown on the site, names already in the page's language. */
export function comparePair(a: CompanyReport, b: CompanyReport, topics: { slug: string; name: string }[]): Pair {
  // Rarest risks first, so they get first pick of the quotes (a company's common paragraph
  // is then kept for the risk that has no other).
  const fewest = (slug: string, r: CompanyReport) =>
    r.paragraphs.filter((p) => p.status === "new" && p.topics.includes(slug)).length;
  const usedA = new Set<number>();
  const usedB = new Set<number>();
  const rows = topics
    .toSorted((x, y) => fewest(x.slug, a) + fewest(x.slug, b) - (fewest(y.slug, a) + fewest(y.slug, b)))
    .map((t) => ({ ...t, a: side(a, t.slug, usedA), b: side(b, t.slug, usedB) }));
  const isAdded = (s: Side) => s.state === "added";
  const rank = (r: RiskRow) => (isAdded(r.a) && isAdded(r.b) ? 0 : isAdded(r.a) || isAdded(r.b) ? 1 : 2);
  const sorted = rows.toSorted(
    (x, y) => rank(x) - rank(y) || y.a.added + y.b.added - (x.a.added + x.b.added) || x.name.localeCompare(y.name),
  );
  return {
    rows: sorted,
    onlyA: sorted.filter((r) => isAdded(r.a) && !isAdded(r.b)),
    onlyB: sorted.filter((r) => isAdded(r.b) && !isAdded(r.a)),
    both: sorted.filter((r) => isAdded(r.a) && isAdded(r.b)),
  };
}

/** Shorten a quote to whole sentences, about `max` characters (never cuts a word). */
export function clip(raw: string, max = 420): string {
  let text = raw
    .replace(/[ \t]{2,}/g, " ") // runs of spaces (left by page breaks in the filing)
    .trim()
    .replace(/\s*•\s*/g, "\n• ") // the 10-K's bullet summary: one per line
    .trim();
  // A paragraph cut by a page break (", or Groq, that ..." or "“reasonable,” ..."):
  // start at its first whole sentence.
  if (!/^([“"]?[A-Z]|•)/.test(text)) {
    const start = text.search(/[.!?]\s+[A-Z]/);
    if (start > 0) text = "… " + text.slice(start + 1).trim();
  }
  if (text.length <= max) return text;
  // A sentence ends at . ! or ? followed by a space and a capital letter, so "Inc., or" is not an end.
  const sentences = text.split(/(?<=[.!?])\s+(?=[A-Z“"•])/);
  let out = "";
  for (const s of sentences) {
    if (out && (out + " " + s).length > max) break;
    out = out ? `${out}${s.startsWith("•") ? "\n" : " "}${s}` : s;
  }
  if (out && out.length <= max * 1.3) return out + (out.length < text.length ? " …" : "");
  return text.slice(0, text.lastIndexOf(" ", max)) + " …";
}
