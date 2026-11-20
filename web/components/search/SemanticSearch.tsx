"use client";
// [CODE] + [AI] The search box of /search (decision 008). The question becomes 384 numbers in this
// browser (lib/embed-browser.ts); only the numbers go to /api/search. The question is kept in the
// address bar AFTER "#" so a search can be shared: browsers never send that part to a server.
import { ExternalLink, Search } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { embedQuestion, type Progress } from "@/lib/embed-browser";
import { localePath, NUMBER_LOCALE, sectorName, topicName, type Locale } from "@/lib/i18n";
import { byCompany, highlight, keywords, strengthOf, type SearchFilters, type SearchHit } from "@/lib/search";
import { SEARCH_COPY } from "@/lib/search-copy";

type Props = {
  lang: Locale;
  companies: { ticker: string; name: string; sector: string }[];
  topics: { slug: string; name: string }[];
};

type State =
  | { kind: "idle" }
  | { kind: "model"; pct: number | null }
  | { kind: "searching" }
  | { kind: "done"; hits: SearchHit[]; question: string }
  | { kind: "error"; error: "model" | "server" | "empty" };

const STRENGTH_STYLE: Record<string, string> = {
  strong: "border-heat-1/50 text-heat-1",
  good: "border-heat-2/50 text-heat-2",
  weak: "border-line text-ink-soft",
};
const select =
  "min-h-10 w-full rounded-md border border-line bg-paper px-2 text-sm text-ink focus:border-ink-soft focus:outline-none";

