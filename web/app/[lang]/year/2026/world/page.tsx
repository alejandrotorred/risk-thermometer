// Extra chapter of the year review: /year/2026/world, "what companies wrote vs what the world
// talked about" (preview approved by the owner: docs/design/previews/year-2026-world-preview.html,
// sources chart = option C, 2026-12-13). 1 scatter (2025 news vs newest 10-Ks) · 2 do the sources
// agree? (tariff bars, tally, official indices) · 3 prediction for the 2027 10-Ks · method.
// [AI] topic labels (made earlier in the pipeline), [CODE] all counting (lib/world.ts, lib/year.ts).
// [EXTERNAL] news snapshot in lib/world-news.json (pipeline/world_export.py). Pre-built.
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTopicNames, getYearData } from "@/lib/data";
import { localePath, NUMBER_LOCALE, topicName } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import { worldCopy } from "@/lib/world-copy";
import WORLD from "@/lib/world-news.json";
import { agreement, seriesChange, sharesChange } from "@/lib/world";
import { pctChange, topicShifts } from "@/lib/year";
import WorldStory, { type WorldData } from "@/components/year/WorldStory";

const YEAR = 2026;
/** The risk whose sources are drawn as bars (all four sources and the Fed index agree on it). */
const FOCUS = "tariffs-trade";

type NewsTopic = { query: string; monthly: (number | null)[]; sources: Record<string, Record<string, number>> };
type Official = { risk: string | null; url: string; months: string[]; values: number[] };

export async function generateMetadata(): Promise<Metadata> {
  return { title: worldCopy(await getLang()).meta(YEAR) };
}

export default async function WorldPage() {
  const [lang, data, names] = await Promise.all([getLang(), getYearData(YEAR), getTopicNames()]);
  const t = worldCopy(lang);
  const loc = NUMBER_LOCALE[lang];
  const name = (slug: string) => topicName(lang, slug, names[slug] ?? slug);
  const day = (d: string, opts: Intl.DateTimeFormatOptions) => new Date(`${d}T12:00:00Z`).toLocaleDateString(loc, { ...opts, timeZone: "UTC" });
  const monthYear = (m: string) => day(`${m}-15`, { month: "short", year: "numeric" });

  const shifts = topicShifts(data.stats, data.topics);
  const company = new Map(shifts.topics.map((x) => [x.slug, x]));
  const topics = WORLD.topics as Record<string, NewsTopic>;
  const rows = Object.entries(topics).flatMap(([slug, n]) => {
    const co = company.get(slug);
    const news25 = seriesChange(n.monthly, WORLD.months, YEAR - 1);
    const news26 = seriesChange(n.monthly, WORLD.months, YEAR);
    if (!co || !co.before || news25 == null || news26 == null) return [];
    const sources: Record<string, number | null> = { [t.gdelt]: news25 };
    const latest: (number | null)[] = [news26]; // the same sources, latest year: the prediction uses only risks they agree on
    for (const [src, byYear] of Object.entries(n.sources)) {
      sources[src] = sharesChange(byYear, YEAR - 1);
      latest.push(sharesChange(byYear, YEAR));
    }
    return [{
      slug, name: name(slug), query: n.query, news25, news26,
      tenk: pctChange(co), before: co.before, after: co.after,
      sources, agree: agreement(Object.values(sources)), agreeNow: agreement(latest),
    }];
  });
  const focus = rows.find((r) => r.slug === FOCUS);
  if (rows.length < 3 || !focus) notFound(); // no data yet (e.g. an empty build)

  const officials = Object.entries(WORLD.official as Record<string, Official>).map(([key, o]) => ({
    key, name: t.official[key] ?? key,
    values: o.values,
    prev: seriesChange(o.values, o.months, YEAR - 1),
    now: seriesChange(o.values, o.months, YEAR),
    from: monthYear(o.months[0]), to: monthYear(o.months.at(-1) ?? o.months[0]),
  }));
  const fed = officials.find((o) => o.key === "Trade Policy Uncertainty");
  const bars = [
    ...Object.entries(focus.sources).flatMap(([src, v]) => (v == null ? [] : [{ label: src, pct: v, fed: false }])),
    ...(fed?.prev != null ? [{ label: t.fedBar, pct: fed.prev, fed: true }] : []),
  ];

  const d: WorldData = {
    year: YEAR,
    rows,
    focusName: focus.name,
    focusAgree: focus.agree,
    bars,
    officials,
    fetched: day(WORLD.fetched, { day: "numeric", month: "long", year: "numeric" }),
    backHref: localePath(lang, `/year/${YEAR}`),
  };
  return <main><WorldStory d={d} lang={lang} /></main>;
}
