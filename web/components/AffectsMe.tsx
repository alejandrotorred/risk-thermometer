"use client";
// [CODE] "Which risks affect me?" (lib/affects.ts, text in lib/affects-copy.ts). Three taps:
// the sector you work in, companies in your life, your country (optional). Everything runs in
// this browser; the choices are kept in localStorage so the page remembers them, and are never
// sent to the server, put in the URL or counted by analytics.
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, X } from "lucide-react";
import CompanyLogo from "@/components/CompanyLogo";
import RiskArt from "@/components/RiskArt";
import { matchCompanies } from "@/components/CompanyFinder";
import { affects, groupOf, MAX_PICKS, SMALL_GROUP, type GridLike, type Level } from "@/lib/affects";
import { AFFECTS_COPY } from "@/lib/affects-copy";
import { explainerFor } from "@/lib/topic-explainers";
import { localePath, sectorName, type Locale } from "@/lib/i18n";

export type Quote = { ticker: string; year: number; url: string | null; text: string };
export type CountryRow = { key: string; name: string; companies: number; topics: string[] };

type Saved = { sector: string | null; picked: string[]; country: string | null };
const KEY = "rt-affects-v1";
const TOP = 5;

const LEVEL_STYLE: Record<Level, string> = {
  more: "border-heat-4 text-heat-4",
  same: "border-line text-ink-soft",
  less: "border-heat-1 text-heat-1",
};

function load(): Saved | null {
  try {
    const x = JSON.parse(window.localStorage.getItem(KEY) ?? "null");
    if (!x || typeof x !== "object") return null;
    return {
      sector: typeof x.sector === "string" ? x.sector : null,
      picked: Array.isArray(x.picked) ? x.picked.filter((t: unknown) => typeof t === "string").slice(0, MAX_PICKS) : [],
      country: typeof x.country === "string" ? x.country : null,
    };
  } catch {
    return null;
  }
}

