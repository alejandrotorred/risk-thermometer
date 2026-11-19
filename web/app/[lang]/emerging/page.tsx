// The Emerging risks page: /emerging (MASTER_PLAN, growth release 2).
// Risks that were almost absent last year and are spreading now, plus the companies that
// started writing about them. [CODE] Word counts from lib/emerging-themes.ts, no AI.
// Server Component: no JavaScript in the browser.
import type { Metadata } from "next";
import Link from "next/link";
import { Quote } from "@/components/ThemeQuotes";
import { getCompanies, getEmerging, type ThemeTrend } from "@/lib/data";
import { EMERGING_THEMES } from "@/lib/emerging-themes";
import { dict, localePath, type Locale } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";

export async function generateMetadata(): Promise<Metadata> {
  return { title: dict(await getLang()).meta.emerging };
}

/** Change in mentions, in %. A theme that starts from 0 counts as a big rise. */
const pctOf = (t: ThemeTrend) => (t.before ? Math.round((t.after / t.before - 1) * 100) : t.after ? 999 : 0);
const gained = (t: ThemeTrend) => t.cosAfter.length - t.cosBefore.length;

/**
 * Some 10-K paragraphs are 400 words long. Keep the sentence with the first match, plus the
 * next one while it stays short, and mark the cuts with "…".
 * Sentence end = . ! or ? followed by a space and a capital letter.
 */
