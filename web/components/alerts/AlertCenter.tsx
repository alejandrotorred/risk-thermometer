"use client";
// [CODE] The notification center (/alerts): inbox / following / archived, filters, read and
// archive marks, and daily / weekly grouping. The maths is in lib/alerts.ts (tested); the
// visitor's marks live in their browser (lib/alert-store.ts). The page itself is pre-built.
import { Archive, ArchiveRestore, Circle, CircleCheck, ExternalLink, Settings2 } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useAlertState, useNow } from "@/lib/alert-store";
import { alertNames, formatDay, type Lookup } from "@/lib/alert-names";
import {
  companiesOf, groupByFrequency, KINDS, NO_FILTERS, toggle, visibleAlerts, watchMatch,
  type Alert, type Filters, type Level, type Priority, type View,
} from "@/lib/alerts";
import { dict, localePath, sectorName, type Locale } from "@/lib/i18n";

type Props = { lang: Locale; alerts: Alert[]; look: Lookup; lastRun: string | null };

export const LEVEL_STYLE: Record<Level, string> = {
  top: "border-heat-5 text-heat-5",
  notable: "border-heat-3 text-heat-3",
  fyi: "border-line text-ink-soft",
};

export default function AlertCenter({ lang, alerts, look, lastRun }: Props) {
  const d = dict(lang);
  const t = d.alerts;
  const [state, update, ready] = useAlertState();
  const [f, setF] = useState<Filters>(NO_FILTERS);
  const set = (patch: Partial<Filters>) => setF({ ...f, ...patch });
  const names = useMemo(() => alertNames(lang, look, alerts), [lang, look, alerts]);
  const now = useNow(alerts[0]?.eventDate ?? "2026-01-01");

  const shown = useMemo(() => visibleAlerts(alerts, state, f, now), [alerts, state, f, now]);
  const counts = useMemo(
    () => Object.fromEntries((["inbox", "following", "archived"] as View[]).map((v) =>
      [v, visibleAlerts(alerts, state, { ...NO_FILTERS, view: v, unread: v !== "archived" }, now).length])),
    [alerts, state, now],
  );
  const groups = groupByFrequency(shown, state.prefs.frequency);
  const read = new Set(state.read);
  const archived = new Set(state.archived);

  // Menus list only what exists in the alerts, so a filter can never return "nothing" by design.
  const tickers = [...new Set(alerts.flatMap(companiesOf))].filter((x) => look.companies.some((c) => c.ticker === x));
  const sectors = [...new Set(alerts.flatMap((a) => [a.sector, ...((a.facts.sectors as string[]) ?? [])]).filter(Boolean) as string[])]
    .toSorted((a, b) => sectorName(lang, a).localeCompare(sectorName(lang, b), lang));
  const topics = [...new Set(alerts.map((a) => a.topic).filter(Boolean) as string[])]
    .toSorted((a, b) => names.topic(a).localeCompare(names.topic(b), lang));
  const filtered = JSON.stringify({ ...f, view: "inbox" }) !== JSON.stringify(NO_FILTERS);

  const markAllRead = () => update((s) => ({ ...s, read: [...new Set([...s.read, ...shown.map((x) => x.alert.id)])] }));

  if (!alerts.length) return <p className="text-ink-soft">{t.empty.none}</p>;

  return (
    <div className="flex flex-col gap-6">
      {/* ---- Views + actions ---- */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="tablist" aria-label={t.filters} className="flex rounded-full border border-line p-0.5 text-sm">
          {(["inbox", "following", "archived"] as View[]).map((v) => (
            <button
              key={v}
              role="tab"
              type="button"
              aria-selected={f.view === v}
              onClick={() => set({ view: v })}
              className="min-h-9 rounded-full px-3 text-ink-soft aria-selected:bg-ink aria-selected:text-paper"
            >
              {t.views[v]}
              {ready && v !== "archived" && counts[v] > 0 && <span className="ml-1.5 tabular-nums opacity-80">{counts[v]}</span>}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <label className="flex min-h-9 cursor-pointer items-center gap-2 rounded-full border border-line px-3 text-ink-soft has-checked:border-ink/60 has-checked:text-ink">
            <input type="checkbox" checked={f.unread} onChange={(e) => set({ unread: e.target.checked })} className="accent-heat-4" />
            {t.unreadOnly}
          </label>
          {f.view !== "archived" && shown.some((x) => !read.has(x.alert.id)) && (
            <button type="button" onClick={markAllRead} className="min-h-9 rounded-full border border-line px-3 text-ink-soft hover:border-ink/50 hover:text-ink">
              {t.markAllRead}
            </button>
          )}
          <Link href={localePath(lang, "/alerts/settings")} className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-line px-3 text-ink-soft hover:border-ink/50 hover:text-ink">
            <Settings2 className="size-4" aria-hidden /> {t.settingsLink}
          </Link>
        </div>
      </div>

      {/* ---- Filters (folded on phones) ---- */}
      <details className="group rounded-xl border border-line bg-panel" open={filtered || undefined}>
        <summary className="flex min-h-11 cursor-pointer items-center justify-between px-4 text-sm text-ink-soft">
          <span>{t.filters}</span>
          {filtered && (
            <button type="button" onClick={(e) => { e.preventDefault(); setF({ ...NO_FILTERS, view: f.view, unread: f.unread }); }}
              className="rounded-full border border-line px-3 py-1 hover:text-ink">
              {t.reset}
            </button>
          )}
        </summary>
        <div className="grid grid-cols-2 gap-3 px-4 pb-4 sm:grid-cols-3 lg:grid-cols-6">
          <Pick label={t.company} value={f.ticker} onChange={(v) => set({ ticker: v })} all={t.all}
            options={tickers.map((x) => [x, `${look.companies.find((c) => c.ticker === x)?.name} (${x})`] as [string, string])
              .toSorted((a, b) => a[1].localeCompare(b[1]))} />
          <Pick label={t.sector} value={f.sector} onChange={(v) => set({ sector: v })} all={t.all}
            options={sectors.map((s) => [s, sectorName(lang, s)])} />
          <Pick label={t.topic} value={f.topic} onChange={(v) => set({ topic: v })} all={t.all}
            options={topics.map((x) => [x, names.topic(x)])} />
          <Pick label={t.kind} value={f.kind} onChange={(v) => set({ kind: v })} all={t.all}
            options={KINDS.map((k) => [k, t.kinds[k]])} />
          <DateBox label={t.from} value={f.from} onChange={(v) => set({ from: v })} />
          <DateBox label={t.to} value={f.to} onChange={(v) => set({ to: v })} />
        </div>
      </details>

      <p aria-live="polite" className="-mt-2 flex flex-wrap justify-between gap-2 text-sm text-ink-soft">
        <span>{t.count(shown.length)}</span>
        {lastRun && <span>{t.lastRun(formatDay(lang, lastRun))}</span>}
      </p>

      {/* ---- The list ---- */}
      {!shown.length ? (
        <p className="rounded-xl border border-dashed border-line p-6 text-ink-soft">{t.empty[f.view]}</p>
      ) : (
        <div className="flex flex-col gap-8">
          {groups.map((g) => (
            <section key={g.key} aria-label={g.key === "all" ? t.views[f.view] : g.key}>
              {g.key !== "all" && (
                <h2 className="mb-3 text-sm font-semibold tracking-wide text-ink-soft uppercase">
                  {(state.prefs.frequency === "daily" ? t.daily : t.weekly)(formatDay(lang, g.key))}
                  <span className="ml-2 font-normal tabular-nums normal-case">· {t.count(g.items.length)}</span>
                </h2>
              )}
              <ul className="flex flex-col gap-3">
                {g.items.map(({ alert, p }) => (
                  <Card key={alert.id} lang={lang} alert={alert} p={p}
                    title={t.title(alert, names)}
                    isRead={ready && read.has(alert.id)}
                    isArchived={archived.has(alert.id)}
                    followed={ready && !!watchMatch(alert, state.watch)}
                    onRead={() => update((s) => ({ ...s, read: toggle(s.read, alert.id) }))}
                    onArchive={() => update((s) => ({ ...s, archived: toggle(s.archived, alert.id), read: [...new Set([...s.read, alert.id])] }))}
                  />
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

type CardProps = {
  lang: Locale; alert: Alert; p: Priority; title: string; isRead: boolean; isArchived: boolean; followed: boolean;
  onRead: () => void; onArchive: () => void;
};

function Card({ lang, alert, p, title, isRead, isArchived, followed, onRead, onArchive }: CardProps) {
  const t = dict(lang).alerts;
  const href = localePath(lang, `/alerts/${alert.id}`);
  return (
    <li className={`rounded-xl border bg-panel p-4 ${isRead ? "border-line" : "border-ink-soft/40"}`}>
      <div className="flex flex-wrap items-center gap-2 text-xs">
        {!isRead && <span className="size-2 rounded-full bg-heat-4" aria-label={t.unread} />}
        <span className={`rounded-full border px-2 py-0.5 font-semibold ${LEVEL_STYLE[p.level]}`} title={t.levelRule}>
          {t.levels[p.level]} · <span className="tabular-nums">{t.priority(p.total)}</span>
        </span>
        <span className="rounded-full border border-line px-2 py-0.5 text-ink-soft" title={t.kindHelp[alert.kind]}>
          {t.kinds[alert.kind]}
        </span>
        {followed && <span className="rounded-full border border-heat-2/60 px-2 py-0.5 text-heat-2">{t.followed}</span>}
        <time dateTime={alert.eventDate} className="ml-auto text-ink-soft tabular-nums">{formatDay(lang, alert.eventDate)}</time>
      </div>
      <h3 className={`mt-2 text-[17px] leading-snug break-words ${isRead ? "text-ink-soft" : "font-semibold text-ink"}`}>
        <Link href={href} className="hover:underline hover:underline-offset-4">{title}</Link>
      </h3>
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-ink-soft">
        <Link href={href} className="text-heat-3 underline underline-offset-4 hover:text-ink">{t.open} →</Link>
        {alert.url && (
          <a href={alert.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 hover:text-ink">
            {alert.form ?? "SEC"} <ExternalLink className="size-3.5" aria-hidden />
            <span className="sr-only">{t.source}</span>
          </a>
        )}
        <span className="ml-auto flex gap-1">
          <IconButton label={isRead ? t.markUnread : t.markRead} onClick={onRead}>
            {isRead ? <Circle className="size-4" /> : <CircleCheck className="size-4" />}
          </IconButton>
          <IconButton label={isArchived ? t.unarchive : t.archive} onClick={onArchive}>
            {isArchived ? <ArchiveRestore className="size-4" /> : <Archive className="size-4" />}
          </IconButton>
        </span>
      </div>
    </li>
  );
}

function IconButton({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} title={label}
      className="grid size-10 place-items-center rounded-full border border-line hover:border-ink/50 hover:text-ink">
      {children}
    </button>
  );
}

function Pick({ label, value, onChange, options, all }: {
  label: string; value: string; onChange: (v: string) => void; options: [string, string][]; all: string;
}) {
  return (
    <label className="flex min-w-0 flex-col gap-1 text-xs text-ink-soft">
      {label}
      <select value={value} onChange={(e) => onChange(e.target.value)}
        className="min-h-10 w-full min-w-0 rounded-lg border border-line bg-paper px-2 text-sm text-ink">
        <option value="">{all}</option>
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </label>
  );
}

function DateBox({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="flex min-w-0 flex-col gap-1 text-xs text-ink-soft">
      {label}
      <input type="date" value={value} onChange={(e) => onChange(e.target.value)}
        className="min-h-10 w-full min-w-0 rounded-lg border border-line bg-paper px-2 text-sm text-ink [color-scheme:dark]" />
    </label>
  );
}
