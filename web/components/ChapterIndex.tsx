"use client";
// [CODE] The homepage's chapter index (wide screens only): a thin thermometer fixed on the left
// that fills up, cold to hot, as the visitor scrolls through the 5 chapters. The chapter on
// screen is marked, so the visitor always knows where they are in the story.
import { useEffect, useState } from "react";

type Chapter = { id: string; nav: string };

export default function ChapterIndex({ chapters, label }: { chapters: Chapter[]; label: string }) {
  const [active, setActive] = useState(0);

  useEffect(() => {
    // The active chapter = the last one whose top has passed 40% of the screen height.
    const els = chapters.map((c) => document.getElementById(c.id)).filter((e): e is HTMLElement => !!e);
    const update = () => {
      const line = window.innerHeight * 0.4;
      let i = 0;
      els.forEach((el, n) => {
        if (el.getBoundingClientRect().top <= line) i = n;
      });
      setActive(i);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [chapters]);

  const fill = chapters.length > 1 ? (active / (chapters.length - 1)) * 100 : 100;

  return (
    <nav
      aria-label={label}
      // Placed in the empty margin left of the 1180 px column; only from 1536 px, where it fits.
      className="fixed top-1/2 left-[max(16px,calc((100vw-1180px)/2-190px))] z-10 hidden w-[160px] -translate-y-1/2 2xl:block"
    >
      <div className="relative pl-6">
        {/* The thermometer tube, and the heat that fills it as you scroll. */}
        <span aria-hidden className="absolute top-1 bottom-1 left-[5px] w-[3px] rounded-full bg-line" />
        <span
          aria-hidden
          // Scaled with transform (not height), so the browser does not redo the layout while it moves.
          className="absolute top-1 bottom-1 left-[5px] w-[3px] origin-top rounded-full bg-linear-to-b from-heat-1 via-heat-3 to-heat-5 transition-transform duration-500 motion-reduce:transition-none"
          style={{ transform: `scaleY(${fill / 100})` }}
        />
        <ol className="flex flex-col gap-5">
          {chapters.map((c, i) => (
            <li key={c.id} className="relative">
              <span
                aria-hidden
                className="absolute top-[7px] -left-6 size-[13px] rounded-full border-2 border-paper transition-colors"
                style={{ background: i <= active ? `var(--heat-${i + 1})` : "var(--color-line)" }}
              />
              <a
                href={`#${c.id}`}
                aria-current={i === active ? "true" : undefined}
                className="block text-sm leading-snug text-ink-soft transition-colors hover:text-ink aria-[current]:font-semibold aria-[current]:text-ink"
              >
                <span className="mr-1.5 tabular-nums">{String(i + 1).padStart(2, "0")}</span>
                {c.nav}
              </a>
            </li>
          ))}
        </ol>
      </div>
    </nav>
  );
}
