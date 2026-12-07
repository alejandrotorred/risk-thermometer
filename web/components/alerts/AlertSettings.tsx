"use client";
// [CODE] Watchlist and alert preferences (/alerts/settings). Saved in this browser only.
import { Check, Plus, X } from "lucide-react";
import { useState } from "react";
import { useAlertState } from "@/lib/alert-store";
import { DEFAULT_STATE, KINDS, LEVELS, toggle, type Frequency, type Level, type Watchlist } from "@/lib/alerts";
import { dict, sectorName, topicName, type Locale } from "@/lib/i18n";

type Props = {
  lang: Locale;
  companies: { ticker: string; name: string; sector: string }[];
  topics: { slug: string; name: string }[]; // English names
};

export default function AlertSettings({ lang, companies, topics }: Props) {
  const d = dict(lang);
  const t = d.alerts;
  const s = t.settings;
  const [state, update, ready] = useAlertState();
  const [q, setQ] = useState("");
  const [cleared, setCleared] = useState(false);
  const w = state.watch;
  const follow = (key: keyof Watchlist, v: string) => {
    setCleared(false);
    update((x) => ({ ...x, watch: { ...x.watch, [key]: toggle(x.watch[key], v) } }));
  };
  const setPrefs = (patch: Partial<typeof state.prefs>) => update((x) => ({ ...x, prefs: { ...x.prefs, ...patch } }));

  const nameOf = new Map(companies.map((c) => [c.ticker, c.name]));
  const found = q.trim()
    ? companies.filter((c) => `${c.name} ${c.ticker}`.toLowerCase().includes(q.trim().toLowerCase()) && !w.companies.includes(c.ticker)).slice(0, 8)
    : [];
  const sectors = [...new Set(companies.map((c) => c.sector))].toSorted((a, b) => sectorName(lang, a).localeCompare(sectorName(lang, b), lang));
  const topicList = topics.map((x) => ({ slug: x.slug, name: topicName(lang, x.slug, x.name) }))
    .toSorted((a, b) => a.name.localeCompare(b.name, lang));

  if (!ready) return <p className="text-ink-soft">…</p>;

  return (
    <div className="flex flex-col gap-10">
      {/* ---- Watchlist ---- */}
      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold">{s.watchCompanies}</h2>
        <Chips items={w.companies.map((x) => [x, `${nameOf.get(x) ?? x} (${x})`])} none={s.none} onRemove={(x) => follow("companies", x)} lang={lang} />
        <label className="flex flex-col gap-1 text-sm text-ink-soft">
          {s.search}
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Apple, NVDA…"
            className="min-h-11 w-full max-w-md rounded-lg border border-line bg-paper px-3 text-ink" />
        </label>
        {found.length > 0 && (
          <ul className="flex flex-wrap gap-2">
            {found.map((c) => (
              <li key={c.ticker}>
                <button type="button" onClick={() => { follow("companies", c.ticker); setQ(""); }}
                  className="min-h-10 rounded-full border border-line px-3 text-sm hover:border-ink/50">
                  + {c.name} ({c.ticker})
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <ToggleGroup title={s.watchTopics} items={topicList.map((x) => [x.slug, x.name])} on={w.topics} onToggle={(v) => follow("topics", v)} />
      <ToggleGroup title={s.watchSectors} items={sectors.map((x) => [x, sectorName(lang, x)])} on={w.sectors} onToggle={(v) => follow("sectors", v)} />

      {/* ---- Preferences ---- */}
      <section className="flex flex-col gap-6 rounded-xl border border-line bg-panel p-4 sm:p-5">
        <h2 className="text-xl font-semibold">{s.prefs}</h2>

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 font-medium">{s.kinds}</legend>
          {KINDS.map((k) => (
            <label key={k} className="flex cursor-pointer items-start gap-3 text-sm">
              <input type="checkbox" className="mt-1 size-4 accent-heat-4" checked={state.prefs.kinds.includes(k)}
                onChange={() => setPrefs({ kinds: KINDS.filter((x) => (x === k ? !state.prefs.kinds.includes(k) : state.prefs.kinds.includes(x))) })} />
              <span><b className="font-medium text-ink">{t.kinds[k]}</b><span className="text-ink-soft">: {t.kindHelp[k]}</span></span>
            </label>
          ))}
        </fieldset>

        <Radios title={s.minLevel} help={`${s.minLevelHelp} ${t.levelRule}`} value={state.prefs.minLevel}
          options={LEVELS.toReversed().map((l) => [l, t.levels[l]])} onChange={(v) => setPrefs({ minLevel: v as Level })} />
        <Radios title={s.frequency} help={s.frequencyHelp} value={state.prefs.frequency}
          options={(["instant", "daily", "weekly"] as Frequency[]).map((f) => [f, s.frequencies[f]])} onChange={(v) => setPrefs({ frequency: v as Frequency })} />

        <label className="flex cursor-pointer items-center gap-3 text-sm">
          <input type="checkbox" className="size-4 accent-heat-4" checked={state.prefs.onlyWatchlist}
            onChange={(e) => setPrefs({ onlyWatchlist: e.target.checked })} />
          {s.onlyWatchlist}
        </label>
        <p className="border-l-2 border-heat-2 pl-3 text-sm text-ink-soft">{s.future}</p>
      </section>

      <section className="flex flex-col gap-2 text-sm">
        <p className="text-ink-soft">{t.privacy}</p>
        <button type="button" onClick={() => { update(() => DEFAULT_STATE); setCleared(true); }}
          className="min-h-10 w-fit rounded-full border border-delete/60 px-4 text-delete hover:bg-delete/10">
          {s.clear}
        </button>
        {cleared && <p role="status" className="text-ink-soft">{s.cleared}</p>}
      </section>
    </div>
  );
}

function Chips({ items, none, onRemove, lang }: { items: [string, string][]; none: string; onRemove: (v: string) => void; lang: Locale }) {
  if (!items.length) return <p className="text-sm text-ink-soft">{none}</p>;
  const remove = lang === "es" ? "Quitar" : "Remove";
  return (
    <ul className="flex flex-wrap gap-2">
      {items.map(([v, l]) => (
        <li key={v} className="flex items-center gap-1 rounded-full border border-heat-2/60 py-1 pr-1 pl-3 text-sm text-heat-2">
          {l}
          <button type="button" onClick={() => onRemove(v)} aria-label={`${remove}: ${l}`} className="grid size-8 place-items-center rounded-full hover:bg-off">
            <X className="size-4" aria-hidden />
          </button>
        </li>
      ))}
    </ul>
  );
}

function ToggleGroup({ title, items, on, onToggle }: { title: string; items: [string, string][]; on: string[]; onToggle: (v: string) => void }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-xl font-semibold">{title}</h2>
      <div className="flex flex-wrap gap-2">
        {items.map(([v, l]) => (
          <button key={v} type="button" aria-pressed={on.includes(v)} onClick={() => onToggle(v)}
            className="min-h-10 rounded-full border border-line px-3 text-sm text-ink-soft hover:border-ink/50 aria-pressed:border-heat-2 aria-pressed:text-heat-2">
            {on.includes(v) ? <Check aria-hidden className="icon-inline mr-1" /> : <Plus aria-hidden className="icon-inline mr-1" />}{l}
          </button>
        ))}
      </div>
    </section>
  );
}

function Radios({ title, help, value, options, onChange }: {
  title: string; help: string; value: string; options: [string, string][]; onChange: (v: string) => void;
}) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-1 font-medium">{title}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map(([v, l]) => (
          <label key={v} className="flex min-h-10 cursor-pointer items-center gap-2 rounded-full border border-line px-3 text-sm has-checked:border-ink has-checked:text-ink">
            <input type="radio" name={title} value={v} checked={value === v} onChange={() => onChange(v)} className="accent-heat-4" />
            {l}
          </label>
        ))}
      </div>
      <p className="text-xs text-ink-soft">{help}</p>
    </fieldset>
  );
}
