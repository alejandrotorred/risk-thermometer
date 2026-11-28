"use client";
// [CODE] Company event timeline (research idea #11): one lane per kind of filing, one dot per
// filing since 2023, placed by its date. Lanes can be turned off; picking a dot (or stepping
// with Older / Newer) shows what was filed and links to it on sec.gov. No prices.
import { useMemo, useState } from "react";
import { ArrowUpRight, ChevronLeft, ChevronRight } from "lucide-react";
import {
  LANES,
  lanesOf,
  xOf,
  yearTicks,
  type Lane,
  type TimelineFiling,
} from "@/lib/timeline";
import { TIMELINE_COPY } from "@/lib/timeline-copy";
import EventReading from "@/components/EventReading";
import { NUMBER_LOCALE, type Locale } from "@/lib/i18n";

export const TIMELINE_START = "2023-01-01";

// Dot colours: only risk events use the heat red; the others stay ink, so nothing else
// looks like a risk level.
const DOT: Record<Lane, string> = {
  annual: "bg-ink",
  quarterly: "bg-paper border-2 border-ink",
  risk: "bg-[var(--heat-5)]",
  results: "bg-ink-soft",
  leaders: "bg-paper border-2 border-ink-soft",
  deals: "bg-ink-soft/60",
  other: "bg-line border border-ink-soft/40",
};

