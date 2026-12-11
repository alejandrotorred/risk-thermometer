// [CODE] Search by meaning (decision 008): checks and small helpers, no React, no database,
// so Node tests them directly (lib/search.test.mts).
//
// How it works:
//  1. [AI - embeddings] The visitor's browser turns the question into 384 numbers with the same
//     small model the pipeline uses (all-MiniLM-L6-v2). The question text never leaves the browser.
//  2. [CODE] /api/search gets ONLY those numbers, checks them here, and asks the database for the
//     closest risk paragraphs (search_paragraphs in pipeline/sql/schema_search.sql).
//  3. Similarity = cosine similarity (1 = same meaning). It ranks; it does not prove relevance.

export const DIMS = 384;
export const MAX_RESULTS = 30;
/** Below this similarity a result is shown as a weak match (checked by hand on real questions). */
export const WEAK = 0.35;
/** At or above this, a strong match. */
export const STRONG = 0.55;

export type SearchFilters = { ticker?: string; topic?: string; sector?: string };
export type SearchRequest = { vector: number[] } & SearchFilters;

export type SearchHit = {
  paragraphId: number;
  ticker: string;
  name: string;
  sector: string;
  year: number;
  url: string | null;
  category: string | null;
  text: string;
  status: string | null; // "new" | "changed" | "minor" | "unchanged" | null (first 10-K)
  topics: string[];
  similarity: number;
};

const SLUG = /^[a-z][a-z-]{1,40}$/;
const TICKER = /^[A-Z][A-Z0-9-]{0,7}$/;
const SECTOR = /^[A-Za-z][A-Za-z &-]{1,40}$/;

/**
 * Checks a request body from the browser. Anything unexpected is refused, never "fixed":
 * the vector must be 384 finite numbers with length about 1 (what the model produces).
 */
export function parseRequest(body: unknown): { ok: true; req: SearchRequest } | { ok: false; error: string } {
  if (!body || typeof body !== "object") return { ok: false, error: "body" };
  const b = body as Record<string, unknown>;
  const v = b.vector;
  if (!Array.isArray(v) || v.length !== DIMS || !v.every((x) => typeof x === "number" && Number.isFinite(x))) {
    return { ok: false, error: "vector" };
  }
  const norm = Math.sqrt(v.reduce((s: number, x: number) => s + x * x, 0));
  if (Math.abs(norm - 1) > 0.02) return { ok: false, error: "vector" };

  const req: SearchRequest = { vector: v as number[] };
  for (const [key, re] of [["ticker", TICKER], ["topic", SLUG], ["sector", SECTOR]] as const) {
    const x = b[key];
    if (x === undefined || x === null || x === "") continue;
    if (typeof x !== "string" || !re.test(x)) return { ok: false, error: key };
    req[key] = x;
  }
  return { ok: true, req };
}

/** The vector as text, the form pgvector reads: "[0.1,-0.2,...]". */
export const toPgVector = (v: number[]) => `[${v.map((x) => x.toFixed(6)).join(",")}]`;

export type Strength = "strong" | "good" | "weak";
export const strengthOf = (similarity: number): Strength =>
  similarity >= STRONG ? "strong" : similarity >= WEAK ? "good" : "weak";

/** Words of the question found in the paragraph, for highlighting (4+ letters, no stop words). */
const STOP = new Set(["what", "does", "about", "with", "from", "that", "this", "they", "their", "have", "will", "which", "would", "could", "should", "there", "where", "when", "into", "than", "them", "were", "been", "says", "company", "companies"]);
export function keywords(question: string): string[] {
  return [...new Set(question.toLowerCase().match(/[a-z][a-z-]{3,}/g) ?? [])].filter((w) => !STOP.has(w)).slice(0, 8);
}

/** Splits text into [plain, match, plain, match, ...] for the given words (whole-word starts). */
export function highlight(text: string, words: string[]): { text: string; hit: boolean }[] {
  if (!words.length) return [{ text, hit: false }];
  const esc = words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const re = new RegExp(`\\b(${esc.join("|")})\\w*`, "gi");
  const out: { text: string; hit: boolean }[] = [];
  let last = 0;
  for (const m of text.matchAll(re)) {
    if (m.index! > last) out.push({ text: text.slice(last, m.index), hit: false });
    out.push({ text: m[0], hit: true });
    last = m.index! + m[0].length;
  }
  if (last < text.length) out.push({ text: text.slice(last), hit: false });
  return out;
}

/** Results grouped per company, best match first: "which companies talk about this most?" */
export function byCompany(hits: SearchHit[]): { ticker: string; name: string; count: number; best: number }[] {
  const m = new Map<string, { ticker: string; name: string; count: number; best: number }>();
  for (const h of hits) {
    const x = m.get(h.ticker) ?? { ticker: h.ticker, name: h.name, count: 0, best: 0 };
    x.count += 1;
    x.best = Math.max(x.best, h.similarity);
    m.set(h.ticker, x);
  }
  return [...m.values()].toSorted((a, b) => b.best - a.best || b.count - a.count);
}
