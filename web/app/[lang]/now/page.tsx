// The Right now page: /now. The fast signal: when we last checked (and a warning when late), what
// is new since your last visit, the findings (dated one-sentence discoveries), the risk of the day, every annual report just filed, the risk
// events (8-K filings) from all US public companies, and the monthly report. These used to be
// chapters of the homepage (moved here 2026-11-28 to keep Home short).
import type { Metadata } from "next";
import EventFeed from "@/components/EventFeed";
import { MoreLink } from "@/components/Section";
import VisitBanner from "@/components/VisitBanner";
import LiveStatus from "@/components/LiveStatus";
import RiskOfDay from "@/components/RiskOfDay";
import { JustFiled } from "@/components/FreshBlocks";
import Findings from "@/components/Findings";
import { getEmerging, getEventFeed, getFilingChanges, getPipelineStatus, getToday, getTopicGrid, getTrendData, fadingThemes, risingThemes } from "@/lib/data";
import { buildFindings } from "@/lib/findings";
import { pickRiskOfDay } from "@/lib/daily";
import { justFiled } from "@/lib/fresh";
import { HOME_COPY } from "@/lib/home-copy";
import { reportsCopy } from "@/lib/reports-copy";
import { topicName } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";

export async function generateMetadata(): Promise<Metadata> {
  return { title: HOME_COPY[await getLang()].events.meta };
}

export default async function EventsPage() {
  const [grid, feed, emerging, lang, trend, filingChanges, jobs, today] = await Promise.all([
    getTopicGrid(),
    getEventFeed(),
    getEmerging(),
    getLang(),
    getTrendData(),
    getFilingChanges(),
    getPipelineStatus(),
    getToday(),
  ]);
  const t = HOME_COPY[lang].events;
  const filed = justFiled(trend, filingChanges, 12); // every report filed lately (the homepage shows 3)
  const findings = buildFindings({
    events: feed.events,
    lastChecked: feed.days[0]?.day ?? null,
    filings: filed,
    rising: risingThemes(emerging.themes),
    fading: fadingThemes(emerging.themes),
  });
  const riskOfDay = pickRiskOfDay(
    new Date(`${today}T12:00:00Z`),
    grid.topics.map((x) => ({ slug: x.slug, mentions: grid.mentions[x.slug]?.length ?? 0, added: grid.added[x.slug]?.length ?? 0 })),
    emerging.themes.map((x) => ({ key: x.key, before: x.before, after: x.after, cosBefore: x.cosBefore.length, cosAfter: x.cosAfter.length })),
    feed.events,
    grid.companies.length,
    emerging.companies,
  );

  return (
    <main className="mx-auto flex w-full max-w-[1200px] flex-col gap-12 px-4 pt-16 pb-24 sm:px-6">
      <header className="flex flex-col gap-4">
        <h1 className="font-condensed text-[clamp(44px,7vw,84px)] leading-[1.02]">{t.h1}</h1>
        <p className="max-w-[62ch] text-lg text-ink-2">{t.intro}</p>
      </header>
      <LiveStatus jobs={jobs} lang={lang} className="border-y border-rule py-3" />
      {/* What is new since this browser's last visit (lib/visit.ts). */}
      <VisitBanner
        events={feed.events.map((e) => ({ key: e.accession, ticker: e.ticker }))}
        reports={trend.filings.map((f) => ({ key: `r:${f.ticker}-${f.year}`, ticker: f.ticker }))}
        lang={lang}
      />
      <Findings findings={findings} companies={emerging.companies} lang={lang} />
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
      <p className="border-t border-ink pt-6">
        <MoreLink href="/reports" lang={lang}>{reportsCopy(lang).h1}</MoreLink>
      </p>
    </main>
  );
}
