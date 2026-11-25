// [CODE] + [AI] POST /api/analyst: the AI Risk Analyst (decision 010).
//
//   browser: question + its 384 numbers (made in the browser, lib/embed-browser.ts) + earlier
//            questions and scope (follow-ups) + portfolio tickers (only if the visitor turned it on)
//   1. check the request (lib/analyst/request.ts) and the rate limit (analyst_take_slot)
//   2. [AI]   plan: what kind of question, which companies/topics — checked against our lists
//   3. [CODE] retrieve: counted facts (lib/analyst/evidence.ts) + closest real paragraphs (pgvector)
//   4. [AI]   write: answer from the evidence only — every citation and number checked by code
//
// Keys stay on the server. Questions are not stored or logged; the rate limit keeps only a daily
// hash of the IP address. If Gemini is busy or out of quota, the answer is built by code alone.
import { createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { codeAnswer, parseAnswer, WRITER_SYSTEM, writerPrompt, type Answer } from "@/lib/analyst/answer";
import { buildEvidence, isEmpty, type Hit } from "@/lib/analyst/evidence";
import { fallbackPlan, parsePlan, PLANNER_SYSTEM, plannerPrompt, scopeOf, universeOf, type Plan, type PlannerInput } from "@/lib/analyst/plan";
import { parseAnalystRequest } from "@/lib/analyst/request";
import type { AnalystError, AnalystResponse } from "@/lib/analyst/types";
import { getCompanies, getCountryData, getFilingChanges, getTrendData } from "@/lib/data";
import { askJson, LLMConfigError, LLMQuotaError } from "@/lib/llm-client";
import { toPgVector } from "@/lib/search";
import { db } from "@/lib/supabase";

export const maxDuration = 60; // seconds (Vercel Hobby limit); two LLM calls take ~2-8 s

const PER_HOUR = 10; // questions per visitor per hour
const PER_DAY = 110; // questions per day for the whole site: 2 calls each = 220 of the shared model's 500 a day,
// leaving room for the nightly report, summaries and 8-K reader (free-tier-guardian, 2026-11-25)

const fail = (error: AnalystError["error"], status: number) => NextResponse.json({ error } satisfies AnalystError, { status });

/** The evaluation script (web/scripts/analyst-eval.mjs) sends the secret token to get a higher
 *  per-visitor limit. It still counts toward the site's daily limit. */
function isEval(request: Request, token: string): boolean {
  const h = request.headers.get("x-analyst-eval");
  if (!h || h.length !== token.length) return false;
  return timingSafeEqual(Buffer.from(h), Buffer.from(token));
}

/** A daily, keyed hash of the visitor's IP: the database never sees the IP itself. */
function visitorOf(request: Request, secret: string): string {
  // Vercel sets x-vercel-forwarded-for and x-real-ip itself (a visitor cannot choose them). The
  // left-most x-forwarded-for value CAN be typed by the visitor, so it is only the last resort
  // (local runs), and then its right-most entry, the one added by the nearest proxy.
  const ip = request.headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim()
    || request.headers.get("x-real-ip")?.trim()
    || request.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim()
    || "local";
  const day = new Date().toISOString().slice(0, 10);
  return createHmac("sha256", secret).update(`${day}|${ip}`).digest("hex").slice(0, 32);
}

type Row = {
  paragraph_id: number; ticker: string; name: string; sector: string; fiscal_year: number; url: string | null;
  category: string | null; text: string; status: string | null; topics: string[]; similarity: number;
};

async function search(vector: number[], n: number, f: { ticker?: string; topic?: string; sector?: string }): Promise<Hit[]> {
  const { data, error } = await db.rpc("search_paragraphs", {
    query: toPgVector(vector), n, p_ticker: f.ticker ?? null, p_topic: f.topic ?? null, p_sector: f.sector ?? null,
  });
  if (error) throw new Error(`search_paragraphs: ${error.message}`);
  return (data as Row[]).map((r) => ({
    paragraphId: r.paragraph_id, ticker: r.ticker, name: r.name, sector: r.sector, year: r.fiscal_year, url: r.url,
    category: r.category, text: r.text, status: r.status, topics: r.topics, similarity: r.similarity,
  }));
}

/** The closest paragraphs for this plan: per named company, or across the plan's companies. */
async function retrieveHits(vector: number[], plan: Plan, scope: string[]): Promise<Hit[]> {
  const topic = plan.topics.length === 1 ? plan.topics[0] : undefined;
  if (plan.tickers.length && ["company", "compare", "search", "changes"].includes(plan.intent)) {
    const per = plan.tickers.length === 1 ? 6 : 3;
    const lists = await Promise.all(plan.tickers.slice(0, 4).map((ticker) => search(vector, per, { ticker, topic })));
    // Interleave so every company gets its best paragraphs in.
    const out: Hit[] = [];
    for (let i = 0; i < per; i++) for (const l of lists) if (l[i]) out.push(l[i]);
    return out;
  }
  const hits = await search(vector, 50, { topic });
  const set = new Set(scope);
  const inScope = scope.length ? hits.filter((h) => set.has(h.ticker)) : hits;
  // At most 2 paragraphs per company, so one long report does not fill every slot.
  const count = new Map<string, number>();
  return inScope.filter((h) => {
    const c = (count.get(h.ticker) ?? 0) + 1;
    count.set(h.ticker, c);
    return c <= 2;
  });
}

export async function POST(request: Request) {
  const raw = await request.text();
  if (raw.length > 30_000) return fail("too-large", 413);
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return fail("body", 400);
  }
  const parsed = parseAnalystRequest(body);
  if (!parsed.ok) return fail(parsed.error as AnalystError["error"], 400);
  const req = parsed.req;

  // 1. Rate limit (before any work that costs quota).
  const token = process.env.ANALYST_RATE_TOKEN;
  if (!token) return fail("config", 503);
  const slot = await db.rpc("analyst_take_slot", { p_visitor: visitorOf(request, token), p_token: token, per_hour: isEval(request, token) ? 60 : PER_HOUR, per_day: PER_DAY });
  if (slot.error) {
    console.error("analyst_take_slot:", slot.error.message);
    return fail("database", 502);
  }
  if (slot.data === "visitor") return fail("rate-visitor", 429);
  if (slot.data === "global") return fail("rate-global", 429);
  if (slot.data !== "ok") return fail("config", 503);

  try {
    const [companies, trend, changes] = await Promise.all([getCompanies(), getTrendData(), getFilingChanges()]);
    const years = trend.filings.map((f) => f.year);
    const input: PlannerInput = {
      question: req.question, history: req.history, scope: req.scope,
      companies, topics: trend.topics, sectors: [...new Set(companies.map((c) => c.sector))].toSorted(),
      hasPortfolio: req.portfolio.length > 0, years: [Math.min(...years), Math.max(...years)],
    };

    // 2. Plan.
    let notice: AnalystResponse["notice"] = "none";
    let plan: Plan;
    let llmOk = true;
    try {
      plan = parsePlan(await askJson(plannerPrompt(input), PLANNER_SYSTEM, { maxOutputTokens: 600 }), input);
    } catch (e) {
      console.warn("analyst planner:", (e as Error).message.slice(0, 300)); // Google's error, never the question
      notice = e instanceof LLMConfigError ? "llm-off" : "llm-busy";
      llmOk = !(e instanceof LLMQuotaError || e instanceof LLMConfigError);
      plan = fallbackPlan(input);
    }

    // 3. Retrieve.
    const scope = plan.intent === "portfolio" ? req.portfolio : universeOf(plan, companies);
    let hits: Hit[] = [];
    if (req.vector) hits = await retrieveHits(req.vector, plan, scope);
    else notice = notice === "none" ? "no-search" : notice;
    // Country counts (same cached data as /countries) only when the question names a country.
    const countries = plan.countries.length ? await getCountryData() : undefined;
    const evidence = buildEvidence({
      plan, companies, trend, stats: new Map(Object.entries(changes).map(([k, v]) => [Number(k), v])), hits, portfolio: req.portfolio, searched: !!req.vector,
      countries,
    });

    // 4. Write (only when there is evidence to stand on).
    let answer: Answer;
    if (isEmpty(evidence)) {
      answer = { summary: null, findings: [], interpretation: [], gaps: [], followups: [], dropped: 0, source: "code" };
    } else if (!llmOk) {
      answer = codeAnswer(evidence);
    } else {
      try {
        answer = parseAnswer(await askJson(writerPrompt(req.question, req.history, evidence, req.lang), WRITER_SYSTEM, { maxOutputTokens: 1800 }), evidence);
        if (!answer.findings.length && !answer.summary) answer = codeAnswer(evidence);
      } catch (e) {
        console.warn("analyst writer:", (e as Error).message.slice(0, 300));
        notice = "llm-busy";
        answer = codeAnswer(evidence);
      }
    }

    const res: AnalystResponse = { intent: plan.intent, planner: plan.source, scope: scopeOf(plan), answer, evidence, notice };
    return NextResponse.json(res, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    console.error("analyst:", (e as Error).message);
    return fail("server", 500);
  }
}
