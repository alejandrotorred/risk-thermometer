// [CODE] Two homepage blocks (data: lib/fresh.ts, text: lib/fresh-copy.ts).
// JustFiled: the newest annual reports, each a link to its company page.
// CoolingDown: the themes companies wrote about less this year (the Emerging page's fading list),
// in the cold end of the heat scale.
import Link from "next/link";
import CompanyLogo from "@/components/CompanyLogo";
import type { FreshFiling } from "@/lib/fresh";
import { FRESH_COPY } from "@/lib/fresh-copy";
import { pctOf, type ThemeTrend } from "@/lib/data";
import { EMERGING_THEMES } from "@/lib/emerging-themes";
import { localePath, NUMBER_LOCALE, type Locale } from "@/lib/i18n";

export function JustFiled({ filings, lang }: { filings: FreshFiling[]; lang: Locale }) {
  const t = FRESH_COPY[lang].filed;
  if (filings.length === 0) return null;
  const date = (d: string) =>
    new Date(`${d}T12:00:00Z`).toLocaleDateString(NUMBER_LOCALE[lang], { day: "numeric", month: "short", year: "numeric" });
  const fmt = (n: number) => n.toLocaleString(NUMBER_LOCALE[lang]);
  return (
    <section aria-labelledby="just-filed" className="mb-12">
      <h3 id="just-filed" className="text-xl font-semibold tracking-tight">{t.title}</h3>
      <p className="mt-1 max-w-[62ch] text-sm text-ink-soft">{t.text}</p>
      <ul className="mt-4 divide-y divide-line border-y border-line bg-paper">
        {filings.map((f) => (
          <li key={`${f.ticker}-${f.year}`}>
            <Link
              href={localePath(lang, `/company/${f.ticker}`)}
              className="group grid gap-x-6 gap-y-1 px-4 py-3 hover:bg-panel sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center"
            >
              <span className="flex min-w-0 items-center gap-3">
                <CompanyLogo ticker={f.ticker} className="size-6 shrink-0" />
                <span className="min-w-0">
                  <span className="font-semibold group-hover:underline">{f.name}</span>
                  <span className="block text-sm text-ink-soft">{t.report(f.form, f.year, date(f.filed))}</span>
                </span>
              </span>
              <span className="pl-9 text-sm tabular-nums sm:pl-0 sm:text-right">
                {f.hasPrevious ? t.changes(f.newParas, f.changedParas, fmt) : (
                  <span className="text-ink-soft">{t.first}</span>
                )}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function CoolingDown({ themes, companies, lang }: { themes: ThemeTrend[]; companies: number; lang: Locale }) {
  const t = FRESH_COPY[lang].cooling;
  if (themes.length === 0) return null;
  const fmt = (n: number) => n.toLocaleString(NUMBER_LOCALE[lang]);
  return (
    <section aria-labelledby="cooling" className="mt-12">
      <h3 id="cooling" className="text-xl font-semibold tracking-tight">{t.title}</h3>
      <p className="mt-1 max-w-[62ch] text-sm text-ink-soft">{t.text(companies)}</p>
      <ul className="mt-4 grid gap-4 sm:grid-cols-3">
        {themes.map((x) => {
          const c = EMERGING_THEMES.find((e) => e.key === x.key)!.copy[lang];
          const stopped = x.cosBefore.filter((tk) => !x.cosAfter.includes(tk)).length;
          return (
            <li key={x.key} className="flex flex-col gap-3 border border-line border-t-4 border-t-heat-1 bg-paper p-4">
              <span>
                <span className="block font-semibold">{c.name}</span>
                <span className="block text-sm text-ink-soft">{c.plain}</span>
              </span>
              <span>
                {/* Last year's count struck through, this year's next to it: a redline edit. */}
                <span className="sr-only">{t.change(fmt(x.before), fmt(x.after))}</span>
                <span aria-hidden className="text-2xl font-semibold tabular-nums">
                  <span className="text-ink-soft line-through decoration-1">{fmt(x.before)}</span>{" "}
                  <span className="text-heat-1">{fmt(x.after)}</span>
                </span>
                <span className="block text-sm text-ink-soft">{t.mentions(pctOf(x))}</span>
              </span>
              {stopped > 0 && <span className="mt-auto text-sm">{t.dropped(stopped)}</span>}
            </li>
          );
        })}
      </ul>
      <Link href={localePath(lang, "/emerging#fading")} className="mt-4 inline-block text-sm font-medium underline underline-offset-4">
        {t.more}
      </Link>
    </section>
  );
}
