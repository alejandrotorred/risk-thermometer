// The Company page: /company/AAPL, /company/NKE, ...
// [ticker] in the folder name = this part of the address is a variable.
import type { Metadata } from "next";
import Link from "next/link";
import CompanyBrief from "@/components/CompanyBrief";
import CompanyLogo from "@/components/CompanyLogo";
import FollowButton from "@/components/FollowButton";
import Fingerprint from "@/components/Fingerprint";
import { petalsOf } from "@/lib/fingerprint";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import CompanyExplorer, { type TopicTile } from "@/components/CompanyExplorer";
import CompanyTimeline from "@/components/CompanyTimeline";
import RiskSnapshot from "@/components/RiskSnapshot";
import SupplyMap from "@/components/SupplyMap";
import { pairSlug, peerOf, SUGGESTED } from "@/lib/compare";
import { getCompanies, getCompanyReport, getCompanyTimeline, getSupplyLinks, getTopicGrid } from "@/lib/data";
import { heatOf } from "@/lib/heat";
import { POPULAR, PREBUILT_PAIRS } from "@/lib/prebuild";
import { dict, localePath, sectorName, topicName } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import { ArrowLeft } from "lucide-react";

// Build the most visited company pages ahead of time (lib/prebuild.ts): the homepage's popular
// companies and both sides of the first suggested comparisons. Any other company is built on
// its first visit and then kept, so each deployment stays small.
export async function generateStaticParams() {
  const have = new Set((await getCompanies()).map((c) => c.ticker));
  const pick = new Set([...POPULAR, ...SUGGESTED.slice(0, PREBUILT_PAIRS).flat()]);
  return [...pick].filter((t) => have.has(t)).map((ticker) => ({ ticker }));
}

// The browser-tab title and Google description, e.g. "Apple (AAPL) | Risk Thermometer".
export async function generateMetadata({ params }: PageProps<"/[lang]/company/[ticker]">): Promise<Metadata> {
  const [{ ticker }, companies, lang] = await Promise.all([params, getCompanies(), getLang()]);
  const company = companies.find((c) => c.ticker === ticker);
  // Unknown ticker: stop here. The metadata is ready before the page starts streaming,
  // so the server can still answer with a real 404 status (not 200).
  if (!company) notFound();
  return {
    title: `${company.name} (${company.ticker})`,
    description: dict(lang).company.metaDescription(company.name),
    // This company's Atom feed (lib/feed-data.ts), so feed readers find it from the page.
    alternates: { types: { "application/atom+xml": `/feeds/company/${company.ticker}.xml` } },
  };
}

// The page frame shows at once; the company part (which depends on the address)
// streams in when ready. <Suspense> = "show this placeholder until it is ready".
export default async function CompanyPage({ params }: PageProps<"/[lang]/company/[ticker]">) {
  const lang = await getLang();
  const t = dict(lang).company;
  return (
    <main className="mx-auto flex w-full max-w-[980px] flex-col gap-12 px-4 pt-10 pb-24 sm:px-6">
      <Link href={localePath(lang, "/companies")} className="-mt-3 -mb-9 w-fit py-3 text-sm text-ink-soft hover:text-ink">
        <ArrowLeft aria-hidden className="icon-inline" /> {t.back}
      </Link>
      <Suspense fallback={<p className="text-ink-soft">{t.loading}</p>}>
        {params.then(({ ticker }) => (
          <Report ticker={ticker} />
        ))}
      </Suspense>
    </main>
  );
}

