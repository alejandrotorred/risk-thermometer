// [CODE] "Risk in 30 seconds": the company's top risks as plain-language cards, before the
// detailed explorer. Each card shows In short (AI line) / In their own words (a real quote) /
// This year (new vs last year) / Across all companies; What / Why sit behind "What does this mean?".
import type { CSSProperties } from "react";
import type { Paragraph } from "@/lib/data";
import { explainerFor } from "@/lib/topic-explainers";
import { dict, type Locale } from "@/lib/i18n";

export type SnapshotTopic = { slug: string; name: string; step: 1 | 2 | 3 | 4 | 5; share: number; here: number };

const COPY = {
  en: {
    h2: "Risk in 30 seconds",
    short: "In short",
    intro: (name: string, n: number) => `The ${n} risks ${name} writes about most, in plain words. The full detail is below.`,
    what: "What it is",
    why: "Why it hurts",
    more: "What does this mean?",
    how: "In their own words",
    now: "This year",
    all: "Across all companies",
    paras: (n: number) => `${n} paragraph${n === 1 ? "" : "s"} in the risk section`,
    nowLine: (a: number, c: number) =>
      a + c === 0 ? "Same text as last year: no new worry here." : `${a} new and ${c} rewritten paragraph${a + c === 1 ? "" : "s"} vs last year.`,
    allLine: (s: number) => `${s}% of companies added new text on this risk.`,
    trend: (a: number, c: number) => (a > 0 ? "Growing" : c > 0 ? "Updated" : "Steady"),
  },
  es: {
    h2: "El riesgo en 30 segundos",
    short: "En resumen",
    intro: (name: string, n: number) => `Los ${n} riesgos de los que ${name} más escribe, en palabras simples. El detalle completo está abajo.`,
    what: "Qué es",
    why: "Por qué duele",
    more: "¿Qué significa esto?",
    how: "Con sus propias palabras",
    now: "Este año",
    all: "En todas las empresas",
    paras: (n: number) => `${n} párrafo${n === 1 ? "" : "s"} en la sección de riesgos`,
    nowLine: (a: number, c: number) =>
      a + c === 0 ? "Mismo texto que el año pasado: nada nuevo aquí." : `${a} párrafos nuevos y ${c} reescritos frente al año pasado.`,
    allLine: (s: number) => `El ${s}% de las empresas añadió texto nuevo sobre este riesgo.`,
    trend: (a: number, c: number) => (a > 0 ? "Crece" : c > 0 ? "Actualizado" : "Estable"),
  },
};

/** The card's quote: the paragraph its "In short" line is based on (source), so quote and line
 *  match (audit 2026-11-30: 4 of 6 cards quoted another paragraph). Without one: new text first,
 *  then rewritten, then company-specific wording. */
function pickQuote(paras: Paragraph[], used: Set<number>, source: number | null, line: string | null): string | null {
  const score = (p: Paragraph) =>
    (p.status === "new" ? 4 : p.status === "changed" ? 2 : 0) + (p.wording?.label === "specific" ? 1 : 0);
  const free = paras.filter((p) => !used.has(p.position));
  const best = free.find((p) => p.position === source) ?? free.toSorted((a, b) => score(b) - score(a))[0];
  if (!best) return null;
  used.add(best.position); // one quote per card: never repeat a paragraph
  // The sentence that shares most words with the "In short" line (the first one on a tie or with
  // no line), so the quote shows the point the line makes; cut long ones at a word boundary.
  const sentences = best.text.split(/(?<=[.;])\s+(?=[A-Z])/);
  const want = keyWords(line ?? "");
  const hits = sentences.map((s) => [...keyWords(s)].filter((w) => want.has(w)).length);
  const pick = sentences[hits.indexOf(Math.max(...hits))];
  return pick.length <= 240 ? pick : pick.slice(0, 240).replace(/\s+\S*$/, "") + "…";
}

// Words too common in risk text to tell sentences apart (same list as pipeline/ai_audit.py QUOTE_STOP).
const QUOTE_STOP = new Set(
  "could would company companies their which these that this with from have been into such other they them than also more risk risks business results operations products financial adversely affect affected".split(" "),
);

/** Lower-case words of 4+ letters without a final "s", minus the common ones above. */
function keyWords(text: string): Set<string> {
  const words = text.toLowerCase().match(/[a-z]{4,}/g) ?? [];
  return new Set(words.map((w) => w.replace(/s+$/, "")).filter((w) => !QUOTE_STOP.has(w)));
}

/** A small thermometer: the fill height and colour follow the topic's heat step. Five tick marks,
 *  one per step, so the level reads without the colour (very hot = full tube). */
