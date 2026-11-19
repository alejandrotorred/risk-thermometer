// [CODE] All the questions the website asks the database live here, so pages
// stay simple and every query is in one place.
//
// "use cache" + cacheLife("hours"): the data changes at most once a day, so
// Next.js keeps each answer for hours instead of asking Ireland on every visit.
import { cacheLife } from "next/cache";
import { db } from "./supabase";
import { EMERGING_THEMES } from "./emerging-themes";
import { SUPPLY_THEMES } from "./supply-themes";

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

type Filing = { id: number; year: number; url: string | null };

/** Each company's LATEST filing, keyed by filing id: filing id -> ticker + filing. */
async function latestFilings(): Promise<Map<number, { ticker: string; filing: Filing }>> {
  const { data: filings, error } = await db
    .from("filings")
    .select("id, fiscal_year, url, companies(ticker)");
  if (error) throw new Error(`latestFilings: ${error.message}`);
  const latest = new Map<string, Filing>(); // ticker -> filing
  for (const f of filings) {
    const ticker = one(f.companies)?.ticker;
    if (!ticker) continue;
    const seen = latest.get(ticker);
    if (!seen || f.fiscal_year > seen.year) latest.set(ticker, { id: f.id, year: f.fiscal_year, url: f.url });
  }
  return new Map([...latest].map(([ticker, filing]) => [filing.id, { ticker, filing }]));
}

