"use client";
// [CODE] The country risk map (/countries, decision 009): a tile map (one square per country,
// placed roughly where it sits on the globe: no map data to download), a detail panel and a table
// with the same numbers (readable without the map). All numbers come from lib/countries.ts.
import { ExternalLink, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { COUNTRIES, countryByKey, LENS_TOPICS, topicMix, type CountryData, type CountryStat } from "@/lib/countries";
import { COUNTRIES_COPY } from "@/lib/countries-copy";
import type { CountryQuote } from "@/lib/data";
import { heatOf, tileStyle } from "@/lib/heat";
import { localePath, NUMBER_LOCALE, sectorName, topicName, type Locale } from "@/lib/i18n";

type Props = { lang: Locale; data: CountryData; quotes: Record<string, CountryQuote>; topicNames: Record<string, string> };
type Metric = "companies" | "fresh";

const COLS = Math.max(...COUNTRIES.map((c) => c.x)) + 1;
const ROWS = Math.max(...COUNTRIES.map((c) => c.y)) + 1;

export default function CountryMap({ lang, data, quotes, topicNames }: Props) {
  const t = COUNTRIES_COPY[lang];
  const [metric, setMetric] = useState<Metric>("companies");
  const [sel, setSel] = useState<string | null>(data.stats[0]?.companies.length ? data.stats[0].key : null);
  const statOf = new Map(data.stats.map((s) => [s.key, s]));
  const pct = new Intl.NumberFormat(NUMBER_LOCALE[lang], { style: "percent", maximumFractionDigits: 0 });
  const name = (key: string) => countryByKey.get(key)?.name[lang] ?? key;
  const maxFresh = Math.max(1, ...data.stats.map((s) => s.newCompanies.length));

  // Heat step per tile: share of companies (site-wide bands), or new text relative to the top country.
  const stepOf = (s: CountryStat): number => {
    if (metric === "companies") return s.companies.length ? heatOf(s.share * 100).step : 0;
    const n = s.newCompanies.length;
    return n ? Math.min(5, Math.max(1, Math.ceil((n / maxFresh) * 5))) : 0;
  };
  const valueOf = (s: CountryStat) => (metric === "companies" ? s.companies.length : s.newCompanies.length);
  const shown = data.stats.filter((s) => s.companies.length > 0);
  const current = sel ? statOf.get(sel) ?? null : null;

  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <span className="text-ink-soft">{t.metric}</span>
          <div role="radiogroup" aria-label={t.metric} className="flex rounded-full border border-line p-0.5">
            {(["companies", "fresh"] as Metric[]).map((m) => (
              <button key={m} type="button" role="radio" aria-checked={metric === m} onClick={() => setMetric(m)}
                className="min-h-9 rounded-full px-3 text-ink-soft aria-checked:bg-ink aria-checked:text-paper">
                {t.metrics[m]}
              </button>
            ))}
          </div>
          <span className="text-xs text-ink-soft">{t.metricHelp[metric]}</span>
        </div>

        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
          {/* ---- The tile map ---- */}
          <div className="overflow-x-auto rounded-lg border border-line bg-panel p-3 sm:p-4">
            <div
              role="group"
              aria-label={t.mapLabel}
              className="grid min-w-[560px] gap-1"
              style={{ gridTemplateColumns: `repeat(${COLS}, minmax(0, 1fr))`, gridTemplateRows: `repeat(${ROWS}, auto)` }}
            >
              {COUNTRIES.map((c) => {
                const s = statOf.get(c.key)!;
                const step = stepOf(s);
                const v = valueOf(s);
                return (
                  <button
                    key={c.key}
                    type="button"
                    onClick={() => setSel(c.key)}
                    aria-pressed={sel === c.key}
                    aria-label={t.tileLabel(c.name[lang], s.companies.length, s.newCompanies.length)}
                    title={t.tileLabel(c.name[lang], s.companies.length, s.newCompanies.length)}
                    style={{ gridColumn: c.x + 1, gridRow: c.y + 1, ...(step ? tileStyle(step) : {}) }}
                    className={`flex aspect-square flex-col items-center justify-center rounded-md border text-center leading-none transition-transform hover:scale-105 aria-pressed:ring-2 aria-pressed:ring-ink ${step ? "" : "border-line bg-off text-ink-soft/60"}`}
                  >
                    <span className="font-mono text-[11px] font-semibold sm:text-xs">{c.key}</span>
                    <span className="mt-0.5 text-[10px] tabular-nums sm:text-[11px]">{v || ""}</span>
                  </button>
                );
              })}
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-soft">
              <span className="flex items-center gap-1.5"><span className="size-3 rounded-sm border border-line bg-off" /> {t.legendNone}</span>
              {metric === "companies"
                ? t.bands.map((label, i) => (
                    <span key={label} className="flex items-center gap-1.5"><span className="size-3 rounded-sm border" style={tileStyle(i + 1)} /> {label}</span>
                  ))
                : [1, 2, 3, 4, 5].map((i) => (
                    <span key={i} className="flex items-center gap-1.5"><span className="size-3 rounded-sm border" style={tileStyle(i)} /> {i === 1 ? "1" : i === 5 ? `${maxFresh}` : ""}</span>
                  ))}
            </div>
          </div>

          {/* ---- Detail panel ---- */}
          <div aria-live="polite">
            {current && current.companies.length ? (
              <Detail lang={lang} s={current} q={quotes[current.key]} total={data.total} matched={data.matched}
                name={name(current.key)} pct={pct.format(current.share)} topicNames={topicNames} onClose={() => setSel(null)} />
            ) : current ? (
              <div className="rounded-lg border border-line p-5 text-ink-soft"><b className="text-ink">{name(current.key)}</b>, {t.legendNone}</div>
            ) : (
              <p className="rounded-lg border border-dashed border-line p-5 text-ink-soft">{t.pick}</p>
            )}
          </div>
        </div>
      </div>

      {/* ---- Table: every number of the map, readable without colours ---- */}
      <section aria-labelledby="table-title" className="flex flex-col gap-3">
        <h2 id="table-title" className="text-[28px] leading-tight tracking-tight">{t.table}</h2>
        <p className="text-sm text-ink-soft">{t.tableHelp}</p>
        <div className="overflow-x-auto rounded-lg border border-line">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead className="border-b border-line bg-panel text-ink-soft">
              <tr>
                <th scope="col" className="sticky left-0 z-[1] bg-panel px-3 py-2.5 font-medium">{t.country}</th>
                <th scope="col" className="w-[34%] px-3 py-2.5 font-medium">{t.colCompanies}</th>
                <th scope="col" className="px-3 py-2.5 text-right font-medium">{t.colShare}</th>
                <th scope="col" className="px-3 py-2.5 text-right font-medium">{t.colFresh}</th>
                <th scope="col" className="px-3 py-2.5 text-right font-medium" title={t.changeHelp(data.matched)}>{t.colChange}</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((s) => {
                const diff = s.after - s.before;
                return (
                  <tr key={s.key} onClick={() => setSel(s.key)} className={`cursor-pointer border-b border-line last:border-0 hover:bg-off ${sel === s.key ? "bg-off" : ""}`}>
                    <th scope="row" className={`sticky left-0 z-[1] px-3 py-2 font-normal ${sel === s.key ? "bg-off" : "bg-paper"}`}>
                      <button type="button" onClick={() => setSel(s.key)} className="text-left whitespace-nowrap hover:underline">{name(s.key)}</button>
                    </th>
                    <td className="px-3 py-2">
                      <div className="flex items-center gap-2">
                        <span className="relative block h-2 flex-1 rounded-full bg-off">
                          <span className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${(s.companies.length / shown[0].companies.length) * 100}%`, background: `var(--heat-${heatOf(s.share * 100).step})` }} />
                        </span>
                        <span className="w-6 text-right tabular-nums">{s.companies.length}</span>
                      </div>
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums">{pct.format(s.share)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{s.newCompanies.length || "—"}</td>
                    <td className={`px-3 py-2 text-right tabular-nums ${diff > 0 ? "text-heat-4" : diff < 0 ? "text-heat-1" : "text-ink-soft"}`}>
                      {diff > 0 ? `+${diff}` : diff < 0 ? diff : "0"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function Detail({ lang, s, q, total, matched, name, pct, topicNames, onClose }: {
  lang: Locale; s: CountryStat; q: CountryQuote | undefined; total: number; matched: number; name: string; pct: string;
  topicNames: Record<string, string>; onClose: () => void;
}) {
  const t = COUNTRIES_COPY[lang];
  const tn = (slug: string) => topicName(lang, slug, topicNames[slug] ?? slug);
  const mix = topicMix(s, 6).toSorted((a, b) => Number(LENS_TOPICS.includes(b.slug)) - Number(LENS_TOPICS.includes(a.slug)) || b.share - a.share);
  const nf = new Intl.NumberFormat(NUMBER_LOCALE[lang], { style: "percent", maximumFractionDigits: 0 });
  const sectors = Object.entries(s.sectors).toSorted((a, b) => b[1] - a[1]);
  const [full, setFull] = useState(false);
  const text = q?.text ?? "";
  const long = text.length > 420;

  return (
    <section aria-labelledby="country-title" className="flex flex-col gap-4 rounded-lg border border-ink/30 bg-panel p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 id="country-title" className="text-2xl leading-tight font-semibold">{name}</h2>
          <p className="mt-1 text-sm text-ink-soft">{t.namedBy(s.companies.length, total, pct)}, {t.paragraphs(s.paragraphs)}</p>
        </div>
        <button type="button" onClick={onClose} aria-label={t.close} title={t.close} className="grid size-9 shrink-0 place-items-center rounded-full border border-line text-ink-soft hover:text-ink">
          <X className="size-4" aria-hidden />
        </button>
      </div>

      {s.newParagraphs > 0 && <p className="text-sm text-heat-4">{t.newText(s.newParagraphs, s.newCompanies.length)}</p>}

      <div className="flex flex-col gap-1.5">
        <h3 className="text-sm font-semibold">{t.change}</h3>
        <p className="text-sm"><span className="tabular-nums">{s.before}</span> → <b className="tabular-nums">{s.after}</b> <span className="text-xs text-ink-soft">({t.changeHelp(matched)})</span></p>
        {s.started.length > 0 && <p className="text-xs text-ink-soft"><b className="text-ink">{t.started}:</b> {s.started.join(", ")}</p>}
        {s.stopped.length > 0 && <p className="text-xs text-ink-soft"><b className="text-ink">{t.stopped}:</b> {s.stopped.join(", ")}</p>}
      </div>

      {mix.length > 0 && (
        <div className="flex flex-col gap-1.5">
          <h3 className="text-sm font-semibold" title={t.howHelp}>{t.how}</h3>
          <ul className="flex flex-col gap-1">
            {mix.map((m) => (
              <li key={m.slug} className="grid grid-cols-[minmax(0,9rem)_1fr_2.5rem] items-center gap-2 text-xs">
                <span className="truncate">{tn(m.slug)}</span>
                <span className="relative block h-1.5 rounded-full bg-off">
                  <span className="absolute inset-y-0 left-0 rounded-full bg-heat-3" style={{ width: `${m.share * 100}%` }} />
                </span>
                <span className="text-right tabular-nums text-ink-soft">{nf.format(m.share)}</span>
              </li>
            ))}
          </ul>
          <p className="text-xs text-ink-soft">{t.howHelp}</p>
        </div>
      )}

      <div className="flex flex-col gap-1.5">
        <h3 className="text-sm font-semibold">{t.companies}</h3>
        <div className="flex flex-wrap gap-1">
          {s.companies.map((tk) => (
            <Link key={tk} href={localePath(lang, `/company/${tk}`)}
              className={`rounded-full border px-2 py-0.5 font-mono text-xs hover:border-ink/50 hover:text-ink ${s.newCompanies.includes(tk) ? "border-heat-4/60 text-heat-4" : "border-line text-ink-soft"}`}>
              {tk}
            </Link>
          ))}
        </div>
        <p className="text-xs text-ink-soft">{t.sectors}: {sectors.map(([sec, n]) => `${sectorName(lang, sec)} ${n}`).join(", ")}</p>
      </div>

      {q && text && (
        <figure className="flex flex-col gap-2 border-l-2 border-heat-3 pl-3">
          <figcaption className="text-xs text-ink-soft">
            {t.quote}, {t.quoteFrom(q.ticker, q.year)}
            {q.status === "new" && <span className="ml-2 text-heat-4">{t.newBadge}</span>}
          </figcaption>
          <blockquote className="text-sm leading-relaxed">“{full || !long ? text : `${text.slice(0, 400).replace(/\s+\S*$/, "")}…`}”</blockquote>
          <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs">
            {long && <button type="button" onClick={() => setFull(!full)} aria-expanded={full} className="whitespace-nowrap text-ink-soft underline underline-offset-4 hover:text-ink">{full ? t.showLess : t.showMore}</button>}
            {q.url && (
              <a href={q.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-ink-soft underline underline-offset-4 hover:text-ink">
                {t.openFiling} <ExternalLink className="size-3" aria-hidden />
              </a>
            )}
          </div>
        </figure>
      )}
    </section>
  );
}
