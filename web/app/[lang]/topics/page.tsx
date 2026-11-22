// The Risks page: /topics. Home shows WHO mentions a risk (the company grid);
// this page ranks the risks themselves, hottest first (the thermometer bars).
// Server Component: the data is fetched here and handed to the bars as plain data.
import type { Metadata } from "next";
import HeatScale from "@/components/HeatScale";
import ProgressNote from "@/components/ProgressNote";
import ThermometerBars from "@/components/ThermometerBars";
import { getTopicExamples, getTopicGrid } from "@/lib/data";
import { topicHeat } from "@/lib/heat";
import { dict, localePath, topicName } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";

export async function generateMetadata(): Promise<Metadata> {
  return { title: dict(await getLang()).meta.risks };
}

export default async function TopicsPage() {
  // Promise.all: ask the questions at the same time instead of one after the other.
  const [grid, examples, lang] = await Promise.all([getTopicGrid(), getTopicExamples(), getLang()]);
  const d = dict(lang);
  const t = d.topics;
  const total = grid.companies.length;

  // The takeaway (design.md, section 6): the hottest topic, said as a sentence.
  // Hottest = most companies ADDED new text about it (lib/heat.ts, topicHeat).
  const count = (slug: string) => grid.added[slug]?.length ?? 0;
  const hottest = grid.topics.toSorted((a, b) => count(b.slug) - count(a.slug))[0];
  const n = hottest ? count(hottest.slug) : 0;
  const word = hottest ? d.heat.word[topicHeat(grid.added, hottest.slug, total).step] : "";
  // How many companies added ANY new risk paragraph (for the honesty note).
  const anyNew = new Set(Object.values(grid.added).flat()).size;

  return (
    <main className="mx-auto flex w-full max-w-[1180px] flex-col gap-10 px-4 pt-14 pb-20 sm:px-6">
      <header className="flex flex-col gap-5">
        <h1 className="font-condensed max-w-[16ch] text-[clamp(44px,8vw,96px)] leading-[0.9] tracking-[-0.03em]">
          {t.h1}
        </h1>
        {hottest && (
          <p className="font-display max-w-[30ch] text-[clamp(22px,3vw,32px)] leading-[1.15] font-bold tracking-tight">
            {t.takeaway(d.inSentence(topicName(lang, hottest.slug, hottest.name)), n, total, word)}
          </p>
        )}
        <p className="max-w-[60ch] text-ink-soft">{t.intro(total, localePath(lang, "/"))}</p>
      </header>

      {/* What the bar colours mean, before the bars. */}
      <HeatScale lang={lang} />

      <ThermometerBars {...grid} examples={examples} lang={lang} />

      <div className="flex flex-col gap-4">
        {/* Honest about limits (master plan, 2b): a small sample moves easily. */}
        <p className="max-w-[70ch] border-l-2 border-line pl-3 text-sm text-ink-soft">{t.sample(anyNew, total)}</p>
        <ProgressNote labelled={grid.labelled} total={grid.total} />
      </div>
    </main>
  );
}
