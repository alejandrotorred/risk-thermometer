"use client";
// [CODE] The live 8-K feed on Home (decision 005): risk events from ALL US public companies.
//  - One chip per type of event, with its count. Click a chip to show only that type.
//  - Newest first, 8 at a time ("Show more"). Each event links to the filing on the SEC site;
//    when the company is one of ours (matched by CIK), it also links to its company page.
import CompanyLogo from "@/components/CompanyLogo";
import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { EventFeed as Feed } from "@/lib/data";
import { dict, localePath, NUMBER_LOCALE, type Locale } from "@/lib/i18n";

const PAGE = 8;

// How serious each type is, as a heat step (the site's colour scale, globals.css). Our own
// editorial choice, explained here so it can be argued with: bankruptcy, "past numbers can't
// be trusted" and a material cyberattack are the most serious; a contract ending is the
// mildest. Green (step 1 = safe) is never used: none of these is good news.
const HEAT: Record<string, 2 | 3 | 4 | 5> = {
  "1.03": 5, "1.05": 5, "4.02": 5,
  "2.04": 4, "2.06": 4,
  "2.05": 3, "3.01": 3, "4.01": 3,
  "1.02": 2,
};
const chipStyle = (item: string) => {
  const n = HEAT[item] ?? 2;
  return { color: `var(--heat-${n})`, background: `var(--heat-${n}-bg)`, borderColor: `var(--heat-${n}-border)` };
};

/** "CENTURY CASINOS INC /CO/" -> "Century Casinos Inc". The SEC often writes names in capitals
 *  with a state tag at the end; mixed-case names are kept as they are. */
function displayName(sec: string): string {
  const name = sec.replace(/\s*\/[A-Z]{2,3}\/?\s*$/, "").trim();
  if (name !== name.toUpperCase()) return name;
  return name.toLowerCase().replace(/(^|[\s(&-])(\p{L})/gu, (_, sep, ch) => sep + ch.toUpperCase());
}

export default function EventFeed({ feed, lang }: { feed: Feed; lang: Locale }) {
  const t = dict(lang).events;
  const [type, setType] = useState<string | null>(null);
  const [shown, setShown] = useState(PAGE);

  const label = (item: string) =>
    t.itemNames[item] ?? feed.types.find((x) => x.item === item)?.label ?? item;

  // Count per type, biggest first; types with 0 events are left out of the chips.
  const counts = useMemo(() => {
    const c = new Map<string, number>();
    for (const e of feed.events) for (const i of e.items) c.set(i, (c.get(i) ?? 0) + 1);
    return [...c].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }, [feed.events]);

  const list = type ? feed.events.filter((e) => e.items.includes(type)) : feed.events;
  const filings = feed.days.reduce((s, d) => s + d.n8k, 0);
  // Dates are plain days ("2026-11-16"). Read them in UTC so server and browser agree.
  const fmtDay = (d: string) =>
    new Date(`${d}T00:00:00Z`).toLocaleDateString(NUMBER_LOCALE[lang], { day: "numeric", month: "short", timeZone: "UTC" });

  const pick = (item: string | null) => {
    setType(item);
    setShown(PAGE);
  };

  return (
    <div>
      <p className="mb-6 max-w-[62ch] text-ink-soft">
        {t.intro(feed.events.length, filings.toLocaleString(NUMBER_LOCALE[lang]), feed.days.length)}
      </p>

      <div role="group" aria-label={t.filter} className="mb-6 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => pick(null)}
          aria-pressed={type === null}
          className="rounded-full border border-line px-3 py-1 text-sm text-ink-soft aria-pressed:border-ink aria-pressed:text-ink"
        >
          {t.all} <span className="tabular-nums">{feed.events.length}</span>
        </button>
        {counts.map(([item, n]) => (
          <button
            key={item}
            type="button"
            onClick={() => pick(type === item ? null : item)}
            aria-pressed={type === item}
            style={chipStyle(item)}
            className="rounded-full border px-3 py-1 text-sm opacity-70 transition-opacity hover:opacity-100 aria-pressed:opacity-100 aria-pressed:ring-1 aria-pressed:ring-current"
          >
            {label(item)} <span className="tabular-nums">{n}</span>
          </button>
        ))}
      </div>

      {/* What the chip colours mean (Green is never used: none of these events is good news). */}
      <div className="-mt-3 mb-6 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-ink-soft">
        <span className="font-semibold">{t.severityTitle}</span>
        {[5, 4, 3, 2].map((n) => (
          <span key={n} className="flex items-center gap-1.5">
            <span aria-hidden className="size-2.5 rounded-full" style={{ background: `var(--heat-${n})` }} />
            {t.severity[n]}
          </span>
        ))}
      </div>

      {list.length === 0 ? (
        <p className="text-ink-soft">{t.empty}</p>
      ) : (
        <ul className="divide-y divide-line border-y border-line">
          {list.slice(0, shown).map((e) => (
            <li key={e.accession} className="grid gap-x-6 gap-y-1.5 py-3 sm:grid-cols-[64px_1fr_auto] sm:items-baseline">
              <time dateTime={e.filed} className="text-sm text-ink-soft tabular-nums">
                {fmtDay(e.filed)}
              </time>
              <div className="flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-1.5">
                <span className="flex items-center gap-2 font-medium break-words" title={e.company}>
                  {e.ticker && <CompanyLogo ticker={e.ticker} className="size-4" />}
                  {displayName(e.company)}
                </span>
                {e.ticker && (
                  <Link
                    href={localePath(lang, `/company/${e.ticker}`)}
                    className="text-xs font-semibold tracking-wide text-heat-3 underline underline-offset-4"
                  >
                    {t.ours}: {e.ticker}
                  </Link>
                )}
                {e.items.map((i) => (
                  <span key={i} style={chipStyle(i)} className="rounded-full border px-2 py-0.5 text-xs">
                    {label(i)}
                  </span>
                ))}
              </div>
              <a
                href={e.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-sm text-ink-soft hover:text-ink"
              >
                {t.source}
                <ArrowUpRight aria-hidden className="size-3.5" />
              </a>
            </li>
          ))}
        </ul>
      )}

      {list.length > shown && (
        <button
          type="button"
          onClick={() => setShown((n) => n + PAGE)}
          className="mt-4 rounded-full border border-line px-4 py-1.5 text-sm text-ink-soft hover:text-ink"
        >
          {t.more(Math.min(PAGE, list.length - shown))}
        </button>
      )}

      <p className="mt-6 max-w-[70ch] border-l-2 border-line pl-3 text-sm text-ink-soft">{t.note}</p>
    </div>
  );
}
