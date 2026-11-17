"use client";
// [CODE] The thermometer bars (docs/design.md, section 9, step 2): every risk topic
// as one thermometer, hottest first. The bar's length = the share of companies that
// ADDED a new paragraph about the topic this year; its colour = the heat step for that
// share (lib/heat.ts). How many mention it at all is shown in grey under the name.
// The bars fill once, when they scroll into view (off for reduced motion).
//
// Click a bar to open its detail panel (design.md, section 6): what the risk is, why it
// matters, which companies mention it, and real 10-K paragraphs "in their own words".
// Wide screens: the panel sits on the right and follows you down the page (sticky).
// Narrow screens: it opens right under the bar you clicked.
import Link from "next/link";
import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import type { Company, Example, TopicGrid } from "@/lib/data";
import { heatOf, tileStyle, type Heat } from "@/lib/heat";
import { EXPLAINERS } from "@/lib/topic-explainers";

const FEATURED = "supply-chain"; // design.md, section 8: marked with a star, open first

// n = companies that added new text (the heat), m = companies that mention it at all.
type Row = { slug: string; name: string; n: number; m: number; share: number; heat: Heat };

export default function ThermometerBars({
  companies,
  topics,
  mentions,
  added,
  examples,
}: TopicGrid & { examples: Record<string, Example[]> }) {
  const reduce = useReducedMotion();
  const total = companies.length;
  const [open, setOpen] = useState<string | null>(FEATURED);

  // 1. map: one row per topic with its counts, share and heat.
  // 2. sort: most "added new text" first, then most mentioned, then A to Z,
  //    so the order never jumps around.
  const rows: Row[] = topics
    .map((t) => {
      const n = added[t.slug]?.length ?? 0;
      const share = total ? (n / total) * 100 : 0;
      return { ...t, n, m: mentions[t.slug]?.length ?? 0, share, heat: heatOf(share) };
    })
    .sort((a, b) => b.n - a.n || b.m - a.m || a.name.localeCompare(b.name));

  const openRow = rows.find((r) => r.slug === open);
  const panelFor = (r: Row) => (
    <TopicPanel
      row={r}
      total={total}
      companies={companies}
      mentions={mentions[r.slug] ?? []}
      added={added[r.slug] ?? []}
      examples={examples[r.slug] ?? []}
    />
  );

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_420px] lg:items-start">
      <div className="rounded-2xl border border-line bg-panel p-2 sm:p-4">
      <p className="flex justify-between gap-4 border-b border-line px-2 pt-1 pb-3 text-xs text-ink-soft">
        <span>Risk topic</span>
        <span className="text-right">Companies that added new text about it this year</span>
      </p>
      <ol className="flex flex-col gap-1 pt-2">
        {rows.map((r, i) => {
          const isOpen = r.slug === open;
          return (
            <li key={r.slug}>
              {/* aria-expanded tells screen readers whether this topic's panel is open. */}
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={`panel-${r.slug}`}
                onClick={() => setOpen(isOpen ? null : r.slug)}
                // Phone: name and numbers on one line, bar below. From 640 px: one line each.
                // From 1024 px the panel takes the right side, so the column is narrow again:
                // back to the phone layout (lg: classes), which gives the bar the full width.
                className={`grid w-full cursor-pointer grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1.5 rounded-lg px-2 py-2.5 text-left transition-colors hover:bg-off/70 sm:grid-cols-[minmax(0,280px)_1fr_130px] lg:grid-cols-[1fr_auto] ${
                  isOpen ? "bg-off" : ""
                }`}
              >
                <span className="text-[15px] font-medium">
                  <span aria-hidden className="mr-2 inline-block w-5 text-right text-xs tabular-nums text-ink-soft">
                    {i + 1}
                  </span>
                  {r.name}
                  {r.slug === FEATURED && (
                    <span className="ml-1 text-heat-3" aria-label="featured">
                      ★
                    </span>
                  )}
                  <span aria-hidden className="block pl-7 text-xs font-normal text-ink-soft">
                    mentioned by {r.m} of {total}
                  </span>
                </span>

                {/* The thermometer: a round bulb, then the tube. Both take the heat colour. */}
                {/* aria-hidden: the numbers next to it already say the same thing in words. */}
                <span aria-hidden className="col-span-2 flex items-center sm:col-span-1 sm:col-start-2 sm:row-start-1 lg:col-span-2 lg:col-start-1 lg:row-start-2">
                  <span
                    className="z-10 size-4 shrink-0 rounded-full border-2 border-panel"
                    style={{ background: r.n ? `var(--heat-${r.heat.step})` : "var(--off)" }}
                  />
                  <span className="-ml-1.5 h-2.5 flex-1 overflow-hidden rounded-r-full bg-line/70">
                    <motion.span
                      // origin-left: scaleX grows from the left edge (the bulb), not from the middle.
                      className="block h-full origin-left rounded-r-full"
                      style={{ background: `var(--heat-${r.heat.step})`, width: `${r.share}%` }}
                      // Grow from the bulb to the full length, a little later for each row.
                      initial={reduce ? false : { scaleX: 0 }}
                      whileInView={{ scaleX: 1 }}
                      viewport={{ once: true, margin: "-40px" }}
                      transition={{ duration: 0.9, delay: Math.min(i, 12) * 0.05, ease: [0.2, 0.7, 0.2, 1] }}
                    />
                  </span>
                </span>

                {/* Colour is never alone (design.md, section 3): the count and the heat word. */}
                <span className="col-start-2 row-start-1 flex items-baseline justify-end gap-2 self-start text-sm sm:col-start-3 sm:self-center lg:col-start-2 lg:self-start">
                  <span className="tabular-nums text-ink">
                    {r.n}
                    <span className="text-ink-soft">/{total}</span>
                  </span>
                  <span className="w-16 text-right" style={{ color: r.n ? `var(--heat-${r.heat.step})` : undefined }}>
                    {r.heat.word}
                  </span>
                </span>
                <span className="sr-only">
                  {r.n} of {total} companies added new text about {r.name} this year: {r.heat.word}.{" "}
                  {r.m} mention it.
                </span>
              </button>

              {/* Narrow screens only: the panel opens right under its bar. */}
              {isOpen && (
                <div id={`panel-${r.slug}`} className="px-1 pt-2 pb-4 lg:hidden">
                  {panelFor(r)}
                </div>
              )}
            </li>
          );
        })}
      </ol>
      </div>

      {/* Wide screens only: the panel on the right, sticky while you scroll the bars. */}
      <aside className="sticky top-6 hidden lg:block" aria-live="polite">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={open ?? "none"}
            initial={reduce ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? undefined : { opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
          >
            {openRow ? (
              panelFor(openRow)
            ) : (
              <p className="rounded-2xl border border-dashed border-line p-6 text-ink-soft">
                Click a risk to see what it means and read what companies wrote about it.
              </p>
            )}
          </motion.div>
        </AnimatePresence>
      </aside>
    </div>
  );
}

