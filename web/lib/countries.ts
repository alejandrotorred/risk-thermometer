// [CODE] Country risk map (decision 009): which countries companies name in their 10-K risk
// sections. Plain word matching, no AI. No imports with side effects: Node tests this file
// directly (lib/countries.test.mts).
//
// Patterns run in Postgres (theme_counts / theme_paragraphs, pipeline/sql/schema_views.sql), case-
// insensitive. Rules from check_theme_patterns: no backreferences and no quantified groups like
// "(...)?", so optional endings are written as alternatives. Lookarounds remove known false
// hits: "New Mexico" (a US state), "Northern Ireland" is kept apart from Ireland, "British
// Columbia" (Canada), "North Korea" vs "Korea", turkey the meat.
//
// The United States is left out on purpose: every company mentions it.

import type { Locale } from "./i18n";

export type Country = {
  key: string;
  pattern: RegExp;
  name: Record<Locale, string>;
  x: number; // tile column on the map (0 = far west)
  y: number; // tile row (0 = far north)
};

export const COUNTRIES: Country[] = [
  // Americas
  { key: "CA", pattern: /\bCanad(?:a|ian)\b/gi, name: { en: "Canada", es: "Canadá" }, x: 1, y: 0 },
  { key: "MX", pattern: /(?<!New )\bMexic(?:o|an)\b/gi, name: { en: "Mexico", es: "México" }, x: 1, y: 2 },
  { key: "BR", pattern: /\bBrazil/gi, name: { en: "Brazil", es: "Brasil" }, x: 3, y: 4 },
  { key: "CL", pattern: /\bChile\b|\bChilean\b/gi, name: { en: "Chile", es: "Chile" }, x: 2, y: 5 },
  { key: "AR", pattern: /\bArgentin/gi, name: { en: "Argentina", es: "Argentina" }, x: 3, y: 5 },
  // Europe
  { key: "IE", pattern: /(?<!Northern )\bIreland\b|\bIrish\b/gi, name: { en: "Ireland", es: "Irlanda" }, x: 5, y: 0 },
  { key: "GB", pattern: /\bUnited Kingdom\b|\bU\.K\.|\bUK\b|\bBritain\b|\bBritish\b(?! Columbia)|\bBrexit\b|\bEngland\b/gi, name: { en: "United Kingdom", es: "Reino Unido" }, x: 6, y: 0 },
  { key: "NL", pattern: /\bNetherlands\b|\bDutch\b/gi, name: { en: "Netherlands", es: "Países Bajos" }, x: 7, y: 0 },
  { key: "DE", pattern: /\bGermany\b|\bGerman\b/gi, name: { en: "Germany", es: "Alemania" }, x: 8, y: 0 },
  { key: "PL", pattern: /\bPoland\b/gi, name: { en: "Poland", es: "Polonia" }, x: 9, y: 0 },
  { key: "RU", pattern: /\bRussia/gi, name: { en: "Russia", es: "Rusia" }, x: 10, y: 0 },
  { key: "ES", pattern: /\bSpain\b/gi, name: { en: "Spain", es: "España" }, x: 5, y: 1 },
  { key: "FR", pattern: /\bFrance\b|\bFrench\b/gi, name: { en: "France", es: "Francia" }, x: 6, y: 1 },
  { key: "CH", pattern: /\bSwitzerland\b|\bSwiss\b/gi, name: { en: "Switzerland", es: "Suiza" }, x: 7, y: 1 },
  { key: "IT", pattern: /\bItaly\b|\bItalian\b/gi, name: { en: "Italy", es: "Italia" }, x: 8, y: 1 },
  { key: "UA", pattern: /\bUkrain/gi, name: { en: "Ukraine", es: "Ucrania" }, x: 9, y: 1 },
  // Middle East and Africa
  { key: "TR", pattern: /\bT[üu]rkiye\b|\bTurkey\b(?! (?:meat|products|breast))|\bTurkish\b/gi, name: { en: "Türkiye", es: "Turquía" }, x: 9, y: 2 },
  { key: "IL", pattern: /\bIsrael/gi, name: { en: "Israel", es: "Israel" }, x: 8, y: 2 },
  { key: "IR", pattern: /\bIran\b|\bIranian\b/gi, name: { en: "Iran", es: "Irán" }, x: 10, y: 2 },
  { key: "EG", pattern: /\bEgypt/gi, name: { en: "Egypt", es: "Egipto" }, x: 7, y: 2 },
  { key: "SA", pattern: /\bSaudi\b/gi, name: { en: "Saudi Arabia", es: "Arabia Saudita" }, x: 9, y: 3 },
  { key: "AE", pattern: /\bUnited Arab Emirates\b|\bU\.A\.E\.|\bUAE\b|\bDubai\b|\bAbu Dhabi\b/gi, name: { en: "UAE", es: "EAU" }, x: 10, y: 3 },
  { key: "NG", pattern: /\bNigeria/gi, name: { en: "Nigeria", es: "Nigeria" }, x: 6, y: 3 },
  { key: "ZA", pattern: /\bSouth Africa/gi, name: { en: "South Africa", es: "Sudáfrica" }, x: 7, y: 5 },
  // Asia and Oceania
  { key: "IN", pattern: /\bIndia\b|\bIndian rupee/gi, name: { en: "India", es: "India" }, x: 11, y: 3 },
  { key: "CN", pattern: /\bChina\b|\bChinese\b|\bPRC\b/gi, name: { en: "China", es: "China" }, x: 12, y: 1 },
  { key: "KP", pattern: /\bNorth Korea/gi, name: { en: "North Korea", es: "Corea del Norte" }, x: 13, y: 0 },
  { key: "KR", pattern: /\bSouth Korea|\bRepublic of Korea\b|(?<!North )\bKorea\b|\bKorean won\b/gi, name: { en: "South Korea", es: "Corea del Sur" }, x: 13, y: 1 },
  { key: "JP", pattern: /\bJapan/gi, name: { en: "Japan", es: "Japón" }, x: 14, y: 1 },
  { key: "HK", pattern: /\bHong Kong\b/gi, name: { en: "Hong Kong", es: "Hong Kong" }, x: 12, y: 2 },
  { key: "TW", pattern: /\bTaiwan/gi, name: { en: "Taiwan", es: "Taiwán" }, x: 13, y: 2 },
  { key: "VN", pattern: /\bVietnam|\bViet Nam\b/gi, name: { en: "Vietnam", es: "Vietnam" }, x: 12, y: 3 },
  { key: "PH", pattern: /\bPhilippine/gi, name: { en: "Philippines", es: "Filipinas" }, x: 13, y: 3 },
  { key: "TH", pattern: /\bThailand\b|\bThai\b/gi, name: { en: "Thailand", es: "Tailandia" }, x: 11, y: 4 },
  { key: "MY", pattern: /\bMalaysia/gi, name: { en: "Malaysia", es: "Malasia" }, x: 12, y: 4 },
  { key: "SG", pattern: /\bSingapore/gi, name: { en: "Singapore", es: "Singapur" }, x: 12, y: 5 },
  { key: "ID", pattern: /\bIndonesia/gi, name: { en: "Indonesia", es: "Indonesia" }, x: 13, y: 5 },
  { key: "AU", pattern: /\bAustralia/gi, name: { en: "Australia", es: "Australia" }, x: 14, y: 6 },
];

