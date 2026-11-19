// The notification center: /alerts (Feature 4, Smart Risk Alerts, decision 006).
// [CODE] Alerts come from pipeline/alerts.py (real filings, no AI score). The page is pre-built;
// the visitor's watchlist, read and archive marks are applied in the browser.
import type { Metadata } from "next";
import AlertCenter from "@/components/alerts/AlertCenter";
import { getAlerts, getCompanies, getLastAlertRun, getTopicNames } from "@/lib/data";
import { dict } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";

export async function generateMetadata(): Promise<Metadata> {
  const lang = await getLang();
  return { title: dict(lang).alerts.h1, description: dict(lang).alerts.intro };
}

export default async function AlertsPage() {
  const [alerts, companies, topics, lastRun, lang] = await Promise.all([
    getAlerts(), getCompanies(), getTopicNames(), getLastAlertRun(), getLang(),
  ]);
  const t = dict(lang).alerts;
  // The list does not need the long quotes (they are on each alert's own page).
  const light = alerts.map((a) => ({ ...a, facts: { ...a.facts, quote: undefined } }));

  return (
    <main className="mx-auto flex w-full max-w-[980px] flex-col gap-10 px-4 pt-14 pb-20 sm:px-6">
      <header className="flex flex-col gap-5">
        <h1 className="font-condensed max-w-[14ch] text-[clamp(52px,10vw,120px)] leading-[0.86] tracking-[-0.03em]">
          {t.h1}
        </h1>
        <p className="max-w-[62ch] text-lg text-ink-soft">{t.intro}</p>
        <p className="max-w-[70ch] border-l-2 border-heat-4 pl-3 text-sm text-ink-soft">{t.caution}</p>
        <p className="max-w-[70ch] border-l-2 border-heat-2 pl-3 text-sm text-ink-soft">{t.privacy}</p>
      </header>
      <AlertCenter lang={lang} alerts={light} look={{ companies, topics }} lastRun={lastRun} />
    </main>
  );
}