export default function CompanyTimeline({
  filings,
  today,
  lang,
}: {
  filings: TimelineFiling[]; // newest first
  today: string; // "2026-11-24", from the server so both sides draw the same axis
  lang: Locale;
}) {
  const c = TIMELINE_COPY[lang];
  const placed = useMemo(
    () =>
      filings.map((f) => ({
        f,
        lanes: lanesOf(f),
        x: xOf(f.filed, TIMELINE_START, today),
      })),
    [filings, today],
  );
  const counts = useMemo(() => {
    const n = Object.fromEntries(LANES.map((l) => [l, 0])) as Record<
      Lane,
      number
    >;
    for (const p of placed) for (const l of p.lanes) n[l]++;
    return n;
  }, [placed]);
  const used = LANES.filter((l) => counts[l] > 0);
  const [on, setOn] = useState<Set<Lane>>(() => new Set(used));
  const visible = placed.filter((p) => p.lanes.some((l) => on.has(l)));
  // Start on the newest 8-K the AI agent read (the most useful thing to show), else the newest filing.
  const read = placed.filter((p) => p.f.reading);
  const [pick, setPick] = useState<string | null>(
    (read[0] ?? visible[0])?.f.accession ?? null,
  );
  const at = visible.findIndex((p) => p.f.accession === pick);
  const sel = at >= 0 ? visible[at].f : null;
  const ticks = yearTicks(TIMELINE_START, today);
  const fmt = (d: string) =>
    new Date(`${d}T00:00:00Z`).toLocaleDateString(NUMBER_LOCALE[lang], {
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    });

  const toggle = (l: Lane) => {
    const next = new Set(on);
    if (next.has(l)) next.delete(l);
    else next.add(l);
    if (next.size) setOn(next);
  };

  if (!filings.length) return null;

  return (
    <section aria-labelledby="timeline-title" className="flex flex-col gap-4">
      <div>
        <h2 id="timeline-title" className="text-2xl font-semibold">
          {c.title}
        </h2>
        <p className="mt-2 max-w-[65ch] text-ink-soft">{c.intro}</p>
      </div>

      <div role="group" aria-label={c.filter} className="flex flex-wrap gap-2">
        {used.map((l) => (
          <button
            key={l}
            type="button"
            aria-pressed={on.has(l)}
            onClick={() => toggle(l)}
            className="inline-flex min-h-8 items-center gap-2 rounded-full border border-line px-3 py-1 text-sm text-ink-soft aria-pressed:border-ink aria-pressed:text-ink"
          >
            <span aria-hidden className={`size-2.5 rounded-full ${DOT[l]}`} />
            {c.lanes[l]} <span className="tabular-nums">{counts[l]}</span>
          </button>
        ))}
      </div>

      <div className="rounded-xl border border-line bg-panel p-3 sm:p-4">
        {used
          .filter((l) => on.has(l))
          .map((l) => (
            <div
              key={l}
              className="grid gap-1 py-1.5 sm:grid-cols-[11rem_1fr] sm:items-center sm:gap-3"
            >
              <span className="text-xs text-ink-soft">{c.lanes[l]}</span>
              <div className="relative h-6">
                <span
                  aria-hidden
                  className="absolute inset-x-0 top-1/2 h-px bg-line"
                />
                {ticks.map((t) => (
                  <span
                    key={t.year}
                    aria-hidden
                    className="absolute inset-y-0 w-px bg-line"
                    style={{ left: `${t.x * 100}%` }}
                  />
                ))}
                {placed
                  .filter((p) => p.lanes.includes(l))
                  .map((p) => {
                    const chosen = p.f.accession === pick;
                    const big = p.f.form === "10-K";
                    return (
                      <button
                        key={p.f.accession}
                        type="button"
                        aria-label={`${c.forms[p.f.form]}, ${fmt(p.f.filed)}`}
                        aria-pressed={chosen}
                        onClick={() => setPick(p.f.accession)}
                        className={`absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full transition-transform hover:scale-150 focus-visible:scale-150 ${
                          big ? "size-3.5" : "size-2.5"
                        } ${DOT[l]} ${chosen ? "z-10 scale-150 ring-2 ring-ink ring-offset-2 ring-offset-panel" : ""}`}
                        style={{ left: `${p.x * 100}%` }}
                      />
                    );
                  })}
              </div>
            </div>
          ))}
        {/* Year labels under the lanes. */}
        <div className="grid sm:grid-cols-[11rem_1fr] sm:gap-3">
          <span />
          <div className="relative h-5 text-[11px] text-ink-soft tabular-nums">
            {ticks.map((t) => (
              <span
                key={t.year}
                className="absolute -translate-x-1/2"
                style={{ left: `${t.x * 100}%` }}
              >
                {t.year}
              </span>
            ))}
          </div>
        </div>
      </div>

      {read.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 text-sm">
          <span className="text-ink-soft">{c.reading.jump(read.length)}</span>
          {read.map((p) => (
            <button
              key={p.f.accession}
              type="button"
              aria-pressed={p.f.accession === pick}
              onClick={() => {
                if (!p.lanes.some((l) => on.has(l)))
                  setOn(new Set([...on, ...p.lanes]));
                setPick(p.f.accession);
              }}
              className="min-h-8 rounded-full border border-line px-2.5 py-0.5 tabular-nums hover:border-ink aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-paper"
            >
              {fmt(p.f.filed)}
            </button>
          ))}
        </div>
      )}

      {/* What the picked dot is. aria-live: screen readers hear the new pick. */}
      <div
        aria-live="polite"
        className="flex flex-col gap-3 rounded-xl border border-line p-4"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          {sel ? (
            <div className="flex flex-col gap-1.5">
              <p className="font-mono text-xs text-ink-soft">
                {fmt(sel.filed)} · {c.forms[sel.form]}
              </p>
              {sel.form === "8-K" && (
                <ul className="flex flex-wrap gap-1.5">
                  {sel.items
                    .filter((i) => i !== "9.01")
                    .map((i) => (
                      <li
                        key={i}
                        className={`rounded-full border px-2 py-0.5 text-sm ${
                          lanesOf({ form: "8-K", items: [i] })[0] === "risk"
                            ? "border-[var(--heat-5-border)] bg-[var(--heat-5-bg)] text-[var(--heat-5-text)]"
                            : "border-line"
                        }`}
                      >
                        {c.items[i] ?? `Item ${i}`}
                      </li>
                    ))}
                  {sel.items.every((i) => i === "9.01") && (
                    <li className="text-sm text-ink-soft">{c.lanes.other}</li>
                  )}
                </ul>
              )}
              {sel.form === "10-K" && (
                <p className="text-sm">
                  {sel.change
                    ? c.change(
                        sel.change.added,
                        sel.change.changed,
                        sel.change.body,
                      )
                    : c.noChange}
                </p>
              )}
              <a
                href={sel.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex w-fit items-center gap-1 py-1 text-sm underline underline-offset-4 hover:text-ink-soft"
              >
                {c.open}
                <ArrowUpRight aria-hidden className="size-3.5" />
              </a>
            </div>
          ) : (
            <p className="text-sm text-ink-soft">{c.pick}</p>
          )}
          <div className="flex shrink-0 gap-2">
            <button
              type="button"
              disabled={at >= visible.length - 1}
              onClick={() => setPick(visible[at + 1].f.accession)}
              className="inline-flex min-h-8 items-center gap-1 rounded-full border border-line px-3 text-sm disabled:opacity-40"
            >
              <ChevronLeft aria-hidden className="size-4" />
              {c.prev}
            </button>
            <button
              type="button"
              disabled={at <= 0}
              onClick={() => setPick(visible[at - 1].f.accession)}
              className="inline-flex min-h-8 items-center gap-1 rounded-full border border-line px-3 text-sm disabled:opacity-40"
            >
              {c.next}
              <ChevronRight aria-hidden className="size-4" />
            </button>
          </div>
        </div>
        {sel?.reading && <EventReading r={sel.reading} lang={lang} />}
      </div>
      <p className="text-xs text-ink-soft">
        {c.count(filings.length)} · {c.note}
      </p>
    </section>
  );
}
