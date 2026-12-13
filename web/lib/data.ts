// [CODE] All the questions the website asks the database live here, so pages
// stay simple and every query is in one place.
//
// "use cache" + cacheLife("hours"): the data changes at most once a day, so
// Next.js keeps each answer for hours instead of asking Ireland on every visit.
import { cacheLife } from "next/cache";
import { db } from "./supabase";
import { EMERGING_THEMES } from "./emerging-themes";
import { SUPPLY_THEMES } from "./supply-themes";
import type { TrendData, TrendRow } from "./trends";
import type { Alert } from "./alerts";
import type { EventReading, TimelineFiling } from "./timeline";
import type { Dependency, SupplyKind, SupplyLink } from "./supply-map";
import type { JobKey, JobStatus } from "./live";
import type { Report, ReportListItem } from "./reports";
import type { EventRow, FiledRow, FilingStat, FilingTopic, RareCandidate } from "./year";
import type { UCompany, UFiling, Universe } from "./portfolio";
import { COUNTRIES, countryStats, type CountryCount, type CountryData, type CountryHit } from "./countries";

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
  // Common wording vs specific (pipeline/commonness.py): how many other companies say almost
  // the same. null = no badge (in between, too short, or a removed paragraph).
  wording: { label: "common" | "specific"; n: number } | null;
};

export type CompanyReport = {
  company: Company;
  newYear: number;
  oldYear: number | null;
  url: string | null;
  paragraphs: Paragraph[]; // this year's 10-K, in order
  removed: Paragraph[]; // last year's paragraphs that are gone
  // "In short" lines for the risk cards (pipeline/risk_summary.py): topic -> en/es sentence, and
  // source = the position of the paragraph it is based on (the card quotes it; null = not known).
  summaries: Record<string, { en: string; es: string; source: number | null }>;
};

/**
 * A linked row can arrive as one object or as a list. Without our table types,
 * supabase-js always GUESSES "list"; for a link to exactly one row (like a comparison
 * row's old paragraph) the database really sends one object. Accept both.
 */
function one<T>(x: T | T[] | null | undefined): T | undefined {
  return Array.isArray(x) ? x[0] : (x ?? undefined);
}

/** All companies in the database, sorted by sector then name. */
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

/** For the Topics grid: which topics each company mentions in its latest 10-K. */
export type TopicGrid = {
  companies: Company[];
  topics: { slug: string; name: string }[];
  mentions: Record<string, string[]>; // topic slug -> tickers that mention it
  // topic slug -> tickers that ADDED a new paragraph about it this year. This is the heat
  // (design.md, section 3): almost every 10-K mentions almost every risk, but new text
  // shows what companies are worried about NOW.
  added: Record<string, string[]>;
  labelled: number; // risk paragraphs with a topic label so far...
  total: number; // ...out of all risk paragraphs in these reports (honesty note)
};

// The counting happens INSIDE the database (pipeline/sql/schema_views.sql, decision 004 stage 2):
// views and functions send a few hundred small rows instead of every paragraph.
// rank 1 = a company's latest 10-K, rank 2 = the one before.

type Page<T> = PromiseLike<{ data: T[] | null; error: { message: string } | null }>;

/** One page of rows. A "statement timeout" (the free database is busy, e.g. many pages asking at
 *  once during a build) is tried again after a short wait, up to 3 tries, instead of failing. */
async function onePage<T>(what: string, ask: () => Page<T>): Promise<T[] | null> {
  for (let attempt = 1; ; attempt++) {
    const { data, error } = await ask();
    if (!error) return data;
    if (attempt >= 3 || !/statement timeout/i.test(error.message)) throw new Error(`${what}: ${error.message}`);
    await new Promise((r) => setTimeout(r, 2000 * attempt));
  }
}

/** Every row of a question. Supabase sends at most 1,000 rows per answer, so we ask page by page. */
async function allRows<T>(what: string, page: (from: number, to: number) => Page<T>): Promise<T[]> {
  const rows: T[] = [];
  for (let from = 0; ; from += 1000) {
    const data = await onePage(what, () => page(from, from + 999));
    rows.push(...(data ?? []));
    if (!data || data.length < 1000) break;
  }
  return rows;
}

/** The latest 10-Ks, summed: body paragraphs, how many have an AI label, comparison results. */
type LatestStats = { body: number; labelled: number } & Record<"unchanged" | "minor" | "changed" | "new", number>;

async function getLatestStats(): Promise<LatestStats> {
  "use cache";
  cacheLife("hours");
  const rows = await allRows("getLatestStats", (from, to) =>
    db.from("filing_stats").select("body, labelled, unchanged, minor, changed, new")
      .eq("rank", 1).order("filing_id").range(from, to),
  );
  const sum = (k: keyof LatestStats) => rows.reduce((s, r) => s + r[k], 0);
  return {
    body: sum("body"), labelled: sum("labelled"),
    unchanged: sum("unchanged"), minor: sum("minor"), changed: sum("changed"), new: sum("new"),
  };
}

/** How many companies have both a latest and a previous 10-K (a fair before/after). */
async function countWithBothYears(): Promise<number> {
  const { count, error } = await db
    .from("filing_rank")
    .select("filing_id", { count: "exact", head: true }) // head: only the count, no rows
    .eq("rank", 1)
    .gte("n_filings", 2);
  if (error) throw new Error(`countWithBothYears: ${error.message}`);
  return count ?? 0;
}

/** The texts of a few paragraphs: paragraph id -> text. */
async function textsOf(ids: number[]): Promise<Map<number, string>> {
  if (ids.length === 0) return new Map();
  const { data, error } = await db.from("paragraphs").select("id, text").in("id", ids);
  if (error) throw new Error(`textsOf: ${error.message}`);
  return new Map(data.map((r) => [r.id, r.text]));
}

