// [CODE] The risk fingerprint (lib/fingerprint.ts): a small flower, one petal per risk topic,
// each always at the same angle. Longer petal = more new or rewritten text this year;
// colour = how many companies added text on that risk (the site's heat scale).
import { longest, maxFresh, type Petal, petalLength } from "@/lib/fingerprint";
import type { Locale } from "@/lib/i18n";

const COPY = {
  en: {
    h2: "Risk fingerprint",
    intro: (name: string) =>
      `Each petal is one risk, always in the same place, so you can hold ${name}’s shape next to any other company’s.`,
    howLong: "Longer petal: more new or rewritten text this year.",
    howColour: "Darker colour: more companies wrote new text on that risk.",
    compareNote: "Both flowers use the same scale, so petal lengths compare across the two cards.",
    dot: "Dot: mentioned, but nothing new.",
    longest: (names: string[]) => (names.length ? `Longest petals: ${names.join(", ")}.` : "No new or rewritten text this year: every petal is a dot."),
    petal: (name: string, fresh: number, total: number) =>
      total === 0
        ? `${name}: not mentioned`
        : `${name}: ${fresh} new or rewritten of ${total} paragraph${total === 1 ? "" : "s"}`,
    aria: (name: string) => `Risk fingerprint of ${name}`,
    note: "A picture of what the company writes, not a buy or sell signal.",
  },
  es: {
    h2: "Huella de riesgos",
    intro: (name: string) =>
      `Cada pétalo es un riesgo, siempre en el mismo lugar, para que puedas comparar la forma de ${name} con la de cualquier otra empresa.`,
    howLong: "Pétalo más largo: más texto nuevo o reescrito este año.",
    howColour: "Color más oscuro: más empresas escribieron texto nuevo sobre ese riesgo.",
    compareNote: "Las dos flores usan la misma escala, así que los pétalos se pueden comparar entre las dos tarjetas.",
    dot: "Punto: aparece en el informe, pero sin nada nuevo.",
    longest: (names: string[]) =>
      names.length ? `Pétalos más largos: ${names.join(", ")}.` : "Sin texto nuevo ni reescrito este año: cada pétalo es un punto.",
    petal: (name: string, fresh: number, total: number) =>
      total === 0
        ? `${name}: no lo menciona`
        : `${name}: ${fresh} ${fresh === 1 ? "nuevo o reescrito" : "nuevos o reescritos"} de ${total} párrafo${total === 1 ? "" : "s"}`,
    aria: (name: string) => `Huella de riesgos de ${name}`,
    note: "Una imagen de lo que escribe la empresa, no una señal de compra o venta.",
  },
} as const;

export const fingerprintCopy = (lang: Locale) => COPY[lang];

const R = 92; // longest petal, in a -100..100 box
const HUB = 10; // petals start a little out from the centre

/** One petal pointing up, from the hub to `len`, then rotated into place by the caller. */
function petalPath(len: number, width: number) {
  const tip = -(HUB + len);
  const w = width;
  return `M0,${-HUB} C${w},${-HUB - len * 0.3} ${w * 0.8},${tip + len * 0.25} 0,${tip} C${-w * 0.8},${tip + len * 0.25} ${-w},${-HUB - len * 0.3} 0,${-HUB}Z`;
}

/** The flower alone. `max` lets two flowers share one scale (compare page). */
export function FingerprintFlower({ petals, max, name, lang, className }: {
  petals: Petal[]; max?: number; name: string; lang: Locale; className?: string;
}) {
  const t = COPY[lang];
  const scale = max ?? maxFresh(petals);
  const step = 360 / Math.max(1, petals.length);
  const width = Math.min(16, (Math.PI * 2 * 40) / Math.max(1, petals.length) / 1.6);
  return (
    <svg viewBox="-100 -100 200 200" role="img" aria-label={t.aria(name)} className={className}>
      <circle r={HUB + R} fill="none" stroke="var(--line)" strokeDasharray="2 4" />
      {petals.map((p, i) => {
        const len = petalLength(p.fresh, scale) * (R - HUB);
        const angle = i * step;
        return (
          <g key={p.slug} transform={`rotate(${angle})`}>
            <title>{t.petal(p.name, p.fresh, p.total)}</title>
            {len > 0 ? (
              <path d={petalPath(len, width)} fill={`var(--heat-${p.step})`} stroke="var(--paper, #fff)" strokeWidth="1" />
            ) : (
              /* Mentioned with nothing new = a dot; not mentioned = a faint tick, so the slot still shows. */
              p.total > 0
                ? <circle cy={-HUB - 6} r="3" fill="var(--ink-3)" />
                : <line y1={-HUB - 3} y2={-HUB - 7} stroke="var(--line)" strokeWidth="1.5" />
            )}
          </g>
        );
      })}
      <circle r="4" fill="var(--ink-3)" />
    </svg>
  );
}

/** The company page block: flower + how to read it. */
export default function Fingerprint({ petals, name, lang }: { petals: Petal[]; name: string; lang: Locale }) {
  const t = COPY[lang];
  const top = longest(petals).map((p) => p.name);
  return (
    <section aria-labelledby="fingerprint" className="flex flex-col gap-5 sm:flex-row sm:items-center sm:gap-8">
      <FingerprintFlower petals={petals} name={name} lang={lang} className="size-56 shrink-0 self-center sm:size-60" />
      <div className="flex max-w-[52ch] flex-col gap-3">
        <h2 id="fingerprint" className="text-[clamp(28px,4vw,40px)] leading-none">{t.h2}</h2>
        <p className="text-ink-soft">{t.intro(name)}</p>
        <p className="text-lg leading-snug">{t.longest(top)}</p>
        <ul className="flex flex-col gap-1 text-sm text-ink-soft">
          <li>{t.howLong}</li>
          <li>{t.howColour}</li>
          <li>{t.dot}</li>
        </ul>
        <p className="text-xs text-ink-soft">{t.note}</p>
      </div>
    </section>
  );
}
