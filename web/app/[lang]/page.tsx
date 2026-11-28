// The Home page: /. Short on purpose (2026-11-28): visitors said the old 6-chapter homepage
// was too long, above all on a phone, and did not say what the site does. Now:
//   1. Hero: one plain question + one sentence on what we do, and a real rewritten paragraph.
//   2. How it works, in 3 steps.
//   3. Start here: find a company, start from a risk, or "which risks affect me?".
//   4. This year's two headline numbers: the hottest risk and the fastest rising one.
//   5. Right now: the 4 newest 8-K events (all of them on /events).
//   6. Explore more: one link to every other page.
// The long parts moved to their own pages: /companies, /events and /methodology.
import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import CompanyLogo from "@/components/CompanyLogo";
import VisitBanner from "@/components/VisitBanner";
import RedlineHero from "@/components/RedlineHero";
import CompanyFinder from "@/components/CompanyFinder";
import RiskArt from "@/components/RiskArt";
import { AFFECTS_COPY } from "@/lib/affects-copy";
import { HOME_COPY } from "@/lib/home-copy";
import { getHeroes } from "@/lib/hero";
import { getEmerging, getEventFeed, getTopicGrid, getTrendData, risingThemes } from "@/lib/data";
import { EMERGING_THEMES } from "@/lib/emerging-themes";
import { heatOf } from "@/lib/heat";
import { displayName } from "@/lib/sec-name";
import { dict, localePath, NUMBER_LOCALE, topicName, type Locale } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import { POPULAR } from "@/lib/prebuild";

