"use client";
// [CODE] The hero "film": 2-3 real rewritten paragraphs (lib/hero.ts) played one after the other,
// like a short looping video. Each slide is the blackline animation from RedlineHero: removed
// words get struck, new words appear, then the count. A thin progress bar runs under the slides;
// when it ends, the next slide starts. Pause stops the bar and the words (WCAG 2.2.2: moving
// content needs a pause button). Reduced motion: no auto-play, the dots still switch slides.
// Box height: each slide also has an invisible finished copy (a "ghost"). The box takes the
// height of the showing slide's ghost and slides smoothly to the next one's, so there is no
// empty space under a short paragraph, and the box never grows while words appear.
// The film pauses while the hero is off screen, so a height change never moves text you read.
import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import type { HeroParagraph } from "@/components/RedlineHero";
import CompanyLogo from "@/components/CompanyLogo";
import { useReduceMotion } from "@/lib/use-reduce-motion";

export type FilmSlide = { para: HeroParagraph; label: string; n: number | null; note: string | null };
type Texts = { source: string; pause: string; play: string; slide: string; of: string };

const START = 1.2; // seconds before the first change
const GAP = 1.1; // seconds between two changes
const HOLD = 4; // seconds the finished paragraph stays on screen

const changes = (p: HeroParagraph) => p.pieces.filter((k) => k.kind !== "same").length;
const length = (p: HeroParagraph) => START + changes(p) * GAP + 1.5 + HOLD;

export default function RedlineFilm({ slides, t }: { slides: FilmSlide[]; t: Texts }) {
  const reduce = useReduceMotion();
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [round, setRound] = useState(0); // restarts the animation when a slide repeats
  const go = (next: number) => {
    setI(next);
    setRound((r) => r + 1);
  };
  const auto = slides.length > 1 && !reduce;

  // The showing slide's finished height, measured from its ghost (and again if it resizes).
  const ghosts = useRef<(HTMLDivElement | null)[]>([]);
  const [h, setH] = useState<number | null>(null);
  useEffect(() => {
    const el = ghosts.current[i];
    if (!el) return;
    const ro = new ResizeObserver(() => setH(el.offsetHeight));
    ro.observe(el);
    return () => ro.disconnect();
  }, [i]);

  // Off screen = paused (also saves work for the browser).
  const box = useRef<HTMLElement | null>(null);
  const [seen, setSeen] = useState(true);
  useEffect(() => {
    if (!box.current) return;
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting));
    io.observe(box.current);
    return () => io.disconnect();
  }, []);

  return (
    <figure ref={box} className={`relative border border-line bg-panel px-5 pt-6 pb-5 sm:px-10 sm:pt-8 ${paused || !seen ? "rl-paused" : ""}`}>
      {/* The margin bar lawyers draw next to a changed paragraph. */}
      <span key={`bar-${round}`} aria-hidden className="rl-bar absolute top-20 bottom-28 left-0 w-[3px] bg-insert" />
      <div className="relative transition-[height] duration-700 ease-out" style={h === null ? undefined : { height: h }}>
        {slides.map((s, k) => (
          <div
            key={`ghost-${k}`}
            ref={(el) => {
              ghosts.current[k] = el;
            }}
            aria-hidden
            className={`invisible ${k === i ? "" : "absolute inset-x-0 top-0"}`}
          >
            <Slide s={s} active={false} source={t.source} />
          </div>
        ))}
        <div className="absolute inset-x-0 top-0">
          <Slide key={`on-${i}-${round}`} s={slides[i]} active source={t.source} />
        </div>
      </div>

      {slides.length > 1 && (
        <div className="mt-5 flex items-center gap-3 border-t border-line pt-4">
          {auto && (
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              aria-label={paused ? t.play : t.pause}
              className="flex size-8 shrink-0 items-center justify-center rounded-full border border-line text-ink-soft hover:border-ink hover:text-ink"
            >
              {paused ? <Play className="size-3.5" /> : <Pause className="size-3.5" />}
            </button>
          )}
          <ol className="flex flex-1 gap-1.5">
            {slides.map((s, k) => (
              <li key={k} className="flex-1">
                <button
                  type="button"
                  onClick={() => go(k)}
                  aria-label={`${t.slide} ${k + 1} ${t.of} ${slides.length}: ${s.para.company}`}
                  aria-current={k === i ? "true" : undefined}
                  className="flex h-6 w-full cursor-pointer items-center"
                >
                  <span className="block h-[3px] w-full overflow-hidden rounded-full bg-line">
                    {k < i && <span className="block h-full w-full bg-ink-soft" />}
                    {k === i && (
                      <span
                        key={round}
                        className={auto ? "rl-progress block h-full bg-insert" : "block h-full w-full bg-insert"}
                        style={auto ? { animationDuration: `${length(s.para)}s` } : undefined}
                        onAnimationEnd={() => go((i + 1) % slides.length)}
                      />
                    )}
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </div>
      )}
    </figure>
  );
}

function Slide({ s, active, source }: { s: FilmSlide; active: boolean; source: string }) {
  let step = 0;
  const { para } = s;
  return (
    <div>
      <p className="mb-4 flex items-center gap-2 text-[13px] font-semibold text-ink-soft">
        <CompanyLogo ticker={para.ticker} className="size-4 text-ink" />
        {s.label}
      </p>
      <blockquote className="font-serif text-[16px] leading-[1.6] sm:text-[19px] sm:leading-[1.7]">
        {para.pieces.map((k, j) => {
          if (k.kind === "same") return <span key={j}>{k.text} </span>;
          const delay = { animationDelay: `${START + step++ * GAP}s` };
          // Ghosts are invisible; they only give the box its height, so no animation.
          return k.kind === "removed" ? (
            <del key={j} className={active ? "rl-del text-delete" : "text-delete"} style={active ? delay : undefined}>
              {k.text}{" "}
            </del>
          ) : (
            <ins key={j} className={active ? "rl-ins text-insert" : "text-insert"} style={active ? delay : undefined}>
              {k.text}{" "}
            </ins>
          );
        })}
      </blockquote>
      {s.n !== null && s.note && (
        <p
          className={`mt-6 flex items-baseline gap-3 border-t border-line pt-5 text-[15px] ${active ? "rl-note" : ""}`}
          style={active ? { animationDelay: `${START + 0.4 + step * GAP}s` } : undefined}
        >
          <b className="font-condensed text-[40px] leading-none text-insert tabular-nums">{s.n}</b>
          <span>{s.note}</span>
        </p>
      )}
      {para.url && (
        <a
          href={para.url}
          tabIndex={active ? undefined : -1}
          className="mt-3 -mb-1 inline-block py-1 text-sm font-medium underline decoration-line underline-offset-4 hover:decoration-ink"
        >
          {source}
        </a>
      )}
    </div>
  );
}
