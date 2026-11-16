"use client";
// [CODE] The thermal grid (docs/design.md, sections 5.1 and 8c): one square per company.
// Pick a topic and the companies that mention it light up in that topic's heat colour.
// The heat = how many companies ADDED new text about the topic this year (lib/heat.ts,
// topicHeat); a white dot marks those companies (white = "new", design.md 8c).
// "All risks" shows, per company, how many of the risk topics it added new text about.
// When the choice changes, a scan line sweeps across and repaints each column as it passes.
//
// "use client" = this component also runs in the visitor's browser, because it
// reacts to clicks. The page passes it plain data that was fetched on the server.
import Link from "next/link";
import { useLayoutEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import type { TopicGrid } from "@/lib/data";
import { heatOf, LEGEND, tileStyle, topicHeat } from "@/lib/heat";

const ALL = "all"; // the overview: not a topic slug
const FEATURED = "supply-chain"; // design.md, section 8: selected first, with a star
const FIRST_SHOWN = 8; // "All risks" + featured + the 6 most mentioned; the rest wait behind "More topics"
const SCAN_SECONDS = 1.1;

// "Artificial intelligence" stays capitalised inside a sentence; other names go lowercase.
const inSentence = (name: string) => (name.startsWith("Artificial") ? name : name.toLowerCase());

export default function CompanyGrid({ companies, topics, mentions, added }: TopicGrid) {
  // useState = a value React remembers; changing it redraws the component.
  const [selected, setSelected] = useState(FEATURED);
  const [showAll, setShowAll] = useState(false);
  const [scan, setScan] = useState(0); // goes up by one per pick: restarts the scan line
  const reduce = useReducedMotion();

  // How many columns the grid has right now (6 on a phone, 10 from 640 px), to time the scan.
  const gridRef = useRef<HTMLUListElement>(null);
  const [cols, setCols] = useState(10);
  const [width, setWidth] = useState(1200);
  useLayoutEffect(() => {
    const el = gridRef.current;
    if (!el) return;
    const measure = () => {
      setCols(getComputedStyle(el).gridTemplateColumns.split(" ").length);
      setWidth(el.offsetWidth);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Hottest first: most "added new text", then most mentioned.
  const count = (slug: string) => (added[slug]?.length ?? 0) * 100 + (mentions[slug]?.length ?? 0);
  // "All risks", then the featured topic, then the hottest topics.
  const ordered = [
    { slug: ALL, name: "All risks" },
    ...[...topics].sort(
      (a, b) => Number(b.slug === FEATURED) - Number(a.slug === FEATURED) || count(b.slug) - count(a.slug),
    ),
  ];
  // The selected topic always stays visible, even after "Fewer topics".
  const shown = showAll ? ordered : ordered.filter((t, i) => i < FIRST_SHOWN || t.slug === selected);
  const hiddenCount = ordered.length - shown.length;

  // Per company: how many topics it mentions (to find companies not read yet), and how
  // many it added new text about (the colour in "All risks").
  const perCompany = new Map(companies.map((c) => [c.ticker, 0]));
  for (const list of Object.values(mentions)) {
    for (const t of list) perCompany.set(t, (perCompany.get(t) ?? 0) + 1);
  }
  const newPerCompany = new Map(companies.map((c) => [c.ticker, 0]));
  for (const list of Object.values(added)) {
    for (const t of list) newPerCompany.set(t, (newPerCompany.get(t) ?? 0) + 1);
  }

  const isAll = selected === ALL;
  const topic = topics.find((t) => t.slug === selected);
  const lit = new Set(isAll ? [] : (mentions[selected] ?? []));
  const fresh = new Set(isAll ? [] : (added[selected] ?? [])); // added new text this year
  const heat = topicHeat(added, selected, companies.length);

  // Heat step for one square: 0 = dark (not mentioned / nothing read yet).
  const stepOf = (ticker: string) => {
    if (isAll) {
      if ((perCompany.get(ticker) ?? 0) === 0) return 0; // not read yet
      return heatOf(((newPerCompany.get(ticker) ?? 0) / topics.length) * 100).step;
    }
    return lit.has(ticker) ? heat.step : 0;
  };
  const labelOf = (ticker: string) =>
    isAll ? `${newPerCompany.get(ticker) ?? 0}/${topics.length}` : "";

  // The sentence under the grid.
  const readTickers = companies.filter((c) => (perCompany.get(c.ticker) ?? 0) > 0).map((c) => c.ticker);
  const newTotal = readTickers.reduce((sum, t) => sum + (newPerCompany.get(t) ?? 0), 0);
  // One decimal: the averages are small (about 4), so rounding to a whole number hides a lot.
  const average = readTickers.length ? (newTotal / readTickers.length).toFixed(1) : "0";
  const notRead = companies.filter((c) => (perCompany.get(c.ticker) ?? 0) === 0);

  const pick = (slug: string) => {
    if (slug === selected) return;
    setSelected(slug);
    setScan((s) => s + 1);
  };

  return (
    <section className="flex flex-col gap-5">
      {/* The topic buttons. aria-pressed tells screen readers which one is on. */}
      {/* On a phone: one row that scrolls sideways. From 640 px: the buttons wrap onto lines. */}
      <div
        role="group"
        aria-label="Pick a risk topic"
        className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 [&>button]:shrink-0"
      >
        {shown.map((t) => (
          <button
            key={t.slug}
            type="button"
            aria-pressed={t.slug === selected}
            onClick={() => pick(t.slug)}
            className="rounded-full border border-line px-4 py-2 text-[15px] font-medium text-ink-soft transition-colors hover:border-ink-soft hover:text-ink aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-paper"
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
          className="rounded-full px-3 py-2 text-[15px] font-medium text-ink-soft underline underline-offset-4 hover:text-ink"
        >
          {showAll ? "Fewer topics" : `More topics (${hiddenCount})`}
        </button>
      </div>

      {/* The scanner: a panel holding the squares, with the scan line on top. */}
      <div className="relative overflow-hidden rounded-2xl border border-line bg-panel p-2 sm:p-3.5">
        <ul ref={gridRef} className="grid grid-cols-6 gap-1.5 sm:grid-cols-10 sm:gap-2">
          {companies.map((c, i) => {
            const step = stepOf(c.ticker);
            const label = labelOf(c.ticker);
            // Each column repaints when the scan line passes over it.
            const delay = reduce ? 0 : 0.08 + ((i % cols) / cols) * (SCAN_SECONDS - 0.15);
            return (
              <li key={c.ticker}>
                <Link
                  href={`/company/${c.ticker}`}
                  title={`${c.name} (${c.sector})`}
                  aria-label={
                    isAll
                      ? `${c.name}: added new text about ${newPerCompany.get(c.ticker) ?? 0} of ${topics.length} risk topics`
                      : `${c.name}: ${lit.has(c.ticker) ? "mentions" : "does not mention"} ${inSentence(topic!.name)}${
                          fresh.has(c.ticker) ? ", with new text this year" : ""
                        }`
                  }
                  // Tinted tile in the heat colour (10% background, 30% border, coloured text).
                  style={{ ...(step ? tileStyle(step) : {}), transitionDelay: `${delay}s` }}
                  className={`relative flex aspect-square flex-col justify-end rounded-md border p-1.5 transition-[background-color,border-color,color,translate] duration-500 hover:-translate-y-0.5 hover:brightness-125 motion-reduce:transition-none sm:rounded-[10px] sm:p-2.5 ${
                    step === 0 ? "border-transparent bg-off/60 text-ink-soft/70" : ""
                  }`}
                >
                  {/* White dot = added new text about this topic this year. */}
                  {fresh.has(c.ticker) && (
                    <span
                      aria-hidden
                      className="absolute top-1.5 right-1.5 size-1.5 rounded-full bg-ink sm:top-2.5 sm:right-2.5 sm:size-2"
                    />
                  )}
                  <span className="text-[11px] font-semibold tracking-wide sm:text-[13px]">{c.ticker}</span>
                  {label && <span className="hidden text-xs tabular-nums opacity-80 md:block">{label}</span>}
                </Link>
              </li>
            );
          })}
        </ul>

        {/* The scan line. key={scan}: a new key makes React draw a fresh line, so the sweep restarts. */}
        {!reduce && (
          <motion.div
            key={scan}
            aria-hidden
            className="pointer-events-none absolute inset-y-0 left-0 w-32 bg-linear-to-r from-transparent via-ink/5 to-ink/40"
            initial={{ x: "-130%", opacity: 1 }}
            animate={{ x: width + 40, opacity: [1, 1, 0] }}
            transition={{ duration: SCAN_SECONDS, ease: [0.45, 0, 0.2, 1], opacity: { times: [0, 0.9, 1], duration: SCAN_SECONDS } }}
          />
        )}
      </div>

      {/* The reading: the answer as a sentence, plus the scale with the current step marked. */}
      <div className="flex flex-col gap-6 pt-2 md:flex-row md:items-end md:justify-between">
        {/* aria-live: screen readers read it again when it changes. */}
        <div aria-live="polite" className="min-h-[2.3em] max-w-[40ch] md:flex-1">
          <AnimatePresence mode="wait" initial={false}>
            <motion.p
              key={selected}
              initial={reduce ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduce ? undefined : { opacity: 0, y: -6 }}
              transition={{ duration: 0.25 }}
              className="font-display text-[clamp(24px,3.4vw,38px)] leading-[1.1] font-bold tracking-tight"
            >
              {isAll ? (
                <>
                  On average, a company added new text about{" "}
                  <span className="tabular-nums">
                    {average} of {topics.length}
                  </span>{" "}
                  risk topics this year.
                  {notRead.length > 0 && (
                    <span className="text-ink-soft">
                      {" "}
                      {notRead.map((c) => c.name).join(", ")} not read yet.
                    </span>
                  )}
                </>
              ) : (
                <>
                  <span className="tabular-nums">
                    {lit.size} of {companies.length}
                  </span>{" "}
                  companies mention {inSentence(topic!.name)}.{" "}
                  <span className="tabular-nums">{fresh.size}</span> added new text about it this year.{" "}
                  <span className="text-ink-soft">That is {heat.word}.</span>
                </>
              )}
            </motion.p>
          </AnimatePresence>
        </div>

        {/* Colour is never alone (design.md, section 3): the scale names every step. */}
        <ol aria-label="Heat scale" className="grid shrink-0 grid-cols-5 gap-1 text-xs text-ink-soft sm:w-[360px]">
          {LEGEND.map((l) => {
            const on = !isAll && l.step === heat.step;
            return (
              <li key={l.step} className="flex flex-col gap-1.5">
                <span
                  className={`h-2 rounded-full ${on ? "outline-2 outline-offset-2 outline-ink" : ""}`}
                  style={{ background: `var(--heat-${l.step})` }}
                />
                <span className={on ? "text-ink" : ""}>{l.word}</span>
                <span className="tabular-nums opacity-70">{l.range}</span>
              </li>
            );
          })}
        </ol>
      </div>
      <p className="-mt-2 text-sm text-ink-soft">
        {isAll ? (
          <>
            In this view the colour is the share of the {topics.length} risk topics each company
            added new text about this year.
          </>
        ) : (
          <>
            <span aria-hidden className="mr-1.5 inline-block size-2 rounded-full bg-ink align-middle" />
            White dot: the company added new text about this risk this year. The colour comes from
            how many did.
          </>
        )}
      </p>
    </section>
  );
}
