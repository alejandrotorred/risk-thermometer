// The Compare page: /compare. Pick two companies, or start from a suggested pair.
import CompanyLogo from "@/components/CompanyLogo";
import type { Metadata } from "next";
import Link from "next/link";
import ComparePicker from "@/components/ComparePicker";
import { pairSlug, SUGGESTED } from "@/lib/compare";
import { getCompanies } from "@/lib/data";
import { dict, localePath, sectorName } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";

export async function generateMetadata(): Promise<Metadata> {
  return { title: dict(await getLang()).meta.compare };
}

export default async function ComparePage() {
  const [companies, lang] = await Promise.all([getCompanies(), getLang()]);
  const t = dict(lang).compare;
  const byTicker = new Map(companies.map((c) => [c.ticker, c]));
  const pairs = SUGGESTED.filter(([a, b]) => byTicker.has(a) && byTicker.has(b));

  return (
    <main className="mx-auto flex w-full max-w-[980px] flex-col gap-12 px-4 pt-14 pb-20 sm:px-6">
      <header className="flex flex-col gap-5">
        <h1 className="font-condensed max-w-[12ch] text-[clamp(56px,10vw,120px)] leading-[0.86] tracking-[-0.03em]">
          {t.h1}
        </h1>
        <p className="max-w-[62ch] text-lg text-ink-soft">{t.intro}</p>
      </header>

      <ComparePicker lang={lang} companies={companies} />

      <section aria-labelledby="suggested" className="flex flex-col gap-5">
        <div className="flex flex-col gap-2">
          <h2 id="suggested" className="text-[clamp(28px,4vw,40px)] leading-none">{t.suggestedTitle}</h2>
          <p className="text-ink-soft">{t.suggestedText}</p>
        </div>
        <ul className="grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2 md:grid-cols-3">
          {pairs.map(([a, b]) => {
            const ca = byTicker.get(a)!;
            const cb = byTicker.get(b)!;
            return (
              <li key={`${a}-${b}`}>
                <Link
                  href={localePath(lang, `/compare/${pairSlug(a, b)}`)}
                  className="flex h-full flex-col gap-1 rounded-2xl border border-line bg-panel p-4 transition hover:border-ink/50"
                >
                  <span className="flex flex-wrap items-center gap-x-2 text-lg font-semibold">
                    <CompanyLogo ticker={a} className="size-5" />
                    {ca.name} <span className="font-normal text-ink-soft">vs</span>
                    <CompanyLogo ticker={b} className="size-5" />
                    {cb.name}
                  </span>
                  <span className="text-sm text-ink-soft">{sectorName(lang, ca.sector)}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
    </main>
  );
}
