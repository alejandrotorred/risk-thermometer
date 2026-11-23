// [CODE] Which real rewritten paragraph the site shows as its "redline" (homepage hero and the
// share image). AI-hardware and chip supply-chain companies (the site's focus), searched topic
// first (AI, then supply chain), then in company order; any topic only as a last resort.
import { getCompanyReport, type TopicGrid } from "@/lib/data";
import { pickHeroParagraph, shownLength, type HeroParagraph } from "@/components/RedlineHero";
import { topicName, type Locale } from "@/lib/i18n";

const HERO_TICKERS = ["NVDA", "AVGO", "MU", "AMAT", "LRCX", "KLAC", "SMCI", "VRT", "AMD"];
const HERO_TOPICS = ["artificial-intelligence", "supply-chain"];

export type HeroCount = { n: number; total: number; topicName: string };

export type HeroSlide = { para: HeroParagraph; count: HeroCount | null };

/** Up to `max` hero paragraphs, one per company, in the same fixed order as before: the first
 *  is the one the share image uses. The homepage plays them one after the other, like a film. */
export async function getHeroes(grid: TopicGrid, lang: Locale, max = 3): Promise<HeroSlide[]> {
  const reports = await Promise.all(HERO_TICKERS.map((tk) => getCompanyReport(tk)));
  const out: HeroParagraph[] = [];
  for (const topics of [...HERO_TOPICS.map((tp) => [tp]), null]) {
    for (const r of reports) {
      if (out.length >= max || !r || !r.oldYear || out.some((h) => h.ticker === r.company.ticker)) continue;
      // Slides 2 and 3 must be about as long as slide 1 (within 30%), so the box height
      // (RedlineFilm.tsx) changes only a little between slides.
      const first = out[0] ? shownLength(out[0].pieces) : null;
      const fits = (pieces: Parameters<typeof shownLength>[0]) =>
        first === null || Math.abs(shownLength(pieces) - first) <= first * 0.3;
      const pick = pickHeroParagraph(r.paragraphs, topics ?? [], fits);
      if (pick && (topics === null || topics.includes(pick.topic))) {
        out.push({ company: r.company.name, ticker: r.company.ticker, y0: r.oldYear, y1: r.newYear, url: r.url, pieces: pick.pieces, topic: pick.topic });
      }
    }
  }
  return out.map((para) => {
    const topic = grid.topics.find((x) => x.slug === para.topic);
    const count = topic
      ? { n: grid.added[topic.slug]?.length ?? 0, total: grid.companies.length, topicName: topicName(lang, topic.slug, topic.name) }
      : null;
    return { para, count };
  });
}

/** The single redline (share image): the first hero slide. */
export async function getHero(grid: TopicGrid, lang: Locale): Promise<{ hero: HeroParagraph | null; count: HeroCount | null }> {
  const [first] = await getHeroes(grid, lang, 1);
  return { hero: first?.para ?? null, count: first?.count ?? null };
}
