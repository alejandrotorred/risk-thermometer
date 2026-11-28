// [CODE] "How the worry changed": a dumbbell chart (two dots per row joined by a line),
// the standard form for "before -> after per item". Server Component: no JavaScript in the browser.
// Colour rule (design.md, section 3): change is shown with arrows and words, not colour,
// so last year = hollow grey dot, this year = solid light dot.
import type { ThemeShift } from "@/lib/data";
import { dict } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";

/** +44%, -16%, or "flat" for small moves (under 5%). `flat` = that word in the page's language. */
export function changeOf(t: ThemeShift, flat = "flat") {
  const pct = t.before ? Math.round((t.after / t.before - 1) * 100) : 0;
  const arrow = pct >= 5 ? "▲" : pct <= -5 ? "▼" : "●";
  const label = Math.abs(pct) < 5 ? flat : `${pct > 0 ? "+" : "−"}${Math.abs(pct)}%`;
  return { pct, arrow, label };
}

export default async function ShiftChart({ themes }: { themes: ThemeShift[] }) {
  const s = dict(await getLang()).shift;
  const max = Math.max(...themes.flatMap((t) => [t.before, t.after]));
  const scale = Math.ceil(max / 50) * 50; // round axis end, e.g. 170 -> 200
  const at = (n: number) => `${(n / scale) * 100}%`;
  const rows = themes.toSorted((a, b) => changeOf(b).pct - changeOf(a).pct); // biggest rise first

  return (
    <figure className="flex flex-col gap-4">
      {/* Legend: what each dot means (colour is never alone). */}
      <figcaption className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-ink-soft">
        <span className="flex items-center gap-2">
          <span className="size-3 rounded-full border-2 border-ink-soft" aria-hidden /> {s.lastYear}
        </span>
        <span className="flex items-center gap-2">
          <span className="size-3 rounded-full bg-ink" aria-hidden /> {s.thisYear}
        </span>
        <span>{s.note}</span>
      </figcaption>

      <ul className="flex flex-col">
        {rows.map((t) => {
          const c = changeOf(t, s.flat);
          const lo = Math.min(t.before, t.after);
          const hi = Math.max(t.before, t.after);
          const sentence = s.sentence(t.name, t.before, t.after, c.label);
          return (
            <li
              key={t.name}
              title={sentence}
              className="group grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 gap-y-3 border-t border-line py-4 hover:bg-panel/60 md:grid-cols-[240px_minmax(0,1fr)_150px]"
            >
              <div className="col-start-1 row-start-1 min-w-0">
                <div className="font-semibold">{t.name}</div>
                <div className="text-sm text-ink-soft">{t.plain}</div>
              </div>

              {/* The track: on phones it moves to its own full-width line under the name. */}
              <div className="relative col-span-2 col-start-1 row-start-2 h-6 md:col-span-1 md:col-start-2 md:row-start-1" aria-hidden>
                <div className="absolute inset-x-0 top-1/2 h-px bg-line" />
                <div className="absolute top-1/2 h-0.5 -translate-y-1/2 bg-ink-soft/60" style={{ left: at(lo), width: `calc(${at(hi)} - ${at(lo)})` }} />
                <span
                  className="absolute top-1/2 size-3.5 -translate-1/2 rounded-full border-2 border-ink-soft bg-paper"
                  style={{ left: at(t.before) }}
                />
                <span
                  className="absolute top-1/2 size-3.5 -translate-1/2 rounded-full bg-ink ring-2 ring-paper"
                  style={{ left: at(t.after) }}
                />
              </div>

              <div className="col-start-2 row-start-1 text-right md:col-start-3">
                <div className="font-display text-2xl leading-none font-medium tabular-nums">
                  <span aria-hidden className="mr-1.5 text-base text-ink-soft">
                    {c.arrow}
                  </span>
                  {c.label}
                </div>
                <div className="mt-1 text-xs text-ink-soft tabular-nums">
                  {t.before} → {t.after}
                </div>
              </div>
              <span className="sr-only">{sentence}</span>
            </li>
          );
        })}
      </ul>
      <div className="flex justify-between border-t border-line pt-1.5 text-[11px] text-ink-soft tabular-nums md:ml-[264px] md:mr-[174px]" aria-hidden>
        <span>0</span>
        <span>{s.axis(scale)}</span>
      </div>
    </figure>
  );
}
