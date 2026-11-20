// Search by meaning: /search (decision 008).
// [CODE] The page is pre-built; the search itself runs in the browser (model) + /api/search (database).
import type { Metadata } from "next";
import Link from "next/link";
import SemanticSearch from "@/components/search/SemanticSearch";
import { getCompanies, getTopicNames } from "@/lib/data";
import { localePath } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import { SEARCH_COPY } from "@/lib/search-copy";

export async function generateMetadata(): Promise<Metadata> {
  const t = SEARCH_COPY[await getLang()];
  return { title: t.title, description: t.intro };
}

export default async function SearchPage() {
  const [companies, names, lang] = await Promise.all([getCompanies(), getTopicNames(), getLang()]);
  const t = SEARCH_COPY[lang];
  const topics = Object.entries(names).filter(([slug]) => slug !== "other").map(([slug, name]) => ({ slug, name }))
    .toSorted((a, b) => a.name.localeCompare(b.name));

  return (
    <main className="mx-auto flex w-full max-w-[980px] flex-col gap-10 px-4 pt-14 pb-20 sm:px-6">
      <header className="flex flex-col gap-5">
        <h1 className="font-condensed max-w-[14ch] text-[clamp(52px,10vw,120px)] leading-[0.86] tracking-[-0.03em]">{t.h1}</h1>
        <p className="max-w-[62ch] text-lg text-ink-soft">{t.intro}</p>
        <p className="max-w-[70ch] border-l-2 border-heat-2 pl-3 text-sm text-ink-soft">{t.privacy}</p>
      </header>
      <SemanticSearch lang={lang} companies={companies.toSorted((a, b) => a.ticker.localeCompare(b.ticker))} topics={topics} />
      <section aria-labelledby="limits-title" className="flex flex-col gap-4 border-t border-line pt-10">
        <h2 id="limits-title" className="text-[28px] leading-tight tracking-tight">{t.limitsTitle}</h2>
        <ul className="flex max-w-[75ch] flex-col gap-2 text-sm text-ink-soft">
          {t.limits.map((l) => (
            <li key={l} className="flex gap-3"><span aria-hidden className="mt-2 size-1.5 shrink-0 rounded-full bg-ink-soft" /><span>{l}</span></li>
          ))}
        </ul>
        <Link href={localePath(lang, "/methodology")} className="w-fit text-sm underline underline-offset-4 hover:text-heat-4">{t.methodLink}</Link>
      </section>
    </main>
  );
}
