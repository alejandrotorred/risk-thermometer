// [CODE] Which real rewritten paragraph the site shows as its "redline" (homepage hero and the
// share image). AI-hardware and chip supply-chain companies (the site's focus), searched topic
// first (AI, then supply chain), then in company order; any topic only as a last resort.
import { getCompanyReport, type TopicGrid } from "@/lib/data";
import { pickHeroParagraph, type HeroParagraph } from "@/components/RedlineHero";
import { topicName, type Locale } from "@/lib/i18n";

const HERO_TICKERS = ["NVDA", "AVGO", "MU", "AMAT", "LRCX", "KLAC", "SMCI", "VRT", "AMD"];
const HERO_TOPICS = ["artificial-intelligence", "supply-chain"];

export type HeroCount = { n: number; total: number; topicName: string };

export async function getHero(grid: TopicGrid, lang: Locale): Promise<{ hero: HeroParagraph | null; count: HeroCount | null }> {
  const reports = await Promise.all(HERO_TICKERS.map((tk) => getCompanyReport(tk)));
  let hero: HeroParagraph | null = null;
  for (const topics of [...HERO_TOPICS.map((tp) => [tp]), null]) {
    for (const r of reports) {
      if (hero || !r || !r.oldYear) continue;
      const pick = pickHeroParagraph(r.paragraphs, topics ?? []);
      if (pick && (topics === null || topics.includes(pick.topic))) {
        hero = { company: r.company.name, ticker: r.company.ticker, y0: r.oldYear, y1: r.newYear, url: r.url, pieces: pick.pieces, topic: pick.topic };
      }
    }
  }
  const topic = hero ? grid.topics.find((x) => x.slug === hero.topic) : undefined;
  const count = topic
    ? { n: grid.added[topic.slug]?.length ?? 0, total: grid.companies.length, topicName: topicName(lang, topic.slug, topic.name) }
    : null;
  return { hero, count };
}
