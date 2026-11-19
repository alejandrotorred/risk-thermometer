// The Trends page: /trends (Feature 2, Historical Risk Trends). How companies change what they
// write about each risk from one 10-K to the next, at market, sector and company level.
// [AI] topic labels, [CODE] counts and signals (lib/trends.ts). The page is pre-built; the
// filters run in the browser (components/TrendsExplorer.tsx).
import type { Metadata } from "next";
import TrendsExplorer from "@/components/TrendsExplorer";
import { getTrendData } from "@/lib/data";
import { dict, topicName } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";

export async function generateMetadata(): Promise<Metadata> {
  return { title: dict(await getLang()).meta.trends };
}

export default async function TrendsPage() {
  const [raw, lang] = await Promise.all([getTrendData(), getLang()]);
  const t = dict(lang).trends;
  // Topic names in the page's language, sorted for the menus.
  const data = {
    ...raw,
    topics: raw.topics
      .map((x) => ({ slug: x.slug, name: topicName(lang, x.slug, x.name) }))
      .toSorted((a, b) => a.name.localeCompare(b.name, lang)),
  };

  return (
    <main className="mx-auto flex w-full max-w-[1180px] flex-col gap-12 px-4 pt-14 pb-20 sm:px-6">
      <header className="flex flex-col gap-5">
        <h1 className="font-condensed max-w-[14ch] text-[clamp(56px,10vw,132px)] leading-[0.86] tracking-[-0.03em]">
          {t.h1}
        </h1>
        <p className="max-w-[62ch] text-lg text-ink-soft">{t.intro}</p>
        <p className="max-w-[70ch] border-l-2 border-heat-4 pl-3 text-sm text-ink-soft">{t.caution}</p>
      </header>
      <TrendsExplorer lang={lang} data={data} />
    </main>
  );
}
