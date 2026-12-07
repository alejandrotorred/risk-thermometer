"use client";
// [CODE] The interactive part of the Trends page (/trends): filters, Emerging highlights, the
// risk category explorer, the history of one risk, one company's reports and the sources.
// All the maths is in lib/trends.ts (tested); this file only draws. The data arrives once from
// the server (~1,600 small rows), so every filter change is instant.
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { dict, localePath, NUMBER_LOCALE, sectorName, type Locale } from "@/lib/i18n";
import {
  companyTimeline, defaultFilters, emergingHighlights, filterFilings, MIN_COVERAGE, pairsOf, sectorBreakdown,
  topicChanges, yearRange, yearSeries, type Filters, type Status, type TopicChange, type TrendData, type YearPoint,
} from "@/lib/trends";
import { ArrowUpRight } from "lucide-react";

type Props = { lang: Locale; data: TrendData };
type Sort = "change" | "share" | "name";

const STATUS_STYLE: Record<Status, string> = {
  emerging: "border-heat-5 text-heat-5",
  rising: "border-heat-4 text-heat-4",
  declining: "border-heat-2 text-heat-2",
  persistent: "border-ink-soft/60 text-ink-soft",
  stable: "border-line text-ink-soft",
};

/** Filters <-> the address bar (?from=2024&topic=tariffs-trade), so a view can be shared. */
const KEYS = { from: "from", to: "to", sector: "sector", ticker: "company", topic: "topic", form: "form" } as const;

function readUrl(base: Filters): Filters {
  if (typeof window === "undefined") return base;
  const q = new URLSearchParams(window.location.search);
  const year = (k: string, d: number) => (Number.isFinite(Number(q.get(k))) && q.get(k) ? Number(q.get(k)) : d);
  return {
    from: year(KEYS.from, base.from),
    to: year(KEYS.to, base.to),
    sector: q.get(KEYS.sector) ?? "",
    ticker: (q.get(KEYS.ticker) ?? "").toUpperCase(),
    topic: q.get(KEYS.topic) ?? "",
    form: q.get(KEYS.form) ?? "",
  };
}

function writeUrl(f: Filters, base: Filters) {
  const q = new URLSearchParams();
  for (const [k, name] of Object.entries(KEYS) as [keyof Filters, string][]) {
    if (f[k] !== base[k] && f[k] !== "") q.set(name, String(f[k]));
  }
  const s = q.toString();
  window.history.replaceState(null, "", `${window.location.pathname}${s ? `?${s}` : ""}`);
}

