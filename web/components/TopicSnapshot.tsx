// [CODE] "Risk in 30 seconds" for ONE risk across all companies (the risk pages, /topics/<slug>).
// A summary card (AI "In short" across companies, What / Why, counts, one real quote), then
// "What each company says": every company's checked AI line on this risk, side by side.
// The AI lines come from pipeline/risk_summary.py; counts and quotes are code only.
import Link from "next/link";
import CompanyLogo from "@/components/CompanyLogo";
import RiskArt from "@/components/RiskArt";
import { Thermometer } from "@/components/RiskSnapshot";
import type { Example, TopicCompanyLine, TopicSnapshotData } from "@/lib/data";
import { localePath, type Locale } from "@/lib/i18n";
import type { Explainer } from "@/lib/topic-explainers";

const SHOWN = 8; // company cards before "Show all"

const COPY = {
  en: {
    h2: "Risk in 30 seconds",
    short: "In short",
    what: "What it is",
    why: "Why it hurts",
    mention: (n: number, total: number) => `of ${total} companies write about it`,
    added: "added new text this year",
    words: "In their own words",
    from: (who: string, year: number) => `${who}, 10-K ${year}`,
    each: "What each company says",
    eachText: "One plain sentence per company, from its own latest 10-K. Most paragraphs first.",
    paras: (n: number) => `${n} paragraph${n === 1 ? "" : "s"}`,
    newTag: (n: number) => `${n} new`,
    noLine: "No summary yet: this risk is not among the company's top ones. Open the company page for its text.",
    all: (n: number) => `Show all ${n} companies`,
    aiNote: "“In short” lines are written by AI from the companies’ own 10-K text and checked by code (no invented numbers). Counts and quotes are not AI.",
  },
  es: {
    h2: "El riesgo en 30 segundos",
    short: "En resumen",
    what: "Qué es",
    why: "Por qué duele",
    mention: (n: number, total: number) => `de ${total} empresas escriben sobre él`,
    added: "añadieron texto nuevo este año",
    words: "Con sus propias palabras",
    from: (who: string, year: number) => `${who}, 10-K ${year}`,
    each: "Qué dice cada empresa",
    eachText: "Una frase simple por empresa, sacada de su último 10-K. Primero las que más párrafos tienen.",
    paras: (n: number) => `${n} párrafo${n === 1 ? "" : "s"}`,
    newTag: (n: number) => `${n} nuevo${n === 1 ? "" : "s"}`,
    noLine: "Aún sin resumen: este riesgo no está entre los principales de la empresa. Abre su página para ver el texto.",
    all: (n: number) => `Ver las ${n} empresas`,
    aiNote: "Las líneas “En resumen” las escribe una IA a partir del propio 10-K de cada empresa y las revisa el código (sin números inventados). Los conteos y las citas no son IA.",
  },
};

function CompanyCard({ c, lang }: { c: TopicCompanyLine; lang: Locale }) {
  const t = COPY[lang];
  return (
    <li className="flex flex-col gap-2 rounded-xl border border-line bg-panel p-4">
      <div className="flex items-center justify-between gap-2">
        <Link
          href={localePath(lang, `/company/${c.ticker}`)}
          className="flex min-w-0 items-center gap-2 font-semibold hover:underline"
        >
          <CompanyLogo ticker={c.ticker} className="size-5 shrink-0" />
          <span className="truncate">{c.name}</span>
        </Link>
        <span className="flex shrink-0 items-center gap-1.5 text-xs text-ink-soft">
          {t.paras(c.paragraphs)}
          {c.added > 0 && (
            <span className="rounded-full bg-[var(--heat-4-bg)] px-1.5 py-0.5 font-semibold text-[var(--heat-4-text)]">
              {t.newTag(c.added)}
            </span>
          )}
        </span>
      </div>
      {c.line ? (
        <p className="text-[15px] leading-snug">{c.line[lang]}</p>
      ) : (
        <p className="text-sm text-ink-soft italic">{t.noLine}</p>
      )}
    </li>
  );
}