export default async function Home() {
  const [grid, feed, emerging, lang, trend] = await Promise.all([
    getTopicGrid(),
    getEventFeed(),
    getEmerging(),
    getLang(),
    getTrendData(), // the "since your last visit" banner
  ]);
  // The hero: a real rewritten paragraph (lib/hero.ts), shared with the share image.
  const heroes = await getHeroes(grid, lang, 3);
  const d = dict(lang);
  const t = d.home;
  const h = HOME_COPY[lang];
  const s = d.summary;
  const total = grid.companies.length;

  // This year's reading: every number comes from the same functions as its own page.
  const addedN = (slug: string) => grid.added[slug]?.length ?? 0;
  const hottest = grid.topics.toSorted((a, b) => addedN(b.slug) - addedN(a.slug))[0];
  const rising = risingThemes(emerging.themes)[0];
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

  // The 4 newest events, in plain words (the same names as the full feed on /events).
  const eventName = (item: string) => d.events.itemNames[item] ?? feed.types.find((x) => x.item === item)?.label ?? item;
  const fmtDay = (day: string) =>
    new Date(`${day}T00:00:00Z`).toLocaleDateString(NUMBER_LOCALE[lang], { day: "numeric", month: "short", timeZone: "UTC" });
  const latest = feed.events.slice(0, 4);

  return (
    <main className="mx-auto flex w-full max-w-[1180px] flex-col px-4 pb-24 sm:px-6">
      {/* Hero: what the site does, in one question and one sentence. */}
      <RedlineHero
        h1={h.h1}
        intro={h.intro(total)}
        slides={heroes}
        t={t.redline}
        actions={
          <>
            <a href="#start" className="flex min-h-11 items-center rounded-sm bg-ink px-5 text-sm font-semibold text-paper">
              {h.find}
            </a>
            <Link
              href={localePath(lang, "/topics")}
              className="flex min-h-11 items-center rounded-sm border border-ink px-5 text-sm font-semibold text-ink hover:bg-off"
            >
              {h.hottest}
            </Link>
          </>
        }
        reassure={
          <p className="flex flex-wrap gap-x-2">
            <span>{t.reassure[0]}</span>
            <span aria-hidden>·</span>
            <span>{t.reassure[1]}</span>
            <span aria-hidden>·</span>
            <Link href={localePath(lang, "/privacy")} className="-my-1 inline-block py-1 underline decoration-line underline-offset-4 hover:decoration-ink">
              {t.reassure[2]}
            </Link>
          </p>
        }
      />

      {/* What is new since this browser's last visit (lib/visit.ts). */}
      <VisitBanner
        events={feed.events.map((e) => ({ key: e.accession, ticker: e.ticker }))}
        reports={trend.filings.map((f) => ({ key: `r:${f.ticker}-${f.year}`, ticker: f.ticker }))}
        lang={lang}
      />

      {/* How it works: 3 steps, one line each. A real sequence, so numbering is honest. */}
      <Block id="how" title={h.how.title} more={[h.how.more, "/methodology"]} lang={lang} first>
        <ol className="grid gap-5 sm:grid-cols-3 sm:gap-8">
          {h.how.steps.map(([title, text], i) => (
            <li key={title} className="flex gap-4 sm:flex-col sm:gap-2">
              <span aria-hidden className="font-condensed text-[40px] leading-none text-heat-4">
                {i + 1}
              </span>
              <span>
                <b className="block font-semibold">{title}</b>
                <span className="text-ink-soft">{text}</span>
              </span>
            </li>
          ))}
        </ol>
      </Block>

      {/* Start here: three ways in. */}
      <section id="start" aria-label={h.find} className="mt-16 grid scroll-mt-8 gap-8 md:grid-cols-2 md:gap-12">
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

      {/* This year's headline numbers, each a link to the page that explains it. */}
      {cards.length > 0 && (
        <Block id="reading" title={h.reading.title} more={[h.reading.more, "/topics"]} lang={lang}>
          <ul className="grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2">
            {cards.map((c) => (
              <li key={c.href}>
                <Link
                  href={localePath(lang, c.href)}
                  className="flex h-full flex-col gap-2 rounded-2xl border border-line bg-panel p-4 transition-colors hover:border-ink-soft"
                >
                  <span className="text-sm text-ink-soft">{c.label}</span>
                  <span
                    className="font-display text-[40px] leading-none font-bold tracking-tight tabular-nums"
                    style={{ color: `var(--heat-${c.step})` }}
                  >
                    {c.value}
                  </span>
                  {c.name && <span className="font-semibold">{c.name}</span>}
                  <span className="text-sm text-ink-soft">{c.text}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Block>
      )}

      {/* Right now: the 4 newest 8-K events; the full feed is on /events. */}
      {latest.length > 0 && (
        <Block id="events" title={h.now.title} text={h.now.text} more={[h.now.more, "/events"]} lang={lang}>
          <ul className="divide-y divide-line border-y border-line">
            {latest.map((e) => (
              <li key={e.accession} className="flex flex-wrap items-baseline gap-x-3 gap-y-1 py-3">
                <time dateTime={e.filed} className="w-14 shrink-0 text-sm text-ink-soft tabular-nums">
                  {fmtDay(e.filed)}
                </time>
                <span className="flex min-w-0 items-center gap-2 font-medium">
                  {e.ticker && <CompanyLogo ticker={e.ticker} className="size-4" />}
                  {e.ticker ? (
                    <Link href={localePath(lang, `/company/${e.ticker}`)} className="underline decoration-line underline-offset-4 hover:decoration-ink">
                      {displayName(e.company)}
                    </Link>
                  ) : (
                    displayName(e.company)
                  )}
                </span>
                <span className="text-sm text-ink-soft">{e.items.map(eventName).join(" · ")}</span>
              </li>
            ))}
          </ul>
        </Block>
      )}

      {/* Explore more: one link to every other page; a short list on phones. */}
      <Block id="explore" title={h.explore.title} lang={lang}>
        <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {h.explore.links.map(([href, title, text]) => (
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
                <span className="hidden text-sm text-ink-soft sm:block">{text}</span>
              </Link>
            </li>
          ))}
        </ul>
      </Block>
    </main>
  );
}

// The risks most visitors ask about first (the site's focus, AI and supply chain, then trade and cyber).
const THEMES = ["artificial-intelligence", "supply-chain", "tariffs-trade", "cybersecurity"];

type Card = { label: string; value: string; step: number; name?: string; text: string; href: string };

/** One homepage block: a short title, at most one plain sentence, and a "see more" link. */
function Block({
  id,
  title,
  text,
  more,
  lang,
  first,
  children,
}: {
  id: string;
  title: string;
  text?: string;
  more?: [string, string]; // [label, page]
  lang: Locale;
  first?: boolean;
  children: ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className={`scroll-mt-8 border-t border-line pt-8 ${first ? "mt-4" : "mt-16"}`}>
      <header className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <div className="flex flex-col gap-1">
          <h2 id={`${id}-title`} className="text-[clamp(24px,3.4vw,34px)] leading-tight tracking-tight">
            {title}
          </h2>
          {text && <p className="max-w-[60ch] text-ink-soft">{text}</p>}
        </div>
        {more && (
          <Link
            href={localePath(lang, more[1])}
            className="-my-1 inline-flex items-center gap-1 py-1 text-sm font-semibold text-ink underline decoration-line underline-offset-4 hover:decoration-ink"
          >
            {more[0]}
            <ArrowRight aria-hidden className="size-3.5" />
          </Link>
        )}
      </header>
      {children}
    </section>
  );
}
