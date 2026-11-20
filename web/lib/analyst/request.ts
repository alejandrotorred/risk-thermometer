// [CODE] AI Risk Analyst: checks what the browser sends to /api/analyst (decision 010).
// Anything unexpected is refused, never "fixed". Pure: tested in lib/analyst.test.mts.

import { EMPTY_SCOPE, type Scope } from "./plan.ts";

export const MIN_QUESTION = 3;
export const MAX_QUESTION = 500;
export const MAX_HISTORY = 6; // earlier questions sent for follow-ups
export const MAX_PORTFOLIO = 60;
const DIMS = 384;

const TICKER = /^[A-Z][A-Z0-9.-]{0,7}$/;
const SLUG = /^[a-z][a-z-]{1,40}$/;
const SECTOR = /^[A-Za-z][A-Za-z &-]{1,40}$/;

export type AnalystRequest = {
  question: string;
  vector: number[] | null; // the question as 384 numbers (made in the browser), or null if the model failed
  history: string[];
  scope: Scope;
  portfolio: string[]; // tickers only, sent only when the visitor turned it on
  lang: "en" | "es";
};

const list = (x: unknown, re: RegExp, max: number): string[] | null => {
  if (x === undefined || x === null) return [];
  if (!Array.isArray(x) || x.length > max) return null;
  if (!x.every((s) => typeof s === "string" && re.test(s))) return null;
  return [...new Set(x as string[])];
};

// Control characters (except tab and newline) are refused: they have no place in a question.
const CONTROL = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/;

export function parseAnalystRequest(body: unknown): { ok: true; req: AnalystRequest } | { ok: false; error: string } {
  if (!body || typeof body !== "object") return { ok: false, error: "body" };
  const b = body as Record<string, unknown>;

  if (typeof b.question !== "string") return { ok: false, error: "question" };
  const question = b.question.replace(/\s+/g, " ").trim();
  if (question.length < MIN_QUESTION || question.length > MAX_QUESTION || CONTROL.test(b.question)) return { ok: false, error: "question" };

  let vector: number[] | null = null;
  if (b.vector !== undefined && b.vector !== null) {
    const v = b.vector;
    if (!Array.isArray(v) || v.length !== DIMS || !v.every((x) => typeof x === "number" && Number.isFinite(x))) return { ok: false, error: "vector" };
    const norm = Math.sqrt((v as number[]).reduce((s, x) => s + x * x, 0));
    if (Math.abs(norm - 1) > 0.02) return { ok: false, error: "vector" };
    vector = v as number[];
  }

  const h = b.history ?? [];
  if (!Array.isArray(h) || h.length > MAX_HISTORY || !h.every((q) => typeof q === "string" && q.length <= MAX_QUESTION && !CONTROL.test(q))) {
    return { ok: false, error: "history" };
  }

  const s = (b.scope ?? {}) as Record<string, unknown>;
  if (typeof s !== "object") return { ok: false, error: "scope" };
  const tickers = list(s.tickers, TICKER, 8);
  const topics = list(s.topics, SLUG, 4);
  const sectors = list(s.sectors, SECTOR, 3);
  const groups = list(s.groups, SLUG, 2);
  if (!tickers || !topics || !sectors || !groups) return { ok: false, error: "scope" };

  const portfolio = list(b.portfolio, TICKER, MAX_PORTFOLIO);
  if (!portfolio) return { ok: false, error: "portfolio" };

  const lang = b.lang === "es" ? "es" : b.lang === "en" || b.lang === undefined ? "en" : null;
  if (!lang) return { ok: false, error: "lang" };

  return {
    ok: true,
    req: {
      question, vector,
      history: (h as string[]).map((q) => q.replace(/\s+/g, " ").trim()).filter(Boolean),
      scope: tickers.length + topics.length + sectors.length + groups.length ? { tickers, topics, sectors, groups } : EMPTY_SCOPE,
      portfolio, lang,
    },
  };
}
