// The bank market risk page: /bank-market-risk (English) and /es/bank-market-risk (Spanish).
// Six big US banks: their Value at Risk (VaR) tables from the 10-K, how each bank's average VaR
// changed year against year, the sentence where the bank explains it, and how much of the
// market risk text was rewritten. All numbers come from lib/market-risk.json (pipeline/market_risk.py).
// [CODE] everything on this page; the words are in lib/market-risk-copy.ts (EN and ES).
import type { Metadata } from "next";
import Link from "next/link";
import PageSection from "@/components/PageSection";
import { localePath, NUMBER_LOCALE } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import { marketCopy } from "@/lib/market-risk-copy";
import { biggestMove, checkSummary, pctChange, totalAverages, type Bank, type Rec } from "@/lib/market-risk";
import DATA from "@/lib/market-risk.json";

const BANKS = (DATA as unknown as { banks: Bank[] }).banks;
const SHOW_LIMIT = 15; // paragraphs listed per bank and kind; the rest is counted only

export async function generateMetadata(): Promise<Metadata> {
  return { title: marketCopy(await getLang()).meta };
}

export default async function BankMarketRiskPage() {
  const lang = await getLang();
  const t = marketCopy(lang);
  const loc = NUMBER_LOCALE[lang];
  const num = (v: number | null | undefined) => (v == null ? "—" : v.toLocaleString(loc));
  const signed = (v: number) => (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v).toLocaleString(loc);
  const pct = (v: number | null) => (v == null ? t.noMove : `${v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(v)}%`);

  const date = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString(loc, { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
  const measuredAs = (b: Bank) => (b.confidence && b.horizon ? t.confidenceLabel(t.pctText(b.confidence), t.horizonDay) : t.confidenceMissing);

  return (
    <main className="mx-auto flex w-full max-w-[1200px] flex-col gap-16 px-4 pt-16 pb-24 sm:px-6 md:pt-20">
      <header className="flex flex-col gap-6">
        <h1 className="font-condensed max-w-[16ch] text-balance text-[clamp(44px,7vw,84px)] leading-[1.02]">{t.h1}</h1>
        <p className="max-w-[66ch] text-[18px] leading-relaxed text-ink-soft">{t.intro}</p>
        <p className="max-w-[66ch] border-l-2 border-ink pl-4 text-[16px] leading-relaxed text-ink">{t.warn}</p>
        <p className="text-[14px] text-ink-soft">{t.unit}</p>
      </header>

      <PageSection id="compare" title={t.tableTitle}>
        <p className="mb-5 max-w-[66ch] text-ink-soft">{t.tableText}</p>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] border-collapse text-left text-[15px]">
            <thead>
              <tr className="border-b border-rule text-[13px] text-ink-soft">
                <th className="py-2 pr-3 font-semibold">{t.colBank}</th>
                <th className="py-2 pr-3 font-semibold">{t.colMeasure}</th>
                <th className="py-2 pr-3 text-right font-semibold">{t.colPrev}</th>
                <th className="py-2 pr-3 text-right font-semibold">{t.colNow}</th>
                <th className="py-2 pr-3 text-right font-semibold">{t.colChange}</th>
                <th className="py-2 pr-3 font-semibold">{t.colMove}</th>
                <th className="py-2 font-semibold">{t.colWhy}</th>
              </tr>
            </thead>
            <tbody>
              {BANKS.map((b) => {
                const avg = totalAverages(b);
                const change = pctChange(avg.prev, avg.now);
                const move = biggestMove(b);
                return (
                  <tr key={b.ticker} className="border-b border-rule align-top">
                    <td className="py-3 pr-3">
                      <b className="font-semibold text-ink">{b.name}</b>
                      <div className="text-[13px] text-ink-soft">{b.ticker}</div>
                      <a className="text-[13px] underline underline-offset-2" href={b.filings["2025"].url} target="_blank" rel="noopener noreferrer">
                        {t.sourceLabel} · {t.filed} {date(b.filings["2025"].filed)}
                      </a>
                    </td>
                    <td className="py-3 pr-3 text-ink-soft">{measuredAs(b)}</td>
                    <td className="py-3 pr-3 text-right tabular-nums">{num(avg.prev)}</td>
                    <td className="py-3 pr-3 text-right tabular-nums">{num(avg.now)}</td>
                    <td className="py-3 pr-3 text-right font-semibold tabular-nums">{pct(change)}</td>
                    <td className="py-3 pr-3">
                      {move ? (
                        <>
                          <span className="text-ink">{t.cats[move.category]}</span>
                          {move.label && move.label !== t.cats[move.category] ? <span className="text-ink-soft"> ({move.label})</span> : null}
                          <div className="text-[13px] text-ink-soft tabular-nums">
                            {num(move.prev)} → {num(move.now)} ({signed(move.delta)})
                          </div>
                        </>
                      ) : (
                        <span className="text-ink-soft">{t.noMove}</span>
                      )}
                    </td>
                    <td className="py-3 text-[14px] leading-snug">
                      {b.why ? (
                        <>
                          {b.why.no_cause ? <div className="mb-1 text-ink-soft">{t.noCause}</div> : null}
                          <q lang="en">{b.why.text}</q>
                          <div className="mt-1 text-[12px] text-ink-soft">
                            {t.line(b.why.line)} · <a className="underline underline-offset-2" href={b.filings["2025"].url} target="_blank" rel="noopener noreferrer">{t.sourceLabel}</a>
                          </div>
                        </>
                      ) : (
                        <span className="text-ink-soft">{t.noWhy}</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </PageSection>

      <PageSection id="tables" title={t.perBankTitle}>
        <p className="mb-8 max-w-[66ch] text-ink-soft">{t.perBankText}</p>
        <div className="flex flex-col gap-12">
          {BANKS.map((b) => {
            const c = checkSummary(b);
            const sources = Object.values(b.tables).flatMap((recs) => recs.filter((r) => r.source));
            return (
              <article key={b.ticker} id={`bank-${b.ticker.toLowerCase()}`} className="flex flex-col gap-4">
                <h3 className="text-[22px] font-semibold tracking-tight">{b.name} <span className="text-ink-soft">({b.ticker})</span></h3>
                <p className="text-[14px] text-ink-soft">
                  {measuredAs(b)}
                  {" · "}{t.pointer[b.ticker]}
                </p>
                <p className="max-w-[66ch] text-[14px] text-ink-soft">{t.notes[b.ticker]}</p>
                {Object.entries(b.tables).map(([name, recs]) => (
                  <TableBlock key={name} name={t.tableNames[name] ?? name} recs={recs} blanked={b.failed_tables.includes(name)} t={t} num={num} />
                ))}
                <p className="text-[13px] text-ink-soft">{c.total > 0 ? t.checkOk(c.passed, c.total) : t.checkNone}</p>
                <details className="text-[13px] text-ink-soft">
                  <summary className="cursor-pointer text-ink underline underline-offset-2">{t.source}</summary>
                  <ul className="mt-2 flex flex-col gap-2">
                    {sources.map((r, i) => (
                      <li key={i} lang="en" className="font-mono text-[12px] leading-snug break-words">
                        <span className="text-ink">{t.line(r.line ?? 0)}:</span> {r.source}
                      </li>
                    ))}
                  </ul>
                </details>
              </article>
            );
          })}
        </div>
      </PageSection>

      <PageSection id="text" title={t.textTitle}>
        <p className="mb-5 max-w-[66ch] text-ink-soft">{t.textText}</p>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-left text-[15px]">
            <thead>
              <tr className="border-b border-rule text-[13px] text-ink-soft">
                <th className="py-2 pr-3 font-semibold">{t.colTextBank}</th>
                <th className="py-2 pr-3 text-right font-semibold">{t.colUnchanged}</th>
                <th className="py-2 pr-3 text-right font-semibold">{t.colChanged}</th>
                <th className="py-2 pr-3 text-right font-semibold">{t.colNew}</th>
                <th className="py-2 pr-3 text-right font-semibold">{t.colRewritten}</th>
                <th className="py-2 text-right font-semibold">{t.colRemoved}</th>
              </tr>
            </thead>
            <tbody>
              {BANKS.map((b) => {
                const d = b.text.diff;
                return (
                  <tr key={b.ticker} className="border-b border-rule align-top">
                    <td className="py-3 pr-3"><b className="font-semibold">{b.name}</b></td>
                    <td className="py-3 pr-3 text-right tabular-nums">{d.unchanged}</td>
                    <td className="py-3 pr-3 text-right tabular-nums">{d.changed}</td>
                    <td className="py-3 pr-3 text-right tabular-nums">{d.new}</td>
                    <td className="py-3 pr-3 text-right tabular-nums">{d.rewritten}</td>
                    <td className="py-3 text-right tabular-nums">{d.removed}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="mt-6 flex flex-col gap-3">
          {BANKS.map((b) => (
            <details key={b.ticker} className="text-[14px]">
              <summary className="cursor-pointer text-ink underline underline-offset-2">{b.name}</summary>
              <div className="mt-3 flex flex-col gap-4">
                <ParaList title={t.listNew} items={b.text.diff.new_items} />
                <ParaList title={t.listRewritten} items={b.text.diff.rewritten_items} />
                <ParaList title={t.listRemoved} items={b.text.diff.removed_items} />
              </div>
            </details>
          ))}
        </div>
      </PageSection>

      <PageSection id="limits" title={t.limitsTitle}>
        <p className="mb-4 max-w-[66ch] text-ink-soft">{t.item7aText}</p>
        <ol className="flex max-w-[66ch] list-decimal flex-col gap-3 pl-5 text-ink-soft">
          {t.limits.map((l) => <li key={l}>{l}</li>)}
        </ol>
        <p className="mt-8 text-[14px]">
          <Link className="underline underline-offset-2" href={localePath(lang, "/method")}>{t.backLink}</Link>
        </p>
      </PageSection>
    </main>
  );
}

function TableBlock({ name, recs, blanked, t, num }: { name: string; recs: Rec[]; blanked: boolean; t: ReturnType<typeof marketCopy>; num: (v: number | null | undefined) => string }) {
  const cols = Array.from(new Set(recs.flatMap((r) => Object.keys(r.values))));
  return (
    <div className="flex flex-col gap-2">
      <h4 className="text-[15px] font-semibold">{name}</h4>
      {blanked ? <p className="text-[14px] text-ink-soft">{t.blanked}</p> : null}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] border-collapse text-left text-[14px]">
          <thead>
            <tr className="border-b border-rule text-[12px] text-ink-soft">
              <th className="py-2 pr-3 font-semibold">{t.colLabel}</th>
              <th className="py-2 pr-3 font-semibold">{t.colCategory}</th>
              {cols.map((c) => <th key={c} className="py-2 pr-3 text-right font-semibold">{t.cols[c] ?? c}</th>)}
            </tr>
          </thead>
          <tbody>
            {recs.map((r, i) => (
              <tr key={i} className={`border-b border-rule ${r.category === "total" ? "font-semibold" : r.category === "subtotal" ? "text-ink-soft" : ""}`}>
                <td className="py-2 pr-3" lang="en">{r.label ?? "—"}</td>
                <td className="py-2 pr-3 text-ink-soft">{t.cats[r.category] ?? r.category}</td>
                {cols.map((c) => (
                  <td key={c} className="py-2 pr-3 text-right tabular-nums">{num(r.values[c])}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function ParaList({ title, items }: { title: string; items: string[] }) {
  if (items.length === 0) return null;
  return (
    <div className="flex flex-col gap-2">
      <h5 className="font-semibold">{title} ({items.length})</h5>
      <ul className="flex flex-col gap-2 text-ink-soft">
        {items.slice(0, SHOW_LIMIT).map((p, i) => <li key={i} lang="en" className="leading-snug">{p}</li>)}
      </ul>
    </div>
  );
}