export async function getTopicGrid(): Promise<TopicGrid> {
  "use cache";
  cacheLife("hours");

  // Per company and topic (latest 10-K): does it mention it, and did it ADD a new paragraph?
  const [rows, stats] = await Promise.all([
    allRows("getTopicGrid", (from, to) =>
      db.from("filing_topics").select("ticker, topic, added")
        .eq("rank", 1).order("filing_id").order("topic").range(from, to),
    ),
    getLatestStats(),
  ]);
  const mentions: Record<string, Set<string>> = {};
  const added: Record<string, Set<string>> = {};
  for (const r of rows) {
    (mentions[r.topic] ??= new Set()).add(r.ticker);
    if (r.added > 0) (added[r.topic] ??= new Set()).add(r.ticker);
  }
  const total = stats.body;

  const names = await getTopicNames();
  return {
    // A to Z by ticker, so a visitor can find a company quickly (sectors aren't shown here).
    companies: (await getCompanies()).toSorted((a, b) => a.ticker.localeCompare(b.ticker)),
    // "other" is internal only (decision 002), so it never reaches the website.
    topics: Object.entries(names)
      .filter(([slug]) => slug !== "other")
      .map(([slug, name]) => ({ slug, name })),
    mentions: Object.fromEntries(
      Object.entries(mentions).map(([slug, set]) => [slug, [...set]]),
    ),
    added: Object.fromEntries(Object.entries(added).map(([slug, set]) => [slug, [...set]])),
    labelled: stats.labelled,
    total,
  };
}

/** One company on a risk page's "What each company says" list. */
export type TopicCompanyLine = {
  ticker: string;
  name: string;
  paragraphs: number; // its paragraphs on this risk (latest 10-K)
  added: number; // ...of which new this year
  line: { en: string; es: string } | null; // its checked AI "In short" line, if any
};
export type TopicSnapshotData = {
  summary: { en: string; es: string } | null; // topic-level AI line (pipeline/risk_summary.py --topics)
  companies: TopicCompanyLine[]; // most paragraphs first
};

/** For every risk page: the topic's AI line and each company's line on it. */
export async function getTopicSnapshot(slug: string): Promise<TopicSnapshotData> {
  "use cache";
  cacheLife("hours");
  const [rows, companies, top] = await Promise.all([
    allRows("getTopicSnapshot", (from, to) =>
      db.from("filing_topics").select("filing_id, ticker, paragraphs, added")
        .eq("rank", 1).eq("topic", slug).order("filing_id").range(from, to),
    ),
    getCompanies(),
    db.from("topic_summaries").select("en, es").eq("topic", slug).maybeSingle(),
  ]);
  if (top.error) throw new Error(`getTopicSnapshot(${slug}): ${top.error.message}`);
  const ids = rows.map((r) => r.filing_id);
  const { data: lines, error } = ids.length
    ? await db.from("risk_summaries").select("filing_id, en, es").eq("topic", slug).in("filing_id", ids)
    : { data: [], error: null };
  if (error) throw new Error(`getTopicSnapshot(${slug}) lines: ${error.message}`);
  const lineOf = new Map(lines.map((l) => [l.filing_id, { en: l.en, es: l.es }]));
  const nameOf = new Map(companies.map((c) => [c.ticker, c.name]));
  return {
    summary: top.data ? { en: top.data.en, es: top.data.es } : null,
    companies: rows
      .map((r) => ({
        ticker: r.ticker,
        name: nameOf.get(r.ticker) ?? r.ticker,
        paragraphs: r.paragraphs,
        added: r.added,
        line: lineOf.get(r.filing_id) ?? null,
      }))
      .sort((a, b) => b.paragraphs - a.paragraphs || a.name.localeCompare(b.name)),
  };
}

/** For the Methodology page: how this year's risk paragraphs were sorted by the comparison. */
export type PipelineStats = {
  companies: number;
  paragraphs: number; // body paragraphs in each company's latest 10-K
  byStatus: Record<"unchanged" | "minor" | "changed" | "new", number>;
  labelled: number; // paragraphs with at least one topic
};

export async function getPipelineStats(): Promise<PipelineStats> {
  "use cache";
  cacheLife("hours");
  const [companies, s] = await Promise.all([getCompanies(), getLatestStats()]);
  return {
    companies: companies.length,
    paragraphs: s.body,
    byStatus: { unchanged: s.unchanged, minor: s.minor, changed: s.changed, new: s.new },
    labelled: s.labelled,
  };
}

/** "AI checks AI" (pipeline/ai_audit.py): verdict counts per kind, the checker model, the last check. */
export type AuditStats = {
  counts: Record<"label" | "summary" | "reading", Record<"ok" | "doubtful" | "wrong", number>>;
  model: string | null;
  last: string | null; // "2026-11-26"
};

export async function getAuditStats(): Promise<AuditStats> {
  "use cache";
  cacheLife("hours");
  const rows = await allRows("getAuditStats", (from, to) =>
    db.from("ai_audits").select("kind, verdict, model, checked_at").order("checked_at", { ascending: false }).order("id").range(from, to),
  );
  const zero = () => ({ ok: 0, doubtful: 0, wrong: 0 });
  const counts: AuditStats["counts"] = { label: zero(), summary: zero(), reading: zero() };
  for (const r of rows) {
    const k = r.kind as keyof AuditStats["counts"];
    const v = r.verdict as keyof AuditStats["counts"]["label"];
    if (counts[k] && v in counts[k]) counts[k][v]++;
  }
  // The model and date of the AI checks only (the plain-code "duplicate" check saves model = "code").
  const ai = rows.find((r) => r.model !== "code");
  return { counts, model: ai?.model ?? null, last: ai?.checked_at?.slice(0, 10) ?? null };
}

/**
 * Supply-chain map (pipeline/supply_mapper.py): every named dependency in the companies' latest
 * mapped 10-Ks, plus which companies were mapped (also those that name nothing), with the year.
 */