/** The detail panel for one topic. */
function TopicPanel({
  row,
  total,
  companies,
  mentions,
  added,
  examples,
}: {
  row: Row;
  total: number;
  companies: Company[];
  mentions: string[];
  added: string[];
  examples: Example[];
}) {
  const explainer = EXPLAINERS[row.slug];
  const nameOf = new Map(companies.map((c) => [c.ticker, c.name]));
  // Companies that added new text first, then the ones that only mention it (A to Z inside each).
  const who = companies
    .filter((c) => mentions.includes(c.ticker))
    .toSorted((a, b) => Number(added.includes(b.ticker)) - Number(added.includes(a.ticker)));

  return (
    <article className="flex flex-col gap-6 rounded-2xl border border-line bg-panel p-5 sm:p-6">
      <header className="flex flex-col gap-3">
        <span
          className="w-fit rounded-full border px-2.5 py-0.5 text-xs font-semibold tracking-wide uppercase"
          style={tileStyle(row.heat.step)}
        >
          {row.heat.word} · {row.n} of {total} added new text
        </span>
        <h2 className="font-display text-[28px] leading-tight font-bold tracking-tight">{row.name}</h2>
        {/* Only supply chain has its own deep page so far (design.md, section 8). */}
        {row.slug === "supply-chain" && (
          <Link href="/topics/supply-chain" className="w-fit text-sm font-semibold text-ink underline underline-offset-4 hover:no-underline">
            Open the full supply chain page<span aria-hidden> →</span>
          </Link>
        )}
      </header>

      {explainer && (
        <dl className="flex flex-col gap-4 text-[15px]">
          <div>
            <dt className="mb-1 text-xs font-semibold tracking-wide text-ink-soft uppercase">What it is</dt>
            <dd>{explainer.what}</dd>
          </div>
          <div>
            <dt className="mb-1 text-xs font-semibold tracking-wide text-ink-soft uppercase">Why it matters</dt>
            <dd>{explainer.why}</dd>
          </div>
        </dl>
      )}

      <section>
        <h3 className="mb-1 text-xs font-semibold tracking-wide text-ink-soft uppercase">Who mentions it</h3>
        <p className="mb-2.5 text-xs text-ink-soft">
          {row.m} of {total} companies. In colour: the {row.n} that added new text about it this year.
        </p>
        {who.length ? (
          <ul className="flex flex-wrap gap-1.5">
            {who.map((c) => {
              const isNew = added.includes(c.ticker);
              return (
                <li key={c.ticker}>
                  <Link
                    href={`/company/${c.ticker}`}
                    title={`${c.name}${isNew ? ": added new text this year" : ""}`}
                    className={`block rounded-md border px-2 py-1 text-xs font-semibold tracking-wide hover:brightness-125 ${
                      isNew ? "" : "border-line text-ink-soft"
                    }`}
                    style={isNew && row.n ? tileStyle(row.heat.step) : undefined}
                  >
                    {c.ticker}
                    {isNew && <span className="sr-only"> (added new text)</span>}
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="text-sm text-ink-soft">No company yet (labelling is still running).</p>
        )}
      </section>

      {examples.length > 0 && (
        <section className="flex flex-col gap-3">
          <h3 className="text-xs font-semibold tracking-wide text-ink-soft uppercase">In their own words</h3>
          {examples.map((e) => (
            <Quote key={e.ticker} example={e} name={nameOf.get(e.ticker) ?? e.ticker} />
          ))}
        </section>
      )}
    </article>
  );
}

/** One real 10-K paragraph, cut to a few lines until you click "Read all". */
function Quote({ example: e, name }: { example: Example; name: string }) {
  const [full, setFull] = useState(false);
  // Some filings start a paragraph with a list bullet (▪, •). Inside a quote it is just noise.
  const text = e.text.replace(/^[\s▪•●◦·-]+/, "");
  const long = text.length > 320;

  return (
    <figure className="flex flex-col gap-2 border-l-2 border-line pl-3">
      <blockquote className={`text-sm leading-relaxed text-ink/90 ${full || !long ? "" : "line-clamp-4"}`}>
        {text}
      </blockquote>
      {long && (
        <button
          type="button"
          onClick={() => setFull(!full)}
          className="w-fit cursor-pointer text-xs text-ink-soft underline underline-offset-4 hover:text-ink"
        >
          {full ? "Show less" : "Read all"}
        </button>
      )}
      <figcaption className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-soft">
        <Link href={`/company/${e.ticker}`} className="font-semibold text-ink hover:underline">
          {name}
        </Link>
        <span>10‑K, fiscal year {e.year}</span>
        {/* Status colours stay neutral (design.md, 8c): new = white. */}
        {e.status === "new" && (
          <span className="rounded border border-ink/40 px-1.5 py-px text-[11px] text-ink">New this year</span>
        )}
        {e.url && (
          <a href={e.url} target="_blank" rel="noreferrer" className="underline underline-offset-4 hover:text-ink">
            Source (SEC)<span aria-hidden> ↗</span>
          </a>
        )}
      </figcaption>
    </figure>
  );
}
