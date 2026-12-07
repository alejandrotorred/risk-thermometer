// [CODE] "Risk of the day" card on the homepage (pick: lib/daily.ts, text: lib/daily-copy.ts).
// A headline from live numbers, the reviewed plain-language explanation, two bars, one link.
import Link from "next/link";
import CompanyLogo from "@/components/CompanyLogo";
import RiskArt from "@/components/RiskArt";
import { yoyCoversSite, type RiskOfDay as Card, type MentionYoY } from "@/lib/daily";
import { DAILY_COPY } from "@/lib/daily-copy";
import { EMERGING_THEMES } from "@/lib/emerging-themes";
import { heatOf } from "@/lib/heat";
import { localePath, NUMBER_LOCALE, type Locale } from "@/lib/i18n";
import { explainerFor } from "@/lib/topic-explainers";
import { ArrowRight, ArrowUpRight } from "lucide-react";

type Props = { card: Card; today: string; lang: Locale; topicName: (slug: string) => string };

/** The homepage line: "{risk}: {n} of {total} companies mention it, up from {prev} last year."
 *  Topics need `yoy` (lib/daily.ts mentionsYoY); themes carry their own company counts. */
export function riskOfDayLine(card: Props["card"], lang: Locale, topicName: (slug: string) => string, yoy?: MentionYoY): string {
  const t = DAILY_COPY[lang];
  if (card.kind === "topic") {
    return yoyCoversSite(yoy, card.total)
      ? t.line(topicName(card.slug), yoy.n, yoy.total, yoy.prev)
      : t.topic.headline(topicName(card.slug), card.added, card.total);
  }
  if (card.kind === "theme") {
    const c = EMERGING_THEMES.find((x) => x.key === card.key)!.copy[lang];
    return t.line(c.name, card.cosAfter, card.companies, card.cosBefore);
  }
  const day = new Date(`${card.day}T12:00:00Z`).toLocaleDateString(NUMBER_LOCALE[lang], { day: "numeric", month: "long", year: "numeric" });
  return t.cyber.headline(card.events.length, day);
}

export default function RiskOfDay({ card, today, lang, topicName }: Props) {
  const t = DAILY_COPY[lang];
  const fmt = (n: number) => n.toLocaleString(NUMBER_LOCALE[lang]);
  const date = (d: string) =>
    new Date(`${d}T12:00:00Z`).toLocaleDateString(NUMBER_LOCALE[lang], { day: "numeric", month: "long", year: "numeric" });

  let headline: string, what: string | undefined, why: string | undefined, href: string, more: string;
  let bars: { label: string; value: number; of: number; step: number }[] = [];
  let art: string | null = null;

  if (card.kind === "topic") {
    const name = topicName(card.slug);
    const ex = explainerFor(lang, card.slug);
    headline = t.topic.headline(name, card.added, card.total);
    [what, why] = [ex?.what, ex?.why];
    href = localePath(lang, `/risks#${card.slug}`);
    more = t.topic.more;
    art = card.slug;
    bars = [
      { label: t.topic.barMention, value: card.mentions, of: card.total, step: 2 },
      { label: t.topic.barAdded, value: card.added, of: card.total, step: heatOf((card.added / card.total) * 100).step },
    ];
  } else if (card.kind === "theme") {
    const c = EMERGING_THEMES.find((x) => x.key === card.key)!.copy[lang];
    headline = card.cosBefore !== card.cosAfter
      ? t.theme.cos(c.name, card.cosBefore, card.cosAfter)
      : t.theme.same(c.name, fmt(card.before), fmt(card.after));
    [what, why] = [c.plain, c.why];
    href = localePath(lang, "/emerging");
    more = t.theme.more;
    const up = card.after > card.before;
    bars = [
      { label: t.theme.barBefore, value: card.cosBefore, of: card.companies, step: 2 },
      { label: t.theme.barAfter, value: card.cosAfter, of: card.companies, step: up ? 5 : 1 },
    ];
  } else {
    const ex = explainerFor(lang, "cybersecurity");
    headline = t.cyber.headline(card.events.length, date(card.day));
    [what, why] = [t.cyber.text, ex?.why];
    href = "#events";
    more = t.cyber.more;
    art = "cybersecurity";
  }

  return (
    <section aria-labelledby="risk-of-day" className="mb-12 border-t border-ink pt-6">
      <p className="text-sm font-semibold text-ink-soft">
        {t.label} · <time dateTime={today}>{date(today)}</time>
      </p>
      <div className="mt-3 grid gap-6 md:grid-cols-[minmax(0,1fr)_160px] md:items-start">
        <div className="min-w-0">
          <h3 id="risk-of-day" className="text-[clamp(22px,3vw,30px)] leading-tight font-semibold tracking-tight">
            {headline}
          </h3>
          {what && <p className="mt-3 max-w-[62ch]">{what}</p>}
          {why && <p className="mt-2 max-w-[62ch] text-ink-soft">{why}</p>}
        </div>
        {art && <RiskArt slug={art} className="hidden w-40 md:block" />}
      </div>

      {bars.length > 0 && (
        <dl className="mt-5 flex max-w-xl flex-col gap-3">
          {bars.map((b) => (
            <div key={b.label}>
              <dt className="flex justify-between gap-4 text-sm">
                <span>{b.label}</span>
                <span className="shrink-0 font-semibold whitespace-nowrap tabular-nums">{fmt(b.value)} / {fmt(b.of)}</span>
              </dt>
              <dd className="mt-1 h-2.5 overflow-hidden rounded-full bg-line" aria-hidden="true">
                <span
                  className="block h-full rounded-full"
                  style={{ width: `${b.of ? (b.value / b.of) * 100 : 0}%`, background: `var(--heat-${b.step})` }}
                />
              </dd>
            </div>
          ))}
        </dl>
      )}
      {card.kind === "theme" && (
        <p className="mt-3 text-sm text-ink-soft">
          {t.theme.mentions(card.before, card.after, fmt)} · {t.theme.of(card.companies)}
        </p>
      )}

      {card.kind === "cyber" && (
        <ul className="mt-5 divide-y divide-line border-y border-line">
          {card.events.slice(0, 5).map((e) => (
            <li key={e.url} className="flex items-center justify-between gap-4 py-2.5">
              <span className="flex min-w-0 items-center gap-2.5">
                {e.ticker && <CompanyLogo ticker={e.ticker} className="size-5 shrink-0" />}
                <span className="truncate font-semibold">{e.company}</span>
              </span>
              <a href={e.url} target="_blank" rel="noopener noreferrer" className="shrink-0 text-sm underline">
                {t.cyber.filing} <ArrowUpRight aria-hidden className="icon-inline" />
              </a>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-5 flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
        <Link href={href} className="inline-flex min-h-10 items-center rounded-full bg-ink px-4 py-2 text-sm font-semibold text-paper">
          {more}&nbsp;<ArrowRight aria-hidden className="icon-inline" />
        </Link>
        <p className="max-w-[48ch] text-xs text-ink-soft">{t.note}</p>
      </div>
    </section>
  );
}