export default function SemanticSearch({ lang, companies, topics }: Props) {
  const t = SEARCH_COPY[lang];
  const [q, setQ] = useState("");
  const [f, setF] = useState<SearchFilters>({});
  const [state, setState] = useState<State>({ kind: "idle" });
  const run = useRef(0); // only the newest search may show its results
  const sectors = [...new Set(companies.map((c) => c.sector))].toSorted((a, b) => sectorName(lang, a).localeCompare(sectorName(lang, b), lang));

  async function search(question: string, filters: SearchFilters) {
    const text = question.trim();
    if (text.length < 3) return setState({ kind: "error", error: "empty" });
    const id = ++run.current;
    setState({ kind: "model", pct: null });
    let vector: number[];
    try {
      vector = await embedQuestion(text, (p: Progress) => {
        if (run.current === id) setState({ kind: "model", pct: p.total ? Math.round((p.loaded / p.total) * 100) : null });
      });
    } catch (e) {
      console.error(e);
      if (run.current === id) setState({ kind: "error", error: "model" });
      return;
    }
    if (run.current !== id) return;
    setState({ kind: "searching" });
    try {
      const res = await fetch("/api/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ vector, ...filters }),
      });
      if (!res.ok) throw new Error(String(res.status));
      const { hits } = (await res.json()) as { hits: SearchHit[] };
      if (run.current !== id) return;
      setState({ kind: "done", hits, question: text });
      window.history.replaceState(null, "", `#q=${encodeURIComponent(text)}`);
    } catch {
      if (run.current === id) setState({ kind: "error", error: "server" });
    }
  }

  // A shared link (#q=...) runs its search once on arrival (after the first paint, because the
  // page is pre-built without it and the server never sees the part after "#").
  useEffect(() => {
    const m = window.location.hash.match(/^#q=(.+)$/);
    if (!m) return;
    let text = "";
    try {
      text = decodeURIComponent(m[1]).slice(0, 300);
    } catch {
      return;
    }
    const timer = window.setTimeout(() => {
      setQ(text);
      void search(text, {});
    }, 0);
    return () => window.clearTimeout(timer);
  }, []); // run once, on arrival

  const setFilter = (patch: SearchFilters) => {
    const next = { ...f, ...patch };
    setF(next);
    if (state.kind === "done") void search(state.question, next);
  };
  const busy = state.kind === "model" || state.kind === "searching";
  const filtered = !!(f.ticker || f.sector || f.topic);

  return (
    <div className="flex flex-col gap-8">
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          void search(q, f);
        }}
        className="flex flex-col gap-4 rounded-lg border border-line bg-panel p-4 sm:p-5"
      >
        <label htmlFor="q" className="text-sm text-ink-soft">{t.label}</label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            id="q"
            type="search"
            value={q}
            maxLength={300}
            placeholder={t.placeholder}
            onChange={(e) => setQ(e.target.value)}
            className="min-h-12 flex-1 rounded-md border border-line bg-paper px-4 text-lg text-ink placeholder:text-ink-soft/60 focus:border-ink-soft focus:outline-none"
          />
          <button
            type="submit"
            disabled={busy}
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-ink px-6 font-semibold text-paper hover:opacity-90 disabled:opacity-50"
          >
            <Search className="size-4" aria-hidden /> {t.search}
          </button>
        </div>
        {t.englishNote && <p className="text-sm text-heat-3">{t.englishNote}</p>}
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="text-ink-soft">{t.tryThese}</span>
          {t.examples.map((ex) => (
            <button
              key={ex}
              type="button"
              disabled={busy}
              onClick={() => {
                setQ(ex);
                void search(ex, f);
              }}
              className="min-h-9 rounded-full border border-line px-3 text-ink-soft hover:border-ink/50 hover:text-ink disabled:opacity-50"
            >
              {ex}
            </button>
          ))}
        </div>
        <fieldset className="grid gap-3 border-t border-line pt-4 sm:grid-cols-3">
          <legend className="sr-only">{t.filters}</legend>
          <label className="flex flex-col gap-1.5 text-sm text-ink-soft">
            {t.company}
            <select className={select} value={f.ticker ?? ""} onChange={(e) => setFilter({ ticker: e.target.value || undefined })}>
              <option value="">{t.any}</option>
              {companies.map((c) => <option key={c.ticker} value={c.ticker}>{c.ticker} · {c.name}</option>)}
            </select>
          </label>
          <label className="flex flex-col gap-1.5 text-sm text-ink-soft">
            {t.sector}
            <select className={select} value={f.sector ?? ""} onChange={(e) => setFilter({ sector: e.target.value || undefined })}>
              <option value="">{t.any}</option>
              {sectors.map((s) => <option key={s} value={s}>{sectorName(lang, s)}</option>)}
            </select>
          </label>
          <label className="flex flex-col gap-1.5 text-sm text-ink-soft">
            {t.topic}
            <select className={select} value={f.topic ?? ""} onChange={(e) => setFilter({ topic: e.target.value || undefined })}>
              <option value="">{t.any}</option>
              {topics.map((x) => <option key={x.slug} value={x.slug}>{topicName(lang, x.slug, x.name)}</option>)}
            </select>
          </label>
        </fieldset>
      </form>

      <div aria-live="polite" className="flex flex-col gap-6">
        {state.kind === "model" && (
          <div className="flex flex-col gap-2 text-ink-soft">
            <p>{t.loadingModel(state.pct)}</p>
            <div className="h-1.5 w-full max-w-md overflow-hidden rounded-full bg-off">
              <div className="h-full bg-heat-2 transition-[width]" style={{ width: `${state.pct ?? 5}%` }} />
            </div>
            <p className="text-xs">{t.modelSize}</p>
          </div>
        )}
        {state.kind === "searching" && <p className="text-ink-soft">{t.searching}</p>}
        {state.kind === "error" && <p role="alert" className="border-l-2 border-heat-4 pl-3 text-heat-4">{t.errors[state.error]}</p>}
        {state.kind === "done" && (
          <Results lang={lang} hits={state.hits} question={state.question} topics={topics} filtered={filtered}
            onCompany={(ticker) => setFilter({ ticker })} onClear={() => setFilter({ ticker: undefined, sector: undefined, topic: undefined })} />
        )}
      </div>
    </div>
  );
}

