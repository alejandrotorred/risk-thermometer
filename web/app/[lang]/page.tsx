// The Home page: /. Version "v4" (unslop pass, 2026-12-07; v3 was the owner's pick on
// 2026-11-30): the first screen is calm, one idea and one main button. Top to bottom (header
// and footer come from the layout; the site's numbers and the "free, no cookies" line live in
// the footer):
//   1. Hero: the "Updated" date, the headline, the lead, one button + a small text link;
//      on the right, the one visual: Nvidia's report as a paragraph wall (one square per
//      paragraph, in reading order) on a raised sheet. On phones it comes after the button.
//   2. The top 3 hottest risks: title on the left, rows on the right.
//   3. Risk of the day, one line (a closer look at one risk, so it comes after the list),
//      and "This month": the monthly report's headline, one line, links to /reports.
//   4. Two columns: find a company | just filed.
// Everything else lives one click away: /risks, /companies, /now and /method.
import Link from "next/link";
import { ParagraphWall } from "@/components/Anatomy10K";
import CompanyFinder from "@/components/CompanyFinder";
import { riskOfDayLine } from "@/components/RiskOfDay";
import { MoreLink } from "@/components/Section";
import { getCompanyReport, getEmerging, getEventFeed, getFilingChanges, getReportMonths, getToday, getTopicGrid, getTrendData } from "@/lib/data";
import { mentionsYoY, pickRiskOfDay } from "@/lib/daily";
import { FRESH_COPY } from "@/lib/fresh-copy";
import { justFiled } from "@/lib/fresh";
import { heatOf } from "@/lib/heat";
import { HOME_COPY } from "@/lib/home-copy";
import { dict, localePath, NUMBER_LOCALE, topicName } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import { POPULAR } from "@/lib/prebuild";
import { yearCopy } from "@/lib/year-copy";
import { ArrowRight } from "lucide-react";

const WALL = "NVDA"; // the site's focus: AI hardware
const LINK = "underline decoration-rule underline-offset-4 hover:decoration-ink";

