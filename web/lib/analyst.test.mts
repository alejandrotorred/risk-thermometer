// [CODE] Tests for the AI Risk Analyst (lib/analyst/, decision 010). Run: npm test.
// No LLM and no database here: the checks around the LLM are what must never fail.
import { test } from "node:test";
import assert from "node:assert/strict";
import { codeAnswer, numbersIn, parseAnswer } from "./analyst/answer.ts";
import { buildEvidence, isEmpty, type Hit } from "./analyst/evidence.ts";
import { detectCountries, detectTickers, EMPTY_SCOPE, fallbackPlan, parsePlan, universeOf, type Plan, type PlannerInput } from "./analyst/plan.ts";
import { parseAnalystRequest } from "./analyst/request.ts";
import type { TrendData } from "./trends.ts";

const companies = [
  { ticker: "AAPL", name: "Apple", sector: "Technology" },
  { ticker: "MSFT", name: "Microsoft", sector: "Technology" },
  { ticker: "GOOGL", name: "Alphabet (Google)", sector: "Communication" },
  { ticker: "NVDA", name: "Nvidia", sector: "Technology" },
  { ticker: "ON", name: "ON Semiconductor", sector: "Technology" },
  { ticker: "KO", name: "Coca-Cola", sector: "Consumer staples" },
];
const topics = [
  { slug: "artificial-intelligence", name: "Artificial intelligence" },
  { slug: "cybersecurity", name: "Cybersecurity" },
  { slug: "supply-chain", name: "Supply chain" },
];
const input = (question: string, extra: Partial<PlannerInput> = {}): PlannerInput => ({
  question, history: [], scope: EMPTY_SCOPE, companies, topics, sectors: ["Communication", "Consumer staples", "Technology"],
  hasPortfolio: false, years: [2024, 2026], ...extra,
});

// ---- plan ----

test("detectTickers finds names, aliases and capital tickers, never the word 'on'", () => {
  assert.deepEqual(detectTickers("Compare Apple's and Microsoft's risk disclosures", companies), ["AAPL", "MSFT"]);
  assert.deepEqual(detectTickers("What does Google say about AI?", companies), ["GOOGL"]);
  assert.deepEqual(detectTickers("What are the main risks affecting NVIDIA?", companies), ["NVDA"]);
  assert.deepEqual(detectTickers("risks on supply chains", companies), []);
  assert.deepEqual(detectTickers("Is KO exposed?", companies), ["KO"]);
});

test("parsePlan drops unknown tickers, topics and intents, and adds code-detected companies", () => {
  const plan = parsePlan({ intent: "hack-the-db", tickers: ["TSLA", "msft"], topics: ["ai", "cybersecurity"], sectors: ["Mars"], not_covered: ["Tesla"] },
    input("Compare Apple with Microsoft"));
  assert.equal(plan.intent, "search");
  assert.deepEqual(plan.tickers, ["MSFT", "AAPL"]);
  assert.deepEqual(plan.topics, ["cybersecurity"]);
  assert.deepEqual(plan.sectors, []);
  assert.deepEqual(plan.notCovered, ["Tesla"]);
});

test("detectCountries finds English and Spanish names, never 'New Mexico'", () => {
  assert.deepEqual(detectCountries("¿Cuántas empresas mencionan Taiwán?"), ["TW"]);
  assert.deepEqual(detectCountries("Which companies name Taiwanese suppliers or China?").toSorted(), ["CN", "TW"]);
  assert.deepEqual(detectCountries("Plants in New Mexico"), []);
  assert.deepEqual(parsePlan({ intent: "search", standalone: "How many companies mention Japan?" }, input("¿Y Japón?")).countries, ["JP"]);
  assert.deepEqual(fallbackPlan(input("How many companies mention Taiwan?")).countries, ["TW"]);
});

test("parsePlan settles intents that lack what they need", () => {
  assert.equal(parsePlan({ intent: "compare", tickers: ["AAPL"] }, input("compare apple")).intent, "company");
  assert.equal(parsePlan({ intent: "topic-trend", topics: [] }, input("how did it change")).intent, "emerging");
  assert.deepEqual(parsePlan({ intent: "portfolio" }, input("my portfolio")).notCovered, ["portfolio"]);
  assert.equal(parsePlan(null, input("anything")).intent, "search");
});