export default function AffectsMe({
  grid,
  quotes,
  countries,
  total,
  lang,
}: {
  grid: GridLike;
  quotes: Record<string, Quote[]>;
  countries: CountryRow[];
  total: number;
  lang: Locale;
}) {
  const t = AFFECTS_COPY[lang];
  const [sector, setSector] = useState<string | null>(null);
  const [picked, setPicked] = useState<string[]>([]);
  const [country, setCountry] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [loaded, setLoaded] = useState(false);

  // Remember the choices in this browser only.
  useEffect(() => {
    const s = load();
    /* eslint-disable react-hooks/set-state-in-effect -- localStorage exists only after the first paint */
    if (s) {
      setSector(s.sector);
      setPicked(s.picked.filter((x) => grid.companies.some((c) => c.ticker === x)));
      setCountry(s.country);
    }
    setLoaded(true);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [grid.companies]);
  useEffect(() => {
    if (!loaded) return;
    try {
      window.localStorage.setItem(KEY, JSON.stringify({ sector, picked, country }));
    } catch {
      /* private window: fine, it just forgets */
    }
  }, [loaded, sector, picked, country]);

  const sectors = useMemo(() => {
    const n = new Map<string, number>();
    for (const c of grid.companies) n.set(c.sector, (n.get(c.sector) ?? 0) + 1);
    return [...n].toSorted((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }, [grid.companies]);
  const nameOf = useMemo(() => new Map(grid.companies.map((c) => [c.ticker, c.name])), [grid.companies]);
  const hits = useMemo(
    () => matchCompanies(grid.companies.filter((c) => !picked.includes(c.ticker)), q, 6),
    [grid.companies, picked, q],
  );
  const group = useMemo(() => groupOf(grid, sector, picked), [grid, sector, picked]);
  const results = useMemo(() => affects(grid, group), [grid, group]);
  const top = results.filter((r) => r.added > 0).slice(0, TOP);
  const fmtList = (xs: string[]) => new Intl.ListFormat(lang, { style: "long", type: "conjunction" }).format(xs);
  const pct = (x: number) => Math.round(x * 100);
  const c = countries.find((x) => x.key === country);
  const used = new Set<string>(); // quotes already shown in this render
  const topicLabel = (slug: string) => grid.topics.find((x) => x.slug === slug)?.name ?? slug;

  const pick = (ticker: string) => {
    if (picked.length >= MAX_PICKS || picked.includes(ticker)) return;
    setPicked([...picked, ticker]);
    setQ("");
  };

  return (
    <div className="grid gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
      {/* The three questions */}
      <div className="flex flex-col gap-10">
        <fieldset>
          <legend className="text-xl font-semibold tracking-tight">1. {t.step1}</legend>
          <p className="mt-1 text-sm text-ink-soft">{t.step1Hint}</p>
          <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
            {sectors.map(([s, n]) => (
              <button
                key={s}
                type="button"
                aria-pressed={sector === s}
                onClick={() => setSector(sector === s ? null : s)}
                className="flex flex-col rounded-md border border-line bg-panel px-3 py-2 text-left transition-colors hover:border-ink-soft aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-paper"
              >
                <span className="flex items-baseline justify-between gap-2 font-semibold">
                  {sectorName(lang, s)}
                  <span className="text-xs font-normal opacity-75">{t.sectorCount(n)}</span>
                </span>
                <span className="text-xs opacity-80">{t.jobs[s] ?? ""}</span>
              </button>
            ))}
            <button
              type="button"
              aria-pressed={sector === null}
              onClick={() => setSector(null)}
              className="rounded-md border border-dashed border-line px-3 py-2 text-left text-sm text-ink-soft hover:border-ink-soft aria-pressed:border-ink aria-pressed:text-ink"
            >
              {t.notSure}
            </button>
          </div>
        </fieldset>

        <div>
          <h2 className="text-xl font-semibold tracking-tight">2. {t.step2}</h2>
          <p className="mt-1 text-sm text-ink-soft">{t.step2Hint(MAX_PICKS)}</p>
          {picked.length > 0 && (
            <ul className="mt-3 flex flex-wrap gap-2">
              {picked.map((tk) => (
                <li key={tk}>
                  <button
                    type="button"
                    onClick={() => setPicked(picked.filter((x) => x !== tk))}
                    aria-label={t.remove(nameOf.get(tk) ?? tk)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-ink bg-panel py-1 pr-2 pl-1.5 text-sm"
                  >
                    <CompanyLogo ticker={tk} className="size-4" />
                    {nameOf.get(tk)}
                    <X aria-hidden className="size-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
          {picked.length < MAX_PICKS && (
            <div className="mt-3">
              <label htmlFor="affects-co" className="sr-only">{t.search}</label>
              <input
                id="affects-co"
                type="search"
                value={q}
                autoComplete="off"
                placeholder={t.search}
                onChange={(e) => setQ(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && hits[0]) {
                    e.preventDefault();
                    pick(hits[0].ticker);
                  }
                }}
                className="min-h-11 w-full rounded-md border border-line bg-paper px-3.5 text-ink placeholder:text-ink-soft/70 focus:border-ink-soft"
              />
              {hits.length > 0 && (
                <ul className="mt-2 flex flex-wrap gap-2">
                  {hits.map((h) => (
                    <li key={h.ticker}>
                      <button
                        type="button"
                        onClick={() => pick(h.ticker)}
                        className="inline-flex items-center gap-1.5 rounded-full border border-line bg-panel px-2.5 py-1 text-sm hover:border-ink-soft"
                      >
                        <CompanyLogo ticker={h.ticker} className="size-4" />
                        {h.name}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        <div>
          <label htmlFor="affects-country" className="text-xl font-semibold tracking-tight">3. {t.step3}</label>
          <p className="mt-1 text-sm text-ink-soft">{t.step3Hint}</p>
          <select
            id="affects-country"
            value={country ?? ""}
            onChange={(e) => setCountry(e.target.value || null)}
            className="mt-3 min-h-11 w-full rounded-md border border-line bg-paper px-3 text-ink"
          >
            <option value="">{t.noCountry}</option>
            {countries.toSorted((a, b) => a.name.localeCompare(b.name, lang)).map((x) => (
              <option key={x.key} value={x.key}>{x.name}</option>
            ))}
          </select>
        </div>

        {(sector || picked.length > 0 || country) && (
          <button
            type="button"
            onClick={() => {
              setSector(null);
              setPicked([]);
              setCountry(null);
            }}
            className="w-fit text-sm text-ink-soft underline underline-offset-4 hover:text-ink"
          >
            {t.reset}
          </button>
        )}
      </div>

      {/* The answer */}
      <section aria-live="polite" aria-label={t.headline} className="flex flex-col gap-6">
        <p className="rounded-sm border-l-4 border-ink bg-panel px-4 py-3 text-sm">{t.disclaimer}</p>

        {group.length === 0 ? (
          <p className="text-ink-soft">{t.empty}</p>
        ) : (
          <>
            <div>
              <p className="text-sm text-ink-soft">
                {t.basedOn(group.length)}
                {group.length < SMALL_GROUP && <span className="text-heat-4"> · {t.small}</span>}
              </p>
              {top.length > 0 && (
                <div className="mt-2">
                  <p className="font-semibold">{t.headline}</p>
                  <ol className="mt-1 flex flex-wrap gap-x-5 gap-y-1 font-display text-[clamp(22px,2.6vw,30px)] leading-tight font-medium tracking-tight">
                    {top.slice(0, 3).map((r, i) => (
                      <li key={r.slug}>
                        <span className="text-ink-soft">{i + 1}.</span> {r.name}
                      </li>
                    ))}
                  </ol>
                </div>
              )}
            </div>

            <ol className="flex flex-col gap-4">
              {top.map((r) => {
                const why = explainerFor(lang, r.slug)?.why;
                // One quote per card, never the same paragraph twice (one paragraph can carry
                // several risk labels). From a company in the group when possible.
                const list = (quotes[r.slug] ?? []).filter((x) => !used.has(x.text));
                const quote = list.find((x) => group.includes(x.ticker)) ?? list[0];
                if (quote) used.add(quote.text);
                const names = r.addedBy.slice(0, 4).map((x) => nameOf.get(x) ?? x);
                return (
                  <li key={r.slug} className="rounded-2xl border border-line bg-panel p-4 sm:p-5">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                      <RiskArt slug={r.slug} className="size-9 shrink-0" />
                      <h3 className="text-lg font-semibold">{r.name}</h3>
                      <span className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${LEVEL_STYLE[r.level]}`}>
                        {t.level[r.level]}
                      </span>
                    </div>
                    <p className="mt-3 font-medium tabular-nums">{t.added(r.added, r.group)}</p>
                    <p className="text-sm text-ink-soft tabular-nums">
                      {t.mentioned(r.mentioned, r.group)} · {t.compare(pct(r.allShare))}
                    </p>
                    {names.length > 0 && <p className="mt-1 text-sm text-ink-soft">{t.including(fmtList(names))}</p>}
                    {why && (
                      <p className="mt-3 text-sm">
                        <b className="font-semibold">{t.meaning}:</b> {why}
                      </p>
                    )}
                    {quote && (
                      <blockquote className="mt-3 border-l-2 border-mark pl-3 text-sm text-ink-soft">
                        <p className="line-clamp-4">“{quote.text}”</p>
                        <footer className="mt-1 text-xs">
                          {quote.url ? (
                            <a href={quote.url} target="_blank" rel="noreferrer" className="underline underline-offset-4 hover:text-ink">
                              {t.quoteFrom(nameOf.get(quote.ticker) ?? quote.ticker, quote.year)}
                            </a>
                          ) : (
                            t.quoteFrom(nameOf.get(quote.ticker) ?? quote.ticker, quote.year)
                          )}
                        </footer>
                      </blockquote>
                    )}
                    <Link
                      href={localePath(lang, `/risks#${r.slug}`)}
                      className="mt-3 inline-block text-sm font-medium underline underline-offset-4 hover:text-heat-4"
                    >
                      {t.readMore} <ArrowRight aria-hidden className="icon-inline" />
                    </Link>
                  </li>
                );
              })}
            </ol>

            <details className="rounded-md border border-line bg-panel px-4 py-3 text-sm">
              <summary className="cursor-pointer font-semibold">{t.expert}</summary>
              <div className="mt-3 overflow-x-auto">
                <table className="w-full text-left tabular-nums">
                  <thead className="text-xs text-ink-soft">
                    <tr>
                      <th className="py-1 pr-3 font-medium">{t.table.risk}</th>
                      <th className="py-1 pr-3 font-medium">{t.table.added}</th>
                      <th className="py-1 pr-3 font-medium">{t.table.mentioned}</th>
                      <th className="py-1 font-medium">{t.table.all}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {results.map((r) => (
                      <tr key={r.slug}>
                        <td className="py-1.5 pr-3">{r.name}</td>
                        <td className="py-1.5 pr-3">{r.added}/{r.group} ({pct(r.share)}%)</td>
                        <td className="py-1.5 pr-3">{r.mentioned}/{r.group}</td>
                        <td className="py-1.5">{pct(r.allShare)}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </details>
          </>
        )}

        {c && (
          <div className="rounded-2xl border border-line bg-panel p-4 text-sm sm:p-5">
            <h3 className="font-semibold">{c.name}</h3>
            {c.companies > 0 ? (
              <p className="mt-1">
                {t.country(c.name, c.companies, total)}
                {c.topics.length > 0 && <>, {t.countryTopics(fmtList(c.topics.map((s) => topicLabel(s).toLowerCase())))}</>}
                {c.topics.length === 0 && "."}
              </p>
            ) : (
              <p className="mt-1">{t.countryNone(c.name)}</p>
            )}
            <Link href={localePath(lang, "/countries")} className="mt-2 inline-block underline underline-offset-4 hover:text-heat-4">
              {t.countryMore} <ArrowRight aria-hidden className="icon-inline" />
            </Link>
          </div>
        )}

        <details className="text-sm text-ink-soft">
          <summary className="cursor-pointer font-semibold text-ink">{t.how}</summary>
          <p className="mt-2 max-w-[65ch]">{t.howText}</p>
        </details>
        <p className="text-xs text-ink-soft">{t.privacy}</p>
      </section>
    </div>
  );
}

