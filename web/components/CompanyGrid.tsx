"use client";
// [CODE] The 30-company grid (docs/design.md, section 5.1): one square per company.
// Pick a topic and the companies that mention it light up in that topic's heat colour.
//
// "use client" = this component also runs in the visitor's browser, because it
// reacts to clicks. The page passes it plain data that was fetched on the server.
import Link from "next/link";
import { useState } from "react";
import type { TopicGrid } from "@/lib/data";
import { heatOf, LEGEND, needsDarkText } from "@/lib/heat";

const FEATURED = "supply-chain"; // design.md, section 8: selected first, with a star
const FIRST_SHOWN = 7; // featured + the 6 most mentioned; the rest wait behind "More topics"

// "Artificial intelligence" stays capitalised inside a sentence; other names go lowercase.
const inSentence = (name: string) => (name.startsWith("Artificial") ? name : name.toLowerCase());

export default function CompanyGrid({ companies, topics, mentions }: TopicGrid) {
  // useState = a value React remembers; changing it redraws the component.
  const [selected, setSelected] = useState(FEATURED);
  const [showAll, setShowAll] = useState(false);

  const count = (slug: string) => mentions[slug]?.length ?? 0;
  // Featured topic first, then the most mentioned topics.
  const ordered = [...topics].sort(
    (a, b) => Number(b.slug === FEATURED) - Number(a.slug === FEATURED) || count(b.slug) - count(a.slug),
  );

  // The selected topic always stays visible, even after "Fewer topics".
  const shown = showAll
    ? ordered
    : ordered.filter((t, i) => i < FIRST_SHOWN || t.slug === selected);
  const hiddenCount = ordered.length - shown.length;

  const topic = topics.find((t) => t.slug === selected)!;
  const lit = new Set(mentions[selected] ?? []);
  const n = lit.size;
  const heat = heatOf((n / companies.length) * 100);

  return (
    <section className="flex flex-col gap-5">
      {/* The topic buttons. aria-pressed tells screen readers which one is on. */}
      <div role="group" aria-label="Pick a risk topic" className="flex flex-wrap gap-2">
        {shown.map((t) => (
          <button
            key={t.slug}
            type="button"
            aria-pressed={t.slug === selected}
            onClick={() => setSelected(t.slug)}
            className="rounded-full border-[1.5px] border-line bg-transparent px-3.5 py-1.5 text-[15px] font-medium text-ink-soft hover:border-ink-soft hover:text-ink aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-paper"
          >
            {t.name}
            {t.slug === FEATURED && (
              <span className="ml-1 text-heat-3" aria-label="featured">
                ★
              </span>
            )}
          </button>
        ))}
        {/* aria-expanded tells screen readers whether the extra topics are open. */}
        <button
          type="button"
          aria-expanded={showAll}
          onClick={() => setShowAll(!showAll)}
          className="rounded-full px-3.5 py-1.5 text-[15px] font-medium text-ink-soft underline underline-offset-4 hover:text-ink"
        >
          {showAll ? "Fewer topics" : `More topics (${hiddenCount})`}
        </button>
      </div>

      {/* The answer as a sentence. aria-live: screen readers read it again when it changes. */}
      <p
        aria-live="polite"
        className="min-h-[2.3em] max-w-[30ch] font-display text-[clamp(22px,3.4vw,32px)] leading-[1.15] font-bold tracking-tight"
      >
        <span className="tabular-nums">
          {n} of {companies.length}
        </span>{" "}
        companies mention {inSentence(topic.name)}. That is {heat.word}.
      </p>

      {/* The squares: 6 per row on a phone, 10 from 640 px. */}
      <ul className="grid grid-cols-6 gap-1.5 sm:grid-cols-10">
        {companies.map((c, i) => {
          const on = lit.has(c.ticker);
          return (
            <li key={c.ticker}>
              <Link
                href={`/company/${c.ticker}`}
                title={`${c.name} (${c.sector})`}
                aria-label={`${c.name}: ${on ? "mentions" : "does not mention"} ${inSentence(topic.name)}`}
                // A small delay per square, so they light up in a wave (row by row).
                style={{
                  background: on ? `var(--heat-${heat.step})` : undefined,
                  transitionDelay: `${(i % 10) * 0.03 + Math.floor(i / 10) * 0.05}s`,
                }}
                className={`flex aspect-square items-end rounded-lg p-1.5 text-xs font-semibold transition-colors duration-300 hover:ring-2 hover:ring-ink motion-reduce:transition-none ${
                  on ? (needsDarkText(heat.step) ? "text-paper" : "text-ink") : "bg-off text-ink-soft"
                }`}
              >
                {c.ticker}
              </Link>
            </li>
          );
        })}
      </ul>

      {/* Colour is never alone (design.md, section 3): the legend names every step. */}
      <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-[13px] text-ink-soft">
        {LEGEND.map((l) => (
          <li key={l.step} className="inline-flex items-center gap-1.5">
            <span className="size-3 rounded-[3px]" style={{ background: `var(--heat-${l.step})` }} />
            {l.label}
          </li>
        ))}
      </ul>
    </section>
  );
}
