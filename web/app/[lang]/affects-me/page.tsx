// "Which risks affect me?": /affects-me (docs/research/live-and-for-everyone.md, idea 2).
// [CODE] The server sends a small summary of our data (who mentions and who added text about
// each risk, one quote per risk, country counts); the visitor's choices are matched in their
// browser (components/AffectsMe.tsx), so they never reach us.
import type { Metadata } from "next";
import AffectsMe, { type CountryRow, type Quote } from "@/components/AffectsMe";
import { countryTopics } from "@/lib/affects";
import { AFFECTS_COPY } from "@/lib/affects-copy";
import { countryByKey } from "@/lib/countries";
import { getCountryData, getTopicExamples, getTopicGrid } from "@/lib/data";
import { topicName } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";

export async function generateMetadata(): Promise<Metadata> {
  const t = AFFECTS_COPY[await getLang()];
  return { title: t.title, description: t.intro };
}

export default async function AffectsMePage() {
  const [grid, examples, countryData, lang] = await Promise.all([
    getTopicGrid(),
    getTopicExamples(),
    getCountryData(),
    getLang(),
  ]);
  const t = AFFECTS_COPY[lang];

  // Only what the page needs (no paragraph statuses, no ids).
  const quotes: Record<string, Quote[]> = Object.fromEntries(
    Object.entries(examples).map(([slug, list]) => [
      slug,
      list.map((e) => ({ ticker: e.ticker, year: e.year, url: e.url, text: e.text })),
    ]),
  );
  const countries: CountryRow[] = countryData.stats.map((s) => ({
    key: s.key,
    name: countryByKey.get(s.key)?.name[lang] ?? s.key,
    companies: s.companies.length,
    topics: countryTopics(s.topics),
  }));

  return (
    <main className="mx-auto flex w-full max-w-[1180px] flex-col gap-10 px-4 pt-14 pb-20 sm:px-6">
      <header className="flex flex-col gap-5">
        <h1 className="font-condensed max-w-[14ch] text-[clamp(52px,10vw,120px)] leading-[0.86] tracking-[-0.03em]">{t.h1}</h1>
        <p className="max-w-[62ch] text-lg text-ink-soft">{t.intro}</p>
      </header>
      <AffectsMe
        grid={{
          companies: grid.companies,
          topics: grid.topics.map((x) => ({ slug: x.slug, name: topicName(lang, x.slug, x.name) })),
          mentions: grid.mentions,
          added: grid.added,
        }}
        quotes={quotes}
        countries={countries}
        total={countryData.total}
        lang={lang}
      />
    </main>
  );
}
