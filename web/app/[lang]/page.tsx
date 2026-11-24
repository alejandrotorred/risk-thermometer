// The Home page: /. Hero (a looping redline film), a numbers strip and a "start here" block
// (find a company, or start from a risk), then one story in 6 chapters: what we measure ->
// inside one report (a real 10-K, paragraph by paragraph) -> which risks are hot -> read one
// company or compare two -> live 8-K events -> where to go next (with live page previews).
// Chapters fade in as you scroll; three have a colour band. Several parts come from Simply
// Wall St ideas (docs/ideas-from-similar-sites.md).
import CompanyLogo from "@/components/CompanyLogo";
import type { ReactNode } from "react";
import Link from "next/link";
import CompanyGrid from "@/components/CompanyGrid";
import EventFeed from "@/components/EventFeed";
import LiveStatus from "@/components/LiveStatus";
import VisitBanner from "@/components/VisitBanner";
import GuessCards from "@/components/GuessCards";
import RiskOfDay from "@/components/RiskOfDay";
import { pickRiskOfDay } from "@/lib/daily";
import { AFFECTS_COPY } from "@/lib/affects-copy";
import ProgressNote from "@/components/ProgressNote";
import ChapterIndex from "@/components/ChapterIndex";
import HeatScale from "@/components/HeatScale";
import ScrollFilm from "@/components/ScrollFilm";
import RedlineHero from "@/components/RedlineHero";
import CompanyFinder from "@/components/CompanyFinder";
import RiskArt from "@/components/RiskArt";
import Anatomy10K from "@/components/Anatomy10K";
import PagePreviews from "@/components/PagePreviews";
import Reveal from "@/components/Reveal";
import SceneArt from "@/components/SceneArt";
import { CoolingDown, JustFiled } from "@/components/FreshBlocks";
import { justFiled } from "@/lib/fresh";
import { getHeroes } from "@/lib/hero";
import { getCompanyReport, getEmerging, getEventFeed, getFilingChanges, getPipelineStatus, getToday, getTopicGrid, getTrendData, fadingThemes, risingThemes, type Company } from "@/lib/data";
import { EMERGING_THEMES } from "@/lib/emerging-themes";
import { heatOf } from "@/lib/heat";
import { dict, localePath, NUMBER_LOCALE, sectorName, topicName, type Locale } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import { pairSlug, SUGGESTED } from "@/lib/compare";
import { colName, sectorMatrix, standouts } from "@/lib/sectors";

