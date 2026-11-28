// The Feeds page: /feeds and /es/feeds. Every Atom feed (lib/feed-data.ts, app/feeds/) with a
// Copy button, and how to use a feed reader. Text: lib/feeds-copy.ts.
import type { Metadata } from "next";
import FeedLink from "@/components/FeedLink";
import PageSection from "@/components/PageSection";
import site from "@/site.config.json";
import { getCompanies, getEventTypeNames, getTopicNames } from "@/lib/data";
import { FEEDS_COPY } from "@/lib/feeds-copy";
import { dict, topicName } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: FEEDS_COPY[await getLang()].title,
    alternates: { types: { "application/atom+xml": `${site.url}/feeds/alerts.xml` } },
  };
}

export default async function FeedsPage() {
  const lang = await getLang();
  const t = FEEDS_COPY[lang];
  const [companies, topics, items] = await Promise.all([getCompanies(), getTopicNames(), getEventTypeNames()]);
  const itemName = (i: string) => dict(lang).events.itemNames[i] ?? items[i];
  const feed = (path: string) => `${site.url}/feeds/${path}.xml`;
  const props = { copy: t.copy, copied: t.copied };
  const list = "divide-y divide-line border-y border-line";

  return (
    <main className="mx-auto flex w-full max-w-[1180px] flex-col gap-16 px-4 pt-14 pb-24 sm:px-6 md:pt-20">
      <header className="flex flex-col gap-6">
        <h1 className="font-condensed max-w-[16ch] text-balance text-[clamp(44px,8vw,96px)] leading-[0.9] tracking-[-0.03em]">
          {t.h1}
        </h1>
        <p className="font-display max-w-[36ch] text-[clamp(20px,2.6vw,28px)] leading-[1.2] font-medium tracking-tight">{t.lead}</p>
      </header>

      <PageSection id="how" title={t.how}>
        <ol className="flex max-w-[62ch] list-decimal flex-col gap-2 pl-5">
          {t.howSteps.map((s) => <li key={s}>{s}</li>)}
        </ol>
        <p className="mt-4 text-sm text-ink-soft">{t.note}</p>
      </PageSection>

      <PageSection id="all" title={t.all}>
        <p className="mb-3 max-w-[62ch] text-ink-soft">{t.allText}</p>
        <ul className={list}><FeedLink name={t.allName} url={feed("alerts")} {...props} /></ul>
      </PageSection>

      <PageSection id="8k" title={t.eightK}>
        <p className="mb-3 max-w-[62ch] text-ink-soft">{t.eightKText}</p>
        <ul className={list}>
          <FeedLink name={t.eightKAll} url={feed("8k/all")} {...props} />
          {Object.keys(items).toSorted().map((i) => (
            <FeedLink key={i} name={`${i} · ${itemName(i)}`} url={feed(`8k/${i}`)} {...props} />
          ))}
        </ul>
      </PageSection>

      <PageSection id="topics" title={t.topics}>
        <p className="mb-3 max-w-[62ch] text-ink-soft">{t.topicsText}</p>
        <ul className={list}>
          {Object.entries(topics).filter(([slug]) => slug !== "other").map(([slug, name]) => (
            <FeedLink key={slug} name={topicName(lang, slug, name)} url={feed(`topic/${slug}`)} {...props} />
          ))}
        </ul>
      </PageSection>

      <PageSection id="companies" title={t.companies}>
        <p className="mb-3 max-w-[62ch] text-ink-soft">{t.companiesText}</p>
        <ul className={`${list} sm:columns-2 sm:gap-8`}>
          {companies.toSorted((a, b) => a.name.localeCompare(b.name)).map((c) => (
            <FeedLink key={c.ticker} name={`${c.name} (${c.ticker})`} url={feed(`company/${c.ticker}`)} {...props} />
          ))}
        </ul>
      </PageSection>
    </main>
  );
}
