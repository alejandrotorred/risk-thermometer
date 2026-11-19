"use client";
// [CODE] The browser part of an alert's page: marks it as read on first view, read / archive
// buttons, and the priority breakdown (relevance depends on the visitor's own watchlist).
import { useEffect } from "react";
import { useAlertState, useNow } from "@/lib/alert-store";
import { priority, toggle, type Alert, type Priority } from "@/lib/alerts";
import { dict, type Locale } from "@/lib/i18n";
import { LEVEL_STYLE } from "./AlertCenter";

export default function AlertActions({ lang, alert }: { lang: Locale; alert: Alert }) {
  const t = dict(lang).alerts;
  const [state, update, ready] = useAlertState();
  useEffect(() => {
    if (ready) update((s) => (s.read.includes(alert.id) ? s : { ...s, read: [...s.read, alert.id] }));
  }, [ready, alert.id, update]);
  const now = useNow(alert.eventDate);
  const p: Priority = priority(alert, ready ? state.watch : { companies: [], topics: [], sectors: [] }, now);
  const isRead = state.read.includes(alert.id);
  const isArchived = state.archived.includes(alert.id);
  const max = { novelty: 40, magnitude: 30, breadth: 20, relevance: 30, recency: 15 } as Record<string, number>;

  return (
    <section className="flex flex-col gap-4 rounded-xl border border-line bg-panel p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold">{t.detail.priority}</h2>
        <span className={`rounded-full border px-3 py-1 text-sm font-semibold ${LEVEL_STYLE[p.level]}`}>
          {t.levels[p.level]} · <span className="tabular-nums">{t.priority(p.total)}</span>
        </span>
      </div>
      <dl className="flex flex-col gap-3">
        {Object.entries(p.parts).map(([k, v]) => (
          <div key={k} className="grid gap-1 sm:grid-cols-[180px_1fr_48px] sm:items-center sm:gap-3">
            <dt className="text-sm font-medium">{t.parts[k]}</dt>
            <div className="h-2 overflow-hidden rounded-full bg-off" aria-hidden>
              <div className="h-full rounded-full bg-heat-3" style={{ width: `${(v / max[k]) * 100}%` }} />
            </div>
            <dd className="text-sm tabular-nums sm:text-right">+{v}</dd>
            <p className="text-xs text-ink-soft sm:col-span-3">{t.partRules[k]}</p>
          </div>
        ))}
      </dl>
      <p className="text-xs text-ink-soft">{t.levelRule}</p>
      <div className="flex flex-wrap gap-2 text-sm">
        <button type="button" onClick={() => update((s) => ({ ...s, read: toggle(s.read, alert.id) }))}
          className="min-h-10 rounded-full border border-line px-4 text-ink-soft hover:border-ink/50 hover:text-ink">
          {ready && isRead ? t.markUnread : t.markRead}
        </button>
        <button type="button" onClick={() => update((s) => ({ ...s, archived: toggle(s.archived, alert.id) }))}
          className="min-h-10 rounded-full border border-line px-4 text-ink-soft hover:border-ink/50 hover:text-ink">
          {ready && isArchived ? t.unarchive : t.archive}
        </button>
      </div>
    </section>
  );
}
