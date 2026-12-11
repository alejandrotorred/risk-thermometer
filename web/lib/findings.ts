// [CODE] "Findings" (docs/proposals/2026-11-29-what-to-build-next.md): a dated list of one-sentence discoveries on /now,
// each built from numbers we already compute. No AI: the sentence is a template (lib/findings-copy.ts)
// filled with these numbers, so every finding is exact and needs no "AI-drafted" label.
//
// Kinds, in the order they are listed:
//   cyber   - a company reported a material cyberattack (8-K item 1.05) in the last 7 checked days
//   events  - several companies reported the same kind of risk 8-K in the last 7 checked days
//   filing  - a company filed a new annual report and changed its risk section
//   rising  - a word theme more companies use this year than last (Emerging page)
//   fading  - a word theme companies use less this year
// Dated kinds come first, newest first; the yearly kinds (rising, fading) follow.

export type Finding =
  | { kind: "cyber"; date: string; company: string; ticker: string | null; url: string }
  | { kind: "events"; date: string; item: string; companies: number; from: string }
  | { kind: "filing"; date: string; ticker: string; name: string; form: string; year: number; newParas: number; changedParas: number }
  | { kind: "rising"; key: string; cosBefore: number; cosAfter: number; newCos: number }
  | { kind: "fading"; key: string; before: number; after: number; stopped: number };

export type FindingEvent = { company: string; ticker: string | null; filed: string; items: string[]; url: string };
export type FindingFiling = {
  ticker: string; name: string; form: string; year: number; filed: string;
  newParas: number; changedParas: number; hasPrevious: boolean;
};
export type FindingTheme = { key: string; before: number; after: number; cosBefore: string[]; cosAfter: string[]; newCos: string[] };

export const CYBER = "1.05";
export const WINDOW_DAYS = 7;

/** The day `n` days before an ISO date ("2026-11-28", 6 -> "2026-11-22"). */
export const daysBefore = (iso: string, n: number) =>
  new Date(Date.parse(`${iso}T12:00:00Z`) - n * 86_400_000).toISOString().slice(0, 10);

export function buildFindings(input: {
  events: FindingEvent[]; // newest first
  lastChecked: string | null; // the newest day the 8-K job checked
  filings: FindingFiling[]; // newest first (lib/fresh.ts justFiled)
  rising: FindingTheme[]; // best first (lib/data.ts risingThemes)
  fading: FindingTheme[]; // biggest drop first (lib/data.ts fadingThemes)
}): Finding[] {
  const dated: Extract<Finding, { date: string }>[] = [];

  // 8-Ks of the last 7 checked days (the window ends on the newest checked day, not "today",
  // so a late job does not empty the list).
  if (input.lastChecked) {
    const from = daysBefore(input.lastChecked, WINDOW_DAYS - 1);
    const recent = input.events.filter((e) => e.filed >= from && e.filed <= input.lastChecked!);

    // Every cyberattack is its own finding (at most 3): rare and the most "it just happened".
    for (const e of recent.filter((e) => e.items.includes(CYBER)).slice(0, 3))
      dated.push({ kind: "cyber", date: e.filed, company: e.company, ticker: e.ticker, url: e.url });

    // Other kinds: counted by company (one company with two filings counts once), shown when 2+.
    const byItem = new Map<string, { cos: Set<string>; date: string }>();
    for (const e of recent)
      for (const item of e.items) {
        if (item === CYBER) continue;
        const g = byItem.get(item) ?? { cos: new Set(), date: e.filed };
        g.cos.add(e.company);
        if (e.filed > g.date) g.date = e.filed;
        byItem.set(item, g);
      }
    [...byItem]
      .filter(([, g]) => g.cos.size >= 2)
      .toSorted(([a, x], [b, y]) => y.cos.size - x.cos.size || a.localeCompare(b))
      .slice(0, 3)
      .forEach(([item, g]) => dated.push({ kind: "events", date: g.date, item, companies: g.cos.size, from }));
  }

  // New annual reports that changed something (a first report has nothing to compare).
  for (const f of input.filings.filter((f) => f.hasPrevious && f.newParas + f.changedParas > 0).slice(0, 4))
    dated.push({
      kind: "filing", date: f.filed, ticker: f.ticker, name: f.name, form: f.form, year: f.year,
      newParas: f.newParas, changedParas: f.changedParas,
    });

  // Newest first; on the same day: cyber, then events, then filings (the order pushed above).
  const order = { cyber: 0, events: 1, filing: 2 } as const;
  dated.sort((a, b) => b.date.localeCompare(a.date) || order[a.kind] - order[b.kind]);

  const rising: Finding[] = input.rising
    .filter((t) => t.cosAfter.length > t.cosBefore.length)
    .slice(0, 3)
    .map((t) => ({ kind: "rising", key: t.key, cosBefore: t.cosBefore.length, cosAfter: t.cosAfter.length, newCos: t.newCos.length }));
  const fading: Finding[] = input.fading.slice(0, 2).map((t) => ({
    kind: "fading", key: t.key, before: t.before, after: t.after,
    stopped: t.cosBefore.filter((tk) => !t.cosAfter.includes(tk)).length,
  }));

  return [...dated, ...rising, ...fading];
}
