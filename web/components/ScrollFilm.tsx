"use client";
// [CODE] Chapter 01 as a short "film" that plays as you scroll (free: the `motion` library).
// The scene sticks to the screen while the visitor scrolls through 4 stages of the pipeline:
// 1 Download: a 10-K page appears · 2 Compare: last year's page slides in, new paragraphs light up
// 3 Label: a thermal scan line gives each new paragraph its heat colour · 4 Measure: the page
// turns into bars. The bars are REAL (the 4 hottest topics today), only the page is a drawing.
// Reduced motion or no JS: the plain numbered list is shown instead (see page.tsx).
import { useRef, useState } from "react";
import { motion, useMotionValueEvent, useScroll, useTransform, type MotionValue } from "motion/react";

export type FilmBar = { name: string; n: number; total: number; step: number };
type Texts = { page: string; lastYear: string; isNew: string; note: string };

// The drawn page: width of each paragraph line (%), and which lines are new (bar index = colour).
const LINES: { w: number; bar?: number }[] = [
  { w: 92 }, { w: 56, bar: 0 }, { w: 88 }, { w: 64 }, { w: 52, bar: 1 },
  { w: 70 }, { w: 58, bar: 2 }, { w: 90 }, { w: 48, bar: 3 }, { w: 80 },
];

export default function ScrollFilm({ steps, bars, t }: { steps: [string, string][]; bars: FilmBar[]; t: Texts }) {
  const ref = useRef<HTMLDivElement>(null);
  // 0 when the film's top reaches the top of the screen, 1 when its bottom reaches the bottom.
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const [active, setActive] = useState(0);
  useMotionValueEvent(p, "change", (v) => setActive(Math.min(3, Math.floor(v * 4))));

  // Stage 1: the page rises in. Stage 4: it steps back so the bars take the front.
  const pageY = useTransform(p, [0, 0.12], [60, 0]);
  const pageOpacity = useTransform(p, [0, 0.08, 0.76, 0.86], [0, 1, 1, 0.12]);
  const pageScale = useTransform(p, [0.76, 0.86], [1, 0.92]);
  // Stage 2: last year's page appears behind and to the left.
  const ghostOpacity = useTransform(p, [0.25, 0.33, 0.76, 0.86], [0, 0.55, 0.55, 0]);
  const ghostX = useTransform(p, [0.25, 0.36], [0, -22]);
  // Stage 3: the scan line sweeps down the page.
  const scanTop = useTransform(p, [0.5, 0.72], ["0%", "100%"]);
  const scanOpacity = useTransform(p, [0.48, 0.51, 0.71, 0.74], [0, 1, 1, 0]);
  const barsOpacity = useTransform(p, [0.78, 0.86], [0, 1]);
  const max = Math.max(1, ...bars.map((b) => b.n));

  return (
    // 4 screens of scroll; the inner box sticks while they pass.
    <div ref={ref} aria-hidden className="relative h-[400svh] motion-reduce:hidden">
      <div className="sticky top-0 flex h-svh flex-col justify-center gap-6 py-8 md:grid md:grid-cols-[1fr_minmax(0,420px)] md:items-center md:gap-14">
        {/* The captions: the stage on screen is bright, the others dim (small screens: only it). */}
        <ol className="flex flex-col gap-5">
          {steps.map(([title, text], i) => (
            <li
              key={title}
              className={`text-[15px] transition-opacity duration-300 ${i === active ? "opacity-100" : "opacity-30 max-md:hidden"}`}
            >
              <span
                className="mb-1 block font-display text-[28px] leading-none font-extrabold transition-colors duration-300"
                style={{ color: i <= active ? `var(--heat-${i + 2})` : "var(--color-line)" }}
              >
                {i + 1}
              </span>
              <b className="mb-1 block font-semibold text-ink">{title}</b>
              <span className="text-ink-soft">{text}</span>
            </li>
          ))}
        </ol>

        {/* The scene. */}
        <div className="relative mx-auto aspect-[4/5] w-full max-w-[360px] md:max-w-none">
          <motion.div
            style={{ opacity: ghostOpacity, x: ghostX, y: -14 }}
            className="absolute inset-0 rounded-2xl border border-line bg-panel/60 p-5"
          >
            <p className="text-xs text-ink-soft">{t.lastYear}</p>
          </motion.div>

          <motion.div
            style={{ y: pageY, opacity: pageOpacity, scale: pageScale }}
            className="absolute inset-0 flex flex-col gap-[6%] overflow-hidden rounded-2xl border border-line bg-panel p-5 shadow-[0_24px_48px_-24px_rgba(22,27,38,0.35)]"
          >
            <p className="text-xs font-semibold tracking-wide text-ink-soft">{t.page}</p>
            {LINES.map((l, i) => (
              <Line key={i} i={i} w={l.w} bar={l.bar !== undefined ? bars[l.bar] : undefined} p={p} isNew={t.isNew} />
            ))}
            <motion.span
              style={{ top: scanTop, opacity: scanOpacity }}
              className="pointer-events-none absolute inset-x-0 h-10 -translate-y-1/2 bg-linear-to-b from-transparent via-heat-4/40 to-transparent"
            >
              <span className="absolute inset-x-0 top-1/2 h-px bg-heat-4" />
            </motion.span>
          </motion.div>

          {/* Stage 4: the real numbers. */}
          <motion.div style={{ opacity: barsOpacity }} className="absolute inset-0 flex flex-col justify-center gap-5 px-2">
            {bars.map((b, k) => (
              <Bar key={b.name} b={b} k={k} share={b.n / max} p={p} />
            ))}
            <p className="text-xs text-ink-soft">{t.note}</p>
          </motion.div>
        </div>
      </div>
    </div>
  );
}

