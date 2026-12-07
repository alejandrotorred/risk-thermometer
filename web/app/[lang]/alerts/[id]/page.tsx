// One alert: /alerts/12. Why it was generated, how its priority is calculated, the numbers,
// a quote from the filing and the link to the original document at the SEC.
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import AlertActions from "@/components/alerts/AlertActions";
import { alertNames, formatDay } from "@/lib/alert-names";
import { getAlert, getAlerts, getCompanies, getTopicNames } from "@/lib/data";
import { dict, localePath } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import { PREBUILT_ALERTS } from "@/lib/prebuild";
import { ArrowLeft, ArrowUpRight } from "lucide-react";

// The newest alerts are built ahead of time; older ones are built on their first visit.
export async function generateStaticParams() {
  return (await getAlerts(PREBUILT_ALERTS)).map((a) => ({ id: String(a.id) }));
}

const idOf = (s: string) => (/^\d{1,12}$/.test(s) ? Number(s) : null);

export async function generateMetadata({ params }: PageProps<"/[lang]/alerts/[id]">): Promise<Metadata> {
  const [{ id }, lang] = await Promise.all([params, getLang()]);
  const n = idOf(id);
  const alert = n ? await getAlert(n) : null;
  if (!alert) notFound();
  const [companies, topics] = await Promise.all([getCompanies(), getTopicNames()]);
  return { title: dict(lang).alerts.title(alert, alertNames(lang, { companies, topics }, [alert])) };
}

export default async function AlertPage({ params }: PageProps<"/[lang]/alerts/[id]">) {
  const lang = await getLang();
  const t = dict(lang).alerts;
  return (
    <main className="mx-auto flex w-full max-w-[820px] flex-col gap-10 px-4 pt-10 pb-24 sm:px-6">
      <Link href={localePath(lang, "/alerts")} className="-mt-3 -mb-7 w-fit py-3 text-sm text-ink-soft hover:text-ink">
        <ArrowLeft aria-hidden className="icon-inline" /> {t.detail.back}
      </Link>
      <Suspense fallback={<p className="text-ink-soft">…</p>}>
        {params.then(({ id }) => <Detail id={id} />)}
      </Suspense>
    </main>
  );
}

async function Detail({ id }: { id: string }) {
  const n = idOf(id);
  const alert = n ? await getAlert(n) : null;
  if (!alert) notFound();
  const [companies, topics, lang] = await Promise.all([getCompanies(), getTopicNames(), getLang()]);
  const d = dict(lang);
  const t = d.alerts;
  const names = alertNames(lang, { companies, topics }, [alert]);
  const quote = typeof alert.facts.quote === "string" ? alert.facts.quote : null;
  const listed = ((alert.facts.companies as string[]) ?? []).filter((x) => companies.some((c) => c.ticker === x));

  return (
    <article className="flex flex-col gap-10">
      <header className="flex flex-col gap-4">
        <p className="flex flex-wrap gap-2 text-xs">
          <span className="rounded-full border border-line px-2 py-0.5 text-ink-soft">{t.kinds[alert.kind]}</span>
          {alert.form && <span className="rounded-full border border-line px-2 py-0.5 text-ink-soft">{alert.form}</span>}
        </p>
        <h1 className="font-condensed text-[clamp(34px,6vw,60px)] leading-[0.95] tracking-[-0.02em] break-words">
          {t.title(alert, names)}
        </h1>
        <p className="text-ink-soft">{t.kindHelp[alert.kind]}</p>
        <p className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-ink-soft tabular-nums">
          <time dateTime={alert.eventDate}>{t.detail.filed(formatDay(lang, alert.eventDate))}</time>
          <time dateTime={alert.createdAt}>{t.detail.made(formatDay(lang, alert.createdAt))}</time>
        </p>
      </header>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold">{t.detail.why}</h2>
        <ul className="flex list-disc flex-col gap-2 pl-5 text-ink-soft marker:text-heat-4">
          {t.why(alert, names).map((x, i) => <li key={i}>{x}</li>)}
        </ul>
      </section>

      {/* Priority (needs the visitor's watchlist) + read / archive: in the browser. */}
      <AlertActions lang={lang} alert={alert} />

      {quote && (
        <section className="flex flex-col gap-3">
          <h2 className="text-xl font-semibold">{t.detail.quote}</h2>
          <blockquote lang="en" className="border-l-2 border-heat-3 pl-4 text-ink-soft italic">
            {quote}{quote.length >= 700 ? "…" : ""}
          </blockquote>
        </section>
      )}

      <section className="flex flex-col gap-3 text-sm">
        {alert.url && (
          <a href={alert.url} target="_blank" rel="noopener noreferrer"
            className="w-fit rounded-full bg-ink px-4 py-2 font-semibold text-paper hover:opacity-90">
            {t.source} <ArrowUpRight aria-hidden className="icon-inline" />
          </a>
        )}
        {alert.ticker && companies.some((c) => c.ticker === alert.ticker) && alert.form === "10-K" && (
          <Link href={localePath(lang, `/company/${alert.ticker}`)} className="w-fit text-heat-3 underline underline-offset-4">
            {t.detail.companyPage}
          </Link>
        )}
        {listed.length > 0 && (
          <p className="flex flex-wrap items-center gap-2 text-ink-soft">
            {t.detail.companies}:
            {listed.map((x) => (
              <Link key={x} href={localePath(lang, `/company/${x}`)} className="rounded-full border border-line px-2 py-0.5 hover:text-ink">
                {x}
              </Link>
            ))}
          </p>
        )}
      </section>
    </article>
  );
}
