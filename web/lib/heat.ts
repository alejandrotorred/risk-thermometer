// [CODE] The heat scale from docs/design.md, section 3: share of companies -> step.
// The band limits live ONLY here; the colours live in globals.css (--heat-1 ... --heat-5).
import type { CSSProperties } from "react";

export type Heat = { step: 1 | 2 | 3 | 4 | 5; word: string };

// Checked from the top: the first band whose minimum the share reaches wins.
const BANDS: { min: number; heat: Heat }[] = [
  { min: 75, heat: { step: 5, word: "very hot" } },
  { min: 50, heat: { step: 4, word: "hot" } },
  { min: 25, heat: { step: 3, word: "warm" } },
  { min: 10, heat: { step: 2, word: "cool" } },
  { min: 0, heat: { step: 1, word: "cold" } },
];

/** share = a percentage from 0 to 100. */
export function heatOf(share: number): Heat {
  return BANDS.find((b) => share >= b.min)!.heat;
}

/** For the legend: every step with its colour variable and its range in words. */
export const LEGEND = [
  { step: 1, word: "Cold", range: "under 10%" },
  { step: 2, word: "Cool", range: "10–25%" },
  { step: 3, word: "Warm", range: "25–50%" },
  { step: 4, word: "Hot", range: "50–75%" },
  { step: 5, word: "Very hot", range: "75%+" },
] as const;

/** The tinted-tile look for one heat step: 10% background, 30% border, text in the full colour. */
export function tileStyle(step: number): CSSProperties {
  return {
    background: `var(--heat-${step}-bg)`,
    borderColor: `var(--heat-${step}-border)`,
    color: `var(--heat-${step})`,
  };
}
