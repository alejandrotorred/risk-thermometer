"use client";
// [CODE] The thermometer bars (docs/design.md, section 9, step 2): every risk topic
// as one thermometer, hottest first. The bar's length = the share of companies that
// mention the topic; its colour = the heat step for that share (lib/heat.ts).
// The bars fill once, when they scroll into view (off for reduced motion).
//
// "use client" only because of the fill animation; the numbers come from the server.
import { motion, useReducedMotion } from "motion/react";
import type { TopicGrid } from "@/lib/data";
import { heatOf } from "@/lib/heat";

const FEATURED = "supply-chain"; // design.md, section 8: marked with a star

export default function ThermometerBars({ companies, topics, mentions }: TopicGrid) {
  const reduce = useReducedMotion();
  const total = companies.length;

  // 1. map: one row per topic with its count, share and heat.
  // 2. sort: most mentioned first; ties A to Z so the order never jumps around.
  const rows = topics
    .map((t) => {
      const n = mentions[t.slug]?.length ?? 0;
      const share = total ? (n / total) * 100 : 0;
      return { ...t, n, share, heat: heatOf(share) };
    })
    .sort((a, b) => b.n - a.n || a.name.localeCompare(b.name));

  return (
    <ol className="flex flex-col gap-3.5 sm:gap-4">
      {rows.map((r, i) => (
        <li
          key={r.slug}
          // Phone: name and numbers on one line, bar below. From 640 px: one line each.
          className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1.5 sm:grid-cols-[280px_1fr_130px]"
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
          </span>

          {/* The thermometer: a round bulb, then the tube. Both take the heat colour. */}
          {/* aria-hidden: the numbers next to it already say the same thing in words. */}
          <span aria-hidden className="col-span-2 flex items-center sm:col-span-1 sm:row-start-1 sm:col-start-2">
            <span
              className="z-10 size-4 shrink-0 rounded-full border-2 border-panel"
              style={{ background: r.n ? `var(--heat-${r.heat.step})` : "var(--off)" }}
            />
            <span className="-ml-1.5 h-2.5 flex-1 overflow-hidden rounded-r-full bg-off">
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
          <span className="row-start-1 col-start-2 flex items-baseline justify-end gap-2 text-sm sm:col-start-3">
            <span className="tabular-nums text-ink">
              {r.n}
              <span className="text-ink-soft">/{total}</span>
            </span>
            <span className="w-16 text-right" style={{ color: r.n ? `var(--heat-${r.heat.step})` : undefined }}>
              {r.heat.word}
            </span>
          </span>
          <span className="sr-only">
            {r.n} of {total} companies mention {r.name}: {r.heat.word}.
          </span>
        </li>
      ))}
    </ol>
  );
}
