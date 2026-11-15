// [CODE] All the questions the website asks the database live here, so pages
// stay simple and every query is in one place.
//
// "use cache" + cacheLife("hours"): the data changes at most once a day, so
// Next.js keeps each answer for hours instead of asking Ireland on every visit.
import { cacheLife } from "next/cache";
import { db } from "./supabase";

// Types = the shape of the data each function returns (like a table's columns).
export type Company = { ticker: string; name: string; sector: string };

export type Status = "unchanged" | "minor" | "changed" | "new" | "removed";

export type Paragraph = {
  position: number;
  kind: "title" | "body";
  category: string | null;
  text: string;
  topics: string[]; // topic slugs, e.g. ["supply-chain"]
  status: Status | null;
  oldText: string | null; // last year's version, for "changed" and "minor"
};

export type CompanyReport = {
  company: Company;
  newYear: number;
  oldYear: number | null;
  url: string | null;
  paragraphs: Paragraph[]; // this year's 10-K, in order
  removed: Paragraph[]; // last year's paragraphs that are gone
};

/**
 * A linked row can arrive as one object or as a list. Without our table types,
 * supabase-js always GUESSES "list"; for a link to exactly one row (like a comparison
 * row's old paragraph) the database really sends one object. Accept both.
 */
function one<T>(x: T | T[] | null | undefined): T | undefined {
  return Array.isArray(x) ? x[0] : (x ?? undefined);
}

/** The 30 companies, sorted by sector then name. */
export async function getCompanies(): Promise<Company[]> {
  "use cache";
  cacheLife("hours");
  const { data, error } = await db
    .from("companies")
    .select("ticker, name, sector")
    .order("sector")
    .order("name");
  if (error) throw new Error(`getCompanies: ${error.message}`);
  return data;
}

/** Topic slug -> display name, e.g. "supply-chain" -> "Supply chain". */
export async function getTopicNames(): Promise<Record<string, string>> {
  "use cache";
  cacheLife("hours");
  const { data, error } = await db.from("topics").select("slug, name");
  if (error) throw new Error(`getTopicNames: ${error.message}`);
  return Object.fromEntries(data.map((t) => [t.slug, t.name]));
}

/** One company's two latest 10-Ks, compared paragraph by paragraph. null = unknown ticker. */
export async function getCompanyReport(ticker: string): Promise<CompanyReport | null> {
  "use cache";
  cacheLife("hours");

  // 1. The company and its filings, newest first.
  const { data: company, error: e1 } = await db
    .from("companies")
    .select("id, ticker, name, sector, filings(id, fiscal_year, url)")
    .eq("ticker", ticker.toUpperCase())
    .maybeSingle(); // 0 rows -> null instead of an error
  if (e1) throw new Error(`getCompanyReport(${ticker}): ${e1.message}`);
  if (!company) return null;
  const filings = [...company.filings].sort((a, b) => b.fiscal_year - a.fiscal_year);
  const [latest, previous] = filings;

  // 2. This year's paragraphs, with their topics and their comparison row.
  //    paragraph_diff points to paragraphs twice (old and new), so
  //    "!new_paragraph_id" says which link to follow.
  const { data: rows, error: e2 } = await db
    .from("paragraphs")
    .select(
      `position, kind, category, text,
       paragraph_topics(topic),
       diff:paragraph_diff!new_paragraph_id(status, old:paragraphs!old_paragraph_id(text))`,
    )
    .eq("filing_id", latest.id)
    .order("position");
  if (e2) throw new Error(`getCompanyReport(${ticker}) paragraphs: ${e2.message}`);

  // 3. Last year's paragraphs that were removed.
  let removed: Paragraph[] = [];
  if (previous) {
    const { data: old, error: e3 } = await db
      .from("paragraphs")
      .select("position, kind, category, text, diff:paragraph_diff!old_paragraph_id!inner(status)")
      .eq("filing_id", previous.id)
      .eq("diff.status", "removed")
      .order("position");
    if (e3) throw new Error(`getCompanyReport(${ticker}) removed: ${e3.message}`);
    removed = old.map((p) => ({ ...p, topics: [], status: "removed", oldText: null }));
  }

  return {
    company: { ticker: company.ticker, name: company.name, sector: company.sector },
    newYear: latest.fiscal_year,
    oldYear: previous?.fiscal_year ?? null,
    url: latest.url,
    paragraphs: rows.map((p) => {
      const diff = p.diff[0]; // one comparison row per paragraph
      return {
        position: p.position,
        kind: p.kind,
        category: p.category,
        text: p.text,
        topics: p.paragraph_topics.map((t) => t.topic),
        status: diff?.status ?? null,
        oldText: one(diff?.old)?.text ?? null,
      };
    }),
    removed,
  };
}
