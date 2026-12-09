// [CODE] AI Risk Analyst, step 2: turn the plan into a small EVIDENCE PACK (decision 010).
//
// Every number here is COUNTED BY CODE from the database (lib/data.ts) — the LLM never computes
// one. Each fact gets an id (F1, F2...) and each real 10-K paragraph an id (E1, E2...). The
// writer (answer.ts) may only state what these items say, and must cite their ids.
//
// Honesty rules, written into the facts themselves so the LLM cannot drop them:
//  - Topic counts depend on how much of a filing the AI has labelled. Today many filings are
//    only partly labelled (new and rewritten paragraphs always are), so every company fact
//    says its coverage, and "rising" needs two filings labelled >= MIN_COVERAGE (lib/trends.ts).
//  - More paragraphs about a risk = more DISCLOSURE, not proof of more real risk.
//  - Only fiscal years we really have; a gap stays a gap.
//
// Pure functions: no database, no React. Tested in lib/analyst.test.mts.

import { indexRows, MIN_COVERAGE, pairsOf, topicChanges, usable, yearSeries, type TrendData, type TrendFiling } from "../trends.ts";
import { countryByKey, type CountryStat } from "../countries.ts";
import { GROUPS, universeOf, type CompanyRef, type Plan } from "./plan.ts";

export type Source = { ticker: string; name: string; form: string; year: number; filed: string | null; url: string | null };

export type Fact = {
  id: string; // "F1"
  text: string; // plain English, counted by code
  sources: Source[]; // the filings behind it (may be many for sector facts)
  page?: string; // a page of this site with the full numbers, e.g. "/trends"
};

export type Excerpt = {
  id: string; // "E1"
  paragraphId: number;
  ticker: string;
  name: string;
  sector: string;
  form: string;
  year: number;
  filed: string | null;
  url: string | null;
  category: string | null;
  topics: string[];
  status: string | null;
  text: string;
  similarity: number;
};

/** A paragraph found by search_paragraphs (same fields as SearchHit in lib/search.ts). */
export type Hit = {
  paragraphId: number; ticker: string; name: string; sector: string; year: number; url: string | null;
  category: string | null; text: string; status: string | null; topics: string[]; similarity: number;
};

export type Bar = { key?: string; label: string; a: number; b?: number; note?: string };
export type Chart = { title: string; unit: "%" | "paragraphs"; legend: [string] | [string, string]; bars: Bar[] };
export type Table = { title: string; columns: string[]; rows: (string | number)[][]; note?: string };

export type Dataset = {
  companies: number; // companies the answer looked at
  tickers: string[];
  filings: number; // 10-Ks behind the facts
  years: [number, number] | null; // fiscal years behind the facts
  filedFrom: string | null; // earliest / latest SEC filing date behind the facts
  filedTo: string | null;
  coverage: number | null; // share of those filings' paragraphs labelled by the AI, 0-1
  totalCompanies: number; // companies in the whole database
  dbYears: [number, number] | null;
};

export type Evidence = {
  facts: Fact[];
  excerpts: Excerpt[];
  charts: Chart[];
  tables: Table[];
  gaps: string[]; // limits found by code (always shown, never left to the LLM)
  dataset: Dataset;
};

export const MAX_FACTS = 18;
export const MAX_EXCERPTS = 10;
export const MIN_SIMILARITY = 0.3; // weaker excerpts are not evidence (lib/search.ts WEAK = 0.35)
export const MIN_PAIRS = 3; // fewer comparable companies: no "rising" claims

const pct = (n: number, d: number) => (d ? Math.round((n / d) * 1000) / 10 : 0);
const fmt = (x: number) => (Number.isInteger(x) ? String(x) : x.toFixed(1));

export type BuildInput = {
  plan: Plan;
  companies: CompanyRef[];
  trend: TrendData; // getTrendData(): every filing + rows per filing and topic (English names)
  stats: Map<number, { new: number; changed: number }>; // filing id -> new / rewritten paragraphs
  hits: Hit[]; // paragraphs from search_paragraphs, best first
  portfolio: string[]; // tickers the visitor chose to share (only for the portfolio intent)
  searched?: boolean; // false = no question vector (the browser model did not run)
  countries?: { stats: CountryStat[]; total: number; matched: number }; // getCountryData(), when the plan names a country
};

