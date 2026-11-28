// The Companies page: /companies. Every company we read, grouped by sector, plus a way into
// /compare. It used to be a chapter of the homepage (moved here 2026-11-28 to keep Home short).
import type { Metadata } from "next";
import Link from "next/link";
import CompanyLogo from "@/components/CompanyLogo";
import { getTopicGrid, type Company } from "@/lib/data";
import { HOME_COPY } from "@/lib/home-copy";
import { dict, localePath, sectorName, type Locale } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import { pairSlug, SUGGESTED } from "@/lib/compare";

export async function generateMetadata(): Promise<Metadata> {
  return { title: HOME_COPY[await getLang()].companies.meta };
}

export default async function CompaniesPage() {
  const [grid, lang] = await Promise.all([getTopicGrid(), getLang()]);
  const t = HOME_COPY[lang].companies;
  // Group the companies by sector: { "Technology": [Apple, ...], ... }
  const bySector = [...Map.groupBy(grid.companies, (c: Company) => sectorName(lang, c.sector))].sort((a, b) =>
    a[0].localeCompare(b[0], lang),
  );

  return (
    <main className="mx-auto flex w-full max-w-[1180px] flex-col gap-10 px-4 pt-14 pb-20 sm:px-6">
      <header className="flex flex-col gap-4">
        <h1 className="font-condensed text-[clamp(48px,8vw,96px)] leading-[0.9] tracking-[-0.02em]">{t.h1}</h1>
        <p className="max-w-[62ch] text-lg text-ink-soft">{t.intro(grid.companies.length)}</p>
      </header>
      <CompareStrip companies={grid.companies} lang={lang} />
      <div className="grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
        {bySector.map(([sector, list]) => (
          <section key={sector} aria-label={sector}>
            <h2 className="mb-2 border-b border-line pb-2 text-sm font-medium text-ink-soft">{sector}</h2>
            <ul>
              {list.map((c) => (
                <li key={c.ticker}>
                  <Link
                    href={localePath(lang, `/company/${c.ticker}`)}
                    className="group flex min-h-10 items-center justify-between gap-4 rounded-md py-1.5 hover:text-ink"
                  >
                    <span className="flex items-center gap-2.5">
                      <CompanyLogo ticker={c.ticker} className="size-5" />
                      {c.name}
                    </span>
                    <span className="text-xs font-semibold tracking-wide text-ink-soft group-hover:text-ink">{c.ticker}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </main>
  );
}

/** A way into /compare: three suggested pairs + "pick your own". */
function CompareStrip({ companies, lang }: { companies: Company[]; lang: Locale }) {
  const s = dict(lang).summary;
  const name = new Map(companies.map((c) => [c.ticker, c.name]));
  const pairs = SUGGESTED.filter(([a, b]) => name.has(a) && name.has(b)).slice(0, 3);
  if (pairs.length === 0) return null;
  return (
    <section
      aria-labelledby="compare-strip"
      className="flex flex-col gap-4 rounded-2xl border border-line bg-panel p-5 md:flex-row md:items-center md:justify-between md:gap-8"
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