async function Report({ ticker }: { ticker: string }) {
  const report = await getCompanyReport(ticker);
  if (!report) notFound(); // unknown ticker -> the 404 page
  const [grid, companies, timeline, supply] = await Promise.all([getTopicGrid(), getCompanies(), getCompanyTimeline(ticker), getSupplyLinks()]); // all cached
  const lang = await getLang();
  const t = dict(lang).company;

  const { company, newYear, oldYear, paragraphs, removed } = report;
  const peer = peerOf(company.ticker, company.sector, companies);
  const body = paragraphs.filter((p) => p.kind === "body");
  const gone = removed.filter((p) => p.kind === "body");
  const added = body.filter((p) => p.status === "new");
  const changed = body.filter((p) => p.status === "changed");
  const same = body.length - added.length - changed.length;
  const share = body.length ? Math.round((100 * (added.length + changed.length)) / body.length) : 0;

  // Supply-chain map: this company's named dependencies, and how many OTHER companies name each.
  const supplyLinks = supply.links.filter((l) => l.ticker === company.ticker);
  const namedBy = new Map<string, Set<string>>(); // entity (lower case) -> other tickers naming it
  for (const l of supply.links) {
    if (l.ticker === company.ticker || l.kind === "customer") continue; // the network has no customers
    const k = l.entity.toLowerCase();
    namedBy.set(k, (namedBy.get(k) ?? new Set()).add(l.ticker));
  }
  const othersOf = Object.fromEntries([...namedBy].map(([k, s]) => [k, s.size]));

  // Risk profile: per topic, this company's paragraphs on it + its heat across all 30
  // (share of companies that added new text about it this year).
  const here = new Map<string, number>();
  for (const p of body) for (const t of p.topics) here.set(t, (here.get(t) ?? 0) + 1);
  const tiles: TopicTile[] = grid.topics
    .map((t) => {
      const pct = ((grid.added[t.slug]?.length ?? 0) / grid.companies.length) * 100;
      const name = topicName(lang, t.slug, t.name);
      return { slug: t.slug, name, step: heatOf(pct).step, share: Math.round(pct), here: here.get(t.slug) ?? 0 };
    })
    .sort((a, b) => b.here - a.here || b.share - a.share);

  return (
    <>
      <header className="flex flex-col gap-4">
        <p className="text-sm text-ink-soft">
          {sectorName(lang, company.sector)}
          <span className="mx-2 text-line">/</span>
          <span className="font-semibold tracking-wide">{company.ticker}</span>
        </p>
        <h1 className="flex items-center gap-4 font-condensed text-[clamp(52px,9vw,104px)] leading-[0.88] tracking-[-0.03em]">
          <CompanyLogo ticker={company.ticker} variant="mark" className="size-11 sm:size-16 md:size-20" />
          {company.name}
        </h1>
        <div className="flex flex-wrap items-center gap-2">
          <FollowButton ticker={company.ticker} lang={lang} />
          {peer && (
            <Link
              href={localePath(lang, `/compare/${pairSlug(company.ticker, peer.ticker)}`)}
              className="w-fit rounded-full border border-line px-3 py-1.5 text-sm hover:border-ink/50"
            >
              {t.compareLink(peer.name)}
            </Link>
          )}
        </div>
        <p className="text-ink-soft">
          {t.subtitle(newYear, oldYear)}{" "}
          {report.url && (
            <a
              href={report.url}
              className="text-ink underline underline-offset-4 hover:text-ink-soft"
              target="_blank"
              rel="noreferrer"
            >
              {t.original}
            </a>
          )}
        </p>
      </header>

      {/* Plain-language takeaway first, numbers after. */}
      <p className="-mt-4 max-w-[46ch] text-[clamp(20px,2.4vw,26px)] leading-snug">
        {t.takeaway(company.name, added.length, changed.length, share, same)}
      </p>

      {/* The brief: what the new text is mostly about + the latest event (lib/brief.ts). */}
      <CompanyBrief
        body={body}
        topicNames={new Map(tiles.map((t) => [t.slug, t.name]))}
        filings={timeline.filings}
        today={timeline.today}
        lang={lang}
      />

      {/* The page's one AI notice (cards, supply map and event reading all use AI lines). */}
      <p className="-mt-9 max-w-[62ch] text-xs text-ink-soft">{t.aiNotice(company.name)}</p>

      {/* One petal per risk, same place for every company (lib/fingerprint.ts). */}
      <Fingerprint petals={petalsOf(body, tiles)} name={company.name} lang={lang} />

      <RiskSnapshot company={company.name} topics={tiles} body={body} summaries={report.summaries} lang={lang} />

      {supply.mapped[company.ticker] && (
        <SupplyMap
          company={company.name}
          year={supply.mapped[company.ticker]}
          links={supplyLinks}
          others={othersOf}
          companies={companies}
          lang={lang}
        />
      )}

      <CompanyExplorer company={company.name} newYear={newYear} oldYear={oldYear} body={body} removed={gone} tiles={tiles} lang={lang} />

      <CompanyTimeline filings={timeline.filings} today={timeline.today} lang={lang} />
    </>
  );
}
