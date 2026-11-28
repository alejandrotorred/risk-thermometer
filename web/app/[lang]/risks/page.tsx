// The Risks page: /risks (was /topics until the 2026-11-28 redesign). Everything about the risks
// themselves, in this order: today's reading (hottest, fastest rising, sector that stands out),
// every risk from hottest to coldest (the thermometer bars), "guess first", the risk picker with
// the company grid, what is cooling down, "which risks affect me?", and links to Emerging,
// Trends, Sectors and Countries. Most of these were chapters of the old homepage.
import type { Metadata } from "next";
import Link from "next/link";
import CompanyGrid from "@/components/CompanyGrid";
import GuessCards from "@/components/GuessCards";
import HeatScale from "@/components/HeatScale";
import ProgressNote from "@/components/ProgressNote";
import Section, { MoreLink } from "@/components/Section";
import ThermometerBars from "@/components/ThermometerBars";
import { CoolingDown } from "@/components/FreshBlocks";
import { AFFECTS_COPY } from "@/lib/affects-copy";
import { getEmerging, getTopicExamples, getTopicGrid, fadingThemes, risingThemes } from "@/lib/data";
import { EMERGING_THEMES } from "@/lib/emerging-themes";
import { heatOf, topicHeat } from "@/lib/heat";
import { HOME_COPY } from "@/lib/home-copy";
import { dict, localePath, topicName } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import { colName, sectorMatrix, standouts } from "@/lib/sectors";

export async function generateMetadata(): Promise<Metadata> {
  return { title: dict(await getLang()).meta.risks };
}

// "Guess first" cards: the site's focus (AI), a risk in the news (tariffs) and one that has
// faded from the news (pandemics).
const GUESS = ["artificial-intelligence", "tariffs-trade", "health-crises"];
// The other pages about risks, in the order of the old homepage's "Go deeper" list.
const MORE = ["/emerging", "/trends", "/sectors", "/countries"];