export function buildEvidence(input: BuildInput): Evidence {
  const { plan, companies, trend, stats } = input;
  const facts: Fact[] = [];
  const charts: Chart[] = [];
  const tables: Table[] = [];
  const gaps: string[] = [];
  const used = new Map<number, TrendFiling>(); // filings behind the facts (for the dataset bar)
  const nameOf = new Map(trend.topics.map((t) => [t.slug, t.name]));
  const topicName = (slug: string) => nameOf.get(slug) ?? slug;
  const rowsOf = indexRows(trend.rows);
  const byTicker = Map.groupBy(trend.filings, (f) => f.ticker);
  const filingsOf = (t: string) => (byTicker.get(t) ?? []).toSorted((a, b) => b.year - a.year); // newest first
  const company = (t: string) => companies.find((c) => c.ticker === t);
  const src = (f: TrendFiling): Source => {
    used.set(f.id, f);
    return { ticker: f.ticker, name: f.name, form: f.form, year: f.year, filed: f.filed, url: f.url };
  };
  const add = (text: string, sources: Source[], page?: string) => {
    if (facts.length < MAX_FACTS) facts.push({ id: `F${facts.length + 1}`, text, sources, page });
  };
  const cov = (f: TrendFiling) => Math.round((f.body ? f.labelled / f.body : 0) * 100);
  const topicRows = (f: TrendFiling) => [...(rowsOf.get(f.id)?.values() ?? [])].filter((r) => r.topic !== "other");

  for (const n of plan.notCovered) {
    gaps.push(n === "portfolio"
      ? "No portfolio was shared. Turn on “Use my portfolio” (tickers only) or add holdings on the My portfolio page."
      : `“${n}” is not in the Risk Thermometer database (${companies.length} large US companies). Nothing is said about it.`);
  }

  // ---- one company's latest 10-K, described by code ----
  const describe = (t: string, detail: boolean) => {
    const [latest, previous] = filingsOf(t);
    const c = company(t);
    if (!latest || !c) return;
    const s = stats.get(latest.id);
    add(`${c.name} (${t}), ${c.sector}: latest 10-K is fiscal year ${latest.year}, filed ${latest.filed ?? "date unknown"}. Its Risk Factors section has ${latest.body} paragraphs; the AI has labelled ${latest.labelled} of them by topic (${cov(latest)}%).`, [src(latest)], `/company/${t}`);
    const rows = topicRows(latest).toSorted((a, b) => b.paragraphs - a.paragraphs || a.topic.localeCompare(b.topic));
    if (rows.length) {
      add(`Topics with the most labelled paragraphs in ${t}'s FY${latest.year} 10-K: ${rows.slice(0, detail ? 6 : 4).map((r) => `${topicName(r.topic)} (${r.paragraphs})`).join(", ")}. Counts cover the labelled paragraphs only (${cov(latest)}% of the section).`, [src(latest)], `/company/${t}`);
    }
    if (previous && s) {
      const fresh = rows.filter((r) => r.added + r.changed > 0).toSorted((a, b) => b.added + b.changed - (a.added + a.changed)).slice(0, 5);
      add(`Compared with its FY${previous.year} 10-K, ${t}'s FY${latest.year} 10-K has ${s.new} new paragraphs and ${s.changed} rewritten ones.${fresh.length ? ` Topics of the new or rewritten text: ${fresh.map((r) => `${topicName(r.topic)} (${r.added} new, ${r.changed} rewritten)`).join(", ")}.` : ""}`, [src(latest), src(previous)], `/company/${t}`);
    } else if (!previous) {
      gaps.push(`${t}: only one 10-K is in the database, so nothing can be said about how its risks changed.`);
    }
    for (const topic of plan.topics) {
      const r = rowsOf.get(latest.id)?.get(topic);
      add(r
        ? `${t}'s FY${latest.year} 10-K: ${r.paragraphs} labelled paragraphs about ${topicName(topic)}${previous ? `, of which ${r.added} new and ${r.changed} rewritten vs FY${previous.year}` : ""}.`
        : `${t}'s FY${latest.year} 10-K: no labelled paragraph about ${topicName(topic)} (the AI has labelled ${cov(latest)}% of the section, so unlabelled paragraphs could still mention it).`, [src(latest)]);
    }
    if (detail && rows.length) {
      charts.push({
        title: `${t}: labelled paragraphs by topic, FY${latest.year} 10-K`, unit: "paragraphs", legend: ["All labelled", "New or rewritten"],
        bars: rows.slice(0, 8).map((r) => ({ key: r.topic, label: topicName(r.topic), a: r.paragraphs, b: r.added + r.changed })),
      });
    }
  };

  // ---- a group of companies (sector, industry group, everyone, a portfolio) ----
  const group = (tickers: string[], label: string) => {
    const latest = tickers.map((t) => filingsOf(t)[0]).filter((f): f is TrendFiling => !!f);
    if (!latest.length) return;
    const n = latest.length;
    const mention = trend.topics.filter((t) => t.slug !== "other").map((t) => {
      const cos = latest.filter((f) => (rowsOf.get(f.id)?.get(t.slug)?.paragraphs ?? 0) > 0);
      const fresh = latest.filter((f) => {
        const r = rowsOf.get(f.id)?.get(t.slug);
        return r && r.added > 0 && filingsOf(f.ticker).length > 1;
      });
      return { slug: t.slug, cos: cos.map((f) => f.ticker), fresh: fresh.map((f) => f.ticker) };
    });
    const avgCov = Math.round((latest.reduce((s, f) => s + f.labelled, 0) / Math.max(1, latest.reduce((s, f) => s + f.body, 0))) * 100);
    const top = mention.filter((m) => m.cos.length).toSorted((a, b) => b.cos.length - a.cos.length || a.slug.localeCompare(b.slug));
    add(`${label}: ${n} companies in the database (${tickers.join(", ")}). In their latest 10-Ks the AI has labelled ${avgCov}% of the risk paragraphs.`, latest.map(src));
    if (top.length) {
      add(`Most common risk topics in the latest 10-Ks (${label}; companies with at least one labelled paragraph, out of ${n}): ${top.slice(0, 8).map((m) => `${topicName(m.slug)} ${m.cos.length}`).join(", ")}.`, latest.map(src));
      charts.push({
        title: `${label}: share of companies mentioning each risk, latest 10-Ks`, unit: "%", legend: ["Mentions it", "Added new text about it"],
        bars: top.slice(0, 10).map((m) => ({ key: m.slug, label: topicName(m.slug), a: pct(m.cos.length, n), b: pct(m.fresh.length, n), note: `${m.cos.length} of ${n}` })),
      });
    }
    const freshTop = mention.filter((m) => m.fresh.length).toSorted((a, b) => b.fresh.length - a.fresh.length || a.slug.localeCompare(b.slug));
    if (freshTop.length) {
      add(`Topics where companies in ${label} ADDED new paragraphs in their latest 10-K vs the previous one (number of companies): ${freshTop.slice(0, 6).map((m) => `${topicName(m.slug)} ${m.fresh.length} (${m.fresh.join(", ")})`).join("; ")}.`, latest.map(src));
    }
    rising(tickers, label);
    return top;
  };

  // ---- previous vs latest 10-K, same companies on both sides (lib/trends.ts) ----
  const rising = (tickers: string[], label: string) => {
    const set = new Set(tickers);
    const { pairs, excluded } = pairsOf(trend.filings.filter((f) => set.has(f.ticker)));
    if (pairs.length < MIN_PAIRS) {
      gaps.push(`${label}: only ${pairs.length} of ${tickers.length} companies have two 10-Ks labelled enough (≥ ${MIN_COVERAGE * 100}%) to compare, so the analyst does not call any risk “rising” or “declining” for this group yet.`);
      return;
    }
    const changes = topicChanges(trend, pairs).filter((c) => c.status !== "stable" && c.status !== "persistent");
    const sources = pairs.flatMap((p) => [src(p.before), src(p.after)]);
    const up = changes.filter((c) => c.status === "emerging" || c.status === "rising").toSorted((a, b) => b.score - a.score).slice(0, 5);
    const down = changes.filter((c) => c.status === "declining").slice(0, 3);
    for (const c of up) {
      add(`${c.name} (${label}, ${pairs.length} companies with two comparable 10-Ks): share of labelled paragraphs went from ${fmt(Math.round(c.shareBefore * 10) / 10)}% to ${fmt(Math.round(c.shareAfter * 10) / 10)}%; companies mentioning it went from ${c.cosBefore.length} to ${c.cosAfter.length}${c.newCos.length ? ` (new: ${c.newCos.join(", ")})` : ""}. Status by the site's rules: ${c.status}.`, sources, "/trends");
    }
    for (const c of down) {
      add(`${c.name} (${label}): share of labelled paragraphs went from ${fmt(Math.round(c.shareBefore * 10) / 10)}% to ${fmt(Math.round(c.shareAfter * 10) / 10)}% across ${pairs.length} comparable companies. Status: declining.`, sources, "/trends");
    }
    if (!up.length && !down.length) add(`${label}: no risk topic passes the site's rising or declining thresholds across the ${pairs.length} companies with two comparable 10-Ks.`, sources, "/trends");
    if (excluded.length) gaps.push(`${excluded.length} companies (${label}) were left out of the before/after comparison (only one 10-K, or less than ${MIN_COVERAGE * 100}% labelled).`);
  };

  const scopeTickers = universeOf(plan, companies);
  const everyone = companies.map((c) => c.ticker);

  // ---- countries named in the question: the /countries counts (word matching, every paragraph) ----
  // These come first: "how many companies mention Taiwan?" must be answered from a full count,
  // never from the few paragraphs that search happened to return.
  if (plan.countries.length && input.countries) {
    const { stats: cStats, total, matched } = input.countries;
    const scopeLabel = [...plan.groups.map((g) => GROUPS[g]?.label ?? g), ...plan.sectors].join(", ");
    const scoped = scopeLabel ? new Set(scopeTickers) : null;
    for (const key of plan.countries) {
      const st = cStats.find((x) => x.key === key);
      const name = countryByKey.get(key)?.name.en ?? key;
      if (!st) continue;
      const latestOf = (ts: string[]) => ts.map((t) => filingsOf(t)[0]).filter((f): f is TrendFiling => !!f).map(src);
      add(`${name} is named in the Risk Factors section of the latest 10-K of ${st.companies.length} of ${total} companies in the database${st.companies.length ? ` (${st.companies.join(", ")})` : ""}. Counted by word matching over every paragraph, not only labelled ones.`, latestOf(st.companies), "/countries");
      if (matched) {
        add(`Of the ${matched} companies with two 10-Ks, ${st.before} named ${name} in the previous 10-K and ${st.after} in the latest.${st.started.length ? ` Started naming it: ${st.started.join(", ")}.` : ""}${st.stopped.length ? ` Stopped: ${st.stopped.join(", ")}.` : ""} ${st.paragraphs} paragraphs in the latest 10-Ks name it, ${st.newParagraphs} of them new vs the previous 10-K.`, latestOf(st.companies), "/countries");
      }
      if (scoped) {
        const inScope = st.companies.filter((t) => scoped.has(t));
        add(`Within ${scopeLabel}: ${inScope.length} of ${scoped.size} companies name ${name} in their latest 10-K${inScope.length ? ` (${inScope.join(", ")})` : ""}.`, latestOf(inScope), "/countries");
      }
    }
    gaps.push("Country counts use plain word matching (for example “Taiwan” or “Taiwanese”), so a company that only names a city or region is not counted. The United States is not counted.");
  }

  switch (plan.intent) {
    case "company":
      for (const t of plan.tickers.slice(0, 3)) describe(t, plan.tickers.length === 1);
      break;
    case "compare": {
      const ts = plan.tickers.slice(0, 4);
      for (const t of ts) describe(t, false);
      const latest = ts.map((t) => filingsOf(t)[0]).filter((f): f is TrendFiling => !!f);
      if (latest.length >= 2) {
        const share = (f: TrendFiling, slug: string) => pct(rowsOf.get(f.id)?.get(slug)?.paragraphs ?? 0, f.labelled);
        const has = (f: TrendFiling, slug: string) => (rowsOf.get(f.id)?.get(slug)?.paragraphs ?? 0) > 0;
        const slugs = trend.topics.filter((t) => t.slug !== "other" && latest.some((f) => has(f, t.slug))).map((t) => t.slug);
        const shared = slugs.filter((s) => latest.every((f) => has(f, s)));
        add(`Risk topics found in ALL of ${latest.map((f) => f.ticker).join(", ")}'s latest 10-Ks (labelled paragraphs): ${shared.map(topicName).join(", ") || "none"}.`, latest.map(src), latest.length === 2 ? `/compare/${latest[0].ticker.toLowerCase()}-vs-${latest[1].ticker.toLowerCase()}` : undefined);
        for (const f of latest) {
          const only = slugs.filter((s) => has(f, s) && latest.every((g) => g === f || !has(g, s)));
          if (only.length) add(`Topics labelled only in ${f.ticker}'s latest 10-K among these companies: ${only.map(topicName).join(", ")}.`, latest.map(src));
        }
        tables.push({
          title: "Labelled paragraphs by topic, latest 10-Ks (new or rewritten in brackets)",
          columns: ["Topic", ...latest.map((f) => `${f.ticker} FY${f.year}`)],
          rows: slugs.toSorted((a, b) => latest.reduce((s, f) => s + share(f, b), 0) - latest.reduce((s, f) => s + share(f, a), 0)).map((slug) => [
            topicName(slug),
            ...latest.map((f) => {
              const r = rowsOf.get(f.id)?.get(slug);
              return r ? `${r.paragraphs} (${r.added + r.changed})` : "–";
            }),
          ]),
          note: `Labelled share of each section: ${latest.map((f) => `${f.ticker} ${cov(f)}%`).join(", ")}. Reports have different lengths: compare shares, not raw counts.`,
        });
        if (latest.length === 2) {
          charts.push({
            title: `Share of labelled paragraphs by topic: ${latest[0].ticker} vs ${latest[1].ticker}`, unit: "%", legend: [latest[0].ticker, latest[1].ticker],
            bars: slugs.map((s) => ({ key: s, label: topicName(s), a: share(latest[0], s), b: share(latest[1], s) })).toSorted((x, y) => y.a + (y.b ?? 0) - (x.a + (x.b ?? 0))).slice(0, 10),
          });
        }
      }
      break;
    }
    case "sector": {
      const labels = [...plan.groups.map((g) => GROUPS[g].label), ...plan.sectors];
      group(scopeTickers, labels.join(" + ") || "Selected companies");
      break;
    }
    case "portfolio": {
      const known = new Set(everyone);
      const mine = [...new Set(input.portfolio)].filter((t) => known.has(t));
      const missing = [...new Set(input.portfolio)].filter((t) => !known.has(t));
      if (missing.length) gaps.push(`Not in the database, so not analysed: ${missing.join(", ")}.`);
      if (mine.length) {
        const top = group(mine, "Your portfolio");
        const shared = (top ?? []).filter((m) => m.cos.length >= 2);
        if (shared.length) add(`Risks shared by 2 or more of your covered holdings: ${shared.slice(0, 8).map((m) => `${topicName(m.slug)} (${m.cos.join(", ")})`).join("; ")}.`, mine.map((t) => filingsOf(t)[0]).filter(Boolean).map(src), "/portfolio");
      }
      break;
    }
    case "changes": {
      const pool = (scopeTickers.length ? scopeTickers : everyone)
        .map((t) => ({ t, fs: filingsOf(t) }))
        .filter(({ fs }) => fs.length >= 2 && stats.has(fs[0].id))
        .map(({ t, fs }) => ({ t, f: fs[0], prev: fs[1], s: stats.get(fs[0].id)! }))
        .map((x) => ({ ...x, share: pct(x.s.new + x.s.changed, x.f.body) }))
        .toSorted((a, b) => b.share - a.share);
      if (pool.length) {
        add(`Companies whose latest 10-K changed the most vs their previous 10-K (new + rewritten paragraphs as % of the risk section): ${pool.slice(0, 8).map((x) => `${x.t} ${fmt(x.share)}% (${x.s.new} new, ${x.s.changed} rewritten, FY${x.prev.year}→FY${x.f.year})`).join("; ")}.`, pool.slice(0, 8).flatMap((x) => [src(x.f), src(x.prev)]));
        add(`Least changed: ${pool.slice(-3).reverse().map((x) => `${x.t} ${fmt(x.share)}%`).join(", ")}. Compared: ${pool.length} companies with two 10-Ks in the database.`, pool.slice(-3).map((x) => src(x.f)));
        tables.push({
          title: "Change in the latest 10-K vs the previous one",
          columns: ["Company", "Years", "New", "Rewritten", "Section paragraphs", "Changed share"],
          rows: pool.slice(0, 15).map((x) => [x.t, `FY${x.prev.year}→FY${x.f.year}`, x.s.new, x.s.changed, x.f.body, `${fmt(x.share)}%`]),
          note: "“New” and “rewritten” come from comparing the text of the two reports (not from the AI labels), so they cover the whole section.",
        });
        for (const x of pool.slice(0, 2)) describe(x.t, false);
      } else gaps.push("No company in this selection has two 10-Ks in the database yet.");
      break;
    }
    case "topic-trend": {
      const pool = scopeTickers.length ? scopeTickers : everyone;
      const set = new Set(pool);
      const filings = trend.filings.filter((f) => set.has(f.ticker));
      for (const topic of plan.topics.slice(0, 2)) {
        const series = yearSeries(trend, filings, topic).filter((y) => y.filings > 0);
        if (!series.length) {
          gaps.push(`${topicName(topic)}: no filing is labelled enough (≥ ${MIN_COVERAGE * 100}%) to measure it by year.`);
          continue;
        }
        add(`${topicName(topic)} by fiscal year (only 10-Ks with ≥ ${MIN_COVERAGE * 100}% of paragraphs labelled; each year has a different set of companies): ${series.map((y) => `FY${y.year}: mentioned by ${fmt(Math.round(y.mentioning ?? 0))}% of ${y.filings} filings, ${fmt(Math.round((y.share ?? 0) * 10) / 10)}% of labelled paragraphs`).join("; ")}.`, filings.filter((f) => usable(f) && series.some((y) => y.year === f.year)).map(src), "/trends");
        charts.push({
          title: `${topicName(topic)}: share of labelled paragraphs by fiscal year`, unit: "%", legend: ["Share of paragraphs"],
          bars: series.map((y) => ({ label: `FY${y.year}`, a: Math.round((y.share ?? 0) * 10) / 10, note: `${y.filings} filings` })),
        });
      }
      const years = [...new Set(trend.filings.map((f) => f.year))].toSorted();
      if (years.length) gaps.push(`The database holds 10-Ks for fiscal years ${years[0]}–${years.at(-1)} only, so trends over longer periods (for example five years) cannot be measured yet.`);
      rising(pool, scopeTickers.length ? "Selected companies" : "All companies");
      break;
    }
    case "emerging": {
      const pool = scopeTickers.length ? scopeTickers : everyone;
      const label = scopeTickers.length ? "Selected companies" : "All companies";
      for (const topic of plan.topics.slice(0, 2)) {
        const adders = pool
          .map((t) => ({ t, fs: filingsOf(t) }))
          .filter(({ fs }) => fs.length >= 2)
          .map(({ t, fs }) => ({ t, f: fs[0], prev: fs[1], r: rowsOf.get(fs[0].id)?.get(topic), was: rowsOf.get(fs[1].id)?.get(topic) }))
          .filter((x) => x.r && x.r.added > 0)
          .toSorted((a, b) => b.r!.added - a.r!.added);
        add(adders.length
          ? `${adders.length} of ${pool.length} companies ADDED new paragraphs about ${topicName(topic)} in their latest 10-K vs the previous one: ${adders.map((x) => `${x.t} (${x.r!.added} new, FY${x.prev.year}→FY${x.f.year}${x.was ? "" : "; no labelled paragraph about it in the previous 10-K"})`).join(", ")}. Brand-new paragraphs only; rewritten paragraphs are not counted here.`
          // Name the selection: "no company in the database" was false when only one company was asked about.
          : `${scopeTickers.length ? `None of the selected companies (${pool.slice(0, 8).join(", ")}${pool.length > 8 ? "…" : ""})` : "No company with two 10-Ks in the database"} added a brand-new paragraph about ${topicName(topic)} in its latest 10-K. Rewritten paragraphs are not counted here.`,
        adders.flatMap((x) => [src(x.f), src(x.prev)]));
        const mentioning = pool.map((t) => filingsOf(t)[0]).filter((f): f is TrendFiling => !!f && (rowsOf.get(f.id)?.get(topic)?.paragraphs ?? 0) > 0);
        add(`${mentioning.length} of ${pool.length} companies have at least one labelled paragraph about ${topicName(topic)} in their latest 10-K.`, mentioning.map(src));
      }
      group(pool, label);
      break;
    }
    case "search":
      if (plan.tickers.length) for (const t of plan.tickers.slice(0, 3)) describe(t, false);
      break;
  }

  // ---- real paragraphs (search by meaning, already filtered by the route) ----
  const filed = new Map(trend.filings.map((f) => [`${f.ticker}-${f.year}`, f]));
  const seen = new Set<number>();
  const excerpts: Excerpt[] = [];
  for (const h of input.hits) {
    if (excerpts.length >= MAX_EXCERPTS) break;
    if (h.similarity < MIN_SIMILARITY || seen.has(h.paragraphId)) continue;
    seen.add(h.paragraphId);
    const f = filed.get(`${h.ticker}-${h.year}`);
    if (f) used.set(f.id, f);
    excerpts.push({
      id: `E${excerpts.length + 1}`, paragraphId: h.paragraphId, ticker: h.ticker, name: h.name, sector: h.sector,
      form: f?.form ?? "10-K", year: h.year, filed: f?.filed ?? null, url: h.url, category: h.category,
      topics: h.topics.filter((t) => t !== "other"), status: h.status, text: h.text, similarity: h.similarity,
    });
  }
  if (!excerpts.length) gaps.push(input.searched === false
    ? "Paragraph search did not run for this question (the small search model could not start in this browser), so no 10-K quotes are shown."
    : "No 10-K paragraph matched the question closely enough to quote.");

  // ---- what the answer is based on ----
  const usedList = [...used.values()];
  const years = usedList.map((f) => f.year);
  const dates = usedList.map((f) => f.filed).filter((d): d is string => !!d).toSorted();
  const allYears = trend.filings.map((f) => f.year);
  const body = usedList.reduce((s, f) => s + f.body, 0);
  const tickers = [...new Set(usedList.map((f) => f.ticker))].toSorted();
  return {
    facts, excerpts, charts: charts.slice(0, 2), tables: tables.slice(0, 2), gaps: [...new Set(gaps)],
    dataset: {
      companies: tickers.length, tickers, filings: usedList.length,
      years: years.length ? [Math.min(...years), Math.max(...years)] : null,
      filedFrom: dates[0] ?? null, filedTo: dates.at(-1) ?? null,
      coverage: body ? usedList.reduce((s, f) => s + f.labelled, 0) / body : null,
      totalCompanies: companies.length,
      dbYears: allYears.length ? [Math.min(...allYears), Math.max(...allYears)] : null,
    },
  };
}


/** True when there is nothing to stand on: the writer is then not called at all. */
export const isEmpty = (e: Evidence) => e.facts.length === 0 && e.excerpts.length === 0;