export default async function Home() {
  const [grid, feed, emerging, lang, inside, preview, trend, filingChanges, jobs, today] = await Promise.all([
    getTopicGrid(),
    getEventFeed(),
    getEmerging(),
    getLang(),
    getCompanyReport(INSIDE), // "Inside one report"
    getCompanyReport(PREVIEW), // the company card in "What you can read here"
    getTrendData(), // "Just filed" (lib/fresh.ts)
    getFilingChanges(),
    getPipelineStatus(), // the freshness badge (components/LiveStatus.tsx)
    getToday(), // "Risk of the day" (lib/daily.ts)
  ]);
  const filed = justFiled(trend, filingChanges, 5);
  const cooling = fadingThemes(emerging.themes).slice(0, 3);
  const riskOfDay = pickRiskOfDay(
    new Date(`${today}T12:00:00Z`),
    grid.topics.map((x) => ({ slug: x.slug, mentions: grid.mentions[x.slug]?.length ?? 0, added: grid.added[x.slug]?.length ?? 0 })),
    emerging.themes.map((x) => ({ key: x.key, before: x.before, after: x.after, cosBefore: x.cosBefore.length, cosAfter: x.cosAfter.length })),
    feed.events,
    grid.companies.length,
    emerging.companies,
  );
  // The hero: a real rewritten paragraph (lib/hero.ts), shared with the share image.
  const heroes = await getHeroes(grid, lang, 3);
  const t = dict(lang).home;
  const s = dict(lang).summary;
  const total = grid.companies.length;
  const fmt = (n: number) => n.toLocaleString(NUMBER_LOCALE[lang]);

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

      {/* Hero: a real paragraph rewritten as a blackline (Redline look). */}
      <RedlineHero
        h1={t.h1}
        intro={t.intro(grid.companies.length)}
        slides={heroes}
        t={t.redline}
        actions={
          <>
            <a href="#what" className="flex min-h-11 items-center rounded-sm bg-ink px-5 text-sm font-semibold text-paper">
              {t.start}
            </a>
            <a
              href="#start"
              className="flex min-h-11 items-center rounded-sm border border-ink px-5 text-sm font-semibold text-ink hover:bg-off"
            >
              {t.find}
            </a>
          </>
        }
        reassure={
          <div className="flex flex-col gap-2">
            <p className="flex flex-wrap gap-x-2">
              <span>{t.reassure[0]}</span>
              <span aria-hidden>·</span>
              <span>{t.reassure[1]}</span>
              <span aria-hidden>·</span>
              <Link href={localePath(lang, "/privacy")} className="-my-1 inline-block py-1 underline decoration-line underline-offset-4 hover:decoration-ink">
                {t.reassure[2]}
              </Link>
            </p>
            <Link
              href={localePath(lang, "/about")}
              className="-my-1 w-fit py-1 font-medium text-ink underline decoration-line underline-offset-4 hover:decoration-ink"
            >
              {t.aboutLink}
            </Link>
          </div>
        }
      />

      {/* The numbers strip: how big the reading is, in four plain numbers. */}
      <StatsStrip
        items={[
          [fmt(total), t.stats.companies],
          [fmt(grid.total), t.stats.paragraphs],
          [fmt(grid.topics.filter((x) => x.slug !== "other").length), t.stats.risks],
          [t.stats.dailyValue, t.stats.daily],
        ]}
      />

      {/* What is new since this browser's last visit (lib/visit.ts). */}
      <VisitBanner
        events={feed.events.map((e) => ({ key: e.accession, ticker: e.ticker }))}
        reports={trend.filings.map((f) => ({ key: `r:${f.ticker}-${f.year}`, ticker: f.ticker }))}
        lang={lang}
      />

      {/* Start here: two fast ways in, for visitors who do not want the whole story. */}
      <section id="start" aria-label={t.find} className="mt-10 grid scroll-mt-8 gap-8 md:grid-cols-2 md:gap-12">
        <CompanyFinder
          companies={grid.companies.map((c) => ({ ticker: c.ticker, name: c.name }))}
          popular={POPULAR.flatMap((tk) => grid.companies.filter((c) => c.ticker === tk)).map((c) => ({ ticker: c.ticker, name: c.name }))}
          lang={lang}
          t={t.finder}
        />
        <div className="flex flex-col gap-4">
          <h2 className="text-xl font-semibold tracking-tight">{t.themes.title}</h2>
          <ul className="grid grid-cols-2 gap-3">
            {THEMES.flatMap((slug) => grid.topics.filter((x) => x.slug === slug)).map((x) => {
              const n = addedN(x.slug);
              return (
                <li key={x.slug}>
                  <Link
                    href={localePath(lang, `/topics#${x.slug}`)}
                    className="flex h-full flex-col gap-2 rounded-2xl border border-line bg-panel p-3.5 transition-colors hover:border-ink-soft"
                  >
                    <span className="flex items-center gap-2 font-semibold leading-tight">
                      <RiskArt slug={x.slug} className="size-7 shrink-0" />
                      {topicName(lang, x.slug, x.name)}
                    </span>
                    <span className="text-sm text-ink-soft">
                      <b className="tabular-nums" style={{ color: `var(--heat-${heatOf((n / total) * 100).step})` }}>
                        {n}
                      </b>{" "}
                      {t.themes.text(total)}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* Which risks affect me? The friendliest door for visitors with no finance background. */}
      <Link
        href={localePath(lang, "/affects-me")}
        className="group mt-8 flex flex-col gap-3 rounded-2xl border border-ink bg-panel p-5 transition-colors hover:bg-off sm:flex-row sm:items-center sm:justify-between sm:gap-8"
      >
        <span>
          <span className="block text-xl font-semibold tracking-tight">{AFFECTS_COPY[lang].title}</span>
          <span className="mt-1 block max-w-[60ch] text-ink-soft">{AFFECTS_COPY[lang].home.text}</span>
        </span>
        <span className="flex min-h-11 shrink-0 items-center rounded-sm bg-ink px-5 text-sm font-semibold text-paper">
          {AFFECTS_COPY[lang].home.cta}{" "}
          <span aria-hidden className="ml-1 inline-block transition-transform group-hover:translate-x-0.5">→</span>
        </span>
      </Link>

      {/* 01 What we measure: the method comes first, so the data that follows can be read. */}
      <Chapter chapter={chapters[ch("what")]} first>
        <ScrollFilm
          steps={STEPS}
          t={t.film}
          bars={grid.topics
            .toSorted((a, b) => addedN(b.slug) - addedN(a.slug))
            .slice(0, 4)
            .map((x) => ({
              name: topicName(lang, x.slug, x.name),
              n: addedN(x.slug),
              total,
              step: heatOf((addedN(x.slug) / total) * 100).step,
            }))}
        />
        {/* The same steps as a plain list: for screen readers always, on screen when motion is reduced. */}
        <ol className="sr-only grid gap-8 motion-reduce:not-sr-only sm:grid-cols-2 lg:grid-cols-4">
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
        <HeatScale lang={lang} className="mt-10" />
      </Chapter>

      {/* Inside one report: one real 10-K, paragraph by paragraph (a waterfall + a strip). */}
      {inside && (
        <Chapter chapter={chapters[ch("inside")]} band="mark">
          <Anatomy10K report={inside} lang={lang} />
        </Chapter>
      )}

      {/* 02 Which risks are hot: the headline numbers, then the grid that shows them. */}
      <Chapter chapter={chapters[ch("hot")]} band="blue">
        <GuessCards
          lang={lang}
          cards={GUESS.flatMap((slug) => grid.topics.filter((x) => x.slug === slug)).map((x) => ({
            slug: x.slug,
            name: topicName(lang, x.slug, x.name),
            real: addedN(x.slug),
            total,
            step: heatOf((addedN(x.slug) / total) * 100).step,
          }))}
        />
        {cards.length > 0 && <TodaysReading title={s.title} cards={cards} lang={lang} />}
        <CompanyGrid {...grid} lang={lang} />
        <div className="mt-6">
          <ProgressNote labelled={grid.labelled} total={grid.total} />
        </div>
        <CoolingDown themes={cooling} companies={emerging.companies} lang={lang} />
      </Chapter>

      {/* 03 Read one company, or compare two. */}
      <Chapter chapter={chapters[ch("companies")]}>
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
                      className="group flex items-center justify-between gap-4 rounded-md py-1.5 hover:text-ink"
                    >
                      <span className="flex items-center gap-2.5">
                        <CompanyLogo ticker={c.ticker} className="size-5" />
                        {c.name}
                      </span>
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
      <Chapter chapter={chapters[ch("events")]} band="desk">
        <LiveStatus jobs={jobs} lang={lang} className="mb-8 border-y border-line py-3" />
        {riskOfDay && (
          <RiskOfDay
            card={riskOfDay}
            today={today}
            lang={lang}
            topicName={(slug) => topicName(lang, slug, grid.topics.find((x) => x.slug === slug)?.name ?? slug)}
          />
        )}
        <JustFiled filings={filed} lang={lang} />
        <EventFeed feed={feed} lang={lang} />
      </Chapter>

      {/* 05 Go deeper: one clear exit to every other page. */}
      <Chapter chapter={chapters[ch("deeper")]}>
        <PagePreviews grid={grid} feed={feed} report={preview} lang={lang} />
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

// The "start here" block: popular companies, and the risks most visitors ask about first
// (the site's focus, AI and supply chain, then trade and cyber).
const INSIDE = "NVDA"; // the site's focus: AI hardware
const PREVIEW = "AAPL";
const POPULAR = ["NVDA", "AAPL", "MSFT", "AMZN", "TSLA", "KO"];
const THEMES = ["artificial-intelligence", "supply-chain", "tariffs-trade", "cybersecurity"];
// "Guess first" cards: the site's focus (AI), a risk in the news (tariffs) and one that has
// faded from the news (pandemics).
const GUESS = ["artificial-intelligence", "tariffs-trade", "health-crises"];


/** Four big numbers under the hero, like a ratings strip. */
function StatsStrip({ items }: { items: [string, string][] }) {
  return (
    <ul className="grid grid-cols-2 gap-y-6 border-y border-line py-6 md:grid-cols-4">
      {items.map(([value, label]) => (
        <li key={label} className="flex flex-col gap-1 px-2 md:border-l md:border-line md:px-6 md:first:border-l-0 md:first:pl-0">
          <span className="font-condensed text-[clamp(32px,4vw,44px)] leading-none tabular-nums">{value}</span>
          <span className="text-sm text-ink-soft">{label}</span>
        </li>
      ))}
    </ul>
  );
}

/** One chapter of the homepage story: the visitor's next question as the title, one plain sentence.
 *  (The side index shows where you are; the chapters are not numbered, they are not steps.) */
function Chapter({
  chapter,
  first,
  band,
  children,
}: {
  chapter: { id: string; title: string; text: string };
  first?: boolean;
  band?: "mark" | "blue" | "desk"; // a coloured band from edge to edge (globals.css, .band)
  children: ReactNode;
}) {
  return (
    <section
      id={chapter.id}
      aria-labelledby={`${chapter.id}-title`}
      className={`scroll-mt-8 ${band ? `band band-${band} mt-24 py-16` : `border-t border-line pt-10 ${first ? "mt-6" : "mt-24"}`}`}
    >
      <Reveal>
      <header className="mb-8 grid items-center gap-x-10 gap-y-4 md:grid-cols-[minmax(0,1fr)_220px]">
        <div className="flex flex-col gap-2">
          <h2 id={`${chapter.id}-title`} className="text-[clamp(28px,4vw,40px)] leading-tight tracking-tight">
            {chapter.title}
          </h2>
          <p className="max-w-[62ch] text-ink-soft md:text-lg">{chapter.text}</p>
        </div>
        {/* A pen drawing for the chapter (SceneArt.tsx); it draws itself when it scrolls in. */}
        <SceneArt scene={chapter.id} className="order-first w-40 md:order-none md:w-full" />
      </header>
      </Reveal>
      <Reveal delay={0.1}>{children}</Reveal>
    </section>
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
              <CompanyLogo ticker={a} className="mr-1.5 size-4" />
              {name.get(a)} <span className="mx-1.5 font-normal text-ink-soft">vs</span>
              <CompanyLogo ticker={b} className="mr-1.5 size-4" />
              {name.get(b)}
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