/** Topic labels that show HOW a country is mentioned (shown first in the detail panel). */
export const LENS_TOPICS = ["supply-chain", "geopolitics", "tariffs-trade", "regulation-legal", "tax", "financial", "macroeconomy", "talent-labor"];

// ---------------------------------------------------------------------------------------------

/** One matching body paragraph of a LATEST 10-K (from theme_paragraphs). */
export type CountryHit = { country: string; ticker: string; status: string | null; nFilings: number; topics: string[]; paragraphId: number; chars: number };
/** Mentions per company and 10-K (from theme_counts: only companies with both 10-Ks). */
export type CountryCount = { country: string; ticker: string; rank: 1 | 2; mentions: number };

export type CountryStat = {
  key: string;
  companies: string[]; // latest 10-Ks that name it, A to Z
  share: number; // companies / companies with a latest 10-K, 0-1
  paragraphs: number;
  newParagraphs: number; // paragraphs that are NEW vs the company's previous 10-K
  newCompanies: string[]; // companies whose NEW paragraphs name it (only companies with 2 10-Ks)
  before: number; // matched companies (both 10-Ks) naming it in the previous 10-K
  after: number; // ...in the latest
  started: string[]; // matched companies that name it now but did not before
  stopped: string[]; // ...that named it before but not now
  topics: Record<string, number>; // paragraphs per AI topic label
  sectors: Record<string, number>; // companies per sector
  quoteId: number | null; // the paragraph to quote
};

