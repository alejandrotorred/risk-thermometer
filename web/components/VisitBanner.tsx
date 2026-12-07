"use client";
// [CODE] "Since your last visit" on the homepage (lib/visit.ts). Remembers, in THIS browser only,
// which events and reports were on the page, and counts what is new next time. Companies you
// follow come from the alerts watchlist (lib/alert-store.ts, the Follow button on company pages).
import { useEffect, useState } from "react";
import { useAlertState } from "@/lib/alert-store";
import { ago } from "@/lib/live";
import { LIVE_COPY } from "@/lib/live-copy";
import { nextVisit, parseVisit, whatsNew, type Item, type Visit } from "@/lib/visit";
import type { Locale } from "@/lib/i18n";
import { ChevronDown } from "lucide-react";

const KEY = "rt-visit-v1";

export default function VisitBanner({ events, reports, lang }: { events: Item[]; reports: Item[]; lang: Locale }) {
  const t = LIVE_COPY[lang];
  const [state] = useAlertState();
  const [visit, setVisit] = useState<Visit | null>(null);

  useEffect(() => {
    let old: Visit | null;
    try {
      old = parseVisit(window.localStorage.getItem(KEY));
    } catch {
      return; // storage blocked: no banner
    }
    const v = nextVisit(old, [...events, ...reports].map((x) => x.key), new Date());
    try {
      window.localStorage.setItem(KEY, JSON.stringify(v));
    } catch {
      /* private window: show it this time, forget after */
    }
    // The browser's storage can only be read after the first paint (the page is pre-built).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setVisit(v);
  }, [events, reports]);

  if (!visit) return null;
  const news = whatsNew(visit, events, reports, state.watch.companies);
  if (!news) {
    return (
      <Box title={t.visit.title}>
        <p className="text-ink-soft">{t.visit.first}</p>
      </Box>
    );
  }
  const a = ago(news.since, new Date(visit.last));
  const parts = [news.events > 0 && t.visit.events(news.events), news.reports > 0 && t.visit.reports(news.reports)].filter(
    (x): x is string => Boolean(x),
  );

  return (
    <Box title={t.visit.title}>
      <p className="text-ink-soft">{t.visit.when(t.badge.ago(a.n, a.unit))}</p>
      {parts.length === 0 ? (
        <p className="mt-1">{t.visit.nothing}</p>
      ) : (
        <p className="mt-1 font-medium">
          {parts.join(" · ")}
          {news.followed > 0 && <span className="text-heat-4"> · {t.visit.followed(news.followed)}</span>}{" "}
          <a href="#events" className="ml-1 whitespace-nowrap underline underline-offset-4">
            {t.visit.see} <ChevronDown aria-hidden className="icon-inline" />
          </a>
        </p>
      )}
    </Box>
  );
}

function Box({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section aria-label={title} className="mt-6 rounded-sm border-l-4 border-heat-2 bg-panel px-4 py-3 text-sm">
      <h2 className="text-xs font-semibold tracking-wider text-ink-soft uppercase">{title}</h2>
      <div className="mt-1">{children}</div>
    </section>
  );
}