test("fallbackPlan works without the LLM and keeps context for follow-ups", () => {
  assert.equal(fallbackPlan(input("Compare Apple and Microsoft")).intent, "compare");
  assert.equal(fallbackPlan(input("Which risks are increasing among semiconductor companies?")).intent, "sector");
  const follow = fallbackPlan(input("why?", { history: ["Main risks of Nvidia?"], scope: { tickers: ["NVDA"], topics: [], sectors: [], groups: [] } }));
  assert.deepEqual(follow.tickers, ["NVDA"]);
  assert.equal(follow.intent, "company");
});

test("universeOf joins named tickers, groups and sectors, only known companies", () => {
  const plan = { ...fallbackPlan(input("semiconductors")), tickers: ["KO"], sectors: ["Communication"] } as Plan;
  assert.deepEqual(universeOf(plan, companies), ["GOOGL", "KO", "NVDA", "ON"]);
});

// ---- request ----

const unit = (): number[] => {
  const v = Array.from({ length: 384 }, (_, i) => (i === 0 ? 1 : 0));
  return v;
};

test("parseAnalystRequest accepts a good request and refuses bad ones", () => {
  const ok = parseAnalystRequest({ question: "  Main risks   of Nvidia? ", vector: unit(), history: ["a?"], scope: { tickers: ["NVDA"] }, portfolio: ["AAPL"], lang: "es" });
  assert.ok(ok.ok);
  if (ok.ok) {
    assert.equal(ok.req.question, "Main risks of Nvidia?");
    assert.deepEqual(ok.req.scope.tickers, ["NVDA"]);
    assert.equal(ok.req.lang, "es");
  }
  assert.ok(parseAnalystRequest({ question: "Hi?", vector: null }).ok);
  for (const bad of [
    { question: "x" },
    { question: "a".repeat(501) },
    { question: "ok question", vector: [1, 2, 3] },
    { question: "ok question", vector: unit().map((x) => x * 2) },
    { question: "ok question", scope: { tickers: ["'; drop table"] } },
    { question: "ok question", history: Array(7).fill("q") },
    { question: "ok question", portfolio: Array(61).fill("AAPL").map((t, i) => t + i) },
    { question: "ok question", lang: "fr" },
    { question: "bad \u0000 char" },
  ]) assert.equal(parseAnalystRequest(bad).ok, false, JSON.stringify(bad).slice(0, 60));
});

// ---- evidence ----

const filing = (id: number, ticker: string, year: number, body: number, labelled: number) => {
  const c = companies.find((x) => x.ticker === ticker)!;
  return { id, ticker, name: c.name, sector: c.sector, form: "10-K", year, filed: `${year}-10-30`, url: `https://sec.gov/${id}`, body, labelled };
};
const row = (f: number, topic: string, paragraphs: number, added = 0, changed = 0) => ({ filing: f, topic, paragraphs, added, changed, removed: 0, strong: 0 });
const trend: TrendData = {
  filings: [filing(1, "AAPL", 2024, 50, 45), filing(2, "AAPL", 2025, 60, 54), filing(3, "MSFT", 2025, 80, 20), filing(4, "NVDA", 2024, 40, 40), filing(5, "NVDA", 2025, 44, 44)],
  rows: [
    row(1, "supply-chain", 6), row(2, "supply-chain", 8, 2, 1), row(2, "artificial-intelligence", 3, 3),
    row(3, "cybersecurity", 5), row(3, "artificial-intelligence", 2),
    row(4, "supply-chain", 9), row(5, "supply-chain", 10, 1), row(5, "artificial-intelligence", 4, 4),
  ],
  topics,
};
const stats = new Map([[2, { new: 5, changed: 4 }], [5, { new: 6, changed: 2 }]]);
const hit = (id: number, ticker: string, similarity: number): Hit => ({
  paragraphId: id, ticker, name: ticker, sector: "Technology", year: 2025, url: "https://sec.gov/x", category: null,
  text: `Paragraph ${id} about risk.`, status: "new", topics: ["supply-chain", "other"], similarity,
});
const planOf = (p: Partial<Plan>): Plan => ({
  intent: "search", tickers: [], topics: [], sectors: [], groups: [], countries: [], years: { from: null, to: null }, notCovered: [], standalone: "q", source: "llm", ...p,
});

