// The year review page: /year/2026, a scroll tour (docs/design/previews/year-2026-preview.html,
// approved by the owner 2026-12-13; plan in docs/proposals/2026-12-year-in-risk.md).
// 1 risk of the year · 2 guess · 3 AI, the fastest-growing risk · 4 all risks hotter / cooler ·
// 4b how loud each risk was in the world's news (GDELT, lib/world-news.json) ·
// 5 when the 10-Ks came out · 6 warned vs happened (8-Ks) · 7 rarest new sentence · 8 what to watch.
// [AI] topic labels (made earlier in the pipeline), [CODE] all counting (lib/year.ts). Pre-built.
// This file counts on the server; components/year/YearStory.tsx only draws.
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getEmerging, getTopicGrid, getTopicNames, getYearData, risingThemes } from "@/lib/data";
import { EMERGING_THEMES } from "@/lib/emerging-themes";
import { localePath, NUMBER_LOCALE, topicName } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import { TIMELINE_COPY } from "@/lib/timeline-copy";
import { explainerFor } from "@/lib/topic-explainers";
import { yearCopy } from "@/lib/year-copy";
import WORLD from "@/lib/world-news.json";
import {
  aiSpotlight, newsYear, pctChange, rarest, risersAndFallers, tenkCalendar, topicShifts, warnedHappened, warnedPairs,
} from "@/lib/year";
import YearStory, { type StoryData } from "@/components/year/YearStory";

const YEAR = 2026;
const AI = "artificial-intelligence";
/** Well-known risks offered next to the right answer in the guessing game. */
const DECOYS = ["tariffs-trade", "geopolitics", "cybersecurity", "supply-chain"];

export async function generateMetadata(): Promise<Metadata> {
  return { title: yearCopy(await getLang()).meta(YEAR) };
}

