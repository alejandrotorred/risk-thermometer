// The country risk map: /countries (decision 009).
// [CODE] Which countries the latest 10-Ks name in their risk sections. Word matching, no AI.
import type { Metadata } from "next";
import Link from "next/link";
import CountryMap from "@/components/CountryMap";
import { byTopic, countryByKey, risers } from "@/lib/countries";
import { COUNTRIES_COPY } from "@/lib/countries-copy";
import { getCountryData, getTopicNames } from "@/lib/data";
import { localePath } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";

export async function generateMetadata(): Promise<Metadata> {
  const t = COUNTRIES_COPY[await getLang()];
  return { title: t.title, description: t.intro };
}

export default async function CountriesPage() {
  const [{ quotes, ...data }, topicNames, lang] = await Promise.all([getCountryData(), getTopicNames(), getLang()]);
  const t = COUNTRIES_COPY[lang];
  const name = (key: string) => countryByKey.get(key)?.name[lang] ?? key;
  const [first, second] = data.stats;
  const up = risers(data);
  const list = new Intl.ListFormat(lang, { style: "long", type: "conjunction" });
  const supply = byTopic(data, "supply-chain");

  return (
    <main className="mx-auto flex w-full max-w-[1180px] flex-col gap-12 px-4 pt-14 pb-20 sm:px-6">
      <header className="flex flex-col gap-5">
        <h1 className="font-condensed max-w-[14ch] text-[clamp(52px,10vw,120px)] leading-[0.86] tracking-[-0.03em]">{t.h1}</h1>
        <p className="max-w-[62ch] text-lg text-ink-soft">{t.intro}</p>
        {first && second && (
          <p className="font-display max-w-[40ch] text-[clamp(20px,2.4vw,26px)] leading-[1.25] font-bold tracking-tight">
            {t.takeaway(name(first.key), first.companies.length, data.total, name(second.key), second.companies.length)}
          </p>
        )}
        {up.length > 0 && (
          <p className="max-w-[70ch] border-l-2 border-heat-4 pl-3 text-sm text-ink-soft">
            {t.risers(list.format(up.map((s) => `${name(s.key)} (${s.before} → ${s.after})`)))}
          </p>
        )}
      </header>

      <CountryMap lang={lang} data={data} quotes={quotes} topicNames={topicNames} />

      {supply.length > 0 && (
        <section aria-labelledby="supply-title" className="flex flex-col gap-4 border-t border-line pt-10">
          <h2 id="supply-title" className="text-[28px] leading-tight tracking-tight">{t.supply}</h2>
          <p className="max-w-[70ch] text-ink-soft">{t.supplyLead}</p>
          <ol className="flex max-w-[720px] flex-col gap-2">
            {supply.map((x) => (
              <li key={x.key} className="grid grid-cols-[8rem_1fr] items-center gap-x-3 gap-y-0.5 text-sm sm:grid-cols-[10rem_1fr_12rem]">
                <span className="truncate font-semibold">{name(x.key)}</span>
                <span className="relative block h-2.5 rounded-full bg-off">
                  <span className="absolute inset-y-0 left-0 rounded-full bg-heat-4" style={{ width: `${(x.paragraphs / supply[0].paragraphs) * 100}%` }} />
                </span>
                <span className="col-start-2 text-xs text-ink-soft sm:col-start-auto sm:text-right">{t.supplyRow(x.paragraphs, x.companies)}</span>
              </li>
            ))}
          </ol>
          <Link href={localePath(lang, "/topics/supply-chain")} className="w-fit text-sm underline underline-offset-4 hover:text-heat-4">{t.supplyMore}</Link>
        </section>
      )}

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
