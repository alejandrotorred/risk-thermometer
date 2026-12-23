// The Methodology page: /method (English) and /es/method (Spanish).
// How a reading is made, step by step, with live counts from the database, what we
// measured about the AI (and what we have NOT measured yet), and the limits.
// All text lives in `method` in lib/i18n.tsx. The test numbers come from
// eval/results/batch_test.json (decision 004).
import type { Metadata } from "next";
import Link from "next/link";
import HeatScale from "@/components/HeatScale";
import PageSection from "@/components/PageSection";
import ProgressNote from "@/components/ProgressNote";
import { getAuditStats, getPipelineStats, getTopicGrid, getTopicNames } from "@/lib/data";
import { AUDIT_COPY, type AuditKind, type Verdict } from "@/lib/audit-copy";
import { NUMBER_LOCALE, dict, localePath, topicName } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import { marketCopy } from "@/lib/market-risk-copy";

export async function generateMetadata(): Promise<Metadata> {
  return { title: dict(await getLang()).meta.method };
}

// One colour per kind of step: the same three labels as in the project docs.
const TAG_STYLE = {
  // Ink shades only: colour on this site means heat (redesign brief 2026-11-28).
  ext: "border-rule text-ink-2",
  code: "border-rule text-ink-2",
  ai: "border-ink text-ink",
} as const;

// From cold to hot: the more a paragraph changed, the hotter its colour.
const STATUS_ORDER = ["unchanged", "minor", "changed", "new"] as const;
const AUDIT_KINDS: AuditKind[] = ["label", "summary", "reading"];
const VERDICTS: Verdict[] = ["ok", "doubtful", "wrong"];
// Ink tones, not heat colours: a verdict is not a risk level. "Not supported" stands out darkest.
const VERDICT_COLOR: Record<Verdict, string> = {
  ok: "bg-ink-soft/40",
  doubtful: "bg-ink-soft",
  wrong: "bg-ink",
};

const STATUS_COLOR = {
  unchanged: "bg-line",
  minor: "bg-heat-2",
  changed: "bg-heat-4",
  new: "bg-heat-5",
} as const;