export default async function Home() {
  const [grid, feed, emerging, lang, wall, trend, filingChanges, today, reports] = await Promise.all([
    getTopicGrid(),
    getEventFeed(),
    getEmerging(),
    getLang(),
    getCompanyReport(WALL),
    getTrendData(), // "Just filed" (lib/fresh.ts)
    getFilingChanges(),
    getToday(), // the "Updated" date, and "Risk of the day" (lib/daily.ts)
    getReportMonths(), // "This month": the newest monthly report's headline
  ]);
  const report = reports[0];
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
  const top = risks.toSorted((a, b) => addedN(b.slug) - addedN(a.slug)).slice(0, 3);

  const filed = justFiled(trend, filingChanges, 3);
  const riskOfDay = pickRiskOfDay(
    new Date(`${today}T12:00:00Z`),
    grid.topics.map((x) => ({ slug: x.slug, mentions: grid.mentions[x.slug]?.length ?? 0, added: grid.added[x.slug]?.length ?? 0 })),
    emerging.themes.map((x) => ({ key: x.key, before: x.before, after: x.after, cosBefore: x.cosBefore.length, cosAfter: x.cosAfter.length })),
    feed.events,
    total,
    emerging.companies,
  );
  const yoy = riskOfDay?.kind === "topic" ? mentionsYoY(trend.filings, trend.rows, riskOfDay.slug) : undefined;
  const fc = FRESH_COPY[lang].filed;

  // The year review band: shown until 31 January, then /year/2026 stays as an archive (plan 2026-12-13).
  const REVIEW_YEAR = 2026;
  const showBand = today >= `${REVIEW_YEAR}-12-01` && today <= `${REVIEW_YEAR + 1}-01-31`;
  const y = yearCopy(lang);

  return (
    <main className="mx-auto flex w-full max-w-[1200px] flex-col px-4 pb-8 sm:px-6">
      {showBand && (
        <Link
          href={localePath(lang, `/year/${REVIEW_YEAR}`)}
          className="mt-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 bg-ink px-5 py-3.5 text-paper hover:bg-ink-2"
        >
          <span className="font-display text-lg leading-snug">{y.band(REVIEW_YEAR)}</span>
          <span className="inline-flex items-center gap-1 text-sm font-semibold whitespace-nowrap underline underline-offset-4">
            {y.bandLink} <ArrowRight className="icon-inline" aria-hidden />
          </span>
        </Link>
      )}
      {/* 1. Hero: one idea, one main button. Right: the paragraph wall, the page's one visual. */}
      <section className="grid gap-12 pt-14 pb-20 md:pt-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-center lg:gap-16">
        <div className="flex min-w-0 flex-col">
          <p className="label-mono mb-6">
            {h.updated(day(today, { day: "numeric", month: "short", year: "numeric" }))}
          </p>
          <h1 className="text-[clamp(40px,4.8vw,64px)] leading-[1.04] tracking-[-0.02em]">{t.h1}</h1>
          <p className="mt-6 max-w-[31em] text-lg leading-relaxed text-ink-2">{t.intro(total)}</p>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2">
            <Link href={localePath(lang, "/risks")} className="inline-flex min-h-12 items-center rounded-[2px] bg-ink px-6 font-medium text-paper transition-colors hover:bg-ink-2">
              {t.start}
            </Link>
            <a href="#companies" className={`inline-flex min-h-11 items-center text-ink-2 ${LINK}`}>
              {t.find}
            </a>
          </div>
        </div>

        {wall && (
          <div className="min-w-0 border border-rule bg-raised p-6 sm:p-8">
            <ParagraphWall report={wall} lang={lang} label={h.wall} />
          </div>
        )}
      </section>

      {/* 2. The hottest risks: title left, the top 3 as rows right. */}
      <section id="risks" className="grid scroll-mt-8 gap-8 border-t border-ink pt-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] lg:gap-16">
        <div className="min-w-0">
          <h2 className="text-[clamp(30px,3.6vw,44px)] leading-[1.1]">{h.hot.title}</h2>
          <p className="mt-4 max-w-[28em] text-ink-2">{h.hot.text(total)}</p>
          <p className="mt-6">
            <MoreLink href="/risks" lang={lang}>{h.hot.more(risks.length)}</MoreLink>
          </p>
        </div>
        <ol className="min-w-0 border-t border-rule">
          {top.map((x) => {
            const n = addedN(x.slug);
            const step = heatOf((n / total) * 100).step;
            return (
              <li key={x.slug} className="border-b border-rule">
                <Link
                  href={localePath(lang, `/risks#${x.slug}`)}
                  className="group grid min-h-11 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 gap-y-2 py-4"
                >
                  <span className="text-lg font-medium group-hover:underline">{name(x.slug)}</span>
                  <span className="flex items-center gap-3">
                    <span className="font-mono text-[15px] tabular-nums">
                      {n}/{total}
                    </span>
                    <span className={`flex min-w-20 items-center gap-2 text-sm text-heat-${step}`}>
                      <span aria-hidden className="size-2.5 shrink-0" style={{ background: `var(--heat-${step})` }} />
                      {d.heat.legend[step]}
                    </span>
                  </span>
                  <span aria-hidden className="col-span-2 block h-2 bg-band">
                    <span className="block h-full" style={{ width: `${((n / total) * 100).toFixed(1)}%`, background: `var(--heat-${step})` }} />
                  </span>
                </Link>
              </li>
            );
          })}
        </ol>
      </section>

      {/* 3. Risk of the day and "This month" (the monthly report's headline): one line each. */}
      {(riskOfDay || report) && (
        <div className="mt-16 divide-y divide-rule border-y border-rule">
          {riskOfDay && (
            <p className="py-6 text-[17px] text-ink-2">
              <span className="label-mono mr-3">{h.riskOfDay}</span>
              {riskOfDayLine(riskOfDay, lang, name, yoy)}{" "}
              <Link href={localePath(lang, "/now#risk-of-day")} className={`font-medium whitespace-nowrap text-ink ${LINK}`}>
                {h.riskOfDayMore}&nbsp;<ArrowRight aria-hidden className="icon-inline" />
              </Link>
            </p>
          )}
          {report && (
            <p className="py-6 text-[17px] text-ink-2">
              <span className="label-mono mr-3">{h.thisMonth}</span>
              {report.headline[lang]}{" "}
              <Link href={localePath(lang, "/reports")} className={`font-medium whitespace-nowrap text-ink ${LINK}`}>
                {h.thisMonthMore}&nbsp;<ArrowRight aria-hidden className="icon-inline" />
              </Link>
            </p>
          )}
        </div>
      )}

      {/* 4. Two columns: find a company | just filed. */}
      <section className="grid gap-16 pt-20 lg:grid-cols-2 lg:gap-18">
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
                  className="group flex min-h-11 flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-4"
                >
                  <span>
                    <span className="font-medium group-hover:underline">{f.name}</span>{" "}
                    <span className="font-mono text-[13px] text-ink-3 tabular-nums">· {day(f.filed, { day: "numeric", month: "short" })}</span>
                  </span>
                  <span className="text-sm text-ink-2 tabular-nums">{f.hasPrevious ? fc.changes(f.newParas, f.changedParas, fmt) : fc.first}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </main>
  );
}
