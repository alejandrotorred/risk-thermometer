"use client";
// [CODE] Portfolio Risk Monitor (/portfolio, decision 007): portfolio switcher, holdings editor,
// and the analysis below it (PortfolioAnalysis). The maths is in lib/portfolio.ts (tested); the
// portfolios live in this browser only (lib/portfolio-store.ts). The page itself is pre-built
// and the same for everyone, so nobody's holdings ever reach the server.
import { Check, Pencil, Plus, Trash2, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import PortfolioAnalysis from "@/components/portfolio/PortfolioAnalysis";
import { useNow } from "@/lib/alert-store";
import { NUMBER_LOCALE, sectorName, type Locale } from "@/lib/i18n";
import {
  analyse, checkHolding, MAX_PORTFOLIOS, newId, snapshotOf, withSnapshot,
  type Holding, type HoldingError, type Mode, type Portfolio, type Universe,
} from "@/lib/portfolio";
import { COVERAGE_STYLE, PORTFOLIO_COPY } from "@/lib/portfolio-copy";
import { usePortfolios } from "@/lib/portfolio-store";

type Props = { lang: Locale; universe: Universe; today: string };

const EXAMPLE: Holding[] = [
  { ticker: "AAPL", amount: 25 }, { ticker: "MSFT", amount: 20 }, { ticker: "NVDA", amount: 20 },
  { ticker: "JPM", amount: 15 }, { ticker: "KO", amount: 10 },
  { ticker: "VOO", amount: 10 }, // an index fund: not covered, shows how "unavailable" looks
];

const input =
  "min-h-10 rounded-md border border-line bg-paper px-3 text-ink placeholder:text-ink-soft/60 focus:border-ink-soft focus:outline-none";
const btn =
  "inline-flex min-h-10 items-center justify-center gap-1.5 rounded-full border border-line px-4 text-sm text-ink-soft hover:border-ink/50 hover:text-ink disabled:opacity-40";

export default function PortfolioMonitor({ lang, universe, today }: Props) {
  const t = PORTFOLIO_COPY[lang];
  const [store, update, ready, saved] = usePortfolios();
  const now = useNow(today);
  const active = store.portfolios.find((p) => p.id === store.active) ?? null;
  const [selected, setSelected] = useState<string | null>(null);

  const fmtPct = useMemo(() => {
    const f = new Intl.NumberFormat(NUMBER_LOCALE[lang], { style: "percent", maximumFractionDigits: 0 });
    return (x: number) => (x > 0 && x < 0.005 ? "<1%" : f.format(x));
  }, [lang]);

  const analysis = useMemo(() => (active ? analyse(active, universe, now) : null), [active, universe, now]);

  // Changes since the previous analysis: each time a portfolio is OPENED, its result is saved
  // (only if different). Edits during this visit are compared with that saved point.
  const openedFor = useRef<string | null>(null);
  useEffect(() => {
    if (!ready || !active || !analysis || openedFor.current === active.id) return;
    openedFor.current = active.id;
    if (!active.holdings.length) return;
    const snap = snapshotOf(active, analysis, new Date());
    update((s) => ({ ...s, portfolios: s.portfolios.map((p) => (p.id === active.id ? withSnapshot(p, snap) : p)) }));
  }, [ready, active, analysis, update]);

  const patch = (id: string, change: (p: Portfolio) => Portfolio) =>
    update((s) => ({
      ...s,
      portfolios: s.portfolios.map((p) => (p.id === id ? { ...change(p), updated: new Date().toISOString() } : p)),
    }));

  const create = (name: string, holdings: Holding[] = []) => {
    if (store.portfolios.length >= MAX_PORTFOLIOS) return;
    const at = new Date().toISOString();
    const p: Portfolio = { id: newId(), name, mode: "weight", holdings, created: at, updated: at, snapshots: [] };
    update((s) => ({ portfolios: [...s.portfolios, p], active: p.id }));
    setSelected(null);
  };

  const remove = (p: Portfolio) => {
    if (!window.confirm(t.confirmDelete(p.name))) return;
    update((s) => {
      const portfolios = s.portfolios.filter((x) => x.id !== p.id);
      return { portfolios, active: portfolios[0]?.id ?? null };
    });
  };

  if (!ready) return <div className="h-64 animate-pulse rounded-lg border border-line bg-panel" aria-hidden />;

  return (
    <div className="flex flex-col gap-10">
      {!saved && <p role="alert" className="border-l-2 border-heat-4 pl-3 text-sm text-heat-4">{t.notSaved}</p>}

      {/* ---- Portfolio switcher ---- */}
      <section aria-label={t.portfolios} className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-2">
          {store.portfolios.map((p) => (
            <button
              key={p.id}
              type="button"
              aria-pressed={p.id === active?.id}
              onClick={() => { update((s) => ({ ...s, active: p.id })); setSelected(null); }}
              className="min-h-10 max-w-[240px] truncate rounded-full border border-line px-4 text-sm text-ink-soft hover:text-ink aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-paper"
            >
              {p.name}
            </button>
          ))}
          <button
            type="button"
            className={btn}
            disabled={store.portfolios.length >= MAX_PORTFOLIOS}
            onClick={() => create(t.defaultName(store.portfolios.length + 1))}
          >
            <Plus className="size-4" aria-hidden /> {t.newPortfolio}
          </button>
          {!store.portfolios.some((p) => Object.values(PORTFOLIO_COPY).some((c) => c.exampleName === p.name)) && (
            <button type="button" className={btn} disabled={store.portfolios.length >= MAX_PORTFOLIOS} onClick={() => create(t.exampleName, EXAMPLE)}>
              {t.example}
            </button>
          )}
        </div>
        {store.portfolios.length >= MAX_PORTFOLIOS && <p className="text-sm text-ink-soft">{t.maxPortfolios}</p>}
        {!active && <p className="rounded-lg border border-dashed border-line p-6 text-ink-soft">{t.empty}</p>}
      </section>

      {active && analysis && (
        <>
          <Settings key={active.id} lang={lang} p={active} patch={patch} remove={remove} />
          <HoldingsEditor
            lang={lang}
            p={active}
            universe={universe}
            rows={analysis.rows}
            fmtPct={fmtPct}
            patch={patch}
            selected={selected}
            onSelect={setSelected}
          />
          {active.holdings.length ? (
            <PortfolioAnalysis
              lang={lang}
              p={active}
              a={analysis}
              universe={universe}
              now={now}
              fmtPct={fmtPct}
              selected={selected}
              onSelect={setSelected}
            />
          ) : (
            <p className="rounded-lg border border-dashed border-line p-6 text-ink-soft">{t.noHoldings}</p>
          )}
        </>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------------------------

function Settings({ lang, p, patch, remove }: {
  lang: Locale; p: Portfolio; patch: (id: string, c: (p: Portfolio) => Portfolio) => void; remove: (p: Portfolio) => void;
}) {
  const t = PORTFOLIO_COPY[lang];
  const [name, setName] = useState(p.name);
  const commitName = () => {
    const clean = name.trim().slice(0, 60);
    if (clean && clean !== p.name) patch(p.id, (x) => ({ ...x, name: clean }));
    else setName(p.name);
  };
  const setMode = (mode: Mode) => {
    if (mode === p.mode) return;
    if (p.holdings.length && !window.confirm(t.modeChangeWarn)) return;
    patch(p.id, (x) => ({ ...x, mode, holdings: [] }));
  };
  return (
    <section className="grid gap-4 rounded-lg border border-line bg-panel p-4 sm:p-5 md:grid-cols-[1fr_auto] md:items-end">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
        <label className="flex min-w-0 flex-1 flex-col gap-1.5 text-sm text-ink-soft">
          {t.rename}
          <input
            className={input}
            value={name}
            maxLength={60}
            onChange={(e) => setName(e.target.value)}
            onBlur={commitName}
            onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
          />
        </label>
        <fieldset className="flex flex-col gap-1.5 text-sm text-ink-soft">
          <legend className="mb-1.5">{t.modeLabel}</legend>
          <div className="flex rounded-full border border-line p-0.5">
            {(["weight", "shares"] as Mode[]).map((m) => (
              <button
                key={m}
                type="button"
                aria-pressed={p.mode === m}
                onClick={() => setMode(m)}
                className="min-h-9 rounded-full px-3 text-ink-soft aria-pressed:bg-ink aria-pressed:text-paper"
              >
                {t.modes[m]}
              </button>
            ))}
          </div>
        </fieldset>
      </div>
      <button type="button" className={`${btn} hover:border-heat-5 hover:text-heat-5`} onClick={() => remove(p)}>
        <Trash2 className="size-4" aria-hidden /> {t.delete}
      </button>
      <p className="text-sm text-ink-soft md:col-span-2">{t.modeHelp[p.mode]}</p>
    </section>
  );
}

// ---------------------------------------------------------------------------------------------

type EditorProps = {
  lang: Locale;
  p: Portfolio;
  universe: Universe;
  rows: ReturnType<typeof analyse>["rows"];
  fmtPct: (x: number) => string;
  patch: (id: string, c: (p: Portfolio) => Portfolio) => void;
  selected: string | null;
  onSelect: (t: string | null) => void;
};

function HoldingsEditor({ lang, p, universe, rows, fmtPct, patch, selected, onSelect }: EditorProps) {
  const t = PORTFOLIO_COPY[lang];
  const [form, setForm] = useState({ ticker: "", amount: "", price: "" });
  const [error, setError] = useState<HoldingError | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState({ amount: "", price: "" });
  const [editError, setEditError] = useState<HoldingError | null>(null);
  const shares = p.mode === "shares";
  const fmtNum = new Intl.NumberFormat(NUMBER_LOCALE[lang], { maximumFractionDigits: 2 });
  const rowOf = new Map(rows.map((r) => [r.ticker, r]));

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    const res = checkHolding(p.mode, form, p.holdings);
    if (!res.ok) return setError(res.error);
    patch(p.id, (x) => ({ ...x, holdings: [...x.holdings, res.holding] }));
    setForm({ ticker: "", amount: "", price: "" });
    setError(null);
  };

  const startEdit = (h: Holding) => {
    setEditing(h.ticker);
    setDraft({ amount: String(h.amount), price: String(h.price ?? "") });
    setEditError(null);
  };
  const saveEdit = (ticker: string) => {
    const others = p.holdings.filter((h) => h.ticker !== ticker);
    const res = checkHolding(p.mode, { ticker, ...draft }, others);
    if (!res.ok) return setEditError(res.error);
    patch(p.id, (x) => ({ ...x, holdings: x.holdings.map((h) => (h.ticker === ticker ? res.holding : h)) }));
    setEditing(null);
  };

  // Holdings shown biggest first, like the analysis.
  const ordered = rows.map((r) => p.holdings.find((h) => h.ticker === r.ticker)!).filter(Boolean);
  const errId = "holding-error";

  return (
    <section aria-labelledby="holdings-title" className="flex flex-col gap-4">
      <h2 id="holdings-title" className="text-[28px] leading-tight tracking-tight">{t.holdings}</h2>

      <form onSubmit={add} noValidate className="flex flex-col gap-2 rounded-lg border border-line bg-panel p-4 sm:p-5">
        <div className="grid gap-3 sm:grid-cols-[1.2fr_1fr_1fr_auto] sm:items-end">
          <label className="flex flex-col gap-1.5 text-sm text-ink-soft">
            {t.ticker}
            <input
              className={`${input} uppercase`}
              list="covered-tickers"
              placeholder={t.tickerPlaceholder}
              value={form.ticker}
              maxLength={10}
              autoComplete="off"
              aria-invalid={error === "ticker" || error === "duplicate"}
              aria-describedby={error ? errId : "holding-hint"}
              onChange={(e) => setForm({ ...form, ticker: e.target.value })}
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm text-ink-soft">
            {t.amount[p.mode]}
            <input
              className={input}
              inputMode="decimal"
              placeholder={shares ? "10" : "25"}
              value={form.amount}
              aria-invalid={error === "amount"}
              aria-describedby={error ? errId : undefined}
              onChange={(e) => setForm({ ...form, amount: e.target.value })}
            />
          </label>
          {shares ? (
            <label className="flex flex-col gap-1.5 text-sm text-ink-soft">
              {t.price}
              <input
                className={input}
                inputMode="decimal"
                placeholder="150"
                value={form.price}
                aria-invalid={error === "price"}
                aria-describedby={error ? errId : undefined}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
              />
            </label>
          ) : <span className="hidden sm:block" />}
          <button type="submit" className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-full bg-ink px-5 text-sm font-semibold text-paper hover:opacity-90">
            <Plus className="size-4" aria-hidden /> {t.add}
          </button>
        </div>
        <datalist id="covered-tickers">
          {universe.companies.filter((c) => c.filings.length).map((c) => (
            <option key={c.ticker} value={c.ticker}>{c.name}</option>
          ))}
        </datalist>
        {error ? (
          <p id={errId} role="alert" className="text-sm text-heat-4">{t.errors[error]}</p>
        ) : (
          <p id="holding-hint" className="text-sm text-ink-soft">{t.addHint}</p>
        )}
      </form>

      {ordered.length > 0 && (
        <div className="overflow-x-auto rounded-lg border border-line">
          <table className="w-full min-w-[620px] text-left text-sm">
            <thead className="border-b border-line bg-panel text-ink-soft">
              <tr>
                <th scope="col" className="px-3 py-2.5 font-medium">{t.ticker}</th>
                <th scope="col" className="px-3 py-2.5 font-medium">{t.company}</th>
                <th scope="col" className="px-3 py-2.5 text-right font-medium">{t.amount[p.mode]}</th>
                {shares && <th scope="col" className="px-3 py-2.5 text-right font-medium">{t.price}</th>}
                <th scope="col" className="px-3 py-2.5 text-right font-medium">{t.weight}</th>
                <th scope="col" className="px-3 py-2.5 font-medium">{t.status}</th>
                <th scope="col" className="px-3 py-2.5"><span className="sr-only">{t.edit("")}</span></th>
              </tr>
            </thead>
            <tbody>
              {ordered.map((h) => {
                const r = rowOf.get(h.ticker)!;
                const isEditing = editing === h.ticker;
                return (
                  <tr key={h.ticker} className={`border-b border-line last:border-0 ${selected === h.ticker ? "bg-off" : ""}`}>
                    <td className="px-3 py-2">
                      <button
                        type="button"
                        onClick={() => onSelect(selected === h.ticker ? null : h.ticker)}
                        aria-pressed={selected === h.ticker}
                        className="min-h-9 font-mono font-semibold text-ink underline decoration-line underline-offset-4 hover:decoration-ink"
                      >
                        {h.ticker}
                      </button>
                    </td>
                    <td className="px-3 py-2 text-ink-soft">
                      {r.name ?? <i>{t.unknownCompany}</i>}
                      {r.sector && <span className="block text-xs">{sectorName(lang, r.sector)}</span>}
                    </td>
                    {isEditing ? (
                      <>
                        <td className="px-3 py-2 text-right">
                          <input
                            className={`${input} w-24 text-right`}
                            inputMode="decimal"
                            aria-label={t.amount[p.mode]}
                            value={draft.amount}
                            onChange={(e) => setDraft({ ...draft, amount: e.target.value })}
                            onKeyDown={(e) => e.key === "Enter" && saveEdit(h.ticker)}
                            autoFocus
                          />
                        </td>
                        {shares && (
                          <td className="px-3 py-2 text-right">
                            <input
                              className={`${input} w-24 text-right`}
                              inputMode="decimal"
                              aria-label={t.price}
                              value={draft.price}
                              onChange={(e) => setDraft({ ...draft, price: e.target.value })}
                              onKeyDown={(e) => e.key === "Enter" && saveEdit(h.ticker)}
                            />
                          </td>
                        )}
                      </>
                    ) : (
                      <>
                        <td className="px-3 py-2 text-right tabular-nums">{fmtNum.format(h.amount)}</td>
                        {shares && <td className="px-3 py-2 text-right tabular-nums">{fmtNum.format(h.price ?? 0)}</td>}
                      </>
                    )}
                    <td className="px-3 py-2 text-right font-semibold tabular-nums">{fmtPct(r.weight)}</td>
                    <td className="px-3 py-2">
                      <span title={t.coverageHelp[r.coverage]} className={`inline-block rounded-full border px-2 py-0.5 text-xs whitespace-nowrap ${COVERAGE_STYLE[r.coverage]}`}>
                        {t.coverage[r.coverage]}
                      </span>
                    </td>
                    <td className="px-2 py-2">
                      <div className="flex justify-end gap-1">
                        {isEditing ? (
                          <>
                            <IconBtn label={t.save} onClick={() => saveEdit(h.ticker)}><Check className="size-4" /></IconBtn>
                            <IconBtn label={t.cancel} onClick={() => setEditing(null)}><X className="size-4" /></IconBtn>
                          </>
                        ) : (
                          <>
                            <IconBtn label={t.edit(h.ticker)} onClick={() => startEdit(h)}><Pencil className="size-4" /></IconBtn>
                            <IconBtn
                              label={t.remove(h.ticker)}
                              danger
                              onClick={() => {
                                patch(p.id, (x) => ({ ...x, holdings: x.holdings.filter((y) => y.ticker !== h.ticker) }));
                                if (selected === h.ticker) onSelect(null);
                              }}
                            >
                              <Trash2 className="size-4" />
                            </IconBtn>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {editError && <p role="alert" className="border-t border-line px-3 py-2 text-sm text-heat-4">{t.errors[editError]}</p>}
        </div>
      )}
      {ordered.length > 0 && (
        <p className="text-xs text-ink-soft">
          {(["covered", "partial", "unavailable"] as const).map((c) => (
            <span key={c} className="mr-4 inline-block">
              <b className="font-semibold text-ink">{t.coverage[c]}:</b> {t.coverageHelp[c]}
            </span>
          ))}
        </p>
      )}
    </section>
  );
}

function IconBtn({ label, onClick, danger, children }: { label: string; onClick: () => void; danger?: boolean; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className={`grid size-9 place-items-center rounded-full text-ink-soft hover:bg-off ${danger ? "hover:text-heat-5" : "hover:text-ink"}`}
    >
      {children}
    </button>
  );
}
