// The year review page: /year/2026 (docs/proposals/2026-12-year-in-risk.md, reviewed by Criterio).
// 1 risk of the year · 2 hotter / cooler · 3 serious 8-Ks by month · 4 rarest new sentence ·
// 5 what to watch next year · how we measured.
// [AI] topic labels (made earlier in the pipeline), [CODE] all counting (lib/year.ts). Pre-built.
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { getEmerging, getTopicGrid, getTopicNames, getYearData, risingThemes } from "@/lib/data";
import { EMERGING_THEMES } from "@/lib/emerging-themes";
import { localePath, NUMBER_LOCALE, topicName, type Locale } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import { TIMELINE_COPY } from "@/lib/timeline-copy";
import { explainerFor } from "@/lib/topic-explainers";
import { yearCopy } from "@/lib/year-copy";
import {
  eventsByMonth, pctChange, perDay, rarest, risersAndFallers, seriousItems, topicShifts, type TopicShift,
} from "@/lib/year";

const YEAR = 2026;

export async function generateMetadata(): Promise<Metadata> {
  return { title: yearCopy(await getLang()).meta(YEAR) };
}

export default async function YearPage() {
  const [lang, data, grid, names, emerging] = await Promise.all([
    getLang(), getYearData(YEAR), getTopicGrid(), getTopicNames(), getEmerging(),
  ]);
  const t = yearCopy(lang);
  const fmt = (n: number) => n.toLocaleString(NUMBER_LOCALE[lang]);
  const name = (slug: string) => topicName(lang, slug, names[slug] ?? slug);

  // 1. Risk of the year: the topic the most companies added new text about (the homepage's #1).
  const total = grid.companies.length;
  const [top] = grid.topics
    .map((x) => ({ slug: x.slug, n: grid.added[x.slug]?.length ?? 0 }))
    .toSorted((a, b) => b.n - a.n || a.slug.localeCompare(b.slug));
  const topWhat = explainerFor(lang, top.slug)?.what;

  // 2. Hotter / cooler, like for like.
  const shifts = topicShifts(data.stats, data.topics);
  const { up, down } = risersAndFallers(shifts.topics);

  // 3. Serious 8-Ks per month.
  const months = eventsByMonth(YEAR, data.events, data.days);
  const maxRate = Math.max(0.1, ...months.map(perDay));
  const serious = months.reduce((s, m) => s + m.serious, 0);
  const kinds = seriousItems(data.events).slice(0, 4);
  const itemName = TIMELINE_COPY[lang].items as Record<string, string>;
  const monthName = (m: string) =>
    new Date(`${m}-15T00:00:00Z`).toLocaleDateString(NUMBER_LOCALE[lang], { month: "short", timeZone: "UTC" });
  const firstDay = data.days[0];

  // 4. Rarest new sentence, from a rising topic when possible.
  const rare = rarest(data.rare, up.map((x) => x.slug));

  // 5. What to watch next year: emerging themes that grew, early movers first.
  const watch = risingThemes(emerging.themes).slice(0, 3).flatMap((th) => {
    const theme = EMERGING_THEMES.find((e) => e.key === th.key);
    return theme ? [{ ...theme.copy[lang], key: th.key, cos: th.newCos.length }] : [];
  });

  const comparedParagraphs = data.stats.reduce((s, r) => s + r.body, 0);

  return (
    <main className="mx-auto flex w-full max-w-[1000px] flex-col gap-16 px-4 pt-14 pb-20 sm:px-6">
      {/* 1. Hero: the answer first. */}
      <header className="flex flex-col gap-5">
        <p className="text-sm font-semibold text-heat-4">{t.eyebrow(YEAR)}</p>
        <h1 className="font-condensed text-[clamp(48px,8.5vw,112px)] leading-[0.9] tracking-[-0.03em]">
          {t.hero(YEAR, name(top.slug))}
        </h1>
        <p className="max-w-[60ch] text-xl">{t.heroLine(top.n, total)}</p>
        {topWhat && <p className="max-w-[62ch] text-ink-soft">{topWhat}</p>}
        <a href="#moves" className="inline-flex items-center gap-2 self-start text-sm font-semibold underline">
          {t.heroNext} <ArrowRight className="icon-inline" aria-hidden />
        </a>
      </header>

      {/* 2. Hotter and cooler. */}
      <section id="moves" aria-labelledby="moves-title" className="flex scroll-mt-8 flex-col gap-6 border-t border-line pt-10">
        <div className="flex flex-col gap-3">
          <h2 id="moves-title" className="text-[32px] leading-tight tracking-tight">{t.movesTitle}</h2>
          <p className="max-w-[66ch] text-ink-soft">{t.movesText(shifts.companies)}</p>
        </div>
        <div className="grid gap-10 md:grid-cols-2">
          <MoveList title={t.hotter} rows={up} kind="up" lang={lang} name={name} companies={shifts.companies} />
          {down.length > 0 ? (
            <MoveList title={t.cooler} rows={down} kind="down" lang={lang} name={name} companies={shifts.companies} />
          ) : (
            <div className="flex flex-col gap-3">
              <h3 className="text-lg font-semibold">{t.cooler}</h3>
              <p className="text-ink-soft">{t.noneCooler}</p>
            </div>
          )}
        </div>
        <p className="max-w-[70ch] border-l-2 border-heat-4 pl-3 text-sm text-ink-soft">{t.calm}</p>
      </section>

      {/* 3. Serious 8-K events by month. */}
      <section aria-labelledby="events-title" className="flex flex-col gap-6 border-t border-line pt-10">
        <div className="flex flex-col gap-3">
          <h2 id="events-title" className="text-[32px] leading-tight tracking-tight">{t.eventsTitle}</h2>
          <p className="max-w-[66ch] text-ink-soft">{t.eventsText}</p>
        </div>
        <figure className="flex flex-col gap-3">
          <ol className="grid h-56 grid-cols-12 items-end gap-1.5 sm:gap-3">
            {months.map((m) => {
              const rate = perDay(m);
              const label = m.days ? t.perDay(rate.toLocaleString(NUMBER_LOCALE[lang])) : t.notChecked;
              return (
                <li key={m.month} className="flex h-full flex-col items-center justify-end gap-1.5" title={`${monthName(m.month)}: ${label}`}>
                  <span className="text-[11px] text-ink-soft tabular-nums">{m.days ? rate.toLocaleString(NUMBER_LOCALE[lang]) : "–"}</span>
                  <span
                    className={m.days ? "w-full rounded-t-sm bg-heat-4" : "w-full border-t border-dashed border-ink-soft/50"}
                    style={{ height: m.days ? `${Math.max(2, (rate / maxRate) * 100)}%` : 0 }}
                    aria-hidden
                  />
                  <span className="text-[11px] text-ink-soft uppercase">{monthName(m.month)}</span>
                  <span className="sr-only">{label}</span>
                </li>
              );
            })}
          </ol>
          <figcaption className="text-sm text-ink-soft">
            {t.eventsTotal(fmt(serious), data.days.length)}
            {firstDay && firstDay > `${YEAR}-01-10` ? ` ${t.eventsPartial(new Date(`${firstDay}T12:00:00Z`).toLocaleDateString(NUMBER_LOCALE[lang], { day: "numeric", month: "long", timeZone: "UTC" }))}` : ""}
          </figcaption>
        </figure>
        {kinds.length > 0 && (
          <div className="flex flex-col gap-2">
            <h3 className="text-lg font-semibold">{t.topKinds}</h3>
            <ul className="grid gap-x-8 sm:grid-cols-2">
              {kinds.map((k) => (
                <li key={k.item} className="flex justify-between gap-4 border-t border-line py-2">
                  <span>{itemName[k.item] ?? k.item}</span>
                  <span className="tabular-nums">{fmt(k.n)}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {/* 4. Rarest new sentence. */}
      {rare && (
        <section aria-labelledby="rare-title" className="flex flex-col gap-5 border-t border-line pt-10">
          <div className="flex flex-col gap-3">
            <h2 id="rare-title" className="text-[32px] leading-tight tracking-tight">{t.rareTitle}</h2>
            <p className="max-w-[66ch] text-ink-soft">{t.rareText}</p>
          </div>
          <blockquote className="max-w-[70ch] border-l-4 border-heat-4 pl-5 font-display text-xl leading-relaxed" lang="en">
            “{rare.text}”
          </blockquote>
          <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink-soft">
            <span>{t.rareFrom(rare.ticker)}</span>
            <Link href={localePath(lang, `/company/${rare.ticker}`)} className="inline-flex items-center gap-1 font-semibold text-ink underline">
              {t.rareLink} <ArrowRight className="icon-inline" aria-hidden />
            </Link>
          </p>
        </section>
      )}

      {/* 5. What to watch next year. */}
      {watch.length > 0 && (
        <section aria-labelledby="watch-title" className="flex flex-col gap-5 border-t border-line pt-10">
          <div className="flex flex-col gap-3">
            <h2 id="watch-title" className="text-[32px] leading-tight tracking-tight">{t.watchTitle(YEAR + 1)}</h2>
            <p className="max-w-[66ch] text-ink-soft">{t.watchText}</p>
          </div>
          <ol className="grid gap-6 md:grid-cols-3">
            {watch.map((w, i) => (
              <li key={w.key} className="flex flex-col gap-2 border-t-2 border-ink pt-3">
                <span className="text-sm text-ink-soft tabular-nums">0{i + 1}</span>
                <h3 className="text-xl font-semibold">{w.name}</h3>
                <p className="text-sm">{w.plain}</p>
                {w.why && <p className="text-sm text-ink-soft">{w.why}</p>}
                <p className="text-xs text-ink-soft">{t.watchCos(w.cos)}</p>
              </li>
            ))}
          </ol>
          <Link href={localePath(lang, "/emerging")} className="inline-flex items-center gap-1 self-start text-sm font-semibold underline">
            {t.watchLink} <ArrowRight className="icon-inline" aria-hidden />
          </Link>
        </section>
      )}

      {/* How we measured. */}
      <footer className="flex flex-col gap-3 border-t border-line pt-10 text-sm text-ink-soft">
        <h2 className="text-lg font-semibold text-ink">{t.methodTitle}</h2>
        <p className="max-w-[70ch]">{t.scope}</p>
        <p className="max-w-[70ch]">{t.notAdvice}</p>
        <p className="max-w-[70ch]">{t.counter(fmt(comparedParagraphs), data.stats.length, fmt(data.checked8k))}</p>
        <Link href={localePath(lang, "/method")} className="inline-flex items-center gap-1 self-start font-semibold text-ink underline">
          {t.methodLink} <ArrowUpRight className="icon-inline" aria-hidden />
        </Link>
      </footer>
    </main>
  );
}

function MoveList({ title, rows, kind, lang, name, companies }: {
  title: string; rows: TopicShift[]; kind: "up" | "down"; lang: Locale; name: (slug: string) => string; companies: number;
}) {
  const t = yearCopy(lang);
  const max = Math.max(1, ...rows.flatMap((r) => [r.before, r.after]));
  const at = (n: number) => `${(n / max) * 100}%`;
  return (
    <div className="flex flex-col gap-1">
      <h3 className="text-lg font-semibold">{title}</h3>
      <ul className="flex flex-col">
        {rows.map((r) => {
          const pct = pctChange(r);
          return (
            <li key={r.slug} className="flex flex-col gap-2 border-t border-line py-4">
              <div className="flex items-baseline justify-between gap-4">
                <span className="font-semibold">{name(r.slug)}</span>
                <span className="font-display text-2xl leading-none font-medium tabular-nums">
                  <span aria-hidden className="mr-1 text-base text-ink-soft">{kind === "up" ? "▲" : "▼"}</span>
                  {pct > 0 ? "+" : pct < 0 ? "−" : ""}{Math.abs(pct)}%
                </span>
              </div>
              <div className="relative h-5" aria-hidden title={`${t.lastYear} → ${t.thisYear}`}>
                <div className="absolute inset-x-0 top-1/2 h-px bg-line" />
                <span className="absolute top-1/2 size-3.5 -translate-1/2 rounded-full border-2 border-ink-soft bg-paper" style={{ left: at(r.before) }} />
                <span className="absolute top-1/2 size-3.5 -translate-1/2 rounded-full bg-ink ring-2 ring-paper" style={{ left: at(r.after) }} />
              </div>
              <div className="flex flex-wrap justify-between gap-x-4 gap-y-1 text-sm text-ink-soft">
                <span>{kind === "up" ? t.wroteMore(r.more, companies) : t.wroteLess(r.fewer, companies)}</span>
                <span className="tabular-nums">{t.paragraphs(r.before, r.after)}</span>
              </div>
              {kind === "up" && (
                <Link href={localePath(lang, `/risks/${r.slug}`)} className="inline-flex items-center gap-1 self-start text-sm font-semibold underline">
                  {t.forYou} <ArrowRight className="icon-inline" aria-hidden />
                </Link>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