function excerpt(text: string, pattern: RegExp, max = 480): string {
  if (text.length <= max) return text;
  const sentences = text.split(/(?<=[.!?])\s+(?=[A-Z“"])/);
  const re = new RegExp(pattern.source, "i");
  const i = Math.max(0, sentences.findIndex((s) => re.test(s)));
  let out = sentences[i];
  let j = i + 1;
  while (j < sentences.length && out.length + sentences[j].length < max) out += " " + sentences[j++];
  return `${i > 0 ? "… " : ""}${out}${j < sentences.length ? " …" : ""}`;
}

export default async function EmergingPage() {
  const [{ themes, companies: total }, companies, lang] = await Promise.all([getEmerging(), getCompanies(), getLang()]);
  const d = dict(lang);
  const t = d.emerging;
  const nameOf = new Map(companies.map((c) => [c.ticker, c.name]));
  const copyOf = (key: string) => EMERGING_THEMES.find((x) => x.key === key)!;

  // Rising / fading is decided by the live numbers (10% = more than noise), never by hand.
  const rising = themes
    .filter((x) => pctOf(x) >= 10 && gained(x) >= 0)
    .toSorted((a, b) => b.newCos.length - a.newCos.length || gained(b) - gained(a) || pctOf(b) - pctOf(a));
  const fading = themes.filter((x) => pctOf(x) <= -10).toSorted((a, b) => pctOf(a) - pctOf(b));
  const top = rising[0];

  return (
    <main className="mx-auto flex w-full max-w-[1180px] flex-col gap-12 px-4 pt-14 pb-20 sm:px-6">
      <header className="flex flex-col gap-5">
        <h1 className="font-condensed max-w-[14ch] text-[clamp(56px,10vw,132px)] leading-[0.86] tracking-[-0.03em]">
          {t.h1}
        </h1>
        {/* The takeaway (design.md, section 6), built from the numbers, never typed by hand. */}
        {top && (
          <p className="font-display max-w-[30ch] text-[clamp(22px,3vw,32px)] leading-[1.15] font-bold tracking-tight">
            {t.takeaway(copyOf(top.key).copy[lang].name, top.cosBefore.length, top.cosAfter.length, total)}
          </p>
        )}
        <p className="max-w-[62ch] text-lg text-ink-soft">{t.intro(total)}</p>
      </header>

      <section aria-labelledby="rising" className="flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <h2 id="rising" className="text-[clamp(32px,5vw,48px)] leading-none">
            <span aria-hidden className="mr-2 text-[0.6em] text-ink-soft">▲</span>
            {t.risingTitle}
          </h2>
          <p className="max-w-[62ch] text-ink-soft">{t.risingText}</p>
        </div>
        <ol className="flex flex-col">
          {rising.map((x) => (
            <RisingTheme key={x.key} theme={x} total={total} nameOf={nameOf} lang={lang} />
          ))}
        </ol>
      </section>

      {fading.length > 0 && (
        <section aria-labelledby="fading" className="flex flex-col gap-6">
          <div className="flex flex-col gap-2">
            <h2 id="fading" className="text-[clamp(32px,5vw,48px)] leading-none">
              <span aria-hidden className="mr-2 text-[0.6em] text-ink-soft">▼</span>
              {t.fadingTitle}
            </h2>
            <p className="max-w-[62ch] text-ink-soft">{t.fadingText}</p>
          </div>
          <ul className="grid grid-cols-[minmax(0,1fr)] gap-x-10 sm:grid-cols-2">
            {fading.map((x) => {
              const c = copyOf(x.key).copy[lang];
              return (
                <li key={x.key} className="flex items-start justify-between gap-6 border-t border-line py-4">
                  <div className="min-w-0">
                    <div className="font-semibold">{c.name}</div>
                    <div className="text-sm text-ink-soft">{c.plain}</div>
                  </div>
                  <div className="shrink-0 text-right">
                    <div className="font-display text-2xl leading-none font-bold tabular-nums">
                      <span aria-hidden className="mr-1.5 text-base text-ink-soft">▼</span>
                      −{Math.abs(pctOf(x))}%
                    </div>
                    <div className="mt-1 text-xs text-ink-soft tabular-nums">
                      {x.before} → {x.after} {t.mentions}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <p className="max-w-[70ch] border-l-2 border-line pl-3 text-sm text-ink-soft">{t.method(total)}</p>
    </main>
  );
}

function RisingTheme({
  theme: x,
  total,
  nameOf,
  lang,
}: {
  theme: ThemeTrend;
  total: number;
  nameOf: Map<string, string>;
  lang: Locale;
}) {
  const d = dict(lang);
  const t = d.emerging;
  const def = EMERGING_THEMES.find((e) => e.key === x.key)!;
  const c = def.copy[lang];
  const at = (n: number) => `${(n / total) * 100}%`;

  return (
    <li className="grid grid-cols-[minmax(0,1fr)] gap-x-10 gap-y-5 border-t border-line py-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <div className="flex flex-col gap-4">
        <div>
          <h3 className="text-2xl font-semibold">{c.name}</h3>
          <p className="mt-1 text-ink-soft">{c.plain}</p>
        </div>

        {/* Companies, last year vs this year, out of all companies. Shape and words, not colour. */}
        <div className="flex flex-col gap-2" title={t.sentence(c.name, x.cosBefore.length, x.cosAfter.length, x.before, x.after)}>
          <div className="font-display flex items-baseline gap-2 text-4xl leading-none font-bold tabular-nums">
            <span className="text-ink-soft">{x.cosBefore.length}</span>
            <span aria-hidden className="text-xl text-ink-soft">→</span>
            <span>{x.cosAfter.length}</span>
            <span className="text-base font-normal text-ink-soft">
              {t.companies} / {total}
            </span>
          </div>
          <div className="relative h-2 rounded-full bg-line" aria-hidden>
            <div className="absolute inset-y-0 left-0 rounded-full bg-ink" style={{ width: at(x.cosAfter.length) }} />
            <div
              className="absolute inset-y-0 left-0 rounded-full border-2 border-ink-soft bg-paper"
              style={{ width: at(x.cosBefore.length), display: x.cosBefore.length ? undefined : "none" }}
            />
          </div>
          <div className="text-sm text-ink-soft tabular-nums">
            {x.before} → {x.after} {t.mentions}
          </div>
          <span className="sr-only">{t.sentence(c.name, x.cosBefore.length, x.cosAfter.length, x.before, x.after)}</span>
        </div>

        {c.why && (
          <p className="text-[15px] leading-relaxed">
            <span className="mr-1.5 text-xs font-semibold tracking-wide text-ink-soft uppercase">{t.why}</span>
            {c.why}
          </p>
        )}

        <div className="flex flex-col gap-2">
          <p className="text-sm text-ink-soft">{x.newCos.length ? t.started(x.newCos.length) : t.noneStarted}</p>
          {x.newCos.length > 0 && (
            <ul className="flex flex-wrap gap-1.5">
              {x.newCos.map((tk) => (
                <li key={tk}>
                  <Link
                    href={localePath(lang, `/company/${tk}`)}
                    title={nameOf.get(tk) ?? tk}
                    className="flex min-h-11 min-w-16 items-center justify-center rounded-md border border-ink/40 px-2.5 text-sm font-semibold tracking-wide transition hover:bg-ink/10"
                  >
                    {tk}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {x.quote && (
        <div className="flex flex-col gap-2">
          <h4 className="text-xs font-semibold tracking-wide text-ink-soft uppercase">{t.ownWords}</h4>
          <Quote quote={{ ...x.quote, text: excerpt(x.quote.text, def.pattern) }} pattern={def.pattern} name={nameOf.get(x.quote.ticker) ?? x.quote.ticker} lang={lang} d={d} />
        </div>
      )}
    </li>
  );
}