/** One paragraph line of the drawn page: draws in (stage 1), dims if unchanged (stage 2),
 *  takes its heat colour when the scan line passes (stage 3). */
function Line({ i, w, bar, p, isNew }: { i: number; w: number; bar?: FilmBar; p: MotionValue<number>; isNew: string }) {
  const draw = useTransform(p, [0.02 + i * 0.014, 0.1 + i * 0.014], [0, 1]);
  const dim = useTransform(p, [0.3, 0.4], [1, bar ? 1 : 0.3]);
  const badge = useTransform(p, [0.36, 0.42, 0.5, 0.54], [0, 1, 1, 0]);
  const scanAt = 0.5 + 0.22 * ((i + 1.5) / (LINES.length + 2));
  const heat = useTransform(p, [scanAt, scanAt + 0.02], [0, 1]);
  return (
    <motion.div style={{ opacity: dim }} className="relative flex items-center gap-2">
      <motion.span style={{ scaleX: draw, width: `${w}%` }} className="relative h-2 origin-left rounded-full bg-ink-soft/50">
        {bar && (
          <motion.span
            style={{ opacity: heat, background: `var(--heat-${bar.step})` }}
            className="absolute inset-0 rounded-full"
          />
        )}
      </motion.span>
      {bar && (
        <>
          <motion.span style={{ opacity: badge }} className="absolute right-0 text-[10px] font-bold tracking-wide text-ink uppercase">
            {isNew}
          </motion.span>
          <motion.span
            style={{ opacity: heat, color: `var(--heat-${bar.step})` }}
            className="absolute right-0 max-w-[40%] truncate text-[10px] font-semibold"
          >
            {bar.name}
          </motion.span>
        </>
      )}
    </motion.div>
  );
}

/** One real bar: grows in during stage 4, one after the other. */
function Bar({ b, k, share, p }: { b: FilmBar; k: number; share: number; p: MotionValue<number> }) {
  const grow = useTransform(p, [0.8 + k * 0.03, 0.9 + k * 0.03], [0, share]);
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span className="font-semibold">{b.name}</span>
        <span className="tabular-nums text-ink-soft">
          <b style={{ color: `var(--heat-${b.step})` }}>{b.n}</b> / {b.total}
        </span>
      </div>
      <span className="h-3 overflow-hidden rounded-full bg-line">
        <motion.span
          style={{ scaleX: grow, background: `var(--heat-${b.step})` }}
          className="block h-full origin-left rounded-full"
        />
      </span>
    </div>
  );
}