test("company evidence states coverage, topics and year-over-year change with filing sources", () => {
  const e = buildEvidence({ plan: planOf({ intent: "company", tickers: ["AAPL"] }), companies, trend, stats, hits: [], portfolio: [] });
  assert.match(e.facts[0].text, /fiscal year 2025, filed 2025-10-30.*60 paragraphs.*54 of them by topic \(90%\)/);
  assert.match(e.facts[1].text, /Supply chain \(8\), Artificial intelligence \(3\)/);
  assert.match(e.facts[2].text, /5 new paragraphs and 4 rewritten/);
  assert.equal(e.facts[2].sources.length, 2);
  assert.equal(e.charts.length, 1);
  assert.deepEqual(e.dataset.years, [2024, 2025]);
  assert.ok(e.gaps.some((g) => g.includes("No 10-K paragraph matched")));
});

test("compare evidence finds shared and unique topics and flags a company with one 10-K", () => {
  const e = buildEvidence({ plan: planOf({ intent: "compare", tickers: ["AAPL", "MSFT"] }), companies, trend, stats, hits: [], portfolio: [] });
  assert.ok(e.facts.some((f) => /in ALL of AAPL, MSFT.*Artificial intelligence/.test(f.text)));
  assert.ok(e.facts.some((f) => /only in MSFT.*Cybersecurity/.test(f.text)));
  assert.ok(e.gaps.some((g) => g.startsWith("MSFT: only one 10-K")));
  assert.equal(e.tables[0].columns.length, 3);
});

