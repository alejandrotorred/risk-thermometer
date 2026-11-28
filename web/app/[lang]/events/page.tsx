// The Right now page: /events. The fast signal: risk events (8-K filings) from all US public
// companies, the risk of the day and the annual reports just filed. It used to be a chapter of
// the homepage (moved here 2026-11-28 to keep Home short).
import type { Metadata } from "next";
import EventFeed from "@/components/EventFeed";
import LiveStatus from "@/components/LiveStatus";
import RiskOfDay from "@/components/RiskOfDay";
import { JustFiled } from "@/components/FreshBlocks";
import { getEmerging, getEventFeed, getFilingChanges, getPipelineStatus, getToday, getTopicGrid, getTrendData } from "@/lib/data";
import { pickRiskOfDay } from "@/lib/daily";
import { justFiled } from "@/lib/fresh";
import { HOME_COPY } from "@/lib/home-copy";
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
  const filed = justFiled(trend, filingChanges, 5);
  const riskOfDay = pickRiskOfDay(
    new Date(`${today}T12:00:00Z`),
    grid.topics.map((x) => ({ slug: x.slug, mentions: grid.mentions[x.slug]?.length ?? 0, added: grid.added[x.slug]?.length ?? 0 })),
    emerging.themes.map((x) => ({ key: x.key, before: x.before, after: x.after, cosBefore: x.cosBefore.length, cosAfter: x.cosAfter.length })),
    feed.events,
    grid.companies.length,
    emerging.companies,
  );

  return (
    <main className="mx-auto flex w-full max-w-[1180px] flex-col gap-10 px-4 pt-14 pb-20 sm:px-6">
      <header className="flex flex-col gap-4">
        <h1 className="font-condensed text-[clamp(48px,8vw,96px)] leading-[0.9] tracking-[-0.02em]">{t.h1}</h1>
        <p className="max-w-[62ch] text-lg text-ink-soft">{t.intro}</p>
      </header>
      <LiveStatus jobs={jobs} lang={lang} className="border-y border-line py-3" />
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
    </main>
  );
}
