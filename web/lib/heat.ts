// [CODE] The heat scale from docs/design.md, section 3: share of companies -> step.
// The band limits live ONLY here; the colours live in globals.css (--heat-1 ... --heat-5).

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
  { step: 1, label: "Cold, under 10%" },
  { step: 2, label: "Cool, 10 to 25%" },
  { step: 3, label: "Warm, 25 to 50%" },
  { step: 4, label: "Hot, 50 to 75%" },
  { step: 5, label: "Very hot, 75% or more" },
] as const;

/** Thermal scale: the bright steps (4 orange, 5 amber) need dark text; the dark steps need light text. */
export const needsDarkText = (step: number) => step >= 4;