test("emerging evidence lists companies that added text and refuses 'rising' with too few pairs", () => {
  const e = buildEvidence({ plan: planOf({ intent: "emerging", topics: ["artificial-intelligence"] }), companies, trend, stats, hits: [], portfolio: [] });
  assert.ok(e.facts.some((f) => /ADDED new paragraphs about Artificial intelligence.*NVDA \(4 new.*AAPL \(3 new/.test(f.text)));
  assert.ok(e.gaps.some((g) => /only 2 of 6 companies have two 10-Ks labelled enough/.test(g)));
  assert.ok(!e.facts.some((f) => /Status by the site's rules/.test(f.text)));
});

test("country evidence uses the full country counts, also inside a group", () => {
  const st = { key: "TW", companies: ["AAPL", "NVDA", "ON"], share: 0.5, paragraphs: 9, newParagraphs: 2, newCompanies: ["NVDA"], before: 1, after: 2,
    started: ["NVDA"], stopped: [], topics: {}, sectors: {}, quoteId: null };
  const countries = { stats: [st], total: 6, matched: 2 };
  const e = buildEvidence({ plan: planOf({ countries: ["TW"], groups: ["semiconductors"] }), companies, trend, stats, hits: [], portfolio: [], countries });
  assert.match(e.facts[0].text, /^Taiwan is named .* 3 of 6 companies .*\(AAPL, NVDA, ON\)/);
  assert.match(e.facts[1].text, /1 named Taiwan in the previous 10-K and 2 in the latest\. Started naming it: NVDA/);
  assert.match(e.facts[2].text, /Within Semiconductors: 2 of 2 companies name Taiwan .*\(NVDA, ON\)/);
  assert.equal(e.facts[0].page, "/countries");
  assert.ok(e.gaps.some((g) => g.startsWith("Country counts use plain word matching")));
  assert.ok(!buildEvidence({ plan: planOf({ countries: ["TW"] }), companies, trend, stats, hits: [], portfolio: [] }).facts.length);
});

test("excerpts skip weak matches and duplicates; unknown companies become gaps", () => {
  const e = buildEvidence({
    plan: planOf({ notCovered: ["Tesla"] }), companies, trend, stats, portfolio: [],
    hits: [hit(1, "AAPL", 0.6), hit(1, "AAPL", 0.6), hit(2, "NVDA", 0.2)],
  });
  assert.equal(e.excerpts.length, 1);
  assert.equal(e.excerpts[0].filed, "2025-10-30");
  assert.deepEqual(e.excerpts[0].topics, ["supply-chain"]);
  assert.ok(e.gaps.some((g) => g.includes("“Tesla” is not in the Risk Thermometer database")));
  assert.ok(isEmpty(buildEvidence({ plan: planOf({}), companies, trend, stats, hits: [], portfolio: [] })));
});

test("portfolio evidence uses only shared tickers and names the ones not covered", () => {
  const e = buildEvidence({ plan: planOf({ intent: "portfolio" }), companies, trend, stats, hits: [], portfolio: ["AAPL", "NVDA", "ZZZZ"] });
  assert.ok(e.facts.some((f) => /shared by 2 or more.*Supply chain \(AAPL, NVDA\)/.test(f.text)));
  assert.ok(e.gaps.some((g) => g.includes("ZZZZ")));
});

// ---- answer checks ----

test("numbersIn reads thousands, decimals and Spanish commas", () => {
  assert.deepEqual(numbersIn("1,250 paragraphs, 33.3% and 12,5 %"), [1250, 33.3, 12.5]);
});

test("parseAnswer keeps cited facts and drops invented numbers or citations", () => {
  const e = buildEvidence({ plan: planOf({ intent: "company", tickers: ["AAPL"] }), companies, trend, stats, hits: [hit(9, "AAPL", 0.7)], portfolio: [] });
  const a = parseAnswer({
    summary: { text: "Apple writes most about supply chain.", cites: ["F2"] },
    findings: [
      { text: "Apple's FY2025 10-K has 5 new paragraphs and 4 rewritten.", cites: ["F3"] }, // ok
      { text: "Apple has 99 paragraphs about AI.", cites: ["F2"] }, // invented number
      { text: "Apple mentions supply chain.", cites: ["F42"] }, // citation that does not exist
      { text: "Apple mentions supply chain risks.", cites: [] }, // no citation
      { text: "Supply chain has 8 labelled paragraphs [F2].", cites: [] }, // id inside the text: moved to cites
    ],
    interpretation: [{ text: "This may reflect its reliance on suppliers." }, { text: "Risk rose by 40%." }],
    gaps: ["No data on 2019."],
    followups: ["What changed in cybersecurity?"],
  }, e);
  assert.equal(a.findings.length, 2);
  assert.equal(a.findings[1].text, "Supply chain has 8 labelled paragraphs.");
  assert.deepEqual(a.findings[1].cites, ["F2"]);
  assert.equal(a.interpretation.length, 1);
  assert.deepEqual(a.gaps, []); // 2019 is not in the evidence
  assert.equal(a.dropped, 4);
  assert.equal(a.summary?.text, "Apple writes most about supply chain.");
});

test("codeAnswer shows the counted facts when the writer is unavailable", () => {
  const e = buildEvidence({ plan: planOf({ intent: "company", tickers: ["NVDA"] }), companies, trend, stats, hits: [], portfolio: [] });
  const a = codeAnswer(e);
  assert.equal(a.source, "code");
  assert.deepEqual(a.findings[0].cites, ["F1"]);
});

test("fallbackPlan: 'and how does X compare?' adds X to the earlier companies; unknown tickers become gaps", () => {
  const p = fallbackPlan(input("And how does Apple compare?", { history: ["Main risks of Microsoft?"], scope: { tickers: ["MSFT"], topics: [], sectors: [], groups: [] } }));
  assert.equal(p.intent, "compare");
  assert.deepEqual(p.tickers.toSorted(), ["AAPL", "MSFT"]);
  assert.deepEqual(fallbackPlan(input("What risks does BYD disclose compared with Tesla and AI?")).notCovered, ["BYD"]);
});

test("one company with no topic is a company profile, not a cross-company emerging analysis", () => {
  assert.equal(parsePlan({ intent: "emerging", tickers: ["NVDA"] }, input("What new risks did Nvidia add?")).intent, "company");
  assert.equal(parsePlan({ intent: "emerging", tickers: ["NVDA"], topics: ["cybersecurity"] }, input("Nvidia cyber")).intent, "emerging");
});
