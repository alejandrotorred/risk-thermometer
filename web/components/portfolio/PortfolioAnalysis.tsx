"use client";
// [CODE] The analysis half of /portfolio: overview, themes, weighted exposure, heatmap, shared
// risks, sectors, new disclosures, history and the company drill-down. Pure drawing: every
// number comes from lib/portfolio.ts (tested). Three measures are always labelled apart:
// % of portfolio value, % of holdings, and the count of companies.
import { ExternalLink, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { formatDay } from "@/lib/alert-names";
import { EMERGING_THEMES } from "@/lib/emerging-themes";
import { tileStyle } from "@/lib/heat";
import { localePath, sectorName, topicName, type Locale } from "@/lib/i18n";
import {
  history, largestAllocations, RECENT_DAYS, SECTOR_FLAG, sinceLast, snapshotOf, THEMES, themeStat,
  type Analysis, type Portfolio, type Row, type Universe,
} from "@/lib/portfolio";
import { COVERAGE_STYLE, PORTFOLIO_COPY } from "@/lib/portfolio-copy";

type Props = {
  lang: Locale;
  p: Portfolio;
  a: Analysis;
  universe: Universe;
  now: Date;
  fmtPct: (x: number) => string;
  selected: string | null;
  onSelect: (t: string | null) => void;
};

/** Share of a company's risk text about a topic -> heat step (0 = none). */
const textStep = (share: number) => (share <= 0 ? 0 : share < 0.03 ? 1 : share < 0.07 ? 2 : share < 0.12 ? 3 : share < 0.2 ? 4 : 5);
/** Share of portfolio value -> heat step for bars. */
const valueStep = (v: number) => (v < 0.1 ? 1 : v < 0.25 ? 2 : v < 0.5 ? 3 : v < 0.75 ? 4 : 5);

function Section({ id, title, lead, children }: { id: string; title: string; lead?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="flex scroll-mt-8 flex-col gap-5 border-t border-line pt-10">
      <div className="flex flex-col gap-2">
        <h2 id={`${id}-title`} className="text-[28px] leading-tight tracking-tight">{title}</h2>
        {lead && <p className="max-w-[70ch] text-ink-soft">{lead}</p>}
      </div>
      {children}
    </section>
  );
}

function TickerChip({ ticker, onSelect, active }: { ticker: string; onSelect: (t: string) => void; active?: boolean }) {
  return (
    <button
      type="button"
      onClick={() => onSelect(ticker)}
      aria-pressed={active}
      className="min-h-8 rounded-full border border-line px-2.5 font-mono text-xs text-ink-soft hover:border-ink/50 hover:text-ink aria-pressed:border-ink aria-pressed:text-ink"
    >
      {ticker}
    </button>
  );
}

export default function PortfolioAnalysis({ lang, p, a, universe, now, fmtPct, selected, onSelect }: Props) {
  const t = PORTFOLIO_COPY[lang];
  const english = useMemo(() => Object.fromEntries(universe.topics.map((x) => [x.slug, x.name])), [universe]);
  const tn = (slug: string) => topicName(lang, slug, english[slug] ?? slug);
  const themeName = (key: string) => EMERGING_THEMES.find((e) => e.key === key)?.copy[lang].name ?? key;
  const listFmt = new Intl.ListFormat(lang, { style: "long", type: "conjunction" });
  const pick = (x: string) => onSelect(selected === x ? null : x);

  const hist = useMemo(() => history(a, universe.topics.map((x) => x.slug)), [a, universe]);
  const since = useMemo(() => sinceLast(p, snapshotOf(p, a, now)), [p, a, now]);
  const largest = largestAllocations(a, 3);
  const n = a.analysed.length;
  const reported = a.topics.filter((x) => x.companies > 0);
  const common = reported.slice(0, 3);
  const knownSectors = a.sectors.filter((s) => s.sector !== null);

  // ---- Highlights: one plain sentence per fact ----
  const highlights: string[] = [];
  if (a.unavailable.length) highlights.push(t.hlUnavailable(a.unavailable.length, fmtPct(a.unavailable.reduce((s, r) => s + r.weight, 0))));
  if (common.length) highlights.push(t.hlCommon(listFmt.format(common.map((x) => `${tn(x.slug)} (${t.of(x.companies, n)})`))));
  if (largest[0]?.top.length) highlights.push(t.hlLargest(largest[0].row.ticker, fmtPct(largest[0].row.weight), listFmt.format(largest[0].top.map(tn))));
  const emphasis = reported.toSorted((x, y) => y.intensity - x.intensity).slice(0, 3);
  if (emphasis.length >= 2) highlights.push(t.hlEmphasis(listFmt.format(emphasis.map((x) => `${tn(x.slug)} (${(x.intensity * 100).toFixed(0)}%)`))));
  if (a.newlyDisclosed.length) highlights.push(t.hlNew(a.newlyDisclosed.slice(0, 4).map((x) => `${x.ticker} (${listFmt.format(x.topics.slice(0, 2).map(tn))})`).join("; ")));
  if (a.shared.length) highlights.push(t.hlShared(a.shared.length));
  if (a.topSector?.sector) highlights.push((a.concentrated ? t.hlSector : t.hlSectorOk)(sectorName(lang, a.topSector.sector), fmtPct(a.topSector.weight)));
  if (a.emerging[0]) highlights.push(t.hlEmerging(themeName(a.emerging[0].key), listFmt.format(a.emerging[0].tickers)));
  if (since) highlights.push(t.hlSince(formatDay(lang, since.at), since.topics.length));

  const sel = a.rows.find((r) => r.ticker === selected) ?? null;
  const [allShared, setAllShared] = useState(false);
  // Picking a company anywhere on the page brings its detail panel into view.
  useEffect(() => {
    if (selected) document.getElementById("drill")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [selected]);
  const SHARED_SHOWN = 8;

  return (
    <div className="flex flex-col gap-12">
      {/* ================= Overview ================= */}
      <Section id="overview" title={t.overview} lead={t.overviewLead}>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Stat label={t.analysed} big={t.of(n, a.rows.length)} sub={t.analysedValue(fmtPct(a.analysedValue))} />
          <Stat
            label={t.mostCommon}
            big={common[0] ? tn(common[0].slug) : "—"}
            sub={common[0] ? t.reportedBy(common[0].companies, n) : ""}
            small
          />
          <Stat
            label={t.topSector}
            big={a.topSector?.sector ? `${sectorName(lang, a.topSector.sector)} · ${fmtPct(a.topSector.weight)}` : "—"}
            sub={a.topSector?.sector ? (a.concentrated ? t.concentrated : t.diversified) : ""}
            warn={a.concentrated}
            small
          />
          <Stat label={t.newRisks} big={t.of(a.newlyDisclosed.length, n)} sub={t.newRisksSub} />
        </div>
        {highlights.length > 0 && (
          <div className="rounded-lg border border-line bg-panel p-5">
            <h3 className="mb-3 text-sm font-semibold tracking-wide text-ink-soft uppercase">{t.highlights}</h3>
            <ul className="flex flex-col gap-2.5">
              {highlights.map((h) => (
                <li key={h} className="flex gap-3">
                  <span aria-hidden className="mt-2 size-1.5 shrink-0 rounded-full bg-heat-4" />
                  <span>{h}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
        <dl className="grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
          {[
            [t.measureValue, t.measureValueHelp],
            [t.measureHoldings, t.measureHoldingsHelp],
            [t.measureCount, t.measureCountHelp],
            [t.measureIntensity, t.measureIntensityHelp],
          ].map(([k, v]) => (
            <div key={k} className="rounded-lg border border-line p-4">
              <dt className="font-semibold">{k}</dt>
              <dd className="mt-1 text-ink-soft">{v}</dd>
            </div>
          ))}
        </dl>
      </Section>

      {/* ================= Drill-down (shown near the top when a company is picked) ================= */}
      {sel && <Drill lang={lang} row={sel} tn={tn} themeName={themeName} fmtPct={fmtPct} onClose={() => onSelect(null)} />}

      {/* ================= Themes ================= */}
      <Section id="themes" title={t.themes} lead={t.themesLead}>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {THEMES.map((th) => {
            const s = themeStat(a, th.topics);
            return (
              <li key={th.key} className="flex flex-col gap-2 rounded-lg border border-line bg-panel p-4">
                <span className="text-sm text-ink-soft">{t.themeNames[th.key]}</span>
                <span className="font-condensed text-4xl leading-none tabular-nums" style={{ color: `var(--heat-${valueStep(s.value)})` }}>
                  {fmtPct(s.value)}
                </span>
                <span className="text-xs text-ink-soft">{t.ofValue}</span>
                <Bar value={s.value} marker={s.holdings} />
                <span className="text-xs text-ink-soft">
                  {fmtPct(s.holdings)} {t.ofHoldings} · {t.of(s.companies, n)} {t.companiesWord}
                </span>
                {th.key === "rates" && <span className="text-xs text-ink-soft italic">{t.ratesNote}</span>}
                {th.key === "geopolitics" && <span className="text-xs text-ink-soft italic">{t.geoNote}</span>}
              </li>
            );
          })}
        </ul>
      </Section>

      {/* ================= Weighted exposure, every topic ================= */}
      <Section id="exposure" title={t.exposure} lead={t.exposureLead}>
        <div className="overflow-x-auto rounded-lg border border-line">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="border-b border-line bg-panel text-ink-soft">
              <tr>
                <th scope="col" className="px-3 py-2.5 font-medium">{t.category}</th>
                <th scope="col" className="w-[38%] px-3 py-2.5 font-medium">{t.measureValue}</th>
                <th scope="col" className="px-3 py-2.5 text-right font-medium">{t.measureHoldings}</th>
                <th scope="col" className="px-3 py-2.5 text-right font-medium">{t.measureCount}</th>
                <th scope="col" className="px-3 py-2.5 text-right font-medium" title={t.measureIntensityHelp}>{t.measureIntensity}</th>
              </tr>
            </thead>
            <tbody>
              {a.topics.toSorted((x, y) => y.value - x.value || y.companies - x.companies).map((x) => (
                <tr key={x.slug} className="border-b border-line last:border-0">
                  <th scope="row" className="px-3 py-2 font-normal">{tn(x.slug)}</th>
                  <td className="px-3 py-2">
                    <div className="flex items-center gap-3">
                      <Bar value={x.value} marker={x.holdings} />
                      <span className="w-11 shrink-0 text-right font-semibold tabular-nums">{fmtPct(x.value)}</span>
                    </div>
                  </td>
                  <td className="px-3 py-2 text-right tabular-nums">{fmtPct(x.holdings)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{t.of(x.companies, n)}</td>
                  <td className="px-3 py-2 text-right text-ink-soft tabular-nums">{x.intensity ? `${(x.intensity * 100).toFixed(1)}%` : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      {/* ================= Heatmap ================= */}
      <Section id="heatmap" title={t.heatmap} lead={t.heatmapLead}>
        <div className="overflow-x-auto rounded-lg border border-line">
          <table className="border-separate border-spacing-0.5 p-2 text-xs">
            <thead>
              <tr>
                <th scope="col" className="sticky left-0 z-10 bg-paper px-2 text-left font-medium text-ink-soft">{t.ticker}</th>
                {reported.map((x) => (
                  <th key={x.slug} scope="col" title={tn(x.slug)} className="h-32 w-9 align-bottom font-normal text-ink-soft">
                    <span className="mx-auto block max-h-32 w-4 rotate-180 overflow-hidden text-left text-ellipsis whitespace-nowrap [writing-mode:vertical-rl]">
                      {tn(x.slug)}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {a.rows.map((r) => (
                <tr key={r.ticker}>
                  <th scope="row" className="sticky left-0 z-10 bg-paper px-2 text-left whitespace-nowrap">
                    <button type="button" onClick={() => pick(r.ticker)} aria-pressed={selected === r.ticker} className="min-h-8 font-mono font-semibold text-ink hover:underline aria-pressed:underline">
                      {r.ticker}
                    </button>
                    <span className="ml-1.5 text-ink-soft tabular-nums">{fmtPct(r.weight)}</span>
                  </th>
                  {reported.map((x) => {
                    const c = r.topics[x.slug];
                    const step = c ? textStep(c.share) : 0;
                    const label = r.coverage === "unavailable"
                      ? `${r.ticker} · ${tn(x.slug)}: ${t.noData}`
                      : `${r.ticker} · ${tn(x.slug)}: ${c ? `${t.paragraphs(c.p)} (${(c.share * 100).toFixed(1)}%)${c.a && r.previous ? `, ${t.added(c.a)}` : ""}` : t.heatLegend[0]}`;
                    return (
                      <td
                        key={x.slug}
                        title={label}
                        aria-label={label}
                        className={`relative size-9 rounded-sm border text-center ${r.coverage === "unavailable" ? "border-dashed border-line bg-transparent" : step ? "" : "border-transparent bg-off"}`}
                        style={step ? tileStyle(step) : undefined}
                      >
                        {c && c.a > 0 && r.previous && <span aria-hidden className="absolute top-1 right-1 size-1.5 rounded-full bg-ink" />}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-ink-soft">
          {t.heatLegend.map((label, i) => (
            <span key={label} className="flex items-center gap-1.5">
              <span className={`size-3.5 rounded-sm border ${i ? "" : "border-transparent bg-off"}`} style={i ? tileStyle(i) : undefined} />
              {label}
            </span>
          ))}
          <span className="flex items-center gap-1.5"><span className="size-1.5 rounded-full bg-ink" /> {t.newDot}</span>
          <span className="flex items-center gap-1.5"><span className="size-3.5 rounded-sm border border-dashed border-line" /> {t.noData}</span>
        </div>
      </Section>

      {/* ================= Shared risks ================= */}
      <Section id="shared" title={t.shared} lead={t.sharedLead}>
        {a.shared.length ? (
          <ul className="grid gap-3 md:grid-cols-2">
            {a.shared.slice(0, allShared ? undefined : SHARED_SHOWN).map((x) => (
              <li key={x.slug} className="flex flex-col gap-2 rounded-lg border border-line p-4">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="font-semibold">{tn(x.slug)}</span>
                  <span className="text-sm text-ink-soft tabular-nums">{t.of(x.companies, n)} · {fmtPct(x.value)}</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {x.tickers.map((tk) => (
                    <TickerChip key={tk} ticker={tk} onSelect={pick} active={selected === tk} />
                  ))}
                </div>
                {x.added.length > 0 && (
                  <span className="text-xs text-heat-4">{t.newIn} {x.added.join(", ")}</span>
                )}
              </li>
            ))}
          </ul>
        ) : <p className="text-ink-soft">{t.noShared}</p>}
        {a.shared.length > SHARED_SHOWN && (
          <button
            type="button"
            onClick={() => setAllShared(!allShared)}
            className="w-fit rounded-full border border-line px-4 py-2 text-sm text-ink-soft hover:text-ink"
          >
            {allShared ? t.showLess : t.showAll(a.shared.length)}
          </button>
        )}
      </Section>

      {/* ================= Sectors ================= */}
      <Section id="sectors" title={t.sectors} lead={t.sectorsLead(fmtPct(SECTOR_FLAG))}>
        <div className="flex h-8 w-full overflow-hidden rounded-md border border-line" role="img" aria-label={a.sectors.map((s) => `${s.sector ? sectorName(lang, s.sector) : t.unavailableSector} ${fmtPct(s.weight)}`).join(", ")}>
          {a.sectors.map((s, i) => (
            <span
              key={s.sector ?? "none"}
              className="h-full border-r border-paper last:border-0"
              style={{
                width: `${s.weight * 100}%`,
                background: s.sector ? `var(--heat-${(i % 5) + 1})` : "repeating-linear-gradient(45deg, var(--off) 0 6px, var(--line) 6px 12px)",
                opacity: s.sector ? 0.85 : 1,
              }}
            />
          ))}
        </div>
        <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {a.sectors.map((s, i) => (
            <li key={s.sector ?? "none"} className={`flex items-start gap-3 rounded-lg border p-3 ${s.sector && s.weight > SECTOR_FLAG ? "border-heat-4/60" : "border-line"}`}>
              <span aria-hidden className="mt-1 size-3 shrink-0 rounded-sm" style={{ background: s.sector ? `var(--heat-${(i % 5) + 1})` : "var(--line)" }} />
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <div className="flex justify-between gap-2">
                  <span className="font-semibold">{s.sector ? sectorName(lang, s.sector) : t.unavailableSector}</span>
                  <span className="tabular-nums">{fmtPct(s.weight)}</span>
                </div>
                <div className="flex flex-wrap gap-1">
                  {s.tickers.map((tk) => <TickerChip key={tk} ticker={tk} onSelect={pick} active={selected === tk} />)}
                </div>
              </div>
            </li>
          ))}
        </ul>
        {knownSectors.length > 0 && (
          <p className="text-sm text-ink-soft" title={t.hhiHelp}>
            <b className="font-semibold text-ink">{t.hhi}:</b> {a.hhi.toFixed(2)}. {t.hhiHelp}
          </p>
        )}
      </Section>

      {/* ================= New and changed disclosures ================= */}
      <Section id="changes" title={t.changes}>
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="flex flex-col gap-3">
            <h3 className="text-lg font-semibold">{t.recentTitle(RECENT_DAYS)}</h3>
            <p className="text-sm text-ink-soft">{t.recentLead}</p>
            {a.recent.length ? (
              <ul className="flex flex-col gap-2">
                {a.recent.map((r) => {
                  const added = Object.entries(r.topics).filter(([, x]) => x.a > 0).toSorted((x, y) => y[1].a - x[1].a).map(([s]) => s);
                  return (
                    <li key={r.ticker} className="flex flex-col gap-1.5 rounded-lg border border-line p-3">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <TickerChip ticker={r.ticker} onSelect={pick} active={selected === r.ticker} />
                        <span className="text-xs text-ink-soft">{r.latest?.filed && t.filed(formatDay(lang, r.latest.filed))}</span>
                      </div>
                      {r.previous ? (
                        <span className="text-sm">
                          <b className="text-heat-4">{t.newParas(r.latest!.new)}</b> · {t.changedParas(r.latest!.changed)}
                        </span>
                      ) : <span className="text-sm text-ink-soft">{t.excludedReason["one-filing"]}</span>}
                      {added.length > 0 && <span className="text-xs text-ink-soft">{t.newTopics}: {listFmt.format(added.slice(0, 4).map(tn))}</span>}
                    </li>
                  );
                })}
              </ul>
            ) : <p className="text-sm text-ink-soft">{t.noRecent}</p>}
          </div>
          <div className="flex flex-col gap-3">
            <h3 className="text-lg font-semibold">{t.emergingTitle}</h3>
            <p className="text-sm text-ink-soft">{t.emergingLead}</p>
            {a.emerging.length ? (
              <ul className="flex flex-col gap-2">
                {a.emerging.map((e) => (
                  <li key={e.key} className="flex flex-col gap-1.5 rounded-lg border border-line p-3">
                    <div className="flex items-baseline justify-between gap-2">
                      <Link href={localePath(lang, "/emerging")} className="font-semibold hover:underline">{themeName(e.key)}</Link>
                      <span className="text-xs text-ink-soft tabular-nums">{fmtPct(e.value)} · {t.of(e.tickers.length, n)}</span>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {e.tickers.map((tk) => <TickerChip key={tk} ticker={tk} onSelect={pick} active={selected === tk} />)}
                    </div>
                  </li>
                ))}
              </ul>
            ) : <p className="text-sm text-ink-soft">{t.noEmerging}</p>}
          </div>
        </div>
      </Section>

      {/* ================= History ================= */}
      <Section id="history" title={t.history} lead={t.historyLead}>
        {hist.matched.length ? (
          <>
            <p className="text-sm">{t.historyMatched(hist.matched.length, fmtPct(hist.value))}</p>
            <ul className="flex flex-col gap-2.5">
              {hist.topics.filter((x) => x.before || x.after).map((x) => {
                const diff = Math.round((x.after - x.before) * 100);
                return (
                  <li key={x.slug} className="grid grid-cols-[minmax(0,10rem)_1fr_auto] items-center gap-3 text-sm sm:grid-cols-[14rem_1fr_6rem]">
                    <span className="truncate">{tn(x.slug)}</span>
                    <div className="flex flex-col gap-1">
                      <MiniBar value={x.before} faded label={`${t.before} ${fmtPct(x.before)}`} />
                      <MiniBar value={x.after} label={`${t.after} ${fmtPct(x.after)}`} />
                    </div>
                    <span className={`text-right font-semibold tabular-nums ${diff > 0 ? "text-heat-4" : diff < 0 ? "text-heat-1" : "text-ink-soft"}`}>
                      {diff > 0 ? "+" : ""}{diff} pp
                    </span>
                  </li>
                );
              })}
            </ul>
            <p className="text-xs text-ink-soft">
              <span className="mr-3 inline-flex items-center gap-1.5"><span className="h-2 w-5 rounded-sm bg-ink-soft/40" /> {t.before}</span>
              <span className="inline-flex items-center gap-1.5"><span className="h-2 w-5 rounded-sm bg-heat-3" /> {t.after}</span>
            </p>
          </>
        ) : <p className="text-ink-soft">{t.noHistory}</p>}
        {hist.excluded.length > 0 && (
          <p className="text-sm text-ink-soft">
            <b className="font-semibold text-ink">{t.historyExcluded}:</b>{" "}
            {hist.excluded.map((e) => `${e.ticker} (${t.excludedReason[e.reason]})`).join(", ")}
          </p>
        )}

        <div className="mt-2 flex flex-col gap-3 rounded-lg border border-line bg-panel p-5">
          <h3 className="text-lg font-semibold">{t.sinceTitle}</h3>
          {!since ? (
            <p className="text-sm text-ink-soft">{t.sinceNone}</p>
          ) : (
            <>
              <p className="text-sm text-ink-soft">{t.sinceLead(formatDay(lang, since.at))}</p>
              {since.added.length + since.removed.length + since.newFilings.length + since.topics.length === 0 && <p className="text-sm">{t.sinceSame}</p>}
              {since.added.length > 0 && <p className="text-sm"><b>{t.sinceAdded}:</b> {since.added.join(", ")}</p>}
              {since.removed.length > 0 && <p className="text-sm"><b>{t.sinceRemoved}:</b> {since.removed.join(", ")}</p>}
              {since.newFilings.length > 0 && <p className="text-sm"><b>{t.sinceFilings}:</b> {since.newFilings.map((f) => `${f.ticker} (FY${f.year})`).join(", ")}</p>}
              {since.topics.length > 0 && (
                <ul className="flex flex-col gap-1 text-sm">
                  {since.topics.map((x) => (
                    <li key={x.slug} className="flex justify-between gap-3 border-b border-line py-1 last:border-0">
                      <span>{tn(x.slug)}</span>
                      <span className="tabular-nums text-ink-soft">
                        {fmtPct(x.before)} → <b className="text-ink">{fmtPct(x.after)}</b> {t.ofValue} · {x.companiesBefore} → {x.companiesAfter}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
        </div>
      </Section>

      {/* ================= Limits ================= */}
      <Section id="limits" title={t.limits}>
        <ul className="flex max-w-[75ch] flex-col gap-2 text-sm text-ink-soft">
          {t.limitList.map((l) => (
            <li key={l} className="flex gap-3">
              <span aria-hidden className="mt-2 size-1.5 shrink-0 rounded-full bg-ink-soft" />
              <span>{l}</span>
            </li>
          ))}
        </ul>
        <Link href={localePath(lang, "/methodology")} className="text-sm text-ink underline underline-offset-4 hover:text-heat-4">{t.methodLink}</Link>
      </Section>
    </div>
  );
}

// ---------------------------------------------------------------------------------------------

function Stat({ label, big, sub, small, warn }: { label: string; big: string; sub: string; small?: boolean; warn?: boolean }) {
  return (
    <div className={`flex flex-col gap-1.5 rounded-lg border bg-panel p-4 ${warn ? "border-heat-4/60" : "border-line"}`}>
      <span className="text-sm text-ink-soft">{label}</span>
      <span className={`${small ? "text-xl font-semibold leading-tight" : "font-condensed text-4xl leading-none"} tabular-nums`}>{big}</span>
      <span className={`text-xs ${warn ? "text-heat-4" : "text-ink-soft"}`}>{sub}</span>
    </div>
  );
}

/** Solid bar = % of portfolio value; thin white line = % of holdings. */
function Bar({ value, marker }: { value: number; marker: number }) {
  return (
    <span className="relative block h-2.5 w-full min-w-16 rounded-full bg-off" aria-hidden>
      <span className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${value * 100}%`, background: `var(--heat-${valueStep(value)})` }} />
      <span className="absolute -inset-y-1 w-0.5 rounded bg-ink" style={{ left: `calc(${marker * 100}% - 1px)` }} />
    </span>
  );
}

function MiniBar({ value, faded, label }: { value: number; faded?: boolean; label: string }) {
  return (
    <span className="flex items-center gap-2" title={label}>
      <span className="relative block h-2 flex-1 rounded-sm bg-off">
        <span className={`absolute inset-y-0 left-0 rounded-sm ${faded ? "bg-ink-soft/40" : "bg-heat-3"}`} style={{ width: `${value * 100}%` }} />
      </span>
      <span className="sr-only">{label}</span>
    </span>
  );
}

function Drill({ lang, row, tn, themeName, fmtPct, onClose }: {
  lang: Locale; row: Row; tn: (s: string) => string; themeName: (k: string) => string; fmtPct: (x: number) => string; onClose: () => void;
}) {
  const t = PORTFOLIO_COPY[lang];
  const topics = Object.entries(row.topics).toSorted((a, b) => b[1].p - a[1].p);
  const max = topics[0]?.[1].share ?? 0;
  return (
    <section id="drill" aria-labelledby="drill-title" className="flex flex-col gap-4 rounded-lg border border-ink/30 bg-panel p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <span className="text-xs tracking-wide text-ink-soft uppercase">{t.drill}</span>
          <h2 id="drill-title" className="text-2xl leading-tight font-semibold">
            <span className="font-mono">{row.ticker}</span> {row.name && <span className="text-ink-soft">· {row.name}</span>}
          </h2>
          <span className="text-sm text-ink-soft">
            {fmtPct(row.weight)} {t.ofValue}
            {row.sector && ` · ${sectorName(lang, row.sector)}`}
          </span>
        </div>
        <button type="button" onClick={onClose} aria-label={t.close} title={t.close} className="grid size-9 shrink-0 place-items-center rounded-full border border-line text-ink-soft hover:text-ink">
          <X className="size-4" aria-hidden />
        </button>
      </div>
      <span title={t.coverageHelp[row.coverage]} className={`w-fit rounded-full border px-2 py-0.5 text-xs ${COVERAGE_STYLE[row.coverage]}`}>{t.coverage[row.coverage]}</span>
      {row.coverage === "unavailable" ? (
        <p className="text-sm text-ink-soft">{t.coverageHelp.unavailable}</p>
      ) : (
        <>
          <p className="text-sm text-ink-soft">
            {row.latest && t.fy(row.latest.year)}
            {row.latest?.filed && ` · ${t.filed(formatDay(lang, row.latest.filed))}`}
            {` · ${t.labelled(fmtPct(row.labelledShare))}`}
          </p>
          {row.coverage === "partial" && <p className="text-sm text-heat-3">{t.coverageHelp.partial}</p>}
          <h3 className="text-sm font-semibold">{t.drillTopics}</h3>
          <ul className="flex flex-col gap-1.5">
            {topics.map(([slug, x]) => (
              <li key={slug} className="grid grid-cols-[minmax(0,11rem)_1fr_auto] items-center gap-3 text-sm sm:grid-cols-[14rem_1fr_9rem]">
                <span className="truncate">{tn(slug)}</span>
                <span className="relative block h-2 rounded-sm bg-off">
                  <span className="absolute inset-y-0 left-0 rounded-sm" style={{ width: `${max ? (x.share / max) * 100 : 0}%`, ...tileStyle(textStep(x.share)), background: `var(--heat-${textStep(x.share) || 1})` }} />
                </span>
                <span className="text-right text-xs text-ink-soft tabular-nums">
                  {t.paragraphs(x.p)}
                  {x.a > 0 && row.previous && <b className="ml-1.5 text-heat-4">{t.added(x.a)}</b>}
                </span>
              </li>
            ))}
          </ul>
          {row.emerging.length > 0 && (
            <p className="text-sm"><b>{t.emergingTitle}:</b> {row.emerging.map(themeName).join(", ")}</p>
          )}
          <div className="flex flex-wrap gap-4 text-sm">
            <Link href={localePath(lang, `/company/${row.ticker}`)} className="text-ink underline underline-offset-4 hover:text-heat-4">{t.openCompany}</Link>
            {row.latest?.url && (
              <a href={row.latest.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-ink-soft underline underline-offset-4 hover:text-ink">
                {t.openFiling} <ExternalLink className="size-3.5" aria-hidden />
              </a>
            )}
          </div>
        </>
      )}
    </section>
  );
}
