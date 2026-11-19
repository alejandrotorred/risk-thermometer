// [CODE] Names for alert texts in the page's language (used by dict(lang).alerts.title / why).
import type { Alert } from "./alerts";
import { dict, NUMBER_LOCALE, sectorName, topicName, type AlertNames, type Locale } from "./i18n";

export type Lookup = {
  companies: { ticker: string; name: string; sector: string }[];
  topics: Record<string, string>; // slug -> English name (database)
};

export function alertNames(lang: Locale, look: Lookup, alerts: Alert[]): AlertNames {
  const d = dict(lang);
  const nameOf = new Map(look.companies.map((c) => [c.ticker, c.name]));
  // 8-K item labels in English travel inside the alerts (facts.labels / facts.label).
  const items = new Map<string, string>();
  for (const a of alerts) {
    for (const [k, v] of Object.entries((a.facts.labels as Record<string, string>) ?? {})) items.set(k, v);
    if (typeof a.facts.item === "string" && typeof a.facts.label === "string") items.set(a.facts.item, a.facts.label);
  }
  const topic = (slug: string | null) => (slug ? topicName(lang, slug, look.topics[slug] ?? slug) : "");
  return {
    company: (a) => (a.ticker && nameOf.get(a.ticker)) || titleCase(a.company ?? a.ticker ?? ""),
    topic,
    topicLower: (slug) => d.inSentence(topic(slug)),
    sector: (s) => (s ? sectorName(lang, s) : ""),
    items: (list) => list.map((i) => d.events.itemNames[i] ?? items.get(i) ?? i),
  };
}

/** SEC names are often in capitals ("CENTURY CASINOS INC /CO/"): make them readable. */
export function titleCase(s: string): string {
  if (s !== s.toUpperCase()) return s;
  return s
    .replace(/\s*\/[A-Z]{2,}\/?\s*$/, "") // state suffix "/DE/"
    .toLowerCase()
    .replace(/(^|[\s\-(&.,])([a-z])/g, (_, p, c) => p + c.toUpperCase());
}

/** "17 Nov 2026" / "17 nov 2026". */
export function formatDay(lang: Locale, iso: string): string {
  const d = new Date(iso.length === 10 ? `${iso}T00:00:00Z` : iso);
  return d.toLocaleDateString(NUMBER_LOCALE[lang], { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}
