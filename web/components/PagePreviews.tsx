// [CODE] "What you can read here" (homepage): four framed mini previews of our own pages, made
// from today's real data instead of screenshots, so they are never out of date. Like Simply
// Wall St's framed report pictures (docs/ideas-from-similar-sites.md).
import Link from "next/link";
import type { ReactNode } from "react";
import CompanyLogo from "@/components/CompanyLogo";
import type { CompanyReport, EventFeed, TopicGrid } from "@/lib/data";
import { heatOf } from "@/lib/heat";
import { dict, localePath, topicName, type Locale } from "@/lib/i18n";
import { pairSlug } from "@/lib/compare";
import { displayName } from "@/lib/sec-name";

const PAIR: [string, string] = ["NVDA", "AMD"];
const PAIR_TOPICS = ["artificial-intelligence", "supply-chain", "tariffs-trade", "cybersecurity"];

export default function PagePreviews({
  grid,
  feed,
  report,
  lang,
}: {
  grid: TopicGrid;
  feed: EventFeed;
  report: CompanyReport | null;
  lang: Locale;
}) {
  const t = dict(lang).home.previews;
  const ev = dict(lang).events;
  const total = grid.companies.length;
  const name = new Map(grid.companies.map((c) => [c.ticker, c.name]));
  const addedN = (slug: string) => grid.added[slug]?.length ?? 0;
  const top = grid.topics.toSorted((a, b) => addedN(b.slug) - addedN(a.slug)).slice(0, 4);
  const itemLabel = (item: string) => ev.itemNames[item] ?? feed.types.find((x) => x.item === item)?.label ?? item;
  const cards: ReactNode[] = [];

  // 1. A company page: its report as squares, and the counts.
  if (report) {
    const body = report.paragraphs.filter((p) => p.kind === "body");
    const nNew = body.filter((p) => p.status === "new").length;
    const nRe = body.filter((p) => p.status === "changed").length;
    cards.push(
      <Card key="co" href={`/company/${report.company.ticker}`} title={t.company.title} text={t.company.text} lang={lang}>
        <p className="flex items-center gap-2 text-sm font-semibold">
          <CompanyLogo ticker={report.company.ticker} className="size-5" />
          {report.company.name}
        </p>
        <ol aria-hidden className="flex flex-wrap gap-[2px]">
          {body.slice(0, 84).map((p, i) => (
            <li
              key={i}
              className="h-3.5 w-2"
              style={{
                background: p.status === "new" ? "var(--mark)" : p.status === "changed" ? "var(--insert)" : "var(--off)",
                outline: p.status === "new" ? "1px solid var(--insert)" : undefined,
                outlineOffset: -1,
              }}
            />
          ))}
        </ol>
        <p className="text-xs text-ink-soft">{t.company.counts(nNew, nRe)}</p>
      </Card>,
    );
  }

  // 2. A comparison: which of four risks each company wrote something new about.
  if (PAIR.every((tk) => name.has(tk))) {
    cards.push(
      <Card key="cmp" href={`/compare/${pairSlug(...PAIR)}`} title={t.compare.title} text={t.compare.text} lang={lang}>
        <table className="w-full text-xs">
          <thead>
            <tr>
              <th className="sr-only">{t.compare.risk}</th>
              {PAIR.map((tk) => (
                <th key={tk} className="w-16 pb-1.5 text-center font-semibold">
                  <span className="inline-flex items-center gap-1">
                    <CompanyLogo ticker={tk} className="size-3.5" />
                    {tk}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {PAIR_TOPICS.flatMap((slug) => grid.topics.filter((x) => x.slug === slug)).map((x) => (
              <tr key={x.slug} className="border-t border-line">
                <td className="py-1.5 pr-2 text-ink-soft">{topicName(lang, x.slug, x.name)}</td>
                {PAIR.map((tk) => {
                  const yes = grid.added[x.slug]?.includes(tk);
                  return (
                    <td key={tk} className="text-center">
                      <span
                        className="inline-block size-3 rounded-full border"
                        style={yes ? { background: "var(--insert)", borderColor: "var(--insert)" } : { borderColor: "var(--line)" }}
                      />
                      <span className="sr-only">{yes ? t.compare.yes : t.compare.no}</span>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </Card>,
    );
  }

  // 3. The risks page: the hottest four, as small thermometers.
  cards.push(
    <Card key="risks" href="/topics" title={t.risks.title} text={t.risks.text} lang={lang}>
      <ul className="flex flex-col gap-2">
        {top.map((x) => {
          const share = total ? (addedN(x.slug) / total) * 100 : 0;
          return (
            <li key={x.slug} className="flex flex-col gap-1">
              <span className="flex justify-between gap-2 text-xs">
                <span className="truncate">{topicName(lang, x.slug, x.name)}</span>
                <span className="tabular-nums text-ink-soft">{addedN(x.slug)}/{total}</span>
              </span>
              <span aria-hidden className="h-1.5 rounded-full bg-off">
                <span className="block h-full rounded-full" style={{ width: `${share}%`, background: `var(--heat-${heatOf(share).step})` }} />
              </span>
            </li>
          );
        })}
      </ul>
    </Card>,
  );

  // 4. The live 8-K feed: the three newest events.
  if (feed.events.length > 0) {
    cards.push(
      <Card key="8k" href="/#events" title={t.events.title} text={t.events.text} lang={lang}>
        <ul className="flex flex-col divide-y divide-line">
          {feed.events.slice(0, 3).map((e) => (
            <li key={e.accession} className="flex flex-col gap-0.5 py-1.5 first:pt-0 last:pb-0">
              <span className="truncate text-xs font-semibold">{displayName(e.company)}</span>
              <span className="truncate text-xs text-ink-soft">
                {e.filed} · {itemLabel(e.items[0])}
              </span>
            </li>
          ))}
        </ul>
      </Card>,
    );
  }

  return <ul className="mb-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{cards.map((c, i) => <li key={i}>{c}</li>)}</ul>;
}

function Card({ href, title, text, lang, children }: { href: string; title: string; text: string; lang: Locale; children: ReactNode }) {
  return (
    <Link href={localePath(lang, href)} className="group flex h-full flex-col gap-4">
      {/* The frame: a small white page with the site's stack look. */}
      <div className="flex flex-col gap-3 overflow-hidden border sm:h-[200px] border-line bg-panel p-4 transition-transform group-hover:-translate-y-0.5">
        {children}
      </div>
      <span className="flex flex-col gap-1 px-0.5">
        <span className="font-semibold">
          {title}{" "}
          <span aria-hidden className="inline-block transition-transform group-hover:translate-x-0.5">→</span>
        </span>
        <span className="text-sm text-ink-soft">{text}</span>
      </span>
    </Link>
  );
}