export default function TrendsExplorer({ lang, data }: Props) {
  const d = dict(lang);
  const t = d.trends;
  const base = useMemo(() => defaultFilters(data), [data]);
  const [f, setF] = useState<Filters>(base);
  const [sort, setSort] = useState<Sort>("change");
  // Read the address bar after the first paint (the page itself is pre-built for everyone).
  useEffect(() => {
    const id = setTimeout(() => setF(readUrl(base)), 0);
    return () => clearTimeout(id);
  }, [base]);
  const update = (next: Filters) => {
    setF(next);
    writeUrl(next, base);
  };
  const set = (patch: Partial<Filters>) => update({ ...f, ...patch });

  const nf = (x: number, digits = 1) =>
    x.toLocaleString(NUMBER_LOCALE[lang], { minimumFractionDigits: digits, maximumFractionDigits: digits });
  const [minYear, maxYear] = yearRange(data);
  const years = Array.from({ length: maxYear - minYear + 1 }, (_, i) => minYear + i);
  const sectors = [...new Set(data.filings.map((x) => x.sector))].toSorted((a, b) =>
    sectorName(lang, a).localeCompare(sectorName(lang, b)),
  );
  const companies = [...new Map(data.filings.filter((x) => !f.sector || x.sector === f.sector).map((x) => [x.ticker, x.name]))]
    .toSorted((a, b) => a[1].localeCompare(b[1]));
  const forms = [...new Set(data.filings.map((x) => x.form))];

  const filings = useMemo(() => filterFilings(data, f), [data, f]);
  // The topic filter narrows the history, not the sample: the explorer always lists every risk.
  const { pairs, excluded } = useMemo(() => pairsOf(filings), [filings]);
  const changes = useMemo(() => topicChanges(data, pairs), [data, pairs]);
  const highlights = emergingHighlights(changes);
  const nameOf = new Map(data.topics.map((x) => [x.slug, x.name]));
  const selected = changes.find((c) => c.slug === f.topic) ?? null;
  const company = f.ticker ? data.filings.find((x) => x.ticker === f.ticker) : undefined;

  const sorted = changes.toSorted((a, b) =>
    sort === "name" ? a.name.localeCompare(b.name)
    : sort === "share" ? b.shareAfter - a.shareAfter
    : Math.abs(b.shareAfter - b.shareBefore) - Math.abs(a.shareAfter - a.shareBefore),
  );
  const maxShare = Math.max(1, ...changes.flatMap((c) => [c.shareBefore, c.shareAfter]));
  const scale = Math.ceil(maxShare / 5) * 5;
  const one = excluded.filter((e) => e.reason === "one-filing").length;
  const cov = excluded.length - one;
  const changed = JSON.stringify(f) !== JSON.stringify(base);

  const pick = (slug: string) => {
    set({ topic: slug });
    document.getElementById("trend-detail")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="flex flex-col gap-12">
      {/* ---- Filters ---- */}
      <section aria-label={t.filters} className="flex flex-col gap-3 rounded-xl border border-line bg-panel p-4">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <Select label={t.from} value={String(f.from)} onChange={(v) => set({ from: Number(v), to: Math.max(Number(v), f.to) })}
            options={years.map((y) => [String(y), t.fiscal(y)])} />
          <Select label={t.to} value={String(f.to)} onChange={(v) => set({ to: Number(v), from: Math.min(Number(v), f.from) })}
            options={years.map((y) => [String(y), t.fiscal(y)])} />
          <Select label={t.sector} value={f.sector} onChange={(v) => set({ sector: v, ticker: "" })}
            options={[["", t.allSectors], ...sectors.map((s) => [s, sectorName(lang, s)] as [string, string])]} />
          <Select label={t.company} value={f.ticker} onChange={(v) => set({ ticker: v })}
            options={[["", t.allCompanies], ...companies.map(([tk, name]) => [tk, `${name} (${tk})`] as [string, string])]} />
          <Select label={t.topic} value={f.topic} onChange={(v) => set({ topic: v })}
            options={[["", t.allTopics], ...data.topics.map((x) => [x.slug, x.name] as [string, string])]} />
          <Select label={t.form} value={f.form} onChange={(v) => set({ form: v })}
            options={[["", t.formAnnual], ...forms.filter((x) => x !== "10-K").map((x) => [x, x] as [string, string])]}
            hint={t.formNote} />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-ink-soft">
          <span>{t.formNote}</span>
          {changed && (
            <button type="button" onClick={() => update(base)} className="min-h-9 rounded-full border border-line px-3 hover:border-ink/50 hover:text-ink">
              {t.reset}
            </button>
          )}
        </div>
      </section>

      {/* ---- Sample size: always visible, so nobody reads 7 companies as "the market". ---- */}
      <section aria-live="polite" className="-mt-6 flex flex-col gap-2 border-l-2 border-heat-3 pl-3 text-sm text-ink-soft">
        <p>{t.sample(pairs.length, pairs.length * 2)}</p>
        {excluded.length > 0 && (
          <details>
            <summary className="cursor-pointer">{t.left(one, cov)}</summary>
            <ul className="mt-2 flex flex-wrap gap-1.5">
              {excluded.map((e) => (
                <li key={e.ticker} className="rounded-md border border-line px-2 py-1 text-xs">
                  <b className="font-semibold text-ink">{e.ticker}</b>{" "}
                  {e.reason === "one-filing"
                    ? t.reasonOne
                    : t.reasonCov(...(e.filings.map((x) => Math.round((x.labelled / Math.max(1, x.body)) * 100)) as [number, number]))}
                </li>
              ))}
            </ul>
          </details>
        )}
      </section>

      {pairs.length === 0 ? (
        <section className="flex flex-col gap-2 rounded-xl border border-dashed border-line p-6">
          <h2 className="text-2xl font-semibold">{t.emptyTitle}</h2>
          <p className="text-ink-soft">{t.empty}</p>
        </section>
      ) : (
        <>
          {/* ---- Emerging Risk Trend indicator ---- */}
          <section aria-labelledby="highlights" className="flex flex-col gap-5">
            <div className="flex flex-col gap-2">
              <h2 id="highlights" className="text-[clamp(32px,5vw,48px)] leading-none">{t.highlightsTitle}</h2>
              <p className="max-w-[62ch] text-ink-soft">{t.highlightsText}</p>
            </div>
            {highlights.length === 0 ? (
              <p className="text-ink-soft">{t.noHighlights}</p>
            ) : (
              <ol className="grid grid-cols-[minmax(0,1fr)] gap-4 md:grid-cols-3">
                {highlights.map((c) => (
                  <li key={c.slug}>
                    <button type="button" onClick={() => pick(c.slug)}
                      className="flex h-full w-full flex-col gap-4 rounded-xl border border-line bg-panel p-4 text-left transition hover:border-ink/50">
                      <div className="flex items-start justify-between gap-3">
                        <h3 className="text-xl leading-tight font-semibold">{c.name}</h3>
                        <StatusBadge status={c.status} label={t.status[c.status]} />
                      </div>
                      <ul className="flex flex-wrap gap-1.5">
                        {c.signals.map((s) => (
                          <li key={s} title={t.signalHelp[s]} className="rounded-full bg-heat-5-bg px-2.5 py-1 text-xs font-semibold">
                            ▲ {t.signal[s]}
                          </li>
                        ))}
                      </ul>
                      <dl className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-1.5 text-sm">
                        <Metric label={t.shareLabel} before={`${nf(c.shareBefore)}%`} after={`${nf(c.shareAfter)}%`} />
                        <Metric label={t.cosLabel} before={String(c.cosBefore.length)} after={String(c.cosAfter.length)} />
                        <Metric label={t.strongLabel}
                          before={c.strongBefore === null ? "—" : `${nf(c.strongBefore, 0)}%`}
                          after={c.strongAfter === null ? "—" : `${nf(c.strongAfter, 0)}%`} />
                      </dl>
                      <p className="mt-auto text-xs text-ink-soft">{t.supported(c.companies, c.companies * 2)}</p>
                    </button>
                  </li>
                ))}
              </ol>
            )}
            <ul className="grid grid-cols-[minmax(0,1fr)] gap-x-8 gap-y-1 text-sm text-ink-soft sm:grid-cols-2">
              {Object.entries(t.signalHelp).map(([k, help]) => (
                <li key={k}><b className="font-semibold text-ink">{t.signal[k]}:</b> {help}</li>
              ))}
            </ul>
          </section>

          {/* ---- Risk category explorer (dumbbell chart) ---- */}
          <section aria-labelledby="explorer" className="flex flex-col gap-5">
            <div className="flex flex-col gap-2">
              <h2 id="explorer" className="text-[clamp(28px,4vw,40px)] leading-none">{t.explorerTitle}</h2>
              <p className="max-w-[66ch] text-ink-soft">{t.explorerText}</p>
            </div>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
              <span className="flex items-center gap-1.5 text-ink-soft"><Dot hollow /> {t.previous}</span>
              <span className="flex items-center gap-1.5 text-ink-soft"><Dot /> {t.latest}</span>
              <span className="flex flex-wrap items-center gap-1.5 sm:ml-auto" role="group" aria-label={t.sortBy}>
                <span className="text-ink-soft">{t.sortBy}</span>
                {(["change", "share", "name"] as Sort[]).map((s) => (
                  <button key={s} type="button" aria-pressed={sort === s} onClick={() => setSort(s)}
                    className={`min-h-9 rounded-full border px-3 whitespace-nowrap ${sort === s ? "border-ink bg-ink font-semibold text-paper" : "border-line hover:border-ink/50"}`}>
                    {s === "change" ? t.sortChange : s === "share" ? t.sortShare : t.sortName}
                  </button>
                ))}
              </span>
            </div>
            <ul className="flex flex-col">
              {sorted.map((c) => (
                <DumbbellRow key={c.slug} c={c} scale={scale} active={c.slug === f.topic} onPick={() => pick(c.slug)}
                  status={t.status[c.status]} pp={t.pp(c.shareAfter - c.shareBefore)} nf={nf}
                  sentence={`${c.name}: ${nf(c.shareBefore)}% → ${nf(c.shareAfter)}%, ${c.cosBefore.length} → ${c.cosAfter.length} / ${c.companies}`} />
              ))}
            </ul>
            <div className="flex justify-between text-xs text-ink-soft tabular-nums sm:pr-[156px] sm:pl-[276px]" aria-hidden>
              <span>0%</span><span>{scale / 2}%</span><span>{scale}%</span>
            </div>
          </section>

          {/* ---- History of the selected risk (or all risks) ---- */}
          <section id="trend-detail" aria-labelledby="detail" className="flex scroll-mt-6 flex-col gap-6">
            <h2 id="detail" className="text-[clamp(28px,4vw,40px)] leading-none">
              {selected ? t.detailTitle(selected.name) : t.detailAll}
            </h2>
            {!selected && <p className="text-ink-soft">{t.pickTopic}</p>}
            <TopicHistory data={data} filings={filings} topic={f.topic} lang={lang} nf={nf} />
            {selected && (
              <>
                <SectorChart data={data} pairs={pairs} topic={selected.slug} lang={lang} />
                <CompanyLists c={selected} lang={lang} nameOf={new Map(data.filings.map((x) => [x.ticker, x.name]))} />
                {selected.removed > 0 && <p className="text-sm text-ink-soft">{t.removed(selected.removed)}</p>}
              </>
            )}
          </section>
        </>
      )}

      {/* ---- One company's reports ---- */}
      {company && <CompanyTable data={data} ticker={company.ticker} name={company.name} lang={lang} nameOf={nameOf} focus={f.topic} />}

      {/* ---- Sources ---- */}
      {pairs.length > 0 && (
        <section aria-labelledby="sources" className="flex flex-col gap-3">
          <details>
            <summary className="cursor-pointer">
              <h2 id="sources" className="inline text-2xl font-semibold">{t.sourcesTitle}</h2>
              <span className="ml-2 text-sm text-ink-soft">{t.sourcesText(pairs.length * 2)}</span>
            </summary>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full min-w-[560px] text-left text-sm">
                <thead className="text-ink-soft">
                  <tr className="border-b border-line">
                    <th className="sticky left-0 z-[1] bg-paper py-2 pr-3 font-normal">{t.colCompany}</th>
                    <th className="py-2 pr-3 font-normal">{t.colYear}</th>
                    <th className="py-2 pr-3 font-normal">{t.colFiled}</th>
                    <th className="py-2 pr-3 font-normal">{t.colRead}</th>
                    <th className="py-2 font-normal">{t.colLink}</th>
                  </tr>
                </thead>
                <tbody>
                  {pairs.flatMap((p) => [p.before, p.after]).map((x) => (
                    <tr key={x.id} className="border-b border-line/60">
                      <td className="sticky left-0 z-[1] bg-paper py-2 pr-3">
                        <Link href={localePath(lang, `/company/${x.ticker}`)} className="font-semibold hover:underline">{x.ticker}</Link>{" "}
                        <span className="text-ink-soft">{x.name}</span>
                      </td>
                      <td className="py-2 pr-3 tabular-nums">{x.year}</td>
                      <td className="py-2 pr-3 tabular-nums">{x.filed ?? "—"}</td>
                      <td className="py-2 pr-3 tabular-nums">{Math.round((x.labelled / Math.max(1, x.body)) * 100)}%</td>
                      <td className="py-2">
                        {x.url ? <a href={x.url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">{x.form} <ArrowUpRight aria-hidden className="icon-inline" /></a> : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </section>
      )}

      <p className="max-w-[70ch] border-l-2 border-line pl-3 text-sm text-ink-soft">{t.method(Math.round(MIN_COVERAGE * 100))}</p>
    </div>
  );
}

// ---------------------------------------------------------------------------

function Select({ label, value, onChange, options, hint }: {
  label: string; value: string; onChange: (v: string) => void; options: [string, string][]; hint?: string;
}) {
  return (
    <label className="flex min-w-0 flex-col gap-1 text-sm" title={hint}>
      <span className="text-ink-soft">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)}
        className="min-h-11 w-full min-w-0 truncate rounded-md border border-ink-soft/70 bg-paper px-2 text-ink">
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </label>
  );
}

function StatusBadge({ status, label }: { status: Status; label: string }) {
  return <span className={`shrink-0 rounded-full border px-2 py-0.5 text-xs font-semibold ${STATUS_STYLE[status]}`}>{label}</span>;
}

function Metric({ label, before, after }: { label: string; before: string; after: string }) {
  return (
    <>
      <dt className="text-ink-soft">{label}</dt>
      <dd className="text-right font-semibold tabular-nums">
        <span className="font-normal text-ink-soft">{before}</span> → {after}
      </dd>
    </>
  );
}

function Dot({ hollow }: { hollow?: boolean }) {
  return <span aria-hidden className={`inline-block size-3 rounded-full border-2 border-ink ${hollow ? "bg-paper" : "bg-ink"}`} />;
}

function DumbbellRow({ c, scale, active, onPick, status, pp, sentence, nf }: {
  c: TopicChange; scale: number; active: boolean; onPick: () => void; status: string; pp: string; sentence: string;
  nf: (x: number, digits?: number) => string;
}) {
  const at = (x: number) => `${(x / scale) * 100}%`;
  const lo = Math.min(c.shareBefore, c.shareAfter);
  const hi = Math.max(c.shareBefore, c.shareAfter);
  const up = c.shareAfter > c.shareBefore;
  return (
    <li>
      <button type="button" onClick={onPick} aria-pressed={active} aria-label={sentence}
        className={`grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1.5 border-t border-line px-1 py-2.5 text-left transition sm:grid-cols-[260px_minmax(0,1fr)_140px] ${active ? "bg-ink/5" : "hover:bg-ink/[0.03]"}`}>
        <span className="flex min-w-0 items-center gap-2">
          <span className="truncate font-semibold">{c.name}</span>
          <StatusBadge status={c.status} label={status} />
        </span>
        <span className="text-right text-sm tabular-nums sm:order-last">
          <span className={up ? "font-semibold text-ink" : "text-ink-soft"}>{pp}</span>
          <span className="block text-xs text-ink-soft">{c.cosBefore.length} → {c.cosAfter.length} / {c.companies}</span>
        </span>
        <span className="relative col-span-2 h-4 sm:col-span-1" aria-hidden>
          <span className="absolute inset-x-0 top-1/2 h-px bg-line" />
          <span className={`absolute top-1/2 h-1 -translate-y-1/2 rounded-full ${up ? "bg-heat-4" : "bg-heat-2"}`} style={{ left: at(lo), width: `calc(${at(hi)} - ${at(lo)})` }} />
          <span className="absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-ink bg-paper" style={{ left: at(c.shareBefore) }} title={`${nf(c.shareBefore)}%`} />
          <span className="absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-ink bg-ink" style={{ left: at(c.shareAfter) }} title={`${nf(c.shareAfter)}%`} />
        </span>
      </button>
    </li>
  );
}

/** Three small column charts by fiscal year. A year with no usable filing is an empty, labelled box. */
function TopicHistory({ data, filings, topic, lang, nf }: {
  data: TrendData; filings: ReturnType<typeof filterFilings>; topic: string; lang: Locale; nf: (x: number, digits?: number) => string;
}) {
  const t = dict(lang).trends;
  const pts = yearSeries(data, filings, topic);
  if (pts.length === 0) return null;
  return (
    <div className="flex flex-col gap-3">
      <div>
        <h3 className="text-xl font-semibold">{t.byYearTitle}</h3>
        <p className="max-w-[70ch] text-sm text-ink-soft">{t.byYearText}</p>
      </div>
      <div className={`grid grid-cols-[minmax(0,1fr)] gap-4 ${topic ? "md:grid-cols-3" : "md:grid-cols-1 lg:max-w-[560px]"}`}>
        {topic && <Columns title={t.mentioningTitle} pts={pts} value={(p) => p.mentioning} max={100} fmt={(x) => `${nf(x, 0)}%`} noData={t.noData} n={t.n} />}
        {topic && <Columns title={t.shareTitle} pts={pts} value={(p) => p.share} fmt={(x) => `${nf(x)}%`} noData={t.noData} n={t.n} />}
        <Stacked pts={pts} lang={lang} />
      </div>
    </div>
  );
}

function Columns({ title, pts, value, max, fmt, noData, n }: {
  title: string; pts: YearPoint[]; value: (p: YearPoint) => number | null; max?: number;
  fmt: (x: number) => string; noData: string; n: (n: number) => string;
}) {
  const top = max ?? Math.max(1, ...pts.map((p) => value(p) ?? 0)) * 1.15;
  return (
    <figure className="flex flex-col gap-2 rounded-xl border border-line bg-panel p-3">
      <figcaption className="text-sm font-semibold">{title}</figcaption>
      <div className="flex h-40 items-end gap-2">
        {pts.map((p) => {
          const v = value(p);
          return (
            <div key={p.year} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1">
              {v === null ? (
                <div className="flex h-full w-full items-center justify-center rounded-md border border-dashed border-line text-[11px] text-ink-soft">{noData}</div>
              ) : (
                <>
                  <span className="text-xs font-semibold tabular-nums">{fmt(v)}</span>
                  <div className="w-full max-w-14 rounded-t-md bg-heat-4" style={{ height: `${(v / top) * 100}%`, minHeight: 2 }} />
                </>
              )}
            </div>
          );
        })}
      </div>
      <YearAxis pts={pts} n={n} />
    </figure>
  );
}

function Stacked({ pts, lang }: { pts: YearPoint[]; lang: Locale }) {
  const t = dict(lang).trends;
  const top = Math.max(1, ...pts.map((p) => p.added + p.recurring + p.firstSeen));
  const parts = [
    { k: "added" as const, cls: "bg-heat-5", label: t.newWord },
    { k: "recurring" as const, cls: "bg-heat-2", label: t.recurringWord },
    { k: "firstSeen" as const, cls: "bg-line", label: t.unknownWord },
  ];
  return (
    <figure className="flex flex-col gap-2 rounded-xl border border-line bg-panel p-3">
      <figcaption className="text-sm font-semibold">{t.newVsTitle}</figcaption>
      <div className="flex h-40 items-end gap-2">
        {pts.map((p) => {
          const total = p.added + p.recurring + p.firstSeen;
          return (
            <div key={p.year} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1">
              {p.filings === 0 ? (
                <div className="flex h-full w-full items-center justify-center rounded-md border border-dashed border-line text-[11px] text-ink-soft">{t.noData}</div>
              ) : (
                <>
                  <span className="text-xs font-semibold tabular-nums">{total}</span>
                  <div className="flex w-full max-w-14 flex-col-reverse overflow-hidden rounded-t-md" style={{ height: `${(total / top) * 100}%`, minHeight: 2 }}
                    title={`${t.newWord} ${p.added}, ${t.recurringWord} ${p.recurring}, ${t.unknownWord} ${p.firstSeen}`}>
                    {parts.map((x) => <div key={x.k} className={x.cls} style={{ height: `${total ? (p[x.k] / total) * 100 : 0}%` }} />)}
                  </div>
                </>
              )}
            </div>
          );
        })}
      </div>
      <YearAxis pts={pts} n={t.n} />
      <ul className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-ink-soft">
        {parts.map((x) => <li key={x.k} className="flex items-center gap-1"><span aria-hidden className={`size-2.5 rounded-sm ${x.cls}`} />{x.label}</li>)}
      </ul>
      <p className="text-xs text-ink-soft">{t.newVsText}</p>
    </figure>
  );
}

function YearAxis({ pts, n }: { pts: YearPoint[]; n: (n: number) => string }) {
  return (
    <div className="flex gap-2 border-t border-line pt-1">
      {pts.map((p) => (
        <div key={p.year} className="min-w-0 flex-1 text-center text-xs tabular-nums">
          <div className="font-semibold">{p.year}</div>
          <div className="text-ink-soft">{n(p.filings)}</div>
        </div>
      ))}
    </div>
  );
}

function SectorChart({ data, pairs, topic, lang }: { data: TrendData; pairs: ReturnType<typeof pairsOf>["pairs"]; topic: string; lang: Locale }) {
  const t = dict(lang).trends;
  const rows = sectorBreakdown(data, pairs, topic);
  return (
    <div className="flex flex-col gap-3">
      <div>
        <h3 className="text-xl font-semibold">{t.sectorTitle}</h3>
        <p className="text-sm text-ink-soft">{t.sectorText}</p>
      </div>
      <ul className="grid grid-cols-[minmax(0,1fr)] gap-x-8 sm:grid-cols-2">
        {rows.map((r) => (
          <li key={r.sector} className="flex flex-col gap-1.5 border-t border-line py-2.5">
            <div className="flex items-baseline justify-between gap-3">
              <span className="font-semibold">{sectorName(lang, r.sector)}</span>
              <span className="text-sm tabular-nums"><span className="text-ink-soft">{r.before}</span> → <b>{r.after}</b> / {r.companies}</span>
            </div>
            <div className="relative h-2 rounded-full bg-line" aria-hidden>
              <div className="absolute inset-y-0 left-0 rounded-full bg-ink" style={{ width: `${(r.after / r.companies) * 100}%` }} />
              {r.before > 0 && <div className="absolute inset-y-0 left-0 rounded-full border-2 border-ink-soft bg-paper" style={{ width: `${(r.before / r.companies) * 100}%` }} />}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function CompanyLists({ c, lang, nameOf }: { c: TopicChange; lang: Locale; nameOf: Map<string, string> }) {
  const t = dict(lang).trends;
  const groups: [string, string[]][] = [[t.newCos, c.newCos], [t.droppedCos, c.droppedCos], [t.persistentCos, c.persistentCos]];
  return (
    <div className="flex flex-col gap-3">
      <h3 className="text-xl font-semibold">{t.companiesTitle}</h3>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 md:grid-cols-3">
        {groups.map(([label, list]) => (
          <div key={label} className="flex flex-col gap-2">
            <h4 className="text-sm text-ink-soft">{label} ({list.length})</h4>
            {list.length === 0 ? <p className="text-sm text-ink-soft">{t.none}</p> : (
              <ul className="flex flex-wrap gap-1.5">
                {list.map((tk) => (
                  <li key={tk}>
                    <Link href={localePath(lang, `/company/${tk}`)} title={nameOf.get(tk) ?? tk}
                      className="flex min-h-11 min-w-16 items-center justify-center rounded-md border border-ink/40 px-2.5 text-sm font-semibold tracking-wide transition hover:bg-ink/10">
                      {tk}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function CompanyTable({ data, ticker, name, lang, nameOf, focus }: {
  data: TrendData; ticker: string; name: string; lang: Locale; nameOf: Map<string, string>; focus: string;
}) {
  const t = dict(lang).trends;
  const tl = companyTimeline(data, ticker);
  const topics = data.topics.filter((x) => tl.some((f) => (f.rows.get(x.slug)?.paragraphs ?? 0) > 0));
  return (
    <section aria-labelledby="company-trend" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 id="company-trend" className="text-[clamp(28px,4vw,40px)] leading-none">{t.companyTitle(name)}</h2>
          <p className="mt-2 max-w-[66ch] text-sm text-ink-soft">{t.companyText}</p>
        </div>
        <Link href={localePath(lang, `/company/${ticker}`)} className="text-sm underline underline-offset-2">{t.openCompany}</Link>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[420px] text-left text-sm">
          <thead>
            <tr className="border-b border-line align-bottom">
              <th className="sticky left-0 z-[1] bg-paper py-2 pr-3 font-normal text-ink-soft">{t.topic}</th>
              {tl.map(({ filing: x, usable }) => (
                <th key={x.id} className={`py-2 pr-3 text-right font-normal ${usable ? "" : "opacity-50"}`}>
                  <div className="font-semibold">{t.fiscal(x.year)}</div>
                  <div className="text-xs text-ink-soft">{x.filed ? t.filed(x.filed) : "—"}</div>
                  <div className="text-xs text-ink-soft">{t.labelledPct(Math.round((x.labelled / Math.max(1, x.body)) * 100))}</div>
                  {x.url && <a href={x.url} target="_blank" rel="noopener noreferrer" className="text-xs underline underline-offset-2">{t.openSec} <ArrowUpRight aria-hidden className="icon-inline" /></a>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {topics.map((x) => (
              <tr key={x.slug} className={`border-b border-line/60 ${x.slug === focus ? "bg-ink/5" : ""}`}>
                <td className="sticky left-0 z-[1] max-w-[40vw] bg-paper py-2 pr-3">{nameOf.get(x.slug) ?? x.slug}</td>
                {tl.map(({ filing, usable, rows }) => {
                  const r = rows.get(x.slug);
                  return (
                    <td key={filing.id} className={`py-2 pr-3 text-right tabular-nums ${usable ? "" : "opacity-50"}`}>
                      {r ? r.paragraphs : <span className="text-ink-soft">0</span>}
                      {r && r.added > 0 && <span className="ml-1 text-xs font-semibold text-heat-5">+{r.added}</span>}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
