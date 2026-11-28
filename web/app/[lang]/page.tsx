// The Home page: /. The cream redesign (owner's brief, 2026-11-28, section 5): a calm, editorial
// page with one reading per idea and a link to go deeper. Exactly these parts, top to bottom
// (the header and the footer index come from the layout):
//   1. Hero: the date of the reading, the headline, two buttons, one quiet line; on the right,
//      Nvidia's report as a paragraph wall (one square per paragraph, in reading order).
//   2. The four numbers, in one row, separated by thin rules.
//   3. The hottest risks this year: the top 4 as rows, then the heat scale in one line.
//   4. Two columns: find a company | just filed (+ risk of the day).
// Everything else lives one click away: /risks, /companies, /now and /method.
import Link from "next/link";
import { ParagraphWall } from "@/components/Anatomy10K";
import CompanyFinder from "@/components/CompanyFinder";
import { riskOfDayLine } from "@/components/RiskOfDay";
import { MoreLink } from "@/components/Section";
import { getCompanyReport, getEmerging, getEventFeed, getFilingChanges, getToday, getTopicGrid, getTrendData } from "@/lib/data";
import { pickRiskOfDay } from "@/lib/daily";
import { FRESH_COPY } from "@/lib/fresh-copy";
import { justFiled } from "@/lib/fresh";
import { heatOf, LEGEND } from "@/lib/heat";
import { HOME_COPY } from "@/lib/home-copy";
import { dict, localePath, NUMBER_LOCALE, topicName } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import { POPULAR } from "@/lib/prebuild";

const WALL = "NVDA"; // the site's focus: AI hardware