function Results({ lang, hits, question, topics, filtered, onCompany, onClear }: {
  lang: Locale; hits: SearchHit[]; question: string; topics: { slug: string; name: string }[]; filtered: boolean;
  onCompany: (ticker: string) => void; onClear: () => void;
}) {
  const t = SEARCH_COPY[lang];
  const groups = byCompany(hits);
  const words = keywords(question);
  const english = Object.fromEntries(topics.map((x) => [x.slug, x.name]));
  const pct = new Intl.NumberFormat(NUMBER_LOCALE[lang], { maximumFractionDigits: 2, minimumFractionDigits: 2 });

  if (!hits.length) {
    return (
      <div className="flex flex-col gap-3">
        <p className="text-ink-soft">{t.noResults}</p>
        {filtered && <button type="button" onClick={onClear} className="w-fit text-sm underline underline-offset-4">{t.clearFilters}</button>}
      </div>
    );
  }
  return (
    <>
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 className="text-[28px] leading-tight tracking-tight">{t.results(hits.length, groups.length)}</h2>
          {filtered && <button type="button" onClick={onClear} className="text-sm text-ink-soft underline underline-offset-4 hover:text-ink">{t.clearFilters}</button>}
        </div>
        {groups.length > 1 && (
          <div className="flex flex-col gap-2">
            <p className="text-sm text-ink-soft">{t.byCompany}: <span className="text-xs">{t.byCompanyHelp}</span></p>
            <div className="flex flex-wrap gap-1.5">
              {groups.map((g) => (
                <button key={g.ticker} type="button" title={g.name} onClick={() => onCompany(g.ticker)}
                  className="min-h-8 rounded-full border border-line px-2.5 font-mono text-xs text-ink-soft hover:border-ink/50 hover:text-ink">
                  {g.ticker} <span className="text-ink-soft/70">×{g.count}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
      <ol className="flex flex-col gap-3">
        {hits.map((h) => (
          <Hit key={h.paragraphId} lang={lang} h={h} words={words} tn={(s) => topicName(lang, s, english[s] ?? s)} sim={pct.format(h.similarity)} />
        ))}
      </ol>
      <p className="text-xs text-ink-soft">{t.similarityHelp}</p>
    </>
  );
}

function Hit({ lang, h, words, tn, sim }: { lang: Locale; h: SearchHit; words: string[]; tn: (s: string) => string; sim: string }) {
  const t = SEARCH_COPY[lang];
  const [open, setOpen] = useState(false);
  const long = h.text.length > 480;
  const shown = open || !long ? h.text : `${h.text.slice(0, 460).replace(/\s+\S*$/, "")}…`;
  const strength = strengthOf(h.similarity);
  return (
    <li className="flex flex-col gap-3 rounded-lg border border-line p-4 sm:p-5">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm">
        <Link href={localePath(lang, `/company/${h.ticker}`)} className="font-mono font-semibold hover:underline">{h.ticker}</Link>
        <span className="text-ink-soft">{h.name} · {sectorName(lang, h.sector)} · {t.fy(h.year)}</span>
        <span title={t.similarityHelp} className={`ml-auto rounded-full border px-2 py-0.5 text-xs whitespace-nowrap ${STRENGTH_STYLE[strength]}`}>
          {t.match[strength]} · {t.similarity(sim)}
        </span>
      </div>
      {h.category && !/^\s*\d|10-K/i.test(h.category) && <p className="text-xs text-ink-soft italic">{t.under(h.category.length > 160 ? `${h.category.slice(0, 157)}…` : h.category)}</p>}
      <p className="leading-relaxed">
        {highlight(shown, words).map((part, i) => (part.hit ? <mark key={i} className="rounded-sm bg-heat-3/20 px-0.5 text-ink">{part.text}</mark> : <span key={i}>{part.text}</span>))}
      </p>
      {long && (
        <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="w-fit text-sm text-ink-soft underline underline-offset-4 hover:text-ink">
          {open ? t.showLess : t.showMore}
        </button>
      )}
      <div className="flex flex-wrap items-center gap-2 text-xs">
        {h.status && t.status[h.status] && <span className="rounded-full border border-heat-4/50 px-2 py-0.5 text-heat-4">{t.status[h.status]}</span>}
        {h.topics.map((s) => <span key={s} className="rounded-full bg-off px-2 py-0.5 text-ink-soft">{tn(s)}</span>)}
        <span className="ml-auto flex gap-4">
          <Link href={localePath(lang, `/company/${h.ticker}`)} className="text-ink-soft underline underline-offset-4 hover:text-ink">{t.openCompany}</Link>
          {h.url && (
            <a href={h.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-ink-soft underline underline-offset-4 hover:text-ink">
              {t.openFiling} <ExternalLink className="size-3" aria-hidden />
            </a>
          )}
        </span>
      </div>
    </li>
  );
}