export function Thermometer({ step }: { step: number }) {
  const fill = 6 + step * 10; // 16..56 of the 56px tube
  const color = `var(--heat-${step})`;
  return (
    <svg viewBox="0 0 28 80" className="h-20 w-7 shrink-0" aria-hidden>
      <rect x="9" y="4" width="10" height="58" rx="5" fill="none" stroke="currentColor" strokeOpacity="0.25" strokeWidth="2" />
      {[1, 2, 3, 4, 5].map((s) => (
        <line key={s} x1="20" x2="24" y1={60 - (6 + s * 10)} y2={60 - (6 + s * 10)} stroke="currentColor" strokeOpacity="0.3" strokeWidth="1.5" />
      ))}
      <rect x="11" y={60 - fill} width="6" height={fill} rx="3" fill={color} />
      <circle cx="14" cy="68" r="9" fill={color} />
    </svg>
  );
}

export default function RiskSnapshot({
  company,
  topics,
  body,
  summaries,
  lang,
}: {
  company: string;
  topics: SnapshotTopic[];
  body: Paragraph[];
  summaries: Record<string, { en: string; es: string; source: number | null }>;
  lang: Locale;
}) {
  const t = COPY[lang];
  const top = topics.filter((x) => x.here > 0).slice(0, 4);
  if (!top.length) return null;
  const used = new Set<number>();

  return (
    <section className="flex flex-col gap-5" aria-labelledby="snapshot-h">
      <div className="flex flex-col gap-1">
        <h2 id="snapshot-h" className="font-condensed text-[clamp(30px,4.5vw,44px)] leading-none tracking-[-0.02em]">
          {t.h2}
        </h2>
        <p className="text-ink-soft">{t.intro(company, top.length)}</p>
      </div>

      <ol className="grid gap-4 sm:grid-cols-2">
        {top.map((x) => {
          const ex = explainerFor(lang, x.slug);
          const paras = body.filter((p) => p.topics.includes(x.slug));
          const a = paras.filter((p) => p.status === "new").length;
          const c = paras.filter((p) => p.status === "changed").length;
          const quote = pickQuote(paras, used, summaries[x.slug]?.source ?? null, summaries[x.slug]?.en ?? null);
          const accent = { "--accent": `var(--heat-${x.step})` } as CSSProperties;
          return (
            <li
              key={x.slug}
              style={accent}
              className="flex flex-col gap-4 rounded-2xl border border-line bg-panel p-5"
            >
              <div className="flex items-start gap-3">
                <Thermometer step={x.step} />
                <div className="flex min-w-0 flex-col gap-1">
                  <h3 className="font-display text-xl leading-tight font-medium">{x.name}</h3>
                  <p className="text-xs text-ink-soft">{t.paras(x.here)}</p>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    {/* The heat word in a solid chip: how hot this risk is across all companies. */}
                    <span className="w-fit rounded-full px-2 py-0.5 text-xs font-semibold" style={{ background: `var(--heat-${x.step})`, color: `var(--heat-${x.step}-on)` }}>
                      {dict(lang).heat.legend[x.step]}
                    </span>
                    <span
                      className="w-fit rounded-full px-2 py-0.5 text-xs font-semibold"
                      style={{ background: `var(--heat-${x.step}-bg)`, color: `var(--heat-${x.step}-text)` }}
                    >
                      {t.trend(a, c)}
                    </span>
                  </div>
                </div>
              </div>

              {summaries[x.slug] && (
                <p className="font-display text-[17px] leading-snug font-medium">
                  <span className="mr-1.5 text-xs font-semibold tracking-wide text-ink-soft uppercase">{t.short}</span>
                  {summaries[x.slug][lang]}
                </p>
              )}

              <dl className="flex flex-col gap-3 text-[15px] leading-snug">
                {quote && (
                  <div>
                    <dt className="text-xs font-semibold tracking-wide text-ink-soft uppercase">{t.how}</dt>
                    <dd className="border-l-2 border-[var(--accent)] pl-3 text-ink-soft italic">“{quote}”</dd>
                  </div>
                )}
                <div className="grid grid-cols-2 gap-3 border-t border-line pt-3 text-sm">
                  <div>
                    <dt className="text-xs font-semibold tracking-wide text-ink-soft uppercase">{t.now}</dt>
                    <dd>{t.nowLine(a, c)}</dd>
                  </div>
                  <div>
                    <dt className="text-xs font-semibold tracking-wide text-ink-soft uppercase">{t.all}</dt>
                    <dd>{t.allLine(x.share)}</dd>
                  </div>
                </div>
              </dl>

              {/* The general explainer, closed by default: <details> opens with click, Enter or Space. */}
              {ex && (
                <details className="text-[15px] leading-snug">
                  <summary className="w-fit cursor-pointer text-sm text-ink underline underline-offset-4 hover:text-ink-soft">
                    {t.more}
                  </summary>
                  <dl className="mt-3 flex flex-col gap-3">
                    <div>
                      <dt className="text-xs font-semibold tracking-wide text-ink-soft uppercase">{t.what}</dt>
                      <dd>{ex.what}</dd>
                    </div>
                    <div>
                      <dt className="text-xs font-semibold tracking-wide text-ink-soft uppercase">{t.why}</dt>
                      <dd>{ex.why}</dd>
                    </div>
                  </dl>
                </details>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
