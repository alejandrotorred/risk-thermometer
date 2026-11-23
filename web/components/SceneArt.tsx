"use client";
// [CODE] Big pen drawings for the homepage chapters (idea: Simply Wall St's hand-drawn scenes,
// docs/ideas-from-similar-sites.md). Same "Redline" style as RiskArt.tsx: ink lines, a yellow
// highlighter swipe, blue for new text, red for removed. Drawn in code (no image files, no outside
// service). When a scene scrolls into view its lines draw themselves, one after another, like a
// pen; fills fade in. Reduced motion: the finished drawing, no animation. Decorative only.
import { motion } from "motion/react";
import { useReduceMotion } from "@/lib/use-reduce-motion";

// One stroke or shape. ink/blue/red/heat = pen lines in that colour; mark = highlighter;
// page = a white sheet with an ink edge (hides what is behind it); dot = a filled colour shape.
type Kind = "ink" | "thin" | "blue" | "red" | "heat" | "mark" | "page" | "dot";
type Part = [Kind, string];

const SCENES: Record<string, Part[]> = {
  // What we measure: a pile of annual reports, one being marked up with a red pen.
  what: [
    ["page", "M62 18h92v104H62Z"],
    ["page", "M46 28h92v104H46Z"],
    ["thin", "M58 44h40"],
    ["ink", "M58 44h22"],
    ["mark", "M55 77c18-3 46-3 66-1 2 4 1 8-1 10-21 1-46 1-65-1-2-3-2-6 0-8Z"],
    ["thin", "M58 62h64M58 72h56M58 82h62M58 92h48M58 102h60"],
    ["red", "M56 72.5h60"],
    ["blue", "M58 114h50M108 114l-4-4M108 114l-4 4"],
    ["page", "M164 26l12 7-38 64-12-7Z"],
    ["red", "M126 90l-5 13 12-7"],
    ["thin", "M158 36l12 7"],
  ],
  // Inside one report: a magnifying glass over a paragraph, one rewritten line under the lens.
  inside: [
    ["thin", "M24 34h96M24 46h104M24 58h84M24 70h100M24 82h76M24 94h98M24 106h70M24 118h88"],
    ["page", "M100 70a32 32 0 1 0 64 0a32 32 0 1 0-64 0Z"],
    ["mark", "M110 62c12-2 30-2 44 0 1 4 1 8-1 11-14 1-30 1-43-1-1-3-1-7 0-10Z"],
    ["red", "M110 56h22"],
    ["blue", "M112 76h40"],
    ["thin", "M110 86h30"],
    ["page", "M150 98l8-8 30 30a5.7 5.7 0 0 1-8 8Z"],
  ],
  // Which risks are hot: a thermometer, filled to hot, with heat rising off it.
  hot: [
    ["mark", "M76 100c10-8 40-8 50 2 4 12-6 26-24 26s-30-14-26-28Z"],
    ["page", "M90 22a10 10 0 0 1 20 0v74a18 18 0 1 1-20 0Z"],
    ["dot", "M100 128a12 12 0 1 0 0-24a12 12 0 1 0 0 24Z"],
    ["heat", "M100 104V48"],
    ["thin", "M114 34h10M114 46h7M114 58h10M114 70h7M114 82h10"],
    ["ink", "M66 76c-6-6 6-12 0-18s6-12 0-18"],
    ["ink", "M52 84c-6-6 6-12 0-18s6-12 0-18"],
    ["ink", "M140 70c-6-6 6-12 0-18s6-12 0-18"],
  ],
  // Right now: a seismograph strip, quiet, then a sudden event.
  events: [
    ["page", "M12 46h176v74H12Z"],
    ["thin", "M12 62h176M12 104h176"],
    ["mark", "M86 52c8-2 22-2 30 0 2 20 2 42 0 62-8 2-22 2-30 0-2-20-2-42 0-62Z"],
    ["ink", "M18 84h20l4-4 4 8 4-6 4 4h20l4-6 4 10 4-4h6"],
    ["red", "M92 84l4-26 6 50 6-40 4 22 4-10"],
    ["blue", "M116 84l4 4 4-6 4 4h56"],
    ["thin", "M30 30h40M30 38h26"],
  ],
  // Where to go next: a signpost with arrows to the other pages.
  deeper: [
    ["ink", "M100 24v104"],
    ["mark", "M104 40c20-2 40-2 56 0 6 6 6 14 0 20-16 2-36 2-56 0-2-6-2-14 0-20Z"],
    ["page", "M100 38h60l12 12-12 12h-60Z"],
    ["page", "M100 70H48L36 82l12 12h52Z"],
    ["page", "M100 100h48l10 10-10 10h-48Z"],
    ["thin", "M110 50h36M56 82h34M110 110h28"],
    ["blue", "M146 50l-5-5M146 50l-5 5"],
    ["ink", "M64 128h72"],
    ["thin", "M78 128c2-6 6-8 8-12M120 128c-2-6-4-8-6-12"],
  ],
};

const STYLE: Record<Kind, { stroke?: string; fill?: string; width?: number; draw: boolean }> = {
  ink: { stroke: "currentColor", width: 2.2, draw: true },
  thin: { stroke: "currentColor", width: 1.4, draw: true },
  blue: { stroke: "var(--insert)", width: 2.4, draw: true },
  red: { stroke: "var(--delete)", width: 2.4, draw: true },
  heat: { stroke: "var(--heat-5)", width: 8, draw: true },
  mark: { fill: "var(--mark)", draw: false },
  page: { stroke: "currentColor", fill: "var(--panel)", width: 2, draw: true },
  dot: { fill: "var(--heat-5)", stroke: "currentColor", width: 2, draw: false },
};

export default function SceneArt({ scene, className = "" }: { scene: keyof typeof SCENES | string; className?: string }) {
  const reduce = useReduceMotion();
  const parts = SCENES[scene];
  if (!parts) return null;
  return (
    <svg
      aria-hidden
      viewBox="0 0 200 140"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`text-ink ${className}`}
    >
      {parts.map(([kind, d], i) => {
        const s = STYLE[kind];
        const delay = 0.15 + i * 0.12;
        return (
          <motion.path
            key={i}
            d={d}
            stroke={s.stroke ?? "none"}
            strokeWidth={s.width}
            fill={s.fill ?? "none"}
            initial={reduce ? false : s.draw ? { pathLength: 0, fillOpacity: 0 } : { opacity: 0 }}
            whileInView={s.draw ? { pathLength: 1, fillOpacity: 1 } : { opacity: 1 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: s.draw ? 0.9 : 0.6, delay, ease: "easeInOut" }}
          />
        );
      })}
    </svg>
  );
}