export default async function MethodologyPage() {
  const lang = await getLang();
  const t = dict(lang).method;
  const a = AUDIT_COPY[lang];
  const [stats, names, audit, grid] = await Promise.all([
    getPipelineStats(),
    getTopicNames(),
    getAuditStats(),
    getTopicGrid(), // the AI reading progress (ProgressNote)
  ]);

  const fmt = (n: number) => n.toLocaleString(NUMBER_LOCALE[lang]);
  const sorted = STATUS_ORDER.reduce((sum, s) => sum + stats.byStatus[s], 0);
  const pct = (n: number) => (sorted ? Math.round((n / sorted) * 100) : 0);
  const toAi = pct(stats.byStatus.changed + stats.byStatus.new);
  const topics = Object.entries(names)
    .filter(([slug]) => slug !== "other") // internal only (decision 002)
    .map(([slug, english]) => topicName(lang, slug, english))
    .toSorted((a, b) => a.localeCompare(b, lang));

  return (
    <main className="mx-auto flex w-full max-w-[1200px] flex-col gap-16 px-4 pt-16 pb-24 sm:px-6 md:pt-20">
      <header className="flex flex-col gap-6">
        <h1 className="font-condensed max-w-[14ch] text-balance text-[clamp(44px,7vw,84px)] leading-[1.02]">
          {t.h1}
        </h1>
        <p className="font-display max-w-[40ch] text-[clamp(20px,2.6vw,28px)] leading-[1.2] font-medium tracking-tight">
          {t.lead}
        </p>
      </header>

      <PageSection id="minute" title={t.minuteTitle}>
        <div className="flex max-w-[62ch] flex-col gap-4 text-ink-soft">
          {t.minute.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>
      </PageSection>

      <PageSection id="steps" title={t.stepsTitle}>
        <ol className="flex flex-col gap-4">
          {t.steps.map((step, i) => (
            <li
              key={step.title}
              className="flex gap-4 border-t border-rule pt-5"
            >
              <span
                aria-hidden
                className="w-7 shrink-0 font-display text-[28px] leading-none font-medium text-line"
              >
                {i + 1}
              </span>
              <div className="flex min-w-0 flex-col gap-2">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <b className="font-semibold text-ink">{step.title}</b>
                  <span
                    className={`rounded-full border px-2 py-0.5 text-xs font-medium ${TAG_STYLE[step.tag]}`}
                  >
                    {t.tags[step.tag]}
                  </span>
                </div>
                <p className="text-ink-soft">{step.text}</p>
                {/* Detail on demand (design principle 2b): closed by default. */}
                <details className="group text-sm text-ink-soft">
                  <summary className="cursor-pointer text-ink underline-offset-4 hover:underline">
                    {t.expert}
                  </summary>
                  <p className="mt-2 border-l-2 border-line pl-3">
                    {step.expert}
                  </p>
                </details>
              </div>
            </li>
          ))}
        </ol>
      </PageSection>

      {/* The heat scale and how far the AI has read (they were on the homepage until 2026-11-28). */}
      <PageSection id="heat" title={dict(lang).heat.scale}>
        <div className="flex flex-col gap-6">
          <HeatScale lang={lang} />
          <ProgressNote labelled={grid.labelled} total={grid.total} />
        </div>
      </PageSection>

      <PageSection id="numbers" title={t.numbersTitle}>
        <div className="flex max-w-[720px] flex-col gap-5">
          <p className="text-ink-soft">
            {t.numbersLead(stats.companies, fmt(stats.paragraphs))}
          </p>
          {/* One bar = all of this year's paragraphs, cut by what the comparison decided. */}
          <div
            className="flex h-4 w-full overflow-hidden rounded-full"
            role="img"
            aria-label={t.numbersTitle}
          >
            {STATUS_ORDER.map((s) => (
              <span
                key={s}
                className={STATUS_COLOR[s]}
                style={{ width: `${pct(stats.byStatus[s])}%` }}
              />
            ))}
          </div>
          <ul className="grid gap-3 sm:grid-cols-2">
            {STATUS_ORDER.map((s) => {
              const [label, help] = t.status[s];
              return (
                <li key={s} className="flex gap-3">
                  <span
                    aria-hidden
                    className={`mt-1.5 size-3 shrink-0 rounded-full ${STATUS_COLOR[s]}`}
                  />
                  <p className="text-ink-soft">
                    <b className="font-semibold text-ink">{label}</b>{" "}
                    <span className="tabular-nums">
                      {fmt(stats.byStatus[s])} ({pct(stats.byStatus[s])}%)
                    </span>
                    <br />
                    <span className="text-sm">{help}</span>
                  </p>
                </li>
              );
            })}
          </ul>
          <p className="text-ink-soft">{t.toAi(`${toAi}%`)}</p>
          <p className="border-l-2 border-line pl-3 text-sm text-ink-soft">
            {t.labelled(fmt(stats.labelled), fmt(stats.paragraphs))}
          </p>
        </div>
      </PageSection>

      <PageSection id="topics" title={t.topicsTitle}>
        <div className="flex max-w-[720px] flex-col gap-5">
          <p className="text-ink-soft">{t.topicsText}</p>
          <ul className="flex flex-wrap gap-2">
            {topics.map((name) => (
              <li
                key={name}
                className="rounded-full border border-line bg-panel px-3 py-1 text-sm text-ink"
              >
                {name}
              </li>
            ))}
          </ul>
          <p className="text-sm text-ink-soft">{t.otherNote}</p>
        </div>
      </PageSection>

      <PageSection id="accuracy" title={t.accuracyTitle}>
        <div className="flex flex-col gap-5">
          <p className="max-w-[62ch] text-ink-soft">{t.accuracyLead}</p>
          <ul className="grid gap-4 lg:grid-cols-3">
            {t.cards.map((c) => (
              <li
                key={c.label}
                className="flex flex-col gap-2 rounded-lg border border-line bg-panel p-5"
              >
                <span className="font-display text-[44px] leading-none font-medium tracking-tight text-ink tabular-nums">
                  {c.value}
                </span>
                <b className="font-semibold text-ink">{c.label}</b>
                <span className="text-[15px] text-ink-soft">{c.text}</span>
              </li>
            ))}
          </ul>
          <p className="text-sm text-ink-soft">{t.cardsNote}</p>
          {/* Cross-model check: eval/results/gold_score_claude.json (eval/gold_score.py). */}
          <h3 className="mt-4 font-display text-xl font-medium text-ink">
            {t.secondTitle}
          </h3>
          <p className="max-w-[62ch] text-ink-soft">{t.secondLead}</p>
          <ul className="grid gap-4 lg:grid-cols-3">
            {t.secondCards.map((c) => (
              <li
                key={c.label}
                className="flex flex-col gap-2 rounded-lg border border-line bg-panel p-5"
              >
                <span className="font-display text-[44px] leading-none font-medium tracking-tight text-ink tabular-nums">
                  {c.value}
                </span>
                <b className="font-semibold text-ink">{c.label}</b>
                <span className="text-[15px] text-ink-soft">{c.text}</span>
              </li>
            ))}
          </ul>
          <p className="max-w-[62ch] text-sm text-ink-soft">{t.secondNote}</p>
          {/* The honest gap, framed like the "What it is not" box on About. */}
          <div className="max-w-[62ch] rounded-lg border-2 border-dashed border-ink-soft p-5">
            <b className="font-semibold text-ink">{t.notYetTitle}.</b>{" "}
            <span className="text-ink-soft">{t.notYet}</span>
          </div>
        </div>
      </PageSection>

      <PageSection id="ai-checks" title={a.title}>
        <div className="flex max-w-[720px] flex-col gap-5">
          <p className="text-ink-soft">{a.lead}</p>
          {audit.last ? (
            <ul className="flex flex-col gap-4">
              {AUDIT_KINDS.map((k) => {
                const c = audit.counts[k];
                const total = c.ok + c.doubtful + c.wrong;
                if (!total) return null;
                const [label, help] = a.kinds[k];
                return (
                  <li
                    key={k}
                    className="flex flex-col gap-2 rounded-lg border border-line bg-panel p-4"
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                      <b className="font-semibold text-ink">{label}</b>
                      <span className="text-sm text-ink-soft tabular-nums">
                        {a.checked(fmt(total))}
                      </span>
                    </div>
                    <p className="text-sm text-ink-soft">{help}</p>
                    <div
                      className="flex h-2.5 w-full overflow-hidden rounded-full bg-line"
                      role="img"
                      aria-label={VERDICTS.map(
                        (v) => `${a.verdicts[v]}: ${c[v]}`,
                      ).join(", ")}
                    >
                      {VERDICTS.map((v) => (
                        <span
                          key={v}
                          className={VERDICT_COLOR[v]}
                          style={{ width: `${(c[v] / total) * 100}%` }}
                        />
                      ))}
                    </div>
                    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink-soft">
                      {VERDICTS.map((v) => (
                        <li key={v} className="flex items-center gap-1.5">
                          <span
                            aria-hidden
                            className={`size-2.5 rounded-full ${VERDICT_COLOR[v]}`}
                          />
                          {a.verdicts[v]}{" "}
                          <span className="tabular-nums text-ink">
                            {fmt(c[v])}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="text-sm text-ink-soft">{a.none}</p>
          )}
          {audit.last && audit.model && (
            <p className="border-l-2 border-line pl-3 text-sm text-ink-soft">
              {a.note(
                audit.model,
                new Date(`${audit.last}T00:00:00Z`).toLocaleDateString(
                  NUMBER_LOCALE[lang],
                  {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                    timeZone: "UTC",
                  },
                ),
              )}
            </p>
          )}
        </div>
      </PageSection>

      <PageSection id="limits" title={t.limitsTitle}>
        <ul className="flex max-w-[62ch] flex-col gap-4">
          {t.limits.map(([title, text]) => (
            <li key={title} className="flex gap-3">
              <span
                aria-hidden
                className="mt-0.5 font-display text-lg leading-none font-medium text-heat-4"
              >
                !
              </span>
              <p className="text-ink-soft">
                <b className="font-semibold text-ink">{title}</b> {text}
              </p>
            </li>
          ))}
        </ul>
      </PageSection>

      <PageSection id="events" title={t.eventsTitle}>
        <p className="max-w-[62ch] text-ink-soft">{t.eventsText}</p>
      </PageSection>

      <PageSection id="tools" title={t.toolsTitle}>
        <div className="flex flex-col gap-4">
          <dl className="grid max-w-[720px] gap-x-8 gap-y-2 sm:grid-cols-2">
            {t.tools.map(([name, role]) => (
              <div
                key={name}
                className="flex justify-between gap-4 border-b border-line py-2"
              >
                <dt className="font-medium text-ink">{name}</dt>
                <dd className="text-right text-ink-soft">{role}</dd>
              </div>
            ))}
          </dl>
          <p className="text-sm text-ink-soft">{t.toolsNote}</p>
        </div>
      </PageSection>

      <PageSection id="bank-var" title={marketCopy(lang).methodTitle}>
        <div className="flex max-w-[62ch] flex-col gap-3 text-ink-soft">
          <p>{marketCopy(lang).methodText}</p>
          <Link
            href={localePath(lang, "/bank-market-risk")}
            className="text-ink underline underline-offset-4"
          >
            {marketCopy(lang).methodLink}
          </Link>
        </div>
      </PageSection>

      <PageSection id="check" title={t.checkTitle}>
        <div className="flex max-w-[62ch] flex-col gap-3 text-ink-soft">
          <p>{t.checkText}</p>
          <Link
            href={localePath(lang, "/contact")}
            className="text-ink underline underline-offset-4"
          >
            {t.checkLink}
          </Link>
        </div>
      </PageSection>
    </main>
  );
}
