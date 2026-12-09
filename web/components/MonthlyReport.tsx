// [CODE] One monthly report (decision 011): the summary (AI or code, every sentence cites a
// fact), the facts themselves, and tables drawn from the same numbers. Server Component.
import Link from "next/link";
import { formatDay } from "@/lib/alert-names";
import { getCompanies, getEventTypeNames, getTopicNames } from "@/lib/data";
import { dict, localePath, sectorName, topicName, type Locale } from "@/lib/i18n";
import { citedFacts, monthName, type Report, type ReportListItem } from "@/lib/reports";
import { reportsCopy } from "@/lib/reports-copy";
import { ArrowUpRight, TrendingDown, TrendingUp } from "lucide-react";

export default async function MonthlyReport({ report, months, lang }: { report: Report; months: ReportListItem[]; lang: Locale }) {
  const [companies, topics, eventNames] = await Promise.all([getCompanies(), getTopicNames(), getEventTypeNames()]);
  const t = reportsCopy(lang);
  const d = dict(lang);
  const f = report.facts;
  const summary = report.summary[lang];
  const order = citedFacts(summary, f.items); // F-ids in the order the summary uses them
  const listed = new Set(companies.map((c) => c.ticker));
  const tn = (slug: string) => topicName(lang, slug, topics[slug] ?? slug);
  const en = (item: string) => (lang === "en" ? (eventNames[item] ?? item) : (d.events.itemNames[item] ?? eventNames[item] ?? item));
  const routine = new Set(f.eightk.routine_items ?? []);
  const moves = f.eightk.moves ?? [];
  const typeGroups = [
    { title: t.seriousTitle, rows: f.eightk.types.filter(([item]) => !routine.has(item)), muted: false },
    { title: t.routineTitle, rows: f.eightk.types.filter(([item]) => routine.has(item)), muted: true },
  ].filter((g) => g.rows.length > 0);
  const maxTopic = Math.max(1, ...f.topics.map((x) => x.added));
  const changes = [
    ...f.rewrites.map((r) => ({ ...r, text: t.rewrote(tn(r.topic), r.new + r.changed, r.paragraphs) })),
    ...f.new_topics.map((r) => ({ ...r, text: t.added(tn(r.topic)) })),
  ];

  return (
    <article className="flex flex-col gap-14">
      <header className="flex flex-col gap-5">
        <p className="flex flex-wrap items-center gap-3 text-sm">
          <span className="font-semibold text-ink-soft">{monthName(lang, report.month)}</span>
          <span
            className={`rounded-full border px-2.5 py-0.5 text-xs ${report.status === "draft" ? "border-heat-3 text-heat-3" : "border-line text-ink-soft"}`}
          >
            {report.status === "draft" ? t.draft : t.final}
          </span>
        </p>
        <h2 className="font-display max-w-[24ch] text-[clamp(28px,4.5vw,48px)] leading-[1.05] font-medium tracking-tight">
          {summary.headline}
        </h2>
        <ul className="flex max-w-[66ch] flex-col gap-3 text-lg">
          {summary.sentences.map((s, i) => (
            <li key={i} className="border-l-2 border-heat-3 pl-4">
              {s.text}{" "}
              {s.facts.filter((id) => order.includes(id)).map((id) => (
                <a
                  key={id}
                  href={`#${id}`}
                  className="ml-0.5 inline-flex min-h-6 items-center rounded border border-line px-1.5 align-middle font-mono text-xs text-ink-soft hover:border-ink-soft hover:text-ink"
                >
                  {id}
                </a>
              ))}
            </li>
          ))}
        </ul>
        <p className="max-w-[66ch] text-sm text-ink-soft">
          {report.writer === "ai" && report.model ? t.byAi(report.model) : t.byCode}{" "}
          <time dateTime={report.generated_at}>{t.updated(formatDay(lang, report.generated_at))}</time>.
        </p>
      </header>

      <section aria-labelledby="filings" className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h3 id="filings" className="text-2xl font-semibold">{t.filingsTitle}</h3>
          <p className="text-ink-soft">{t.filingsText}</p>
        </div>
        {f.filings.length === 0 ? (
          <p className="text-ink-soft">{t.noFilings}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[420px] text-left text-sm tabular-nums">
              <thead className="text-ink-soft">
                <tr className="border-b border-line">
                  <th className="py-2 pr-4 font-normal">{t.colCompany}</th>
                  <th className="py-2 pr-4 font-normal">{t.colFiled}</th>
                  <th className="py-2 font-normal" title={t.movedHelp}>{t.colMoved}</th>
                </tr>
              </thead>
              <tbody>
                {f.filings.map((x) => (
                  <tr key={x.ticker + x.filed} className="border-b border-line">
                    <td className="py-3 pr-4">
                      {listed.has(x.ticker) ? (
                        <Link href={localePath(lang, `/company/${x.ticker}`)} className="font-semibold hover:underline">{x.company}</Link>
                      ) : (
                        <span className="font-semibold">{x.company}</span>
                      )}
                      <span className="ml-2 text-xs text-ink-soft">{sectorName(lang, x.sector ?? "")}</span>
                    </td>
                    <td className="py-3 pr-4 whitespace-nowrap">
                      <a href={x.url} target="_blank" rel="noopener noreferrer" className="hover:underline">{formatDay(lang, x.filed)} <ArrowUpRight aria-hidden className="icon-inline" /></a>
                    </td>
                    <td className="py-3">
                      <span className="flex items-center gap-3">
                        <span className="h-2 w-24 shrink-0 overflow-hidden rounded-full bg-line" aria-hidden>
                          <span className="block h-full bg-heat-4" style={{ width: `${Math.round(100 * x.share_moved)}%` }} />
                        </span>
                        {Math.round(100 * x.share_moved)}%
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {changes.length > 0 && (
          <div className="flex flex-col gap-2 pt-2">
            <h4 className="font-semibold">{t.changesTitle}</h4>
            <ul className="flex flex-col gap-1.5 text-ink-soft">
              {changes.map((c, i) => (
                <li key={i}>
                  <b className="font-semibold text-ink">{c.company}</b> {c.text}
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      <section aria-labelledby="events" className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h3 id="events" className="text-2xl font-semibold">{t.eventsTitle}</h3>
          <p className="max-w-[66ch] text-ink-soft">
            {f.eightk.days > 0 ? t.eventsText(f.eightk.days, f.eightk.total) : t.noEvents}
            {f.eightk.days > 0 && f.eightk.serious !== undefined && <> {t.split(f.eightk.serious, f.eightk.routine ?? 0)}</>}
          </p>
        </div>
        {moves.length > 0 && (
          <div className="flex flex-col gap-2">
            <h4 className="font-semibold">{t.movesTitle}</h4>
            <p className="max-w-[66ch] text-sm text-ink-soft">{t.movesText}</p>
            <ul className="flex flex-col">
              {moves.map((m) => {
                const Icon = m.dir === "up" ? TrendingUp : TrendingDown;
                return (
                  <li key={m.item} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 border-t border-line py-2.5">
                    <span className="flex items-baseline gap-2">
                      <Icon aria-hidden className={`icon-inline ${m.dir === "up" ? "text-heat-4" : "text-ink-soft"}`} />
                      <span>
                        <b className="font-semibold">{en(m.item)}</b> <span className="text-ink-soft">{m.dir === "up" ? t.grew : t.fell}</span>
                      </span>
                    </span>
                    <span className="text-sm tabular-nums">
                      {t.perDay(m.now_rate, m.now)} <span className="text-ink-soft">{t.vs} {t.perDay(m.prev_rate, m.prev)}</span>
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
        {typeGroups.map((g) => (
          <div key={g.title} className="flex flex-col gap-1">
            {routine.size > 0 && <h4 className={`font-semibold ${g.muted ? "text-ink-soft" : ""}`}>{g.title}</h4>}
            <ul className={`grid grid-cols-[minmax(0,1fr)] gap-x-10 sm:grid-cols-2 ${g.muted ? "text-ink-soft" : ""}`}>
              {g.rows.map(([item, n]) => (
                <li key={item} className="flex items-baseline justify-between gap-4 border-t border-line py-2.5">
                  <span>{en(item)}</span>
                  <span className="font-mono tabular-nums">{n}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
        {[{ title: t.severeTitle, rows: f.eightk.severe }, { title: t.oursTitle, rows: f.eightk.ours }]
          .filter((g) => g.rows.length > 0)
          .map((g) => (
            <div key={g.title} className="flex flex-col gap-2 pt-2">
              <h4 className="font-semibold">{g.title}</h4>
              <ul className="flex flex-col text-sm">
                {g.rows.map((e) => (
                  <li key={e.url} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 border-t border-line py-2">
                    <span className="min-w-0">
                      <b className="font-semibold">{e.company}</b>
                      <span className="text-ink-soft">{e.items.map(en).join(", ")}</span>
                    </span>
                    <a href={e.url} target="_blank" rel="noopener noreferrer" className="whitespace-nowrap text-ink-soft tabular-nums hover:text-ink">
                      {formatDay(lang, e.filed)}, {t.source} <ArrowUpRight aria-hidden className="icon-inline" />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
      </section>

      {f.topics.length > 0 && (
        <section aria-labelledby="topics" className="flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <h3 id="topics" className="text-2xl font-semibold">{t.topicsTitle}</h3>
            <p className="max-w-[66ch] text-ink-soft">{t.topicsText(f.companies)}</p>
          </div>
          <ul className="flex flex-col gap-2.5">
            {f.topics.map((x) => (
              <li key={x.topic} className="grid grid-cols-[minmax(0,10rem)_1fr_auto] items-center gap-3 sm:grid-cols-[16rem_1fr_auto]">
                <span className="truncate">{tn(x.topic)}</span>
                <span className="h-3 overflow-hidden rounded-full bg-line" aria-hidden>
                  <span className="block h-full bg-heat-3" style={{ width: `${(100 * x.added) / maxTopic}%` }} />
                </span>
                <span className="font-mono tabular-nums">{x.added}</span>
              </li>
            ))}
          </ul>
          {f.read < 0.995 && <p className="text-sm text-ink-soft">{t.read(Math.round(100 * f.read))}</p>}
        </section>
      )}

      <section aria-labelledby="facts" className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h3 id="facts" className="text-2xl font-semibold">{t.factsTitle}</h3>
          <p className="text-ink-soft">{t.factsText}</p>
        </div>
        <ol className="flex flex-col text-sm">
          {f.items.map((x) => (
            <li key={x.id} id={x.id} className="flex scroll-mt-24 gap-4 border-t border-line py-2.5 target:bg-heat-3/10">
              <span className="w-8 shrink-0 font-mono text-ink-soft">{x.id}</span>
              <span>{x[lang]}</span>
            </li>
          ))}
        </ol>
      </section>

      {months.length > 1 && (
        <nav aria-labelledby="archive" className="flex flex-col gap-3">
          <h3 id="archive" className="text-2xl font-semibold">{t.archive}</h3>
          <ul className="flex flex-col">
            {months.map((m) => (
              <li key={m.month} className="border-t border-line">
                <Link
                  href={localePath(lang, `/reports/${m.month}`)}
                  aria-current={m.month === report.month ? "page" : undefined}
                  className="flex min-h-11 flex-wrap items-baseline gap-x-4 py-2 hover:text-ink aria-[current=page]:font-semibold"
                >
                  <span className="w-40 shrink-0 font-mono text-sm text-ink-soft">{monthName(lang, m.month)}</span>
                  <span>{m.headline[lang]}</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}

      <p className="text-sm text-ink-soft">{t.notAdvice}</p>
    </article>
  );
}
