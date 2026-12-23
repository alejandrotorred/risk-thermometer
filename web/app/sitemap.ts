// [CODE] /sitemap.xml: the list of every page on the site, so search engines
// find them all (also the 30 company pages, which only appear after a click).
// Each English page also names its Spanish twin ("alternates"), so Google shows
// the right language to each visitor.
import type { MetadataRoute } from "next";
import site from "@/site.config.json";
import { pairSlug, SUGGESTED } from "@/lib/compare";
import { getCompanies, getTopicGrid } from "@/lib/data";
import { HTML_LANG, localePath } from "@/lib/i18n";

const PAGES = ["/", "/affects-me", "/risks", "/risks/supply-chain", "/emerging", "/trends", "/alerts", "/portfolio", "/search", "/analyst", "/reports", "/year/2026", "/year/2026/world", "/bank-market-risk", "/sectors", "/countries", "/compare", "/companies", "/now", "/feeds", "/method", "/about", "/privacy", "/contact"];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [companies, grid] = await Promise.all([getCompanies(), getTopicGrid()]);
  const topics = grid.topics.filter((t) => t.slug !== "supply-chain").map((t) => `/risks/${t.slug}`);
  const have = new Set(companies.map((c) => c.ticker));
  const pairs = SUGGESTED.filter(([a, b]) => have.has(a) && have.has(b)).map(([a, b]) => `/compare/${pairSlug(a, b)}`);
  const paths = [...PAGES, ...topics, ...companies.map((c) => `/company/${c.ticker}`), ...pairs];
  const full = (path: string) => `${site.url}${path === "/" ? "" : path}`;

  return paths.flatMap((path) => {
    const languages = {
      [HTML_LANG.en]: full(localePath("en", path)),
      [HTML_LANG.es]: full(localePath("es", path)),
    };
    // One entry per language, both listing the pair.
    return [
      { url: languages[HTML_LANG.en], alternates: { languages } },
      { url: languages[HTML_LANG.es], alternates: { languages } },
    ];
  });
}
