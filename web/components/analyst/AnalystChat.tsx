"use client";
// [CODE] + [AI] The AI Risk Analyst chat (decision 010).
// 1. [AI - embeddings] the question becomes 384 numbers in this browser (same model as /search),
//    used to find the closest 10-K paragraphs. If the model cannot start, we ask without it.
// 2. /api/analyst plans, retrieves, writes and checks the answer (keys stay on the server).
// 3. The conversation (questions, answers, current scope) is kept ONLY in this browser
//    (localStorage), so follow-ups keep their context; "New investigation" deletes it.
import { ArrowUp, BriefcaseBusiness, RotateCcw } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import AnswerView from "@/components/analyst/AnswerView";
import { EMPTY_SCOPE, type Scope } from "@/lib/analyst/plan";
import type { AnalystError, AnalystResponse } from "@/lib/analyst/types";
import { ANALYST_COPY } from "@/lib/analyst-copy";
import { embedQuestion } from "@/lib/embed-browser";
import { localePath, type Locale } from "@/lib/i18n";
import { usePortfolios } from "@/lib/portfolio-store";

type Turn = { id: string; q: string; res?: AnalystResponse; error?: string };
type Saved = { v: 1; turns: Turn[] };
type Busy = null | { step: "model"; pct: number | null } | { step: "asking" };

const KEY = "rt-analyst-v1";
const MAX_TURNS = 12; // kept in the browser
const HISTORY = 6; // earlier questions sent with a follow-up (the server accepts at most 6)

function load(): Turn[] {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return [];
    const s = JSON.parse(raw) as Saved;
    return s?.v === 1 && Array.isArray(s.turns) ? s.turns.filter((t) => typeof t?.q === "string").slice(-MAX_TURNS) : [];
  } catch {
    return [];
  }
}
function save(turns: Turn[]) {
  try {
    if (turns.length) window.localStorage.setItem(KEY, JSON.stringify({ v: 1, turns: turns.slice(-MAX_TURNS) } satisfies Saved));
    else window.localStorage.removeItem(KEY);
  } catch {
    // storage blocked (private mode): the conversation lasts for this visit only
  }
}

