"use client";
// [CODE] One answer of the AI Risk Analyst (decision 010): checked facts with citations, the AI's
// interpretation kept apart, charts and tables drawn by code from the evidence, limits, the
// dataset analysed, and every piece of evidence one click away (with its SEC link).
import { ChevronDown, ExternalLink, Info, Sparkles, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import type { Claim } from "@/lib/analyst/answer";
import type { Chart, Evidence, Excerpt, Fact, Table } from "@/lib/analyst/evidence";
import type { AnalystResponse } from "@/lib/analyst/types";
import { ANALYST_COPY } from "@/lib/analyst-copy";
import { localePath, NUMBER_LOCALE, topicName, type Locale } from "@/lib/i18n";

type T = (typeof ANALYST_COPY)["en"];

export default function AnswerView({ lang, res, onFollowup, busy }: { lang: Locale; res: AnalystResponse; onFollowup: (q: string) => void; busy: boolean }) {
  const t = ANALYST_COPY[lang];
  const { answer, evidence: e } = res;
  const [open, setOpen] = useState<string | null>(null); // the citation shown under its claim
  const items = new Map<string, Fact | Excerpt>([...e.facts.map((f) => [f.id, f] as const), ...e.excerpts.map((x) => [x.id, x] as const)]);
  const gaps = [...e.gaps, ...answer.gaps];
  const empty = !answer.summary && !answer.findings.length;
  const tickers = e.dataset.tickers;

  const claim = (c: Claim, key: string) => (
    <li key={key} className="flex flex-col gap-2">
      <p>
        {c.text}{" "}
        {c.cites.map((id) => (
          <button
            key={id}
            type="button"
            onClick={() => setOpen(open === `${key}:${id}` ? null : `${key}:${id}`)}
            aria-expanded={open === `${key}:${id}`}
            className={`ml-1 inline-flex min-h-6 items-center rounded border px-1.5 align-baseline font-mono text-[11px] ${open === `${key}:${id}` ? "border-heat-2 bg-heat-2/15 text-ink" : "border-line text-ink-soft hover:border-ink-soft"}`}
          >
            {id}
          </button>
        ))}
      </p>
      {c.cites.map((id) => open === `${key}:${id}` && items.get(id) && <EvidenceItem key={id} lang={lang} t={t} item={items.get(id)!} />)}
    </li>
  );

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-2 text-xs text-ink-soft">
        <span className="rounded-full border border-line px-2 py-0.5">{t.intents[res.intent]}</span>
        {res.planner === "fallback" && <span>· {t.plannedByCode}</span>}
      </div>

      {t.notice[res.notice] && (
        <p className="flex gap-2 rounded-md border border-heat-3/40 bg-heat-3/10 p-3 text-sm"><TriangleAlert className="mt-0.5 size-4 shrink-0 text-heat-3" aria-hidden />{t.notice[res.notice]}</p>
      )}

      {empty ? (
        <p className="text-lg">{t.noData}</p>
      ) : (
        <>
          {answer.summary && <p className="text-lg leading-relaxed text-ink">{answer.summary.text}</p>}

          {answer.findings.length > 0 && (
            <section className="flex flex-col gap-3">
              <h3 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-ink-soft">{t.fromData}<Hint text={t.fromDataHelp} /></h3>
              <ul className="flex list-disc flex-col gap-3 pl-5 marker:text-heat-2">{answer.findings.map((c, i) => claim(c, `f${i}`))}</ul>
            </section>
          )}

          {answer.interpretation.length > 0 && (
            <section className="flex flex-col gap-3 rounded-lg border border-dashed border-ink-soft/50 p-4">
              <h3 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-ink-soft"><Sparkles className="size-4" aria-hidden />{t.interpretation}</h3>
              <p className="text-xs text-ink-soft">{t.interpretationHelp}</p>
              <ul className="flex list-disc flex-col gap-3 pl-5 italic">{answer.interpretation.map((c, i) => claim(c, `i${i}`))}</ul>
            </section>
          )}
        </>
      )}

      {e.charts.map((c) => <BarChart key={c.title} lang={lang} chart={c} />)}
      {e.tables.map((tb) => <DataTable key={tb.title} table={tb} />)}

      {gaps.length > 0 && (
        <section className="flex flex-col gap-2">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-ink-soft">{t.limits}</h3>
          <ul className="flex flex-col gap-1.5 text-sm text-ink-soft">
            {gaps.map((g) => <li key={g} className="flex gap-2"><Info className="mt-0.5 size-4 shrink-0" aria-hidden /><span>{g}</span></li>)}
          </ul>
        </section>
      )}
      {answer.dropped > 0 && <p className="text-xs text-ink-soft">{t.dropped(answer.dropped)}</p>}

      {(e.facts.length > 0 || e.excerpts.length > 0) && (
        <details className="group rounded-lg border border-line">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 px-4 text-sm font-semibold">
            {t.evidence(e.facts.length, e.excerpts.length)}
            <ChevronDown className="size-4 transition-transform group-open:rotate-180" aria-hidden />
          </summary>
          <div className="flex flex-col gap-3 border-t border-line p-4">
            {[...e.facts, ...e.excerpts].map((item) => <EvidenceItem key={item.id} lang={lang} t={t} item={item} showId />)}
          </div>
        </details>
      )}

      {tickers.length > 0 && tickers.length <= 15 && (
        <div className="flex flex-col gap-2">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-ink-soft">{t.companies}</h3>
          <div className="flex flex-wrap gap-2">
            {tickers.map((tk) => (
              <Link key={tk} href={localePath(lang, `/company/${tk}`)} className="inline-flex min-h-9 items-center rounded-full border border-line px-3 font-mono text-xs hover:border-ink-soft">{tk}</Link>
            ))}
          </div>
        </div>
      )}

      <DatasetBar lang={lang} t={t} e={e} />

      {answer.followups.length > 0 && (
        <div className="flex flex-col gap-2">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-ink-soft">{t.followups}</h3>
          <div className="flex flex-wrap gap-2">
            {answer.followups.map((q) => (
              <button key={q} type="button" disabled={busy} onClick={() => onFollowup(q)} className="min-h-10 rounded-full border border-line px-3 py-1.5 text-left text-sm hover:border-ink-soft disabled:opacity-50">{q}</button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function Hint({ text }: { text: string }) {
  return <span title={text} aria-label={text} className="cursor-help normal-case"><Info className="size-3.5" aria-hidden /></span>;
}

function EvidenceItem({ lang, t, item, showId }: { lang: Locale; t: T; item: Fact | Excerpt; showId?: boolean }) {
  const [more, setMore] = useState(false);
  if ("sources" in item) {
    const shown = item.sources.slice(0, more ? 60 : 4);
    return (
      <div className="flex flex-col gap-2 rounded-md bg-panel p-3 text-sm">
        <p className="text-xs uppercase tracking-wider text-ink-soft">{showId && <b className="mr-2 font-mono text-ink">{item.id}</b>}{t.fact}</p>
        <p>{item.text}</p>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-soft">
          <span>{t.sources}:</span>
          {shown.map((s) => (
            s.url
              ? <a key={`${s.ticker}${s.year}`} href={s.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 underline underline-offset-2 hover:text-ink">{s.ticker} {s.form} {t.fy(s.year)}{s.filed ? ` (${s.filed})` : ""}<ExternalLink className="size-3" aria-hidden /></a>
              : <span key={`${s.ticker}${s.year}`}>{s.ticker} {s.form} {t.fy(s.year)}</span>
          ))}
          {item.sources.length > shown.length && <button type="button" onClick={() => setMore(true)} className="underline">{t.more(item.sources.length - shown.length)}</button>}
          {item.page && <Link href={localePath(lang, item.page)} className="underline underline-offset-2 hover:text-ink">{t.openPage}</Link>}
        </div>
      </div>
    );
  }
  return (
    <figure className="flex flex-col gap-2 rounded-md border-l-2 border-heat-2 bg-panel p-3 text-sm">
      <figcaption className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-soft">
        {showId && <b className="font-mono text-ink">{item.id}</b>}
        <span className="text-ink">{item.name} ({item.ticker})</span>
        <span>· {item.form} {t.fy(item.year)}{item.filed ? ` · ${t.filed(item.filed)}` : ""}</span>
        {item.status && t.status[item.status] && <span className="rounded border border-heat-1/40 px-1 text-heat-1">{t.status[item.status]}</span>}
        <span>· {t.similarity(item.similarity.toFixed(2))}</span>
      </figcaption>
      <blockquote className="leading-relaxed">“{item.text.length > 700 && !more ? `${item.text.slice(0, 700)}…` : item.text}”
        {item.text.length > 700 && <button type="button" onClick={() => setMore(!more)} className="ml-2 text-xs underline">{more ? "−" : "+"}</button>}
      </blockquote>
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs">
        {item.topics.length > 0 && <span className="text-ink-soft">{item.topics.map((s) => topicName(lang, s, s)).join(" · ")}</span>}
        <Link href={localePath(lang, `/company/${item.ticker}`)} className="underline underline-offset-2">{t.openCompany}</Link>
        {item.url && <a href={item.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 underline underline-offset-2">{t.openFiling}<ExternalLink className="size-3" aria-hidden /></a>}
      </div>
    </figure>
  );
}

function BarChart({ lang, chart }: { lang: Locale; chart: Chart }) {
  const max = Math.max(1, ...chart.bars.flatMap((b) => [b.a, b.b ?? 0]));
  const fmt = (x: number) => `${x.toLocaleString(NUMBER_LOCALE[lang], { maximumFractionDigits: 1 })}${chart.unit === "%" ? "%" : ""}`;
  return (
    <figure className="flex flex-col gap-3 rounded-lg border border-line p-4">
      <figcaption className="text-sm font-semibold">{chart.title}</figcaption>
      <div className="flex flex-wrap gap-4 text-xs text-ink-soft">
        <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-heat-2" />{chart.legend[0]}</span>
        {chart.legend[1] && <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-heat-4" />{chart.legend[1]}</span>}
      </div>
      <ul className="flex flex-col gap-2.5">
        {chart.bars.map((b) => (
          <li key={b.label} className="grid grid-cols-[minmax(0,9rem)_1fr] items-center gap-3 text-xs sm:grid-cols-[minmax(0,13rem)_1fr]">
            <span className="truncate" title={b.label}>{b.key ? topicName(lang, b.key, b.label) : b.label}</span>
            <span className="flex flex-col gap-1">
              <span className="flex items-center gap-2"><span className="h-2.5 rounded-sm bg-heat-2" style={{ width: `${(b.a / max) * 100}%`, minWidth: b.a ? 2 : 0 }} /><span className="tabular-nums text-ink-soft">{fmt(b.a)}{b.note ? ` · ${b.note}` : ""}</span></span>
              {b.b !== undefined && <span className="flex items-center gap-2"><span className="h-2.5 rounded-sm bg-heat-4" style={{ width: `${(b.b / max) * 100}%`, minWidth: b.b ? 2 : 0 }} /><span className="tabular-nums text-ink-soft">{fmt(b.b)}</span></span>}
            </span>
          </li>
        ))}
      </ul>
    </figure>
  );
}

function DataTable({ table }: { table: Table }) {
  return (
    <figure className="flex flex-col gap-2">
      <figcaption className="text-sm font-semibold">{table.title}</figcaption>
      <div className="overflow-x-auto rounded-lg border border-line">
        <table className="w-full min-w-[420px] text-left text-xs">
          <thead className="bg-panel text-ink-soft">
            <tr>{table.columns.map((c) => <th key={c} scope="col" className="px-3 py-2 font-semibold">{c}</th>)}</tr>
          </thead>
          <tbody>
            {table.rows.map((r, i) => (
              <tr key={i} className="border-t border-line">{r.map((cell, j) => <td key={j} className={`px-3 py-2 ${j ? "tabular-nums" : ""}`}>{cell}</td>)}</tr>
            ))}
          </tbody>
        </table>
      </div>
      {table.note && <p className="text-xs text-ink-soft">{table.note}</p>}
    </figure>
  );
}

function DatasetBar({ lang, t, e }: { lang: Locale; t: T; e: Evidence }) {
  const d = e.dataset;
  const range = (r: [number, number] | null) => (r ? (r[0] === r[1] ? String(r[0]) : `${r[0]}–${r[1]}`) : "–");
  return (
    <div className="flex flex-col gap-1 rounded-md border border-line bg-panel px-4 py-3 text-xs text-ink-soft">
      <span className="font-semibold uppercase tracking-wider">{t.dataset}</span>
      {d.filings > 0 && (
        <span>{t.datasetLine({
          filings: d.filings, companies: d.companies, years: range(d.years),
          filed: d.filedFrom && d.filedTo ? (d.filedFrom === d.filedTo ? d.filedFrom : `${d.filedFrom} – ${d.filedTo}`) : "–",
          coverage: d.coverage === null ? "–" : `${Math.round(d.coverage * 100).toLocaleString(NUMBER_LOCALE[lang])}%`,
        })}</span>
      )}
      <span>{t.databaseLine(d.totalCompanies, range(d.dbYears))}</span>
    </div>
  );
}