export async function getTopicGrid(): Promise<TopicGrid> {
  "use cache";
  cacheLife("hours");

  // 1. Each company's LATEST filing.
  const byFiling = await latestFilings();
  const tickerOf = new Map([...byFiling].map(([id, f]) => [id, f.ticker])); // filing id -> ticker

  // 2. Every label on a paragraph of those filings. The database sends at most
  //    1,000 rows per answer, so we ask page by page (.range) until a page is short.
  const PAGE = 1000;
  const mentions: Record<string, Set<string>> = {};
  const added: Record<string, Set<string>> = {};
  const labelledIds = new Set<number>(); // a paragraph can have up to 3 labels: count it once
  for (let from = 0; ; from += PAGE) {
    const { data: rows, error: e2 } = await db
      .from("paragraph_topics")
      .select(
        "paragraph_id, topic, paragraphs!inner(filing_id, kind, diff:paragraph_diff!new_paragraph_id(status))",
      )
      .in("paragraphs.filing_id", [...tickerOf.keys()])
      .eq("paragraphs.kind", "body") // headings don't count: same rule as the total below
      .neq("topic", "other") // internal only (decision 002)
      .order("paragraph_id")
      .order("topic")
      .range(from, from + PAGE - 1);
    if (e2) throw new Error(`getTopicGrid labels: ${e2.message}`);
    for (const r of rows) {
      const p = one(r.paragraphs)!;
      const ticker = tickerOf.get(p.filing_id)!;
      (mentions[r.topic] ??= new Set()).add(ticker);
      if (one(p.diff)?.status === "new") (added[r.topic] ??= new Set()).add(ticker);
      labelledIds.add(r.paragraph_id);
    }
    if (rows.length < PAGE) break;
  }

  // 3. How many risk paragraphs exist in total. head: true = "send only the count, no rows".
  const { count: total, error: e3 } = await db
    .from("paragraphs")
    .select("id", { count: "exact", head: true })
    .eq("kind", "body")
    .in("filing_id", [...tickerOf.keys()]);
  if (e3) throw new Error(`getTopicGrid count: ${e3.message}`);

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
    labelled: labelledIds.size,
    total: total ?? 0,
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
  const grid = await getTopicGrid(); // already counts paragraphs and labels
  const ids = [...(await latestFilings()).keys()];

  // One small "count only" question per status (head: true = no rows are sent).
  const statuses = ["unchanged", "minor", "changed", "new"] as const;
  const counts = await Promise.all(
    statuses.map(async (status) => {
      const { count, error } = await db
        .from("paragraph_diff")
        .select("id, p:paragraphs!new_paragraph_id!inner(filing_id, kind)", { count: "exact", head: true })
        .eq("status", status)
        .eq("p.kind", "body")
        .in("p.filing_id", ids);
      if (error) throw new Error(`getPipelineStats ${status}: ${error.message}`);
      return count ?? 0;
    }),
  );

  return {
    companies: grid.companies.length,
    paragraphs: grid.total,
    byStatus: Object.fromEntries(statuses.map((s, i) => [s, counts[i]])) as PipelineStats["byStatus"],
    labelled: grid.labelled,
  };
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

  const byFiling = await latestFilings();
  type Candidate = Example & { id: number; score: number };
  const candidates: Record<string, Candidate[]> = {};

  // Same paging as getTopicGrid, but this time we also bring the text and the
  // comparison status (paragraph_diff, through new_paragraph_id = "this year's side").
  const PAGE = 1000;
  for (let from = 0; ; from += PAGE) {
    const { data: rows, error } = await db
      .from("paragraph_topics")
      .select(
        `topic, paragraphs!inner(id, filing_id, kind, text,
         diff:paragraph_diff!new_paragraph_id(status))`,
      )
      .in("paragraphs.filing_id", [...byFiling.keys()])
      .eq("paragraphs.kind", "body")
      .neq("topic", "other")
      .order("paragraph_id")
      .order("topic")
      .range(from, from + PAGE - 1);
    if (error) throw new Error(`getTopicExamples: ${error.message}`);
    for (const r of rows) {
      const p = one(r.paragraphs)!;
      const { ticker, filing } = byFiling.get(p.filing_id)!;
      const status: Status | null = one(p.diff)?.status ?? null;
      // Lower score = better example.
      const fresh = status === "new" ? 0 : status === "changed" ? 1 : 2;
      const readable = p.text.length >= 250 && p.text.length <= 900 ? 0 : 1;
      (candidates[r.topic] ??= []).push({
        id: p.id,
        score: readable * 10 + fresh, // readable matters most, then fresh
        ticker,
        year: filing.year,
        url: filing.url,
        text: p.text,
        status,
      });
    }
    if (rows.length < PAGE) break;
  }

  // Best first, then keep the first paragraph of each company until we have 3.
  const result: Record<string, Example[]> = {};
  for (const [topic, list] of Object.entries(candidates)) {
    list.sort((a, b) => a.score - b.score || a.id - b.id);
    const seen = new Set<string>();
    const picked: Example[] = [];
    for (const c of list) {
      if (seen.has(c.ticker)) continue;
      seen.add(c.ticker);
      picked.push({ ticker: c.ticker, year: c.year, url: c.url, text: c.text, status: c.status });
      if (picked.length === EXAMPLES_PER_TOPIC) break;
    }
    result[topic] = picked;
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

  // 1. Each company's latest and previous filing.
  const { data: cos, error } = await db.from("companies").select("filings(id, fiscal_year)");
  if (error) throw new Error(`getSupplyShift: ${error.message}`);
  const latest: number[] = [];
  const previous: number[] = [];
  for (const c of cos) {
    const [now, before] = c.filings.toSorted((a, b) => b.fiscal_year - a.fiscal_year);
    if (now && before) {
      latest.push(now.id); // only companies with BOTH years, so the comparison is fair
      previous.push(before.id);
    }
  }

  // 2. All paragraph texts of those filings, 1,000 rows per request (Supabase's limit).
  async function allText(ids: number[]): Promise<string> {
    const parts: string[] = [];
    for (let from = 0; ; from += 1000) {
      const { data, error } = await db
        .from("paragraphs")
        .select("text")
        .in("filing_id", ids)
        .order("id")
        .range(from, from + 999);
      if (error) throw new Error(`getSupplyShift paragraphs: ${error.message}`);
      parts.push(...data.map((r) => r.text));
      if (data.length < 1000) break;
    }
    return parts.join("\n");
  }
  const [before, after] = await Promise.all([allText(previous), allText(latest)]);

  // 3. Count the matches of each pattern in each year.
  const count = (text: string, re: RegExp) => (text.match(re) ?? []).length;
  return {
    companies: latest.length,
    themes: SUPPLY_THEMES.map((t) => ({
      name: t.name,
      plain: t.plain,
      before: count(before, t.pattern),
      after: count(after, t.pattern),
    })),
  };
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

  const byFiling = await latestFilings();

  // 1. All body paragraphs of the latest 10-Ks, with this year's comparison status and
  //    their topic labels [AI].
  type Row = { id: number; filing_id: number; text: string; status: Status | null; topics: string[] };
  const rows: Row[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db
      .from("paragraphs")
      .select("id, filing_id, text, paragraph_topics(topic), diff:paragraph_diff!new_paragraph_id(status)")
      .in("filing_id", [...byFiling.keys()])
      .eq("kind", "body")
      .order("id")
      .range(from, from + 999);
    if (error) throw new Error(`getSupplyQuotes: ${error.message}`);
    rows.push(
      ...data.map((r) => ({
        id: r.id,
        filing_id: r.filing_id,
        text: r.text,
        status: one(r.diff)?.status ?? null,
        topics: r.paragraph_topics.map((t) => t.topic),
      })),
    );
    if (data.length < 1000) break;
  }

  // 1b. A matching WORD is not enough: "data centers" also appears in paragraphs about hackers.
  //     So a quote must also be labelled supply-chain by the AI. The label alone is not enough
  //     either (Intel's hacker paragraph has it, next to cybersecurity, and the database does not
  //     say which label is the main one), so cybersecurity paragraphs are skipped.
  //     Measured 2026-11-17: each theme still has 6-8 companies to choose from.
  const onTopic = rows.filter((r) => r.topics.includes("supply-chain") && !r.topics.includes("cybersecurity"));

  // 2. For each theme, pick the best paragraphs. `used` counts quotes per company across themes.
  const used = new Map<string, number>();
  const result: ThemeQuotes[] = [];
  for (const theme of SUPPLY_THEMES.filter((t) => t.quotes)) {
    // A new RegExp WITHOUT the "g" flag: a "g" pattern remembers where its last match ended
    // (lastIndex), so calling .test() again on the next paragraph can wrongly say "no".
    const re = new RegExp(theme.pattern.source, "i");
    const candidates = onTopic
      .filter((r) => re.test(r.text))
      .map((r) => {
        const fresh = r.status === "new" ? 0 : r.status === "changed" ? 1 : 2;
        const readable = r.text.length >= 250 && r.text.length <= 900 ? 0 : 1;
        return { ...r, ticker: byFiling.get(r.filing_id)!.ticker, score: readable * 10 + fresh };
      });

    const picked: Example[] = [];
    while (picked.length < QUOTES_PER_THEME) {
      const left = candidates.filter((c) => !picked.some((p) => p.ticker === c.ticker));
      if (left.length === 0) break;
      // Lowest first: better score, then company used less, then fixed order (never shuffles).
      const best = left.toSorted(
        (a, b) => a.score - b.score || (used.get(a.ticker) ?? 0) - (used.get(b.ticker) ?? 0) || a.id - b.id,
      )[0];
      const { filing } = byFiling.get(best.filing_id)!;
      picked.push({ ticker: best.ticker, year: filing.year, url: filing.url, text: best.text, status: best.status });
      used.set(best.ticker, (used.get(best.ticker) ?? 0) + 1);
    }
    result.push({ name: theme.name, plain: theme.plain, quotes: picked });
  }
  return result;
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

  // 1. Each company's latest and previous filing.
  const { data: cos, error } = await db.from("companies").select("ticker, filings(id, fiscal_year, url)");
  if (error) throw new Error(`getEmerging: ${error.message}`);
  const side = new Map<number, { ticker: string; latest: boolean; filing: Filing }>(); // filing id -> info
  for (const c of cos) {
    const [now, before] = c.filings.toSorted((a, b) => b.fiscal_year - a.fiscal_year);
    if (!now || !before) continue;
    side.set(now.id, { ticker: c.ticker, latest: true, filing: { id: now.id, year: now.fiscal_year, url: now.url } });
    side.set(before.id, { ticker: c.ticker, latest: false, filing: { id: before.id, year: before.fiscal_year, url: before.url } });
  }

  // 2. Every body paragraph of those filings, 1,000 rows per request (Supabase's limit).
  type Row = { id: number; filing_id: number; text: string; status: Status | null };
  const rows: Row[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db
      .from("paragraphs")
      .select("id, filing_id, text, diff:paragraph_diff!new_paragraph_id(status)")
      .in("filing_id", [...side.keys()])
      .eq("kind", "body")
      .order("id")
      .range(from, from + 999);
    if (error) throw new Error(`getEmerging paragraphs: ${error.message}`);
    rows.push(...data.map((r) => ({ id: r.id, filing_id: r.filing_id, text: r.text, status: one(r.diff)?.status ?? null })));
    if (data.length < 1000) break;
  }

  // 3. Count each theme in each year, and pick one quote.
  const themes = EMERGING_THEMES.map((theme) => {
    const once = new RegExp(theme.pattern.source, "i"); // no "g": see getSupplyQuotes, step 2
    let before = 0;
    let after = 0;
    const cosBefore = new Set<string>();
    const cosAfter = new Set<string>();
    const hits: (Row & { ticker: string })[] = [];
    for (const r of rows) {
      const n = (r.text.match(theme.pattern) ?? []).length;
      if (!n) continue;
      const s = side.get(r.filing_id)!;
      if (s.latest) {
        after += n;
        cosAfter.add(s.ticker);
        if (once.test(r.text)) hits.push({ ...r, ticker: s.ticker });
      } else {
        before += n;
        cosBefore.add(s.ticker);
      }
    }
    const newCos = [...cosAfter].filter((t) => !cosBefore.has(t)).toSorted();

    // The quote: from an early mover if possible, then new text, then a readable length.
    const score = (r: Row & { ticker: string }) =>
      (newCos.includes(r.ticker) ? 0 : 100) +
      (r.text.length >= 250 && r.text.length <= 900 ? 0 : 10) +
      (r.status === "new" ? 0 : r.status === "changed" ? 1 : 2);
    const best = hits.toSorted((a, b) => score(a) - score(b) || a.id - b.id)[0];
    const quote: Example | null = best
      ? {
          ticker: best.ticker,
          year: side.get(best.filing_id)!.filing.year,
          url: side.get(best.filing_id)!.filing.url,
          text: best.text,
          status: best.status,
        }
      : null;

    return {
      key: theme.key,
      before,
      after,
      cosBefore: [...cosBefore].toSorted(),
      cosAfter: [...cosAfter].toSorted(),
      newCos,
      quote,
    };
  });

  return { themes, companies: side.size / 2 };
}

/** Change in mentions, in %. A theme that starts from 0 counts as a big rise. */
export const pctOf = (t: ThemeTrend) => (t.before ? Math.round((t.after / t.before - 1) * 100) : t.after ? 999 : 0);
const gained = (t: ThemeTrend) => t.cosAfter.length - t.cosBefore.length;

/** Rising themes, decided by the live numbers (10% = more than noise), never by hand. Best first. */
export const risingThemes = (themes: ThemeTrend[]) =>
  themes
    .filter((x) => pctOf(x) >= 10 && gained(x) >= 0)
    .toSorted((a, b) => b.newCos.length - a.newCos.length || gained(b) - gained(a) || pctOf(b) - pctOf(a));

// ---- Live 8-K risk events (decision 005) ----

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
export async function getEventFeed(daysBack = 30): Promise<EventFeed> {
  "use cache";
  cacheLife("hours");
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
