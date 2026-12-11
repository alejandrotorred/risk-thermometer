"use client";
// [CODE] "Guess first" (docs/research/live-and-for-everyone.md, idea 6): guess a number, then see
// the real one. A controlled study (Kim, Reinecke & Hullman, CHI 2017) found people recall data
// better after predicting it. The numbers are the homepage grid's own (companies that added new
// text about a risk). Guesses stay in this component: nothing is saved or sent.
import { useState } from "react";
import RiskArt from "@/components/RiskArt";
import { GUESS_COPY } from "@/lib/guess-copy";
import type { Locale } from "@/lib/i18n";

export type GuessCard = { slug: string; name: string; real: number; total: number; step: number };

export default function GuessCards({ cards, lang }: { cards: GuessCard[]; lang: Locale }) {
  const t = GUESS_COPY[lang];
  if (cards.length === 0) return null;
  return (
    <section aria-labelledby="guess-title" className="mb-12">
      <h3 id="guess-title" className="text-xl font-semibold tracking-tight">{t.title}</h3>
      <p className="mt-1 max-w-[62ch] text-sm text-ink-soft">{t.text}</p>
      <ul className="mt-4 grid gap-4 md:grid-cols-3">
        {cards.map((c) => (
          <li key={c.slug}>
            <Card card={c} lang={lang} />
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-ink-soft">{t.source}</p>
    </section>
  );
}

function Card({ card, lang }: { card: GuessCard; lang: Locale }) {
  const t = GUESS_COPY[lang];
  const [guess, setGuess] = useState(Math.round(card.total / 2));
  const [shown, setShown] = useState(false);
  const topic = card.name.toLowerCase();
  const pct = (n: number) => `${(n / card.total) * 100}%`;
  const id = `guess-${card.slug}`;

  return (
    <div className="flex h-full flex-col gap-3 rounded-2xl border border-line bg-panel p-4">
      <p className="flex items-start gap-2.5 font-semibold leading-snug">
        <RiskArt slug={card.slug} className="size-8 shrink-0" />
        {t.question(topic, card.total)}
      </p>
      <div className="mt-auto">
        <label htmlFor={id} className="sr-only">{t.slider(topic)}</label>
        <div className="flex items-center gap-3">
          <input
            id={id}
            type="range"
            min={0}
            max={card.total}
            value={guess}
            disabled={shown}
            onChange={(e) => setGuess(Number(e.target.value))}
            className="w-full accent-ink"
          />
          <output htmlFor={id} className="w-10 text-right font-condensed text-2xl tabular-nums">{guess}</output>
        </div>

        {shown && (
          <div className="mt-3" aria-live="polite">
            {/* One bar from 0 to all companies: the real share filled, your guess as a line. */}
            <div className="relative h-3 rounded-full bg-off">
              <div
                className="absolute inset-y-0 left-0 rounded-full"
                style={{ width: pct(card.real), background: `var(--heat-${card.step})` }}
              />
              <div aria-hidden className="absolute -inset-y-1 w-0.5 bg-ink" style={{ left: pct(guess) }} />
            </div>
            <p className="mt-1 flex justify-between text-xs text-ink-soft">
              <span>{t.yours}: <b className="text-ink tabular-nums">{guess}</b></span>
              <span>{t.real}: <b className="tabular-nums" style={{ color: `var(--heat-${card.step}-text)` }}>{card.real}</b></span>
            </p>
            <p className="mt-2 text-sm">{t.result(guess, card.real)}</p>
          </div>
        )}

        <button
          type="button"
          onClick={() => setShown(!shown)}
          className={`mt-3 min-h-10 w-full rounded-sm text-sm font-semibold ${shown ? "border border-line text-ink-soft hover:text-ink" : "bg-ink text-paper hover:opacity-90"}`}
        >
          {shown ? t.again : t.check}
        </button>
      </div>
    </div>
  );
}