export async function getSupplyLinks(): Promise<{ links: SupplyLink[]; mapped: Record<string, number> }> {
  "use cache";
  cacheLife("hours");
  const [rows, maps] = await Promise.all([
    allRows("getSupplyLinks", (from, to) =>
      db.from("supply_links").select("ticker, fiscal_year, kind, entity, dependency, role_en, role_es, quote").order("id").range(from, to),
    ),
    db.from("supply_maps").select("ticker, fiscal_year"),
  ]);
  if (maps.error) throw new Error(`getSupplyLinks: ${maps.error.message}`);
  const mapped: Record<string, number> = {};
  for (const m of maps.data!) mapped[m.ticker] = Math.max(mapped[m.ticker] ?? 0, m.fiscal_year);
  const links = rows
    .filter((r) => mapped[r.ticker] === r.fiscal_year) // only each company's newest mapped 10-K
    .map((r) => ({
      ticker: r.ticker,
      year: r.fiscal_year,
      kind: r.kind as SupplyKind,
      entity: r.entity,
      dependency: r.dependency as Dependency,
      role: { en: r.role_en, es: r.role_es },
      quote: r.quote,
    }));
  return { links, mapped };
}

/** One real 10-K paragraph that shows a topic ("In their own words", design.md section 6). */
export type Example = {
  ticker: string;
  year: number;
  url: string | null; // the filing on the SEC website
  text: string;
  status: Status | null; // "new" = added this year
};

const EXAMPLES_PER_TOPIC = 3;

/**
 * For the Risks page: up to 3 example paragraphs per topic, each from a different company.
 * Which ones? Fresh first (new, then rewritten this year), then a readable length
 * (250-900 characters), then a fixed order (paragraph id) so the page never shuffles.
 */
