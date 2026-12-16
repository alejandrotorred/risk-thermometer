// [CODE] Turn exact counts into everyday words ("almost 6 in 10", "for every 3, now 4").
// The exact numbers stay on the page next to these; this only adds a plain reading of them.

export type Share = { x: number; den: number; q: "" | "almost" | "over" };

// n of total as "x in 10" (or "x in 20" near the ends, where tenths are too rough).
// null when the plain reading would be silly ("0 in 20", "20 in 20"): the exact count is enough then.
export function share(n: number, total: number): Share | null {
  if (total <= 0 || n <= 0 || n >= total) return null;
  const r = n / total;
  const den = r > 0.9 || r < 0.1 ? 20 : 10;
  const exact = r * den;
  const x = Math.round(exact);
  if (x === 0 || x === den) return null;
  const gap = exact - x;
  return { x, den, q: Math.abs(gap) < 0.05 ? "" : gap < 0 ? "almost" : "over" };
}

// before -> after as the smallest whole-number pair: 212 -> 284 is "for every 3, now 4".
// null when no small pair is close enough (within 3%) or nothing changed.
export function everyPair(before: number, after: number): [number, number] | null {
  if (before <= 0 || after <= 0) return null;
  const r = after / before;
  for (let b = 1; b <= 10; b++) {
    const a = Math.round(b * r);
    if (a !== b && a > 0 && Math.abs(a / b - r) / r < 0.03) return [b, a];
  }
  return null;
}

// n of total as "about 1 in k", with k rounded to 2 significant figures (5 of 983 -> 200).
export function oneIn(n: number, total: number): number | null {
  if (n <= 0 || total <= n) return null;
  const k = total / n;
  if (k < 1.5) return null;
  if (k < 20) return Math.round(k);
  const mag = 10 ** (Math.floor(Math.log10(k)) - 1);
  return Math.round(k / mag) * mag;
}
