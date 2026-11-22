// The Home page: /. One story in 5 chapters, each answering the next question a visitor has:
// 01 what we measure -> 02 which risks are hot (headline numbers + thermal grid) ->
// 03 read one company or compare two -> 04 live 8-K events -> 05 where to go next.
import type { ReactNode } from "react";
import Link from "next/link";
import CompanyGrid from "@/components/CompanyGrid";
import EventFeed from "@/components/EventFeed";
import ProgressNote from "@/components/ProgressNote";
import ChapterIndex from "@/components/ChapterIndex";
import { getEmerging, getEventFeed, getTopicGrid, risingThemes, type Company } from "@/lib/data";
import { EMERGING_THEMES } from "@/lib/emerging-themes";
import { heatOf, LEGEND } from "@/lib/heat";
import { dict, localePath, sectorName, topicName, type Locale } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import { pairSlug, SUGGESTED } from "@/lib/compare";
import { colName, sectorMatrix, standouts } from "@/lib/sectors";

export default async function Home() {
  const [grid, feed, emerging, lang] = await Promise.all([getTopicGrid(), getEventFeed(), getEmerging(), getLang()]);
  const t = dict(lang).home;
  const s = dict(lang).summary;
  const total = grid.companies.length;

  // Today's reading: every number comes from the same functions as its own page.
  const addedN = (slug: string) => grid.added[slug]?.length ?? 0;
  const hottest = grid.topics.toSorted((a, b) => addedN(b.slug) - addedN(a.slug))[0];
  const rising = risingThemes(emerging.themes)[0];
  const standout = standouts(sectorMatrix(grid), 1)[0];
  const cards: Card[] = [];
  if (hottest)
    cards.push({
      label: s.hottest,
      value: `${addedN(hottest.slug)}/${total}`,
      step: heatOf((addedN(hottest.slug) / total) * 100).step,
      name: topicName(lang, hottest.slug, hottest.name),
      text: s.hottestText(addedN(hottest.slug), total),
      href: "/topics",
    });
  if (rising)
    cards.push({
      label: s.rising,
      value: `${rising.cosBefore.length} → ${rising.cosAfter.length}`,
      step: 4,
      name: EMERGING_THEMES.find((x) => x.key === rising.key)!.copy[lang].name,
      text: s.risingText(rising.cosBefore.length, rising.cosAfter.length),
      href: "/emerging",
    });
  if (standout)
    cards.push({
      label: s.sector,
      value: colName(lang, standout.sector),
      step: heatOf(standout.cell.share).step,
      text: s.sectorText(topicName(lang, standout.slug, standout.name), standout.cell.added.length, standout.sector.tickers.length),
      href: "/sectors",
      small: true,
    });
  // A real sequence (it is the pipeline), so numbering the steps is honest here.
  const STEPS = t.steps;

  // Group the companies by sector: { "Technology": [Apple, ...], ... }
  const bySector = [...Map.groupBy(grid.companies, (c: Company) => sectorName(lang, c.sector))].sort((a, b) =>
    a[0].localeCompare(b[0], lang),
  );

  const chapters = t.chapters;
  const ch = (id: string) => chapters.findIndex((c) => c.id === id);

  return (
    <main className="mx-auto flex w-full max-w-[1180px] flex-col px-4 pb-24 sm:px-6">
      <ChapterIndex chapters={chapters} label={t.onPage} />

      {/* Hero: the question on the left, what the site does on the right. */}
      <section className="grid gap-6 pt-14 pb-10 md:grid-cols-[1fr_340px] md:items-end md:gap-12 md:pt-20">
        <h1 className="font-condensed text-[clamp(56px,10vw,132px)] leading-[0.86] tracking-[-0.03em]">
          {t.h1}
        </h1>
        <div className="flex max-w-[40ch] flex-col gap-3">
          <p className="text-lg text-ink-soft md:text-xl">{t.intro(grid.companies.length)}</p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <a
              href="#what"
              className="flex min-h-10 items-center rounded-full bg-ink px-4 text-sm font-semibold text-paper"
            >
              {t.start} <span aria-hidden className="ml-1.5">↓</span>
            </a>
            <Link
              href={localePath(lang, "/about")}
              className="text-sm font-medium text-ink underline decoration-line underline-offset-4 hover:decoration-ink"
            >
              {t.aboutLink}
            </Link>
          </div>
        </div>
      </section>

      {/* 01 What we measure: the method comes first, so the data that follows can be read. */}
      <Chapter n={ch("what")} chapter={chapters[ch("what")]} total={chapters.length} first>
        <ol className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map(([title, text], i) => (
            <li key={title} className="text-[15px] text-ink-soft">
              <span aria-hidden className="mb-3 block font-display text-[32px] leading-none font-extrabold text-line">
                {i + 1}
              </span>
              <b className="mb-1 block font-semibold text-ink">{title}</b>
              {text}
            </li>
          ))}
        </ol>
        <HeatScale lang={lang} />
      </Chapter>

      {/* 02 Which risks are hot: the headline numbers, then the grid that shows them. */}
      <Chapter n={ch("hot")} chapter={chapters[ch("hot")]} total={chapters.length}>
        {cards.length > 0 && <TodaysReading title={s.title} cards={cards} lang={lang} />}
        <CompanyGrid {...grid} lang={lang} />
        <div className="mt-6">
          <ProgressNote labelled={grid.labelled} total={grid.total} />
        </div>
      </Chapter>

      {/* 03 Read one company, or compare two. */}
      <Chapter n={ch("companies")} chapter={chapters[ch("companies")]} total={chapters.length}>
        <CompareStrip companies={grid.companies} lang={lang} />
        <div className="grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
          {bySector.map(([sector, list]) => (
            <div key={sector}>
              <h3 className="mb-2 border-b border-line pb-2 text-sm font-medium text-ink-soft">{sector}</h3>
              <ul>
                {list.map((c) => (
                  <li key={c.ticker}>
                    <Link
                      href={localePath(lang, `/company/${c.ticker}`)}
                      className="group flex items-baseline justify-between gap-4 rounded-md py-1.5 hover:text-ink"
                    >
                      <span>{c.name}</span>
                      <span className="text-xs font-semibold tracking-wide text-ink-soft group-hover:text-ink">
                        {c.ticker}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Chapter>

      {/* 04 Right now: the live 8-K events (the fast signal). */}
      <Chapter n={ch("events")} chapter={chapters[ch("events")]} total={chapters.length}>
        <EventFeed feed={feed} lang={lang} />
      </Chapter>

      {/* 05 Go deeper: one clear exit to every other page. */}
      <Chapter n={ch("deeper")} chapter={chapters[ch("deeper")]} total={chapters.length}>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {t.deeper.map(([href, title, text]) => (
            <li key={href}>
              <Link
                href={localePath(lang, href)}
                className="group flex h-full flex-col gap-1 rounded-2xl border border-line bg-panel p-4 transition-colors hover:border-ink-soft"
              >
                <span className="font-semibold">
                  {title}{" "}
                  <span aria-hidden className="inline-block transition-transform group-hover:translate-x-0.5">
                    →
                  </span>
                </span>
                <span className="text-sm text-ink-soft">{text}</span>
              </Link>
            </li>
          ))}
        </ul>
      </Chapter>
    </main>
  );
}

/** One chapter of the homepage story: "01 / 05", the question as the title, one plain sentence.
 *  The number takes the heat colour of its step, so the page warms up as you read down. */
function Chapter({
  n,
  chapter,
  total,
  first,
  children,
}: {
  n: number;
  chapter: { id: string; title: string; text: string };
  total: number;
  first?: boolean;
  children: ReactNode;
}) {
  return (
    <section
      id={chapter.id}
      aria-labelledby={`${chapter.id}-title`}
      className={`scroll-mt-8 border-t border-line pt-10 ${first ? "mt-6" : "mt-24"}`}
    >
      <header className="mb-8 flex flex-col gap-2">
        <p className="font-display text-sm font-bold tracking-wide tabular-nums">
          <span style={{ color: `var(--heat-${n + 1})` }}>{String(n + 1).padStart(2, "0")}</span>
          <span className="text-ink-soft"> / {String(total).padStart(2, "0")}</span>
        </p>
        <h2 id={`${chapter.id}-title`} className="text-[clamp(28px,4vw,40px)] leading-tight tracking-tight">
          {chapter.title}
        </h2>
        <p className="max-w-[62ch] text-ink-soft md:text-lg">{chapter.text}</p>
      </header>
      {children}
    </section>
  );
}

/** The heat scale, so "hotter colour" in the grid has a meaning before you see the grid. */
function HeatScale({ lang }: { lang: Locale }) {
  const h = dict(lang).heat;
  return (
    <div className="mt-10 flex flex-col gap-2">
      <p className="text-sm font-semibold text-ink-soft">{h.scale}</p>
      <ul className="grid grid-cols-5 gap-1.5">
        {LEGEND.map((l) => (
          <li key={l.step} className="flex flex-col gap-1.5">
            <span aria-hidden className="h-2 rounded-full" style={{ background: `var(--heat-${l.step})` }} />
            <span className="text-sm">
              <b className="font-semibold" style={{ color: `var(--heat-${l.step})` }}>
                {h.legend[l.step]}
              </b>
              <span className="block text-xs text-ink-soft">{h.range[l.step]}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

type Card = { label: string; value: string; unit?: string; step: number; name?: string; text: string; href: string; small?: boolean };

/** A way into /compare from the first screen: three suggested pairs + "pick your own". */
function CompareStrip({ companies, lang }: { companies: Company[]; lang: Locale }) {
  const s = dict(lang).summary;
  const name = new Map(companies.map((c) => [c.ticker, c.name]));
  const pairs = SUGGESTED.filter(([a, b]) => name.has(a) && name.has(b)).slice(0, 3);
  if (pairs.length === 0) return null;
  return (
    <section
      aria-labelledby="compare-strip"
      className="mb-10 flex flex-col gap-4 rounded-2xl border border-line bg-panel p-5 md:flex-row md:items-center md:justify-between md:gap-8"
    >
      <div className="flex flex-col gap-1">
        <h2 id="compare-strip" className="text-xl font-semibold tracking-tight">{s.compareTitle}</h2>
        <p className="max-w-[52ch] text-sm text-ink-soft">{s.compareText}</p>
      </div>
      <ul className="flex flex-wrap gap-2">
        {pairs.map(([a, b]) => (
          <li key={`${a}-${b}`}>
            <Link
              href={localePath(lang, `/compare/${pairSlug(a, b)}`)}
              className="flex min-h-10 items-center rounded-full border border-line px-3.5 text-sm font-medium whitespace-nowrap transition-colors hover:border-ink"
            >
              {name.get(a)} <span className="mx-1.5 font-normal text-ink-soft">vs</span> {name.get(b)}
            </Link>
          </li>
        ))}
        <li>
          <Link
            href={localePath(lang, "/compare")}
            className="flex min-h-10 items-center rounded-full bg-ink px-3.5 text-sm font-semibold whitespace-nowrap text-paper"
          >
            {s.compareOwn}
          </Link>
        </li>
      </ul>
    </section>
  );
}

/** The headline numbers, each a link to the page that explains it. */
function TodaysReading({ title, cards, lang }: { title: string; cards: Card[]; lang: Locale }) {
  return (
    <section aria-labelledby="today" className="mb-10 flex flex-col gap-3">
      <h2 id="today" className="text-sm font-semibold text-ink-soft">
        {title}
      </h2>
      <ul className="grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((c) => (
          <li key={c.href}>
            <Link
              href={localePath(lang, c.href)}
              className="flex h-full flex-col gap-2 rounded-2xl border border-line bg-panel p-4 transition-colors hover:border-ink-soft"
            >
              <span className="text-sm text-ink-soft">{c.label}</span>
              <span
                className={`font-display leading-none font-bold tracking-tight tabular-nums ${c.small ? "text-[28px]" : "text-[40px]"}`}
                style={{ color: `var(--heat-${c.step})` }}
              >
                {c.value}
                {c.unit && <span className="ml-1.5 text-base font-normal text-ink-soft">{c.unit}</span>}
              </span>
              {c.name && <span className="font-semibold">{c.name}</span>}
              <span className="text-sm text-ink-soft">{c.text}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