export default function TopicSnapshot({
  slug,
  name,
  step,
  heatWord,
  total,
  added,
  explainer,
  example,
  data,
  lang,
}: {
  slug: string;
  name: string;
  step: 1 | 2 | 3 | 4 | 5;
  heatWord: string;
  total: number;
  added: number; // companies that added new text on it
  explainer: Explainer | undefined;
  example: Example | undefined;
  data: TopicSnapshotData;
  lang: Locale;
}) {
  const t = COPY[lang];
  const mention = data.companies.length;
  // Companies with a line first (so the first cards say something), keeping the order.
  const ordered = [...data.companies.filter((c) => c.line), ...data.companies.filter((c) => !c.line)];
  const first = ordered.slice(0, SHOWN);
  const rest = ordered.slice(SHOWN);
  const exampleName = example && (data.companies.find((c) => c.ticker === example.ticker)?.name ?? example.ticker);

  return (
    <section className="flex flex-col gap-8" aria-labelledby="topic-snapshot-h">
      <h2 id="topic-snapshot-h" className="font-condensed text-[clamp(30px,4.5vw,44px)] leading-none tracking-[-0.02em]">
        {t.h2}
      </h2>

      <article
        className="flex flex-col gap-6 rounded-2xl border border-line bg-panel p-5 sm:p-7"
        style={{ borderLeft: `3px solid var(--heat-${step})` }}
      >
        <div className="flex items-center gap-4">
          <RiskArt slug={slug} className="size-16 shrink-0" />
          <Thermometer step={step} />
          <div className="flex flex-col gap-1">
            <p className="font-display text-2xl leading-tight font-medium">{name}</p>
            <span
              className="w-fit rounded-full px-2 py-0.5 text-xs font-semibold first-letter:uppercase"
              style={{ background: `var(--heat-${step}-bg)`, color: `var(--heat-${step}-text)` }}
            >
              {heatWord}
            </span>
          </div>
        </div>

        {data.summary && (
          <p className="font-display max-w-[52ch] text-[clamp(19px,2.2vw,23px)] leading-snug font-medium">
            <span className="mr-2 align-middle text-xs font-semibold tracking-wide text-ink-soft uppercase">{t.short}</span>
            {data.summary[lang]}
          </p>
        )}

        {explainer && (
          <dl className="grid gap-5 text-[16px] leading-relaxed md:grid-cols-2 md:gap-10">
            <div>
              <dt className="mb-1 text-xs font-semibold tracking-wide text-ink-soft uppercase">{t.what}</dt>
              <dd>{explainer.what}</dd>
            </div>
            <div>
              <dt className="mb-1 text-xs font-semibold tracking-wide text-ink-soft uppercase">{t.why}</dt>
              <dd>{explainer.why}</dd>
            </div>
          </dl>
        )}

        <div className="grid gap-5 border-t border-line pt-5 md:grid-cols-[auto_auto_1fr] md:gap-10">
          <p className="flex flex-col">
            <span className="font-condensed text-5xl leading-none tabular-nums">{mention}</span>
            <span className="text-sm text-ink-soft">{t.mention(mention, total)}</span>
          </p>
          <p className="flex flex-col">
            <span className="font-condensed text-5xl leading-none tabular-nums" style={{ color: `var(--heat-${step}-text)` }}>
              {added}
            </span>
            <span className="text-sm text-ink-soft">{t.added}</span>
          </p>
          {example && (
            <figure className="flex flex-col gap-1.5">
              <figcaption className="text-xs font-semibold tracking-wide text-ink-soft uppercase">{t.words}</figcaption>
              <blockquote className="border-l-2 pl-3 text-[15px] text-ink-soft italic" style={{ borderColor: `var(--heat-${step})` }}>
                “{example.text.length > 260 ? example.text.slice(0, 260).replace(/\s+\S*$/, "") + "…" : example.text}”
              </blockquote>
              <Link href={localePath(lang, `/company/${example.ticker}`)} className="w-fit text-xs font-semibold hover:underline">
                {t.from(exampleName ?? example.ticker, example.year)}
              </Link>
            </figure>
          )}
        </div>
      </article>

      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h3 className="font-display text-2xl font-medium">{t.each}</h3>
          <p className="text-ink-soft">{t.eachText}</p>
        </div>
        <ul className="grid gap-3 sm:grid-cols-2">
          {first.map((c) => (
            <CompanyCard key={c.ticker} c={c} lang={lang} />
          ))}
        </ul>
        {rest.length > 0 && (
          <details className="group">
            <summary className="w-fit cursor-pointer rounded-full border border-line px-3 py-1.5 text-sm hover:border-ink/50 group-open:mb-3">
              {t.all(ordered.length)}
            </summary>
            <ul className="grid gap-3 sm:grid-cols-2">
              {rest.map((c) => (
                <CompanyCard key={c.ticker} c={c} lang={lang} />
              ))}
            </ul>
          </details>
        )}
        <p className="text-xs text-ink-soft">{t.aiNote}</p>
      </div>
    </section>
  );
}