export default async function RisksPage() {
  // Promise.all: ask the questions at the same time instead of one after the other.
  const [grid, examples, emerging, lang] = await Promise.all([getTopicGrid(), getTopicExamples(), getEmerging(), getLang()]);
  const d = dict(lang);
  const t = d.topics;
  const s = d.summary;
  const h = HOME_COPY[lang];
  const hot = d.home.chapters.find((c) => c.id === "hot")!;
  const total = grid.companies.length;

  // The takeaway (design.md, section 6): the hottest topic, said as a sentence.
  // Hottest = most companies ADDED new text about it (lib/heat.ts, topicHeat).
  const count = (slug: string) => grid.added[slug]?.length ?? 0;
  const hottest = grid.topics.toSorted((a, b) => count(b.slug) - count(a.slug))[0];
  const n = hottest ? count(hottest.slug) : 0;
  const word = hottest ? d.heat.word[topicHeat(grid.added, hottest.slug, total).step] : "";
  // How many companies added ANY new risk paragraph (for the honesty note).
  const anyNew = new Set(Object.values(grid.added).flat()).size;

  // Today's reading: every number comes from the same functions as its own page.
  const rising = risingThemes(emerging.themes)[0];
  const standout = standouts(sectorMatrix(grid), 1)[0];
  const reading: { label: string; value: string; name?: string; text: string; href: string; step: number }[] = [];
  if (hottest)
    reading.push({
      label: s.hottest,
      value: `${n}/${total}`,
      name: topicName(lang, hottest.slug, hottest.name),
      text: s.hottestText(n, total),
      href: `/risks#${hottest.slug}`,
      step: heatOf((n / total) * 100).step,
    });
  if (rising)
    reading.push({
      label: s.rising,
      value: `${rising.cosBefore.length} → ${rising.cosAfter.length}`,
      name: EMERGING_THEMES.find((x) => x.key === rising.key)!.copy[lang].name,
      text: s.risingText(rising.cosBefore.length, rising.cosAfter.length),
      href: "/emerging",
      step: 4,
    });
  if (standout)
    reading.push({
      label: s.sector,
      value: colName(lang, standout.sector),
      text: s.sectorText(topicName(lang, standout.slug, standout.name), standout.cell.added.length, standout.sector.tickers.length),
      href: "/sectors",
      step: heatOf(standout.cell.share).step,
    });

  return (
    <main className="mx-auto flex w-full max-w-[1200px] flex-col gap-24 px-4 pt-16 pb-24 sm:px-6">
      <header className="flex flex-col gap-5">
        <h1 className="font-condensed max-w-[16ch] text-[clamp(44px,7vw,84px)] leading-[1.02]">{t.h1}</h1>
        {hottest && (
          <p className="font-display max-w-[30ch] text-[clamp(22px,2.6vw,30px)] leading-[1.25]">
            {t.takeaway(d.inSentence(topicName(lang, hottest.slug, hottest.name)), n, total, word)}
          </p>
        )}
        <p className="max-w-[60ch] text-ink-2">{t.intro(total, localePath(lang, "/"))}</p>
      </header>

      {/* Today's reading: three numbers in one row, separated by thin rules. No boxes. */}
      {reading.length > 0 && (
        <section aria-labelledby="today">
          <h2 id="today" className="label-mono mb-4">{s.title}</h2>
          <ul className="grid border-y border-rule md:grid-cols-3">
            {reading.map((c) => (
              <li key={c.href} className="border-rule py-6 md:border-l md:px-6 md:first:border-l-0 md:first:pl-0 [&+li]:border-t md:[&+li]:border-t-0">
                <Link href={localePath(lang, c.href)} className="group flex flex-col gap-2">
                  <span className="text-sm text-ink-3">{c.label}</span>
                  <span className="font-display text-[40px] leading-none" style={{ color: `var(--heat-${c.step}-text)` }}>{c.value}</span>
                  {c.name && <span className="font-medium group-hover:underline">{c.name}</span>}
                  <span className="text-sm text-ink-2">{c.text}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Every risk, hottest to coldest. What the bar colours mean comes first. */}
      <section aria-label={t.h1} className="flex flex-col gap-8">
        <HeatScale lang={lang} />
        <ThermometerBars {...grid} examples={examples} lang={lang} />
        <div className="flex flex-col gap-4">
          {/* Honest about limits (master plan, 2b): a small sample moves easily. */}
          <p className="max-w-[70ch] border-l border-rule pl-3 text-sm text-ink-2">{t.sample(anyNew, total)}</p>
          <ProgressNote labelled={grid.labelled} total={grid.total} />
        </div>
      </section>

      {/* Guess first, then the risk picker: each square is one company. */}
      <Section id="hot" title={hot.title} text={hot.text} lang={lang}>
        <GuessCards
          lang={lang}
          cards={GUESS.flatMap((slug) => grid.topics.filter((x) => x.slug === slug)).map((x) => ({
            slug: x.slug,
            name: topicName(lang, x.slug, x.name),
            real: count(x.slug),
            total,
            step: heatOf((count(x.slug) / total) * 100).step,
          }))}
        />
        <CompanyGrid {...grid} lang={lang} />
        <CoolingDown themes={fadingThemes(emerging.themes).slice(0, 3)} companies={emerging.companies} lang={lang} />
      </Section>

      {/* Which risks affect me? The friendliest door for visitors with no finance background. */}
      <section aria-labelledby="affects" className="grid gap-4 border-t border-ink pt-6 md:grid-cols-[1fr_auto] md:items-end md:gap-12">
        <div className="flex flex-col gap-2">
          <h2 id="affects" className="text-[clamp(30px,3.6vw,44px)] leading-[1.1]">{AFFECTS_COPY[lang].title}</h2>
          <p className="max-w-[60ch] text-ink-2">{AFFECTS_COPY[lang].home.text}</p>
        </div>
        <Link
          href={localePath(lang, "/affects-me")}
          className="flex min-h-12 w-fit items-center rounded-[2px] bg-ink px-6 font-medium text-paper hover:bg-ink-2"
        >
          {AFFECTS_COPY[lang].home.cta}
        </Link>
      </section>

      {/* More ways to read the risks: one text link per page. */}
      <Section id="more" title={h.risksPage.more} lang={lang}>
        <ul className="grid border-t border-rule sm:grid-cols-2">
          {d.home.deeper
            .filter(([href]) => MORE.includes(href))
            .map(([href, title, text]) => (
              <li key={href} className="flex flex-col gap-1 border-b border-rule py-4 sm:odd:pr-8">
                <MoreLink href={href} lang={lang}>{title}</MoreLink>
                <span className="text-sm text-ink-2">{text}</span>
              </li>
            ))}
        </ul>
      </Section>
    </main>
  );
}
