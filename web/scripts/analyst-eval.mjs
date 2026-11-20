// [CODE] Evaluation of the AI Risk Analyst (decision 010). No AI judge: only automatic checks
// that must ALWAYS hold, whatever the LLM writes.
//
//   cd web && node --env-file=.env.local scripts/analyst-eval.mjs [base-url]   (default http://localhost:3005)
//
// For each question in eval/analyst_questions.json it makes the question's vector with the same
// model the browser uses (transformers.js, files in public/models), calls /api/analyst and checks:
//   - HTTP 200; the intent is one of the expected ones; expected companies/topics are in scope
//   - every finding cites only evidence ids that exist, and every number in it appears in what it cites
//   - expected limits are stated (e.g. "BYD is not in the database"); no investment-advice words
// Each question uses one slot of the site's daily limit (the eval token only raises the hourly
// limit per visitor). Results: eval/results/analyst_eval.json.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { pipeline, env } from "@huggingface/transformers";
import { numbersIn } from "../lib/analyst/answer.ts";
import { GROUPS } from "../lib/analyst/plan.ts";

const here = dirname(fileURLToPath(import.meta.url));
const BASE = process.argv[2] ?? "http://localhost:3005";
const TOKEN = process.env.ANALYST_RATE_TOKEN ?? "";
const set = JSON.parse(readFileSync(join(here, "../../eval/analyst_questions.json"), "utf8"));

env.allowRemoteModels = false;
env.localModelPath = join(here, "../public/models/");
const extract = await pipeline("feature-extraction", "Xenova/all-MiniLM-L6-v2", { dtype: "q8" });
const embed = async (q) => Array.from((await extract(q, { pooling: "mean", normalize: true })).data);

async function ask(q, extra = {}) {
  const res = await fetch(`${BASE}/api/analyst`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(TOKEN ? { "x-analyst-eval": TOKEN } : {}) },
    body: JSON.stringify({ question: q, vector: await embed(q), lang: extra.lang ?? "en", history: extra.history ?? [], scope: extra.scope, portfolio: extra.portfolio ?? [] }),
  });
  return { status: res.status, body: await res.json() };
}

const ADVICE = /\b(buy|sell|undervalued|overvalued|price target|good investment|comprar|vender)\b/i;

function check(spec, { status, body }) {
  const fails = [];
  if (status !== 200) return [`HTTP ${status} ${JSON.stringify(body)}`];
  const { answer: a, evidence: e, scope } = body;
  if (spec.intent && !spec.intent.includes(body.intent)) fails.push(`intent ${body.intent} not in ${spec.intent}`);
  for (const t of spec.tickers ?? []) if (!scope.tickers.includes(t) && !e.dataset.tickers.includes(t)) fails.push(`ticker ${t} missing`);
  for (const t of spec.topics ?? []) if (!scope.topics.includes(t)) fails.push(`topic ${t} missing (${scope.topics})`);
  if (spec.tickers_in_scope_or_group && !scope.groups.includes(spec.tickers_in_scope_or_group)
      && !GROUPS[spec.tickers_in_scope_or_group].tickers.every((t) => e.dataset.tickers.includes(t))) fails.push(`group ${spec.tickers_in_scope_or_group} missing`);
  if (spec.excerpts && !e.excerpts.length) fails.push("no 10-K excerpts");

  const items = new Map([...e.facts.map((f) => [f.id, `${f.text} ${f.sources.map((s) => `${s.ticker} ${s.form} FY${s.year} ${s.filed ?? ""}`).join(" ")}`]),
    ...e.excerpts.map((x) => [x.id, `${x.ticker} ${x.name} ${x.form} FY${x.year} ${x.filed ?? ""} ${x.text}`])]);
  for (const f of a.findings) {
    if (!f.cites.length) fails.push(`uncited finding: ${f.text.slice(0, 60)}`);
    const bad = f.cites.filter((c) => !items.has(c));
    if (bad.length) fails.push(`unknown citation ${bad}`);
    const allowed = new Set(f.cites.flatMap((c) => numbersIn(items.get(c) ?? "")).flatMap((n) => [n, Math.round(n), Math.round(n * 10) / 10]));
    const extra = numbersIn(f.text).filter((n) => !allowed.has(n));
    if (extra.length) fails.push(`number(s) ${extra} not in cited evidence: ${f.text.slice(0, 80)}`);
  }
  const all = [a.summary?.text, ...a.findings.map((f) => f.text), ...a.interpretation.map((f) => f.text)].filter(Boolean).join(" ");
  if (ADVICE.test(all)) fails.push(`advice word: ${all.match(ADVICE)[0]}`);
  if (spec.gap && !new RegExp(spec.gap, "i").test([...e.gaps, ...a.gaps].join(" "))) fails.push(`limit /${spec.gap}/ not stated`);
  return fails;
}

const PAUSE_MS = 9000; // each question = 2 LLM calls; the free tier allows ~15 a minute
const pause = () => new Promise((r) => setTimeout(r, PAUSE_MS));
const results = [];
for (const spec of set.questions) {
  await pause();
  const t0 = Date.now();
  const r = await ask(spec.q, spec);
  const fails = check(spec, r);
  results.push({ q: spec.q, ok: !fails.length, fails, ms: Date.now() - t0, intent: r.body.intent, planner: r.body.planner, notice: r.body.notice,
    findings: r.body.answer?.findings.length, dropped: r.body.answer?.dropped, excerpts: r.body.evidence?.excerpts.length, writer: r.body.answer?.source });
  console.log(`${fails.length ? "FAIL" : "ok  "} ${spec.q.slice(0, 70)}${fails.length ? `\n      ${fails.join("\n      ")}` : ""}`);
}
for (const spec of set.followups) {
  let history = [], scope, r;
  for (const q of spec.steps) {
    await pause();
    r = await ask(q, { history, scope });
    if (r.status !== 200) break;
    history = [...history, q];
    scope = r.body.scope;
  }
  const fails = check(spec, r);
  results.push({ q: spec.steps.join(" → "), ok: !fails.length, fails, intent: r.body.intent, planner: r.body.planner });
  console.log(`${fails.length ? "FAIL" : "ok  "} ${spec.steps.join(" → ")}${fails.length ? `\n      ${fails.join("\n      ")}` : ""}`);
}

const passed = results.filter((r) => r.ok).length;
const summary = {
  run: new Date().toISOString(), base: BASE, passed, total: results.length,
  writerFallbacks: results.filter((r) => r.writer === "code").length,
  plannerFallbacks: results.filter((r) => r.planner === "fallback").length,
  droppedClaims: results.reduce((s, r) => s + (r.dropped ?? 0), 0),
  results,
};
writeFileSync(join(here, "../../eval/results/analyst_eval.json"), `${JSON.stringify(summary, null, 2)}\n`);
console.log(`\n${passed}/${results.length} passed · writer fallbacks ${summary.writerFallbacks} · planner fallbacks ${summary.plannerFallbacks} · AI claims dropped by checks ${summary.droppedClaims}`);
process.exit(passed === results.length ? 0 : 1);