export default async function Home() {
  const [grid, feed, emerging, lang, wall, trend, filingChanges, today] = await Promise.all([
    getTopicGrid(),
    getEventFeed(),
    getEmerging(),
    getLang(),
    getCompanyReport(WALL),
    getTrendData(), // "Just filed" (lib/fresh.ts)
    getFilingChanges(),
    getToday(), // the date of the reading, and "Risk of the day" (lib/daily.ts)
  ]);
  const d = dict(lang);
  const t = d.home;
  const h = HOME_COPY[lang];
  const total = grid.companies.length;
  const fmt = (n: number) => n.toLocaleString(NUMBER_LOCALE[lang]);
  const day = (iso: string, opts: Intl.DateTimeFormatOptions) =>
    new Date(`${iso}T12:00:00Z`).toLocaleDateString(NUMBER_LOCALE[lang], { ...opts, timeZone: "UTC" });
  const name = (slug: string) => topicName(lang, slug, grid.topics.find((x) => x.slug === slug)?.name ?? slug);

  // The hottest risks: most companies ADDED new text (the same count as /risks).
  const addedN = (slug: string) => grid.added[slug]?.length ?? 0;
  const risks = grid.topics.filter((x) => x.slug !== "other");
  const top = risks.toSorted((a, b) => addedN(b.slug) - addedN(a.slug)).slice(0, 4);

  const filed = justFiled(trend, filingChanges, 3);
  const riskOfDay = pickRiskOfDay(
    new Date(`${today}T12:00:00Z`),
    grid.topics.map((x) => ({ slug: x.slug, mentions: grid.mentions[x.slug]?.length ?? 0, added: grid.added[x.slug]?.length ?? 0 })),
    emerging.themes.map((x) => ({ key: x.key, before: x.before, after: x.after, cosBefore: x.cosBefore.length, cosAfter: x.cosAfter.length })),
    feed.events,
    total,
    emerging.companies,
  );
  const fc = FRESH_COPY[lang].filed;

  return (
    <main className="mx-auto flex w-full max-w-[1200px] flex-col px-4 pb-8 sm:px-6">
      {/* 1. Hero */}
      <section className="grid gap-14 pt-14 pb-16 md:pt-22 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-18">
        <div className="flex min-w-0 flex-col">
          <p className="label-mono mb-6">
            {h.reading} · {day(today, { day: "numeric", month: "short", year: "numeric" })}
          </p>
          <h1 className="text-[clamp(40px,5.4vw,72px)] leading-[1.04] tracking-[-0.02em]">{t.h1}</h1>
          <p className="mt-7 max-w-[31em] text-lg leading-relaxed text-ink-2">{t.intro(total)}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href={localePath(lang, "/risks")} className="inline-flex min-h-12 items-center rounded-[2px] bg-ink px-6 font-medium text-paper hover:bg-ink-2">
              {t.start}
            </Link>
            <a href="#companies" className="inline-flex min-h-12 items-center rounded-[2px] border border-ink px-6 font-medium hover:bg-band">
              {t.find}
            </a>
          </div>
          <p className="mt-5 text-sm text-ink-3">
            {t.reassure[0]}. {t.reassure[1]}.{" "}
            <Link href={localePath(lang, "/privacy")} className="underline decoration-rule underline-offset-4 hover:decoration-ink">
              {t.reassure[2]}
            </Link>
            .{" "}
            <Link href={localePath(lang, "/about")} className="text-ink-2 underline decoration-rule underline-offset-4 hover:decoration-ink">
              {t.aboutLink}
            </Link>
          </p>
        </div>
        {wall && <ParagraphWall report={wall} lang={lang} label={h.wall} />}
      </section>

      {/* 2. The four numbers: no boxes, thin rules between them. */}
      <dl className="grid grid-cols-2 border-t border-ink border-b border-b-rule md:grid-cols-4">
        {(
          [
            [fmt(total), t.stats.companies],
            [fmt(grid.total), t.stats.paragraphs],
            [fmt(risks.length), t.stats.risks],
            [t.stats.dailyValue, t.stats.daily],
          ] as const
        ).map(([value, label], i) => (
          <div
            key={label}
            className={`flex flex-col-reverse justify-end gap-1 py-5 pr-4 ${i % 2 ? "border-l border-rule pl-4" : ""} ${i >= 2 ? "border-t border-rule md:border-t-0" : ""} md:pl-6 md:first:pl-0 ${i === 2 ? "md:border-l" : ""}`}
          >
            <dt className="text-sm text-ink-3">{label}</dt>
            <dd className="font-display text-[40px] leading-[1.1]">{value}</dd>
          </div>
        ))}
      </dl>

      {/* 3. The hottest risks this year: the top 4 as rows. */}
      <section id="risks" aria-labelledby="hot-title" className="scroll-mt-8 pt-24">
        <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2">
          <h2 id="hot-title" className="text-[clamp(30px,3.6vw,44px)] leading-[1.1]">{h.hot.title}</h2>
          <MoreLink href="/risks" lang={lang}>{h.hot.more(risks.length)}</MoreLink>
        </div>
        <p className="mt-2 text-ink-2">{h.hot.text(total)}</p>
        <ol className="mt-8 border-t border-rule">
          {top.map((x) => {
            const n = addedN(x.slug);
            const step = heatOf((n / total) * 100).step;
            return (
              <li key={x.slug} className="border-b border-rule">
                <Link
                  href={localePath(lang, `/risks#${x.slug}`)}
                  className="group grid min-h-11 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 gap-y-2 py-4 md:grid-cols-[minmax(160px,1.2fr)_minmax(120px,2fr)_auto] md:gap-x-7"
                >
                  <span className="text-lg font-medium group-hover:underline">{name(x.slug)}</span>
                  <span aria-hidden className="col-span-2 row-start-2 block h-2.5 bg-band md:col-span-1 md:row-start-auto">
                    <span className="block h-full" style={{ width: `${((n / total) * 100).toFixed(1)}%`, background: `var(--heat-${step})` }} />
                  </span>
                  <span className="flex items-center gap-3">
                    <span className="font-mono text-[15px]">
                      {n}/{total}
                    </span>
                    <span
                      className="min-w-16 px-2 py-0.5 text-center text-xs font-semibold"
                      style={{ background: `var(--heat-${step})`, color: `var(--heat-${step}-on)` }}
                    >
                      {d.heat.legend[step]}
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ol>
        {/* The heat scale, in one line. */}
        <p aria-label={d.heat.scale} className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] text-ink-2">
          <span className="label-mono">{d.heat.scale}</span>
          {LEGEND.map((l) => (
            <span key={l.step} className="flex items-center gap-1.5">
              <span aria-hidden className="inline-block size-3.5" style={{ background: `var(--heat-${l.step})` }} />
              {d.heat.legend[l.step]}, {d.heat.range[l.step]}
            </span>
          ))}
        </p>
      </section>

      {/* 4. Two columns: find a company | just filed. */}
      <section className="grid gap-16 pt-24 lg:grid-cols-2 lg:gap-18">
        <div id="companies" className="flex min-w-0 scroll-mt-8 flex-col">
          <CompanyFinder
            companies={grid.companies.map((c) => ({ ticker: c.ticker, name: c.name }))}
            popular={POPULAR.flatMap((tk) => grid.companies.filter((c) => c.ticker === tk)).map((c) => ({ ticker: c.ticker, name: c.name }))}
            lang={lang}
            t={t.finder}
          />
          <p className="mt-4 flex flex-wrap items-center gap-x-3">
            <MoreLink href="/compare" lang={lang}>{h.compare}</MoreLink>
            <span aria-hidden className="text-ink-3">·</span>
            <MoreLink href="/companies" lang={lang}>{h.all(total)}</MoreLink>
          </p>
        </div>

        <div className="flex min-w-0 flex-col">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="text-[clamp(30px,3.6vw,44px)] leading-[1.1]">{h.filed}</h2>
            <MoreLink href="/now" lang={lang}>{h.now}</MoreLink>
          </div>
          <ul className="mt-6 border-t border-rule">
            {filed.map((f) => (
              <li key={`${f.ticker}-${f.year}`} className="border-b border-rule">
                <Link
                  href={localePath(lang, `/company/${f.ticker}`)}
                  className="group flex min-h-11 flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-3.5"
                >
                  <span>
                    <span className="font-medium group-hover:underline">{f.name}</span>{" "}
                    <span className="text-sm text-ink-3">· {day(f.filed, { day: "numeric", month: "short" })}</span>
                  </span>
                  <span className="text-sm text-ink-2">{f.hasPrevious ? fc.changes(f.newParas, f.changedParas, fmt) : fc.first}</span>
                </Link>
              </li>
            ))}
          </ul>
          {riskOfDay && (
            <p className="mt-5 text-[15px] text-ink-2">
              <span className="label-mono mr-2">{h.riskOfDay}</span>
              {riskOfDayLine(riskOfDay, lang, name)}
            </p>
          )}
        </div>
      </section>
    </main>
  );
}