export default function AnalystChat({ lang }: { lang: Locale }) {
  const t = ANALYST_COPY[lang];
  const [turns, setTurns] = useState<Turn[]>([]);
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState<Busy>(null);
  const [usePf, setUsePf] = useState(false);
  const [store, , ready] = usePortfolios();
  const portfolio = store.portfolios.find((p) => p.id === store.active) ?? store.portfolios[0];
  const pfTickers = portfolio ? [...new Set(portfolio.holdings.map((h) => h.ticker))] : [];
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // The saved conversation is read after the first paint (the server never sees it).
  useEffect(() => {
    const timer = window.setTimeout(() => setTurns(load()), 0);
    return () => window.clearTimeout(timer);
  }, []);

  async function ask(question: string) {
    const text = question.replace(/\s+/g, " ").trim();
    if (busy) return;
    if (text.length < 3 || text.length > 500) {
      setTurns((ts) => [...ts, { id: crypto.randomUUID(), q: text || "…", error: "question" }]);
      return;
    }
    const previous = turns.filter((x) => x.res);
    const scope: Scope = previous.at(-1)?.res?.scope ?? EMPTY_SCOPE;
    const history = previous.slice(-HISTORY).map((x) => x.q);
    const id = crypto.randomUUID();
    setQ("");
    setTurns((ts) => [...ts, { id, q: text }]);
    window.setTimeout(() => endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" }), 50);

    let vector: number[] | null = null;
    setBusy({ step: "model", pct: null });
    try {
      vector = await embedQuestion(text, (p) => setBusy({ step: "model", pct: p.total ? Math.round((p.loaded / p.total) * 100) : null }));
    } catch (e) {
      console.warn("search model unavailable, asking without it", e);
    }
    setBusy({ step: "asking" });
    let result: Turn;
    try {
      const res = await fetch("/api/analyst", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: text, vector, history, scope, portfolio: usePf ? pfTickers : [], lang }),
      });
      const body = (await res.json()) as AnalystResponse | AnalystError;
      if ("error" in body) result = { id, q: text, error: t.errors[body.error] ? body.error : "server" };
      else result = { id, q: text, res: body };
    } catch {
      result = { id, q: text, error: "network" };
    }
    setBusy(null);
    setTurns((ts) => {
      const next = ts.map((x) => (x.id === id ? result : x));
      save(next.filter((x) => x.res));
      return next;
    });
  }

  function reset() {
    setTurns([]);
    save([]);
    inputRef.current?.focus();
  }

  const status = busy ? (busy.step === "model" ? t.steps.model(busy.pct) : t.steps.asking) : "";

  return (
    <div className="flex flex-col gap-8">
      {turns.length === 0 && (
        <section aria-labelledby="suggested" className="flex flex-col gap-3">
          <h2 id="suggested" className="text-sm font-semibold uppercase tracking-wider text-ink-soft">{t.suggested}</h2>
          <div className="grid gap-2 sm:grid-cols-2">
            {t.examples.map((ex) => (
              <button
                key={ex}
                type="button"
                disabled={!!busy}
                onClick={() => {
                  if (/portfolio|cartera/i.test(ex) && pfTickers.length) setUsePf(true);
                  void ask(ex);
                }}
                className="min-h-12 rounded-lg border border-line bg-panel px-4 py-3 text-left text-sm hover:border-ink-soft disabled:opacity-50"
              >
                {ex}
              </button>
            ))}
          </div>
        </section>
      )}

      {turns.length > 0 && (
        <ol className="flex flex-col gap-10" aria-live="polite">
          {turns.map((turn) => (
            <li key={turn.id} className="flex flex-col gap-4">
              <div className="self-end rounded-2xl rounded-br-sm bg-ink px-4 py-3 text-paper sm:max-w-[80%]">
                <span className="sr-only">{t.you}: </span>{turn.q}
              </div>
              <div className="flex flex-col gap-2 rounded-2xl rounded-bl-sm border border-line p-4 sm:p-6">
                <span className="text-xs font-semibold uppercase tracking-wider text-heat-2">{t.analyst}</span>
                {turn.res ? (
                  <AnswerView lang={lang} res={turn.res} busy={!!busy} onFollowup={(f) => void ask(f)} />
                ) : turn.error ? (
                  <p role="alert" className="text-heat-1">{t.errors[turn.error] ?? t.errors.server}</p>
                ) : (
                  <p className="flex items-center gap-3 text-ink-soft"><span className="size-2 animate-pulse rounded-full bg-heat-2" aria-hidden />{status}</p>
                )}
              </div>
            </li>
          ))}
        </ol>
      )}
      <div ref={endRef} />

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void ask(q);
        }}
        className="sticky bottom-3 z-10 flex flex-col gap-3 rounded-xl border border-line bg-panel/95 p-3 shadow-lg backdrop-blur sm:p-4"
      >
        <label htmlFor="analyst-q" className="sr-only">{t.label}</label>
        <div className="flex items-end gap-2">
          <textarea
            id="analyst-q"
            ref={inputRef}
            value={q}
            rows={2}
            maxLength={500}
            placeholder={t.placeholder}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                void ask(q);
              }
            }}
            className="min-h-12 flex-1 resize-none rounded-md border border-line bg-paper px-3 py-2.5 text-base text-ink placeholder:text-ink-soft/60 focus:border-ink-soft focus:outline-none"
          />
          <button type="submit" disabled={!!busy || q.trim().length < 3} aria-label={t.ask} className="inline-flex size-12 shrink-0 items-center justify-center rounded-full bg-ink text-paper hover:opacity-90 disabled:opacity-40">
            <ArrowUp className="size-5" aria-hidden />
          </button>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-soft">
          {ready && pfTickers.length > 0 ? (
            <label className="flex min-h-9 cursor-pointer items-center gap-2">
              <input type="checkbox" checked={usePf} onChange={(e) => setUsePf(e.target.checked)} className="size-4 accent-current" />
              <BriefcaseBusiness className="size-3.5" aria-hidden />
              {t.usePortfolio(portfolio!.name, pfTickers.length)}
            </label>
          ) : (
            <span className="hidden min-h-9 items-center gap-1 sm:flex">{ready ? <>{t.noPortfolio} <Link href={localePath(lang, "/portfolio")} className="underline">{t.portfolioLink}</Link></> : null}</span>
          )}
          {turns.length > 0 && (
            <button type="button" onClick={reset} disabled={!!busy} className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-line px-3 hover:border-ink-soft disabled:opacity-50">
              <RotateCcw className="size-3.5" aria-hidden />{t.newChat}
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