export default async function YearPage() {
  const [lang, data, grid, names, emerging] = await Promise.all([
    getLang(), getYearData(YEAR), getTopicGrid(), getTopicNames(), getEmerging(),
  ]);
  const t = yearCopy(lang);
  const loc = NUMBER_LOCALE[lang];
  const fmt = (n: number) => n.toLocaleString(loc);
  const name = (slug: string) => topicName(lang, slug, names[slug] ?? slug);
  const day = (d: string, opts: Intl.DateTimeFormatOptions) => new Date(`${d}T12:00:00Z`).toLocaleDateString(loc, { ...opts, timeZone: "UTC" });
  const shortMonth = (m: string) => day(`${m}-15`, { month: "short" });
  const itemName = TIMELINE_COPY[lang].items as Record<string, string>;
  const coName = (ticker: string) => data.companies.find((c) => c.ticker === ticker)?.name ?? ticker;

  // 1. Risk of the year: the topic the most companies added new text about (the homepage's #1).
  const total = grid.companies.length;
  const [top] = grid.topics
    .map((x) => ({ slug: x.slug, n: grid.added[x.slug]?.length ?? 0 }))
    .toSorted((a, b) => b.n - a.n || a.slug.localeCompare(b.slug));

  // 2-4. All risks at comparable companies; the fastest grower (enough text to compare) is the answer.
  const shifts = topicShifts(data.stats, data.topics);
  const race = shifts.topics.map((x) => ({
    slug: x.slug, name: name(x.slug), desc: explainerFor(lang, x.slug)?.what ?? "",
    before: x.before, after: x.after, more: x.more, fewer: x.fewer, pct: pctChange(x),
  }));
  const fastest = race.filter((r) => r.before >= 50).toSorted((a, b) => b.pct - a.pct)[0];
  if (!fastest || !top) notFound(); // no data yet (e.g. an empty build)
  const options = [fastest.slug, ...DECOYS.filter((s) => s !== fastest.slug).slice(0, 3)]
    .toSorted((a, b) => a.localeCompare(b)).map((slug) => ({ slug, name: name(slug) }));
  const ai = aiSpotlight(data.stats, data.topics, data.companies);
  const short = (n: string) => n.replace(/,? (Inc\.|Corporation|Corp\.|Company|Co\.|Incorporated|plc|N\.V\.|Ltd\.?)$/i, "").replace(/^The /, "");

  // 4b. World news per risk, loudest change first (snapshot from pipeline/world_export.py).
  const monthLong = (m: string) => day(`${m}-15`, { month: "short", year: "numeric" });
  const news = Object.entries(WORLD.topics as Record<string, { monthly: (number | null)[] }>).flatMap(([slug, x]) => {
    const y = newsYear(x.monthly, WORLD.months, YEAR);
    return y ? [{ slug, name: name(slug), monthly: x.monthly, pct: y.pct, peak: monthLong(WORLD.months[y.peak]), peakAt: y.peak }] : [];
  }).toSorted((a, b) => b.pct - a.pct);
  const newsMeta = {
    from: day(`${WORLD.months[0]}-15`, { month: "long", year: "numeric" }),
    to: day(`${WORLD.months.at(-1)}-15`, { month: "long", year: "numeric" }),
    start: WORLD.months.indexOf(`${YEAR}-01`),
    fetched: day(WORLD.fetched, { day: "numeric", month: "long", year: "numeric" }),
    worldHref: localePath(lang, `/year/${YEAR}/world`),
  };

  // 5. When the 10-Ks came out.
  const cal = tenkCalendar(data.filed, YEAR);
  const calendar = cal.map((m, i) => ({
    label: i === 0 ? `${shortMonth(m.month)} ’${String(YEAR - 1).slice(2)}` : shortMonth(m.month), tickers: m.tickers,
  }));
  const peak = cal.reduce((b, m) => (m.tickers.length > b.tickers.length ? m : b), cal[0]);

  // 6. Warned vs happened.
  const wh = warnedHappened(data.filed, YEAR, data.companies);
  const what = (items: string[]) => items.filter((i) => itemName[i]).map((i) => `${itemName[i]} (${i})`).join(", ");
  const pairs = warnedPairs(wh.serious, data.filed, data.stats, data.topics).slice(0, 3).map((p) => {
    const topic = name(p.topic);
    const nm = short(coName(p.event.ticker));
    return {
      warnedDate: day(p.tenkFiled, { day: "numeric", month: "short", year: "numeric" }),
      title: t.warnedT(nm, topic.charAt(0).toLowerCase() + topic.slice(1), p.paragraphs),
      text: t.warnedText(p.paragraphs, p.total),
      happenedDate: day(p.event.filed_at, { day: "numeric", month: "short", year: "numeric" }),
      happenedTitle: t.happenedT(nm, itemName[p.item] ?? p.item),
      url: p.event.url,
    };
  });

  // 7. Rarest new sentence, from a rising topic when possible.
  const rare = rarest(data.rare, risersAndFallers(shifts.topics).up.map((x) => x.slug));

  // 8. What to watch next year: emerging themes that grew, early movers first.
  const watch = risingThemes(emerging.themes).slice(0, 3).flatMap((th) => {
    const theme = EMERGING_THEMES.find((e) => e.key === th.key);
    return theme ? [{ key: th.key, name: theme.copy[lang].name, plain: theme.copy[lang].plain, why: theme.copy[lang].why ?? null, cos: th.newCos.length }] : [];
  });

  const comparedParagraphs = data.stats.reduce((s, r) => s + r.body, 0);
  const d: StoryData = {
    year: YEAR,
    hero: { paragraphs: comparedParagraphs, companies: total, topName: name(top.slug), topWhat: explainerFor(lang, top.slug)?.what ?? "", added: top.n },
    guess: { options, answer: fastest.slug },
    ai: {
      fastest: fastest.slug === AI, before: ai.before, after: ai.after, more: ai.more, fewer: ai.fewer, comparable: ai.comparable,
      mentionNow: ai.mentionNow, total: ai.total,
      tech: ai.tech.map((c) => ({ name: short(c.name), before: c.before, after: c.after })),
      rest: ai.rest.map((c) => ({ name: short(c.name), before: c.before, after: c.after })),
    },
    race,
    raceCompanies: shifts.companies,
    news, newsMeta,
    calendar,
    peakMonth: day(`${peak.month}-15`, { month: "long" }),
    warned: {
      months: wh.months.map((m) => ({
        label: shortMonth(m.month), tenk: m.tenk, eightK: m.eightK,
        serious: m.serious.map((e) => ({ ticker: e.ticker, date: day(e.filed_at, { day: "numeric", month: "short" }), what: what(e.items), url: e.url })),
      })),
      total8k: wh.total8k, serious: wh.serious.length, routine: wh.routine, pairs,
    },
    rare: rare && { text: rare.text, from: `${t.rareFrom(rare.ticker)} (${short(coName(rare.ticker))})`, href: localePath(lang, `/company/${rare.ticker}`), link: t.rareLink },
    watch,
    foot: {
      scope: t.scope, notAdvice: t.notAdvice, counter: t.counter(fmt(comparedParagraphs), data.stats.length, fmt(wh.total8k)),
      methodHref: localePath(lang, "/method"), methodLink: t.methodLink,
    },
  };
  return <main><YearStory d={d} lang={lang} /></main>;
}