export async function getTopicExamples(): Promise<Record<string, Example[]>> {
  "use cache";
  cacheLife("hours");

  // The database picks them (topic_examples in pipeline/sql/schema_views.sql), best first.
  const { data, error } = await db.rpc("topic_examples", { per_topic: EXAMPLES_PER_TOPIC });
  if (error) throw new Error(`getTopicExamples: ${error.message}`);
  const result: Record<string, Example[]> = {};
  for (const r of data as (Omit<Example, "year"> & { topic: string; fiscal_year: number })[]) {
    (result[r.topic] ??= []).push({ ticker: r.ticker, year: r.fiscal_year, url: r.url, text: r.text, status: r.status });
  }
  return result;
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
       diff:paragraph_diff!new_paragraph_id(status, old:paragraphs!old_paragraph_id(text)),
       wording:paragraph_commonness(n_similar, label)`,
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
    removed = old.map((p) => ({ ...p, topics: [], status: "removed", oldText: null, wording: null }));
  }

  // 4. The AI's checked "In short" lines for this 10-K (none yet = cards show no line).
  // "*" and not a column list: source_position only exists after schema_risk_summary.sql (2026-11-30),
  // and naming a missing column would break the page.
  const { data: sums, error: e4 } = await db.from("risk_summaries").select("*").eq("filing_id", latest.id);
  if (e4) throw new Error(`getCompanyReport(${ticker}) summaries: ${e4.message}`);

  return {
    company: { ticker: company.ticker, name: company.name, sector: company.sector },
    summaries: Object.fromEntries(
      sums.map((s) => [s.topic, { en: s.en, es: s.es, source: s.source_position ?? null }]),
    ),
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
        wording: (() => {
          const w = one(p.wording);
          return w?.label ? { label: w.label as "common" | "specific", n: w.n_similar } : null;
        })(),
      };
    }),
    removed,
  };
}

/** One theme on the Supply chain page: mentions in last year's 10-Ks vs this year's. */
export type ThemeShift = { name: string; plain: string; before: number; after: number };

/**
 * For the Supply chain page, "How the worry changed": how many times each theme's words
 * appear in the risk sections of all companies, previous 10-K vs latest 10-K.
 * [CODE] Plain word counts (regular expressions in lib/supply-themes.ts), no AI.
 * Why count mentions, not companies: almost every company mentions COVID and tariffs in
 * both years, so counting companies would hide the change (learning log, session 4c).
 */
export async function getSupplyShift(): Promise<{ themes: ThemeShift[]; companies: number }> {
  "use cache";
  cacheLife("hours");

  // The database counts each pattern in every paragraph (headings too) of the latest and
  // previous 10-K, only for companies with BOTH years, so the comparison is fair.
  const [rows, companies] = await Promise.all([
    themeCounts(SUPPLY_THEMES.map((t) => t.pattern), false),
    countWithBothYears(),
  ]);
  const sum = (i: number, rank: number) =>
    rows.filter((r) => r.theme === i + 1 && r.rank === rank).reduce((s, r) => s + r.mentions, 0);
  return {
    companies,
    themes: SUPPLY_THEMES.map((t, i) => ({ name: t.name, plain: t.plain, before: sum(i, 2), after: sum(i, 1) })),
  };
}

/**
 * Word-pattern themes, counted by the database (theme_counts / theme_paragraphs in
 * pipeline/sql/schema_views.sql). The patterns stay HERE, in the TypeScript theme files; we send
 * their text. theme = position in the list, starting at 1. "\b" (word edge in JavaScript) is
 * "\y" in Postgres, so it is translated (none of today's patterns use it).
 */
const toPostgres = (patterns: RegExp[]) => patterns.map((p) => p.source.replaceAll("\\b", "\\y"));

type ThemeCount = { theme: number; filing_id: number; ticker: string; rank: number; mentions: number };

function themeCounts(patterns: RegExp[], bodyOnly: boolean): Promise<ThemeCount[]> {
  return allRows<ThemeCount>("themeCounts", (from, to) =>
    // Cached copy (pipeline/sql/schema_theme_cache.sql): the nightly job recounts after new 10-Ks,
    // so builds never run the slow scan (it once timed out and failed a deploy).
    db.rpc("theme_counts_cached", { patterns: toPostgres(patterns), body_only: bodyOnly })
      .order("theme").order("filing_id").range(from, to),
  );
}

/** A body paragraph of a latest 10-K that matches a theme (no text: textsOf() fetches the few we show). */
type ThemeHit = {
  theme: number; paragraph_id: number; filing_id: number; ticker: string; fiscal_year: number;
  url: string | null; n_filings: number; chars: number; status: Status | null; topics: string[];
};

function themeParagraphs(patterns: RegExp[]): Promise<ThemeHit[]> {
  return allRows<ThemeHit>("themeParagraphs", (from, to) =>
    db.rpc("theme_paragraphs", { patterns: toPostgres(patterns) })
      .order("theme").order("paragraph_id").range(from, to),
  );
}

/** One theme's quotes on the Supply chain page ("In their own words", step 3). */
export type ThemeQuotes = { name: string; plain: string; quotes: Example[] };

const QUOTES_PER_THEME = 2;

/**
 * For the Supply chain page: up to 2 real paragraphs per theme (data centers, tariffs,
 * export controls), from each company's latest 10-K, each from a different company.
 * [CODE] Same word patterns as "How the worry changed" (lib/supply-themes.ts), plus the
 * [AI] supply-chain label, so the quote is really about supply chains (step 1b).
 * Which ones? Same score as getTopicExamples (readable length, then fresh). When two
 * paragraphs are equally good, the company we have used LESS wins: Nvidia matches every
 * theme, and without this it would fill the whole section.
 */
export async function getSupplyQuotes(): Promise<ThemeQuotes[]> {
  "use cache";
  cacheLife("hours");

  // 1. Body paragraphs of the latest 10-Ks that match a theme's words, with their comparison
  //    status and topic labels [AI] (no text yet).
  const themes = SUPPLY_THEMES.filter((t) => t.quotes);
  const hits = await themeParagraphs(themes.map((t) => t.pattern));

  // 1b. A matching WORD is not enough: "data centers" also appears in paragraphs about hackers.
  //     So a quote must also be labelled supply-chain by the AI. The label alone is not enough
  //     either (Intel's hacker paragraph has it, next to cybersecurity, and the database does not
  //     say which label is the main one), so cybersecurity paragraphs are skipped.
  //     Measured 2026-11-17: each theme still has 6-8 companies to choose from.
  const onTopic = hits.filter((r) => r.topics.includes("supply-chain") && !r.topics.includes("cybersecurity"));

  // 2. For each theme, pick the best paragraphs. `used` counts quotes per company across themes.
  const used = new Map<string, number>();
  const chosen: { theme: number; hit: ThemeHit }[] = [];
  themes.forEach((_, i) => {
    const candidates = onTopic
      .filter((r) => r.theme === i + 1)
      .map((r) => {
        const fresh = r.status === "new" ? 0 : r.status === "changed" ? 1 : 2;
        const readable = r.chars >= 250 && r.chars <= 900 ? 0 : 1;
        return { ...r, score: readable * 10 + fresh };
      });
    const picked: string[] = []; // tickers
    while (picked.length < QUOTES_PER_THEME) {
      const left = candidates.filter((c) => !picked.includes(c.ticker));
      if (left.length === 0) break;
      // Lowest first: better score, then company used less, then fixed order (never shuffles).
      const best = left.toSorted(
        (a, b) =>
          a.score - b.score || (used.get(a.ticker) ?? 0) - (used.get(b.ticker) ?? 0) || a.paragraph_id - b.paragraph_id,
      )[0];
      picked.push(best.ticker);
      chosen.push({ theme: i, hit: best });
      used.set(best.ticker, (used.get(best.ticker) ?? 0) + 1);
    }
  });

  // 3. Only now the texts, for the few paragraphs we show.
  const text = await textsOf(chosen.map((c) => c.hit.paragraph_id));
  return themes.map((theme, i) => ({
    name: theme.name,
    plain: theme.plain,
    quotes: chosen
      .filter((c) => c.theme === i)
      .map(({ hit }) => ({
        ticker: hit.ticker, year: hit.fiscal_year, url: hit.url,
        text: text.get(hit.paragraph_id) ?? "", status: hit.status,
      })),
  }));
}

// ---- Emerging risks (lib/emerging-themes.ts) ----

/** One theme on the Emerging risks page: previous 10-K vs latest 10-K, all companies. */
export type ThemeTrend = {
  key: string;
  before: number; // mentions in the previous 10-Ks
  after: number; // mentions in the latest 10-Ks
  cosBefore: string[]; // tickers that used the words in their previous 10-K
  cosAfter: string[]; // ...and in their latest one
  newCos: string[]; // in the latest 10-K but NOT the previous one: the early movers in our data
  quote: Example | null; // one real paragraph from the latest 10-Ks
};

/**
 * For the Emerging risks page: how often each theme's words appear, previous vs latest 10-K,
 * and which companies started using them. [CODE] Word counts only, no AI.
 * Only companies with BOTH years count, so the comparison is fair.
 */
export async function getEmerging(): Promise<{ themes: ThemeTrend[]; companies: number }> {
  "use cache";
  cacheLife("hours");

  // 1. The database counts each theme in the body paragraphs of the latest (rank 1) and
  //    previous (rank 2) 10-Ks of companies with both, and lists this year's matching paragraphs.
  const patterns = EMERGING_THEMES.map((t) => t.pattern);
  const [counts, hits, companies] = await Promise.all([
    themeCounts(patterns, true),
    themeParagraphs(patterns),
    countWithBothYears(),
  ]);

  // 2. Per theme: mentions, companies, early movers, and the best quote.
  const picked = EMERGING_THEMES.map((theme, i) => {
    const mine = counts.filter((r) => r.theme === i + 1);
    const total = (rank: number) => mine.filter((r) => r.rank === rank).reduce((s, r) => s + r.mentions, 0);
    const cos = (rank: number) => new Set(mine.filter((r) => r.rank === rank).map((r) => r.ticker));
    const cosBefore = cos(2);
    const cosAfter = cos(1);
    const newCos = [...cosAfter].filter((t) => !cosBefore.has(t)).toSorted();

    // The quote: from an early mover if possible, then a readable length, then new text.
    // Only companies with both years, like the counts.
    const score = (r: ThemeHit) =>
      (newCos.includes(r.ticker) ? 0 : 100) +
      (r.chars >= 250 && r.chars <= 900 ? 0 : 10) +
      (r.status === "new" ? 0 : r.status === "changed" ? 1 : 2);
    const best = hits
      .filter((r) => r.theme === i + 1 && r.n_filings >= 2)
      .toSorted((a, b) => score(a) - score(b) || a.paragraph_id - b.paragraph_id)[0];

    return {
      key: theme.key, before: total(2), after: total(1),
      cosBefore: [...cosBefore].toSorted(), cosAfter: [...cosAfter].toSorted(), newCos, best,
    };
  });

  // 3. Only now the texts, for the one quote per theme.
  const text = await textsOf(picked.flatMap((t) => (t.best ? [t.best.paragraph_id] : [])));
  const themes: ThemeTrend[] = picked.map(({ best, ...t }) => ({
    ...t,
    quote: best
      ? { ticker: best.ticker, year: best.fiscal_year, url: best.url, text: text.get(best.paragraph_id) ?? "", status: best.status }
      : null,
  }));

  return { themes, companies };
}

/** Change in mentions, in %. A theme that starts from 0 counts as a big rise. */
export const pctOf = (t: ThemeTrend) => (t.before ? Math.round((t.after / t.before - 1) * 100) : t.after ? 999 : 0);
const gained = (t: ThemeTrend) => t.cosAfter.length - t.cosBefore.length;

/** Rising themes, decided by the live numbers (10% = more than noise), never by hand. Best first. */
export const risingThemes = (themes: ThemeTrend[]) =>
  themes
    .filter((x) => pctOf(x) >= 10 && gained(x) >= 0)
    .toSorted((a, b) => b.newCos.length - a.newCos.length || gained(b) - gained(a) || pctOf(b) - pctOf(a));

/** Fading themes: mentions down 10% or more (more than noise). Biggest drop first. */
export const fadingThemes = (themes: ThemeTrend[]) =>
  themes.filter((x) => pctOf(x) <= -10).toSorted((a, b) => pctOf(a) - pctOf(b));

/**
 * Today's date (UTC, "2026-11-24") for "Risk of the day" (lib/daily.ts). Inside a cache, so
 * pages can be prerendered; renewed every hour, so the card changes soon after midnight UTC.
 */
export async function getToday(): Promise<string> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 3600, expire: 7200 });
  return new Date().toISOString().slice(0, 10);
}

// ---- Live 8-K risk events (decision 005) ----

/** Cache time for the "live" data: served for up to 5 min, then refreshed in the background. */
const LIVE = { stale: 300, revalidate: 300, expire: 3600 };

export type RiskEvent = {
  accession: string;
  company: string; // as the SEC writes it, e.g. "CENTURY CASINOS INC /CO/"
  filed: string; // "2026-11-16"
  items: string[]; // item numbers, e.g. ["1.02", "4.02"]
  url: string;
  ticker: string | null; // set when it is one of OUR companies (matched by CIK)
};

export type EventFeed = {
  events: RiskEvent[]; // newest first
  types: { item: string; label: string }[]; // English labels from event_types
  days: { day: string; n8k: number }[]; // the days we checked, newest first
};

/** The risk events of the last `daysBack` days we checked, plus what was checked. */
/**
 * One company's 10-Ks, 10-Qs and 8-Ks since 2023 (company_filings, pipeline/timeline.py), newest
 * first, for the event timeline. 10-Ks we compared carry their risk-section change counts.
 */
export async function getCompanyTimeline(ticker: string): Promise<{ filings: TimelineFiling[]; today: string }> {
  "use cache";
  cacheLife("hours");
  const t = ticker.toUpperCase();
  const [rows, filings, stats, readings] = await Promise.all([
    allRows("getCompanyTimeline", (from, to) =>
      db.from("company_filings").select("accession_no, form, filed_at, items, url")
        .eq("ticker", t).order("filed_at", { ascending: false }).order("accession_no").range(from, to),
    ),
    db.from("filings").select("id, filed_at, companies!inner(ticker)").eq("companies.ticker", t),
    db.from("filing_stats").select("filing_id, body, changed, new").eq("ticker", t),
    db.from("event_readings").select("accession_no, what_en, what_es, why_en, why_es, event_quote, event_doc_url, warned, warned_en, warned_es, tenk_quote, tenk_year, tenk_url, steps").eq("ticker", t),
  ]);
  for (const r of [filings, stats, readings]) if (r.error) throw new Error(`getCompanyTimeline: ${r.error.message}`);
  const readingOf = new Map<string, EventReading>(
    readings.data!.map((r) => [
      r.accession_no,
      {
        what: { en: r.what_en, es: r.what_es },
        why: { en: r.why_en, es: r.why_es },
        quote: r.event_quote,
        quoteUrl: r.event_doc_url,
        warned: r.warned as EventReading["warned"],
        warnedText: r.warned_en && r.warned_es ? { en: r.warned_en, es: r.warned_es } : null,
        tenkQuote: r.tenk_quote,
        tenkYear: r.tenk_year,
        tenkUrl: r.tenk_url,
        steps: (r.steps as { tool: string; ok: boolean; args: Record<string, unknown> }[]).map((s) => ({
          tool: s.tool,
          ok: s.ok,
          doc: typeof s.args?.name === "string" ? s.args.name : undefined,
          query: typeof s.args?.query === "string" ? s.args.query : undefined,
        })),
      },
    ]),
  );
  const statOf = new Map(stats.data!.map((s) => [s.filing_id, s]));
  const changeOn = new Map<string, TimelineFiling["change"]>();
  for (const f of filings.data!) {
    const s = statOf.get(f.id);
    // The first 10-K we have has nothing to compare with: every paragraph counts as "new".
    if (s && s.new + s.changed < s.body) changeOn.set(f.filed_at, { added: s.new, changed: s.changed, body: s.body });
  }
  // "today" is the day this answer was made (cached for hours): the end of the time axis.
  const today = new Date().toISOString().slice(0, 10);
  const filingsOut = rows.map((r) => ({
    accession: r.accession_no,
    form: r.form as TimelineFiling["form"],
    filed: r.filed_at,
    items: r.items,
    url: r.url,
    change: r.form === "10-K" ? changeOn.get(r.filed_at) : undefined,
    reading: readingOf.get(r.accession_no),
  }));
  return { filings: filingsOut, today };
}

export async function getEventFeed(daysBack = 30): Promise<EventFeed> {
  "use cache";
  // Refreshed at most every 5 minutes: the hourly job (pipeline/events_live.py) adds events during
  // the day, and visitors should see them soon after, not up to an hour later. Not every minute:
  // each refresh rebuilds the homepage, and Vercel's free plan limits those writes.
  cacheLife(LIVE);
  const [days, types, companies] = await Promise.all([
    db.from("event_days").select("day, n_8k").order("day", { ascending: false }).limit(daysBack),
    db.from("event_types").select("item, label").order("item"),
    db.from("companies").select("ticker, cik"),
  ]);
  for (const r of [days, types, companies]) if (r.error) throw new Error(`getEventFeed: ${r.error.message}`);
  const since = days.data!.at(-1)?.day;
  if (!since) return { events: [], types: types.data!, days: [] };

  const { data, error } = await db
    .from("risk_events")
    .select("accession_no, cik, company, filed_at, items, url")
    .gte("filed_at", since)
    .order("filed_at", { ascending: false })
    .order("company");
  if (error) throw new Error(`getEventFeed: ${error.message}`);

  // CIK -> ticker for our companies: the join the database design promised (no copied ticker).
  const tickerOf = new Map(companies.data!.map((c) => [c.cik, c.ticker]));
  return {
    events: data.map((e) => ({
      accession: e.accession_no,
      company: e.company,
      filed: e.filed_at,
      items: e.items,
      url: e.url,
      ticker: tickerOf.get(e.cik) ?? null,
    })),
    types: types.data!,
    days: days.data!.map((d) => ({ day: d.day, n8k: d.n_8k })),
  };
}

/** When each automatic job last finished well (pipeline_status, pipeline/status.py). */
export async function getPipelineStatus(): Promise<JobStatus[]> {
  "use cache";
  cacheLife(LIVE);
  const { data, error } = await db.from("pipeline_status").select("job, last_ok_at, detail");
  if (error) throw new Error(`getPipelineStatus: ${error.message}`);
  return data.map((r) => ({ job: r.job as JobKey, lastOk: r.last_ok_at, detail: r.detail ?? {} }));
}

// ---- Historical risk trends (lib/trends.ts, Feature 2) ----

/**
 * Every filing with its sample size, plus per filing and topic the trend signals
 * (view filing_topic_trends in pipeline/sql/schema_views.sql). ~90 + ~1,500 small rows.
 * Topic names are in English here; the page translates them.
 */
export async function getTrendData(): Promise<TrendData> {
  "use cache";
  cacheLife("hours");
  const [filings, stats, rows, names] = await Promise.all([
    allRows("getTrendData filings", (from, to) =>
      db.from("filings").select("id, form, fiscal_year, filed_at, url, companies(ticker, name, sector)")
        .order("id").range(from, to),
    ),
    allRows("getTrendData stats", (from, to) =>
      db.from("filing_stats").select("filing_id, body, labelled").order("filing_id").range(from, to),
    ),
    allRows<Omit<TrendRow, "filing"> & { filing_id: number }>("getTrendData rows", (from, to) =>
      db.from("filing_topic_trends").select("filing_id, topic, paragraphs, added, changed, removed, strong")
        .order("filing_id").order("topic").range(from, to),
    ),
    getTopicNames(),
  ]);
  const statOf = new Map(stats.map((s) => [s.filing_id, s]));
  return {
    filings: filings.map((f) => {
      const c = one(f.companies)!;
      const s = statOf.get(f.id);
      return {
        id: f.id, ticker: c.ticker, name: c.name, sector: c.sector, form: f.form, year: f.fiscal_year,
        filed: f.filed_at, url: f.url, body: s?.body ?? 0, labelled: s?.labelled ?? 0,
      };
    }),
    rows: rows.map(({ filing_id, ...r }) => ({ ...r, filing: filing_id })),
    topics: Object.entries(names)
      .filter(([slug]) => slug !== "other")
      .map(([slug, name]) => ({ slug, name }))
      .toSorted((a, b) => a.name.localeCompare(b.name)),
  };
}

// ---- Smart Risk Alerts (lib/alerts.ts, decision 006) ----

const ALERT_COLUMNS =
  "id, kind, created_at, event_date, ticker, company, sector, topic, form, url, novelty, magnitude, breadth, facts";

type AlertRow = {
  id: number; kind: Alert["kind"]; created_at: string; event_date: string; ticker: string | null;
  company: string | null; sector: string | null; topic: string | null; form: Alert["form"];
  url: string | null; novelty: number; magnitude: number; breadth: number; facts: Record<string, unknown>;
};

const toAlert = (r: AlertRow): Alert => ({
  id: r.id, kind: r.kind, createdAt: r.created_at, eventDate: r.event_date, ticker: r.ticker,
  company: r.company, sector: r.sector, topic: r.topic, form: r.form, url: r.url,
  novelty: r.novelty, magnitude: r.magnitude, breadth: r.breadth, facts: r.facts,
});

/** The newest alerts made by pipeline/alerts.py (real filings only), newest filing first. */
export async function getAlerts(limit = 400): Promise<Alert[]> {
  "use cache";
  cacheLife("hours");
  const { data, error } = await db.from("alerts").select(ALERT_COLUMNS)
    .order("event_date", { ascending: false }).order("id", { ascending: false }).limit(limit);
  if (error) throw new Error(`getAlerts: ${error.message}`);
  return (data as AlertRow[]).map(toAlert);
}

/** One alert for its detail page (also older ones that fell out of the list). */
export async function getAlert(id: number): Promise<Alert | null> {
  "use cache";
  cacheLife("hours");
  const { data, error } = await db.from("alerts").select(ALERT_COLUMNS).eq("id", id).maybeSingle();
  if (error) throw new Error(`getAlert: ${error.message}`);
  return data ? toAlert(data as AlertRow) : null;
}

/** When alerts were last generated (alert_runs): "checked" even when nothing was new. */
export async function getLastAlertRun(): Promise<string | null> {
  "use cache";
  cacheLife("hours");
  const { data, error } = await db.from("alert_runs").select("finished_at")
    // n_new is set only by a run that finished well. The `error` column is not readable by
    // visitors on purpose (pipeline/sql/schema_alerts.sql).
    .not("n_new", "is", null).order("finished_at", { ascending: false }).limit(1);
  if (error) throw new Error(`getLastAlertRun: ${error.message}`);
  return data[0]?.finished_at ?? null;
}

// ---- Portfolio Risk Monitor (lib/portfolio.ts, decision 007) ----

/**
 * Every company with its 10-Ks (newest first) and, per filing, the paragraphs per topic.
 * Sent whole to the browser (~100 companies, small), because the visitor's portfolio never
 * leaves their browser: the page cannot ask the server about "their" holdings.
 */
export async function getPortfolioUniverse(): Promise<Universe> {
  "use cache";
  cacheLife("hours");
  const [trend, stats, emerging] = await Promise.all([
    getTrendData(),
    allRows("getPortfolioUniverse stats", (from, to) =>
      db.from("filing_stats").select("filing_id, changed, new").order("filing_id").range(from, to),
    ),
    getEmerging(),
  ]);
  const statOf = new Map(stats.map((s) => [s.filing_id, s]));
  const topicsOf = new Map<number, UFiling["topics"]>();
  for (const r of trend.rows) {
    if (r.topic === "other") continue;
    const m = topicsOf.get(r.filing) ?? {};
    m[r.topic] = { p: r.paragraphs, a: r.added };
    topicsOf.set(r.filing, m);
  }
  const companies = new Map<string, UCompany>();
  for (const c of await getCompanies()) companies.set(c.ticker, { ...c, filings: [] });
  for (const f of trend.filings.toSorted((a, b) => b.year - a.year)) {
    const s = statOf.get(f.id);
    companies.get(f.ticker)?.filings.push({
      year: f.year, filed: f.filed, url: f.url, body: f.body, labelled: f.labelled,
      new: s?.new ?? 0, changed: s?.changed ?? 0, topics: topicsOf.get(f.id) ?? {},
    });
  }
  return {
    companies: [...companies.values()],
    topics: trend.topics,
    emerging: emerging.themes.map((t) => ({ key: t.key, newCos: t.newCos, cosAfter: t.cosAfter })),
  };
}

// ---- Country risk map (lib/countries.ts, decision 009) ----

export type CountryQuote = { ticker: string; year: number; url: string | null; text: string; status: Status | null };

/**
 * Which countries the latest 10-Ks name, and how that changed vs the previous 10-K.
 * [CODE] Word matching in the database, no AI. Supabase stops a visitor's query after 3 s, and
 * all 38 patterns at once took ~2.7 s (several at the same time timed out). So they go in groups
 * of COUNTRY_GROUP, ONE query at a time: a few seconds in total, once per hour (cache).
 */
const COUNTRY_GROUP = 10;

async function countryGroups() {
  const out = [];
  for (let offset = 0; offset < COUNTRIES.length; offset += COUNTRY_GROUP) {
    const patterns = COUNTRIES.slice(offset, offset + COUNTRY_GROUP).map((c) => c.pattern);
    const hits = await themeParagraphs(patterns); // one after the other, never in parallel
    const counts = await themeCounts(patterns, true);
    out.push({ offset, hits, counts }); // theme numbers start at 1 in each group
  }
  return out;
}

export async function getCountryData(): Promise<CountryData & { quotes: Record<string, CountryQuote> }> {
  "use cache";
  cacheLife("hours");
  const [groups, companies, total, matched] = await Promise.all([countryGroups(), getCompanies(), countLatest(), countWithBothYears()]);
  const results = groups.map(({ offset, hits, counts }) => {
      return {
        hits: hits.map((h): CountryHit => ({
          country: COUNTRIES[offset + h.theme - 1].key, ticker: h.ticker, status: h.status, nFilings: h.n_filings,
          topics: h.topics, paragraphId: h.paragraph_id, chars: h.chars,
        })),
        counts: counts.map((c): CountryCount => ({
          country: COUNTRIES[offset + c.theme - 1].key, ticker: c.ticker, rank: c.rank as 1 | 2, mentions: c.mentions,
        })),
        raw: hits,
      };
  });
  const sectorOf = Object.fromEntries(companies.map((c) => [c.ticker, c.sector]));
  const data = countryStats(results.flatMap((r) => r.hits), results.flatMap((r) => r.counts), sectorOf, total, matched);

  // Only now the texts: one quote per country.
  const raw = new Map(results.flatMap((r) => r.raw).map((h) => [h.paragraph_id, h]));
  const ids = data.stats.flatMap((s) => (s.quoteId ? [s.quoteId] : []));
  const text = await textsOf(ids);
  const quotes: Record<string, CountryQuote> = {};
  for (const s of data.stats) {
    const h = s.quoteId ? raw.get(s.quoteId) : undefined;
    if (h) quotes[s.key] = { ticker: h.ticker, year: h.fiscal_year, url: h.url, text: text.get(h.paragraph_id) ?? "", status: h.status };
  }
  return { ...data, quotes };
}

/** How many companies have a latest 10-K (the base for "% of companies"). */
async function countLatest(): Promise<number> {
  const { count, error } = await db.from("filing_rank").select("filing_id", { count: "exact", head: true }).eq("rank", 1);
  if (error) throw new Error(`countLatest: ${error.message}`);
  return count ?? 0;
}

// ---- AI Risk Analyst (lib/analyst/, decision 010) ----

/** Per filing: new and rewritten paragraphs vs the previous 10-K (from comparing the texts, not AI labels). */
export async function getFilingChanges(): Promise<Record<number, { new: number; changed: number }>> {
  "use cache";
  cacheLife("hours");
  const rows = await allRows("getFilingChanges", (from, to) =>
    db.from("filing_stats").select("filing_id, new, changed").order("filing_id").range(from, to),
  );
  return Object.fromEntries(rows.map((r) => [r.filing_id, { new: r.new, changed: r.changed }]));
}

// ---------- Monthly report (decision 011, pipeline/monthly_report.py) ----------

/** The months that have a report, newest first (for the archive list). */
export async function getReportMonths(): Promise<ReportListItem[]> {
  "use cache";
  cacheLife("hours");
  const { data, error } = await db.from("monthly_reports").select("month, status, summary")
    .order("month", { ascending: false });
  if (error) throw new Error(`getReportMonths: ${error.message}`);
  return (data as { month: string; status: Report["status"]; summary: Report["summary"] }[]).map((r) => ({
    month: r.month.slice(0, 7),
    status: r.status,
    headline: { en: r.summary.en.headline, es: r.summary.es.headline },
  }));
}

/** One month's report ("2026-11"), or null. */
export async function getReport(month: string): Promise<Report | null> {
  "use cache";
  cacheLife("hours");
  const { data, error } = await db.from("monthly_reports")
    .select("month, status, generated_at, facts, summary, writer, model")
    .eq("month", `${month}-01`).maybeSingle();
  if (error) throw new Error(`getReport: ${error.message}`);
  if (!data) return null;
  const r = data as Report;
  return { ...r, month: r.month.slice(0, 7) };
}

/** 8-K item -> English name, e.g. "1.05" -> "Material cyberattack". */
export async function getEventTypeNames(): Promise<Record<string, string>> {
  "use cache";
  cacheLife("hours");
  const { data, error } = await db.from("event_types").select("item, label");
  if (error) throw new Error(`getEventTypeNames: ${error.message}`);
  return Object.fromEntries(data.map((t) => [t.item, t.label]));
}

/** The newest risk 8-Ks of ALL US companies with one item (or any item), for the Atom feeds. */
export async function getRiskEventsByItem(item: string | null, limit = 100): Promise<RiskEvent[]> {
  "use cache";
  cacheLife(LIVE);
  let q = db.from("risk_events").select("accession_no, cik, company, filed_at, items, url");
  if (item) q = q.contains("items", [item]);
  const [{ data, error }, companies] = await Promise.all([
    q.order("filed_at", { ascending: false }).order("accession_no", { ascending: false }).limit(limit),
    db.from("companies").select("ticker, cik"),
  ]);
  if (error) throw new Error(`getRiskEventsByItem: ${error.message}`);
  if (companies.error) throw new Error(`getRiskEventsByItem: ${companies.error.message}`);
  const tickerOf = new Map(companies.data.map((c) => [c.cik, c.ticker]));
  return data.map((e) => ({
    accession: e.accession_no, company: e.company, filed: e.filed_at, items: e.items, url: e.url,
    ticker: tickerOf.get(e.cik) ?? null,
  }));
}

/** For the year review page (/year/2026): everything it counts, in one cached call (lib/year.ts). */
export type YearData = {
  stats: FilingStat[];
  topics: FilingTopic[];
  events: EventRow[];
  days: string[];
  checked8k: number; // all 8-Ks filed on those days (risk or not)
  rare: RareCandidate[];
  filed: FiledRow[]; // our companies' own 10-Ks and 8-Ks, Dec of the year before to the end of the year
  companies: Company[];
};

export async function getYearData(year: number): Promise<YearData> {
  "use cache";
  cacheLife("hours");
  const [stats, topics, events, days, latest, filed, companies] = await Promise.all([
    allRows("getYearData stats", (from, to) =>
      db.from("filing_stats").select("ticker, rank, body, labelled").in("rank", [1, 2]).order("filing_id").range(from, to)),
    allRows("getYearData topics", (from, to) =>
      db.from("filing_topics").select("ticker, rank, topic, paragraphs").in("rank", [1, 2])
        .order("filing_id").order("topic").range(from, to)),
    allRows("getYearData events", (from, to) =>
      db.from("risk_events").select("filed_at, items").gte("filed_at", `${year}-01-01`).lt("filed_at", `${year + 1}-01-01`)
        .order("id").range(from, to)),
    allRows("getYearData days", (from, to) =>
      db.from("event_days").select("day, n_8k").gte("day", `${year}-01-01`).lt("day", `${year + 1}-01-01`)
        .order("day").range(from, to)),
    allRows("getYearData latest", (from, to) =>
      db.from("filing_rank").select("filing_id, ticker").eq("rank", 1).order("filing_id").range(from, to)),
    allRows("getYearData filed", (from, to) =>
      db.from("company_filings").select("ticker, form, filed_at, items, url").in("form", ["10-K", "8-K"])
        .gte("filed_at", `${year - 1}-12-01`).lt("filed_at", `${year + 1}-01-01`)
        .order("filed_at").order("accession_no").range(from, to)),
    getCompanies(),
  ]);

  // Rarest new wording: the most specific paragraphs (pipeline/commonness.py, latest 10-Ks only),
  // least similar to any other company first. lib/year.ts rarest() picks one.
  const tickerOf = new Map(latest.map((r) => [r.filing_id, r.ticker]));
  const { data: rareRows, error } = await db
    .from("paragraph_commonness")
    .select(`max_sim, p:paragraphs!inner(id, text, kind, filing_id, paragraph_topics(topic),
             diff:paragraph_diff!new_paragraph_id(status))`)
    .eq("label", "specific")
    .eq("p.kind", "body")
    .order("max_sim")
    .limit(400);
  if (error) throw new Error(`getYearData rare: ${error.message}`);
  type RareRow = {
    max_sim: number;
    p: { id: number; text: string; kind: string; filing_id: number; paragraph_topics: { topic: string }[];
         diff: { status: string }[] | { status: string } | null };
  };
  const rare: RareCandidate[] = (rareRows as unknown as RareRow[]).flatMap((r) => {
    const ticker = tickerOf.get(r.p.filing_id);
    if (!ticker || r.p.kind !== "body") return [];
    const d = Array.isArray(r.p.diff) ? r.p.diff[0] : r.p.diff;
    return [{ id: r.p.id, ticker, text: r.p.text, status: d?.status ?? null,
              topics: r.p.paragraph_topics.map((t) => t.topic), maxSim: r.max_sim }];
  });

  return { stats, topics, events, days: days.map((d) => d.day), checked8k: days.reduce((s, d) => s + d.n_8k, 0), rare,
           filed: filed.map((f) => ({ ...f, items: f.items ?? [] })), companies };
}