export type CountryData = {
  stats: CountryStat[]; // most companies first
  total: number; // companies with a latest 10-K
  matched: number; // companies with two 10-Ks (the before / after base)
};

/**
 * Puts the rows together. `sectorOf` = ticker -> sector. A pure function, so it is tested
 * without a database.
 */
export function countryStats(hits: CountryHit[], counts: CountryCount[], sectorOf: Record<string, string>, total: number, matched: number): CountryData {
  const stats = COUNTRIES.map(({ key }): CountryStat => {
    const mine = hits.filter((h) => h.country === key);
    const companies = [...new Set(mine.map((h) => h.ticker))].toSorted();
    const fresh = mine.filter((h) => h.status === "new" && h.nFilings >= 2);
    const topics: Record<string, number> = {};
    for (const h of mine) for (const t of h.topics) if (t !== "other") topics[t] = (topics[t] ?? 0) + 1;
    const sectors: Record<string, number> = {};
    for (const t of companies) {
      const s = sectorOf[t] ?? "?";
      sectors[s] = (sectors[s] ?? 0) + 1;
    }
    const c = counts.filter((x) => x.country === key);
    const prev = new Set(c.filter((x) => x.rank === 2 && x.mentions > 0).map((x) => x.ticker));
    const now = new Set(c.filter((x) => x.rank === 1 && x.mentions > 0).map((x) => x.ticker));
    // The quote: new text first, then a readable length, then the lowest id (stable).
    const score = (h: CountryHit) => (h.status === "new" ? 0 : h.status === "changed" ? 1 : 2) * 10 + (h.chars >= 200 && h.chars <= 900 ? 0 : 5);
    const best = mine.toSorted((a, b) => score(a) - score(b) || a.paragraphId - b.paragraphId)[0];
    return {
      key,
      companies,
      share: total ? companies.length / total : 0,
      paragraphs: mine.length,
      newParagraphs: fresh.length,
      newCompanies: [...new Set(fresh.map((h) => h.ticker))].toSorted(),
      before: prev.size,
      after: now.size,
      started: [...now].filter((t) => !prev.has(t)).toSorted(),
      stopped: [...prev].filter((t) => !now.has(t)).toSorted(),
      topics,
      sectors,
      quoteId: best?.paragraphId ?? null,
    };
  }).toSorted((a, b) => b.companies.length - a.companies.length || b.paragraphs - a.paragraphs || a.key.localeCompare(b.key));
  return { stats, total, matched };
}

/** The share of a country's paragraphs carrying a topic label, biggest first. */
export function topicMix(s: CountryStat, n = 5): { slug: string; share: number }[] {
  return Object.entries(s.topics)
    .map(([slug, count]) => ({ slug, share: s.paragraphs ? count / s.paragraphs : 0 }))
    .toSorted((a, b) => b.share - a.share || a.slug.localeCompare(b.slug))
    .slice(0, n);
}

/** Countries ranked by how many paragraphs tie them to one topic (e.g. supply chain). */
export function byTopic(d: CountryData, slug: string, n = 8): { key: string; paragraphs: number; companies: number }[] {
  return d.stats
    .map((s) => ({ key: s.key, paragraphs: s.topics[slug] ?? 0, companies: s.companies.length }))
    .filter((x) => x.paragraphs > 0)
    .toSorted((a, b) => b.paragraphs - a.paragraphs || a.key.localeCompare(b.key))
    .slice(0, n);
}

/** Biggest gain in matched companies (started minus stopped), for the takeaway. */
export function risers(d: CountryData, n = 3): CountryStat[] {
  return d.stats
    .filter((s) => s.after - s.before > 0)
    .toSorted((a, b) => b.after - b.before - (a.after - a.before) || b.started.length - a.started.length)
    .slice(0, n);
}

export const countryByKey = new Map(COUNTRIES.map((c) => [c.key, c]));
