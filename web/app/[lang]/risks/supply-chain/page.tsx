// The Supply chain page: /risks/supply-chain (the folder path IS the web address).
// The first topic with its own deep page (design.md, section 8; MASTER_PLAN "Supply chain lens").
// Step 1: takeaway, what it is, and who, with ALL 30 companies visible at once.
// Step 2: "how the worry changed" (word counts, last year vs this year).
// Step 3: "in their own words" (real quotes per theme, the counted words highlighted).
import type { Metadata } from "next";
import Link from "next/link";
import ProgressNote from "@/components/ProgressNote";
import ShiftChart, { changeOf } from "@/components/ShiftChart";
import SupplyNetwork from "@/components/SupplyNetwork";
import ThemeQuotes from "@/components/ThemeQuotes";
import TopicSnapshot from "@/components/TopicSnapshot";
import { getSupplyLinks, getSupplyQuotes, getSupplyShift, getTopicExamples, getTopicGrid, getTopicSnapshot, type Company } from "@/lib/data";
import { buildNetwork } from "@/lib/supply-map";
import { tileStyle, topicHeat } from "@/lib/heat";
import { explainerFor } from "@/lib/topic-explainers";
import { dict, localePath, sectorName } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import { ArrowLeft } from "lucide-react";

const SLUG = "supply-chain";

export async function generateMetadata(): Promise<Metadata> {
  return { title: dict(await getLang()).meta.supply };
}

export default async function SupplyChainPage() {
  // Promise.all: the questions at the same time. getTopicGrid is the same (cached) data as Home.
  const [grid, shiftEn, quotes, lang, snapshot, examples, supply] = await Promise.all([
    getTopicGrid(),
    getSupplyShift(),
    getSupplyQuotes(),
    getLang(),
    getTopicSnapshot(SLUG),
    getTopicExamples(),
    getSupplyLinks(),
  ]);
  const nameOf = new Map(grid.companies.map((c) => [c.ticker, c.name]));
  const d = dict(lang);
  const t = d.supply;
  // Theme names and descriptions in the page's language (lib/supply-themes.ts has the English ones).
  const shift = {
    ...shiftEn,
    themes: shiftEn.themes.map((x) => ({ ...x, ...t.themes[x.name], english: x.name })),
  };
  const total = grid.companies.length;
  const mentions = grid.mentions[SLUG] ?? [];
  const added = grid.added[SLUG] ?? [];
  const heat = topicHeat(grid.added, SLUG, total);
  const explainer = explainerFor(lang, SLUG);
  const flat = d.shift.flat;

  // For the second takeaway: the words "supply chain" (the 4th theme) vs the biggest rise and fall.
  const words = shift.themes.find((x) => x.english.includes("Supply chain"));
  const byChange = shift.themes.filter((x) => x !== words).toSorted((a, b) => changeOf(b).pct - changeOf(a).pct);
  const up = byChange.filter((x) => changeOf(x).pct >= 5);
  const down = byChange.filter((x) => changeOf(x).pct <= -5);
  const lower = t.lower;

  // Group the companies by sector, sectors with the most new text first.
  const bySector = [...Map.groupBy(grid.companies, (c: Company) => sectorName(lang, c.sector))]
    .map(([sector, list]) => ({
      sector,
      list: list.toSorted((a, b) => rank(b) - rank(a) || a.ticker.localeCompare(b.ticker)),
      nAdded: list.filter((c) => added.includes(c.ticker)).length,
    }))
    .sort((a, b) => b.nAdded - a.nAdded || a.sector.localeCompare(b.sector, lang));

  // 2 = added new text, 1 = mentions it, 0 = does not mention it.
  function rank(c: Company) {
    return added.includes(c.ticker) ? 2 : mentions.includes(c.ticker) ? 1 : 0;
  }

  return (
    <main className="mx-auto flex w-full max-w-[1180px] flex-col gap-12 px-4 pt-10 pb-20 sm:px-6">
      <header className="flex flex-col gap-5">
        <Link href={localePath(lang, "/risks")} className="-my-3 w-fit py-3 text-sm text-ink-soft hover:text-ink">
          <ArrowLeft aria-hidden className="icon-inline" /> {t.back}
        </Link>
        <span
          className="w-fit rounded-full border px-2.5 py-0.5 text-sm font-semibold"
          style={tileStyle(heat.step)}
        >
          {d.bars.badge(d.heat.word[heat.step], added.length, total)}
        </span>
        <h1 className="font-condensed text-[clamp(56px,10vw,132px)] leading-[0.86] tracking-[-0.03em]">
          {t.h1}
        </h1>
        {/* The takeaway (design.md, section 6), built from the numbers, never typed by hand. */}
        <p className="font-display max-w-[32ch] text-[clamp(22px,3vw,32px)] leading-[1.15] font-medium tracking-tight">
          {t.takeaway(
            mentions.length,
            total,
            <span className="tabular-nums" style={{ color: `var(--heat-${heat.step}-text)` }}>
              {added.length}
            </span>,
          )}
        </p>
        {words && up.length > 0 && (
          <p className="max-w-[60ch] text-lg text-ink-soft">
            {t.shiftSentence(
              `${changeOf(words).pct >= 0 ? "+" : "−"}${Math.abs(changeOf(words).pct)}%`,
              up.map((x, i) => (
                <span key={x.name}>
                  {i > 0 && (i === up.length - 1 ? t.and : ", ")}
                  <b className="font-semibold text-ink">
                    {lower(x.name)} {changeOf(x, flat).label}
                  </b>
                </span>
              )),
              down.map((x) => <span key={x.name}>{t.fell(lower(x.name), changeOf(x, flat).label.replace("−", ""))}</span>),
            )}
          </p>
        )}
      </header>

      {/* "Risk in 30 seconds" (same card as every risk page): summary + each company's line. */}
      <TopicSnapshot
        slug={SLUG}
        name={d.meta.supply}
        step={heat.step}
        heatWord={d.heat.word[heat.step]}
        total={total}
        added={added.length}
        explainer={explainer}
        example={examples[SLUG]?.[0]}
        data={snapshot}
        lang={lang}
      />

      {/* Who depends on whom: named suppliers, factories, materials and places (AI-found, code-checked). */}
      <SupplyNetwork
        nodes={buildNetwork(supply.links.filter((l) => l.kind !== "customer"))}
        mapped={Object.keys(supply.mapped).length}
        names={Object.fromEntries(nameOf)}
        lang={lang}
      />

      <section aria-labelledby="shift" className="flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <h2 id="shift" className="text-[clamp(32px,5vw,48px)] leading-none">
            {t.shiftTitle}
          </h2>
          <p className="max-w-[62ch] text-ink-soft">{t.shiftText(shift.companies)}</p>
        </div>
        <ShiftChart themes={shift.themes} />
      </section>

      {/* Step 3: the chart says HOW MUCH the words grew; the quotes show WHAT companies wrote. */}
      <section aria-labelledby="quotes" className="flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <h2 id="quotes" className="text-[clamp(32px,5vw,48px)] leading-none">
            {d.bars.ownWords}
          </h2>
          <p className="max-w-[62ch] text-ink-soft">
            {t.quotesText} {d.bars.quotesNote}
          </p>
        </div>
        <ThemeQuotes themes={quotes} nameOf={nameOf} lang={lang} />
      </section>

      <section aria-labelledby="who" className="flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <h2 id="who" className="text-[clamp(32px,5vw,48px)] leading-none">
            {t.whoTitle}
          </h2>
          <p className="max-w-[60ch] text-ink-soft">{t.whoText(total)}</p>
          {/* Colour is never alone (design.md, section 3): the legend says what each look means. */}
          <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-2 text-sm text-ink-soft">
            <li className="flex items-center gap-2">
              <span className="size-3.5 rounded-sm border" style={tileStyle(heat.step)} aria-hidden />
              {t.legendAdded(added.length)}
            </li>
            <li className="flex items-center gap-2">
              <span className="size-3.5 rounded-sm border border-ink-soft/60" aria-hidden />
              {t.legendMentions(mentions.length - added.length)}
            </li>
            <li className="flex items-center gap-2">
              <span className="size-3.5 rounded-sm border border-dashed border-ink-soft/35" aria-hidden />
              {t.legendNot(total - mentions.length)}
            </li>
          </ul>
        </div>

        <div className="grid grid-cols-[minmax(0,1fr)] gap-x-10 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
          {bySector.map(({ sector, list, nAdded }) => (
            <div key={sector} className="flex flex-col gap-2.5">
              <h3 className="flex items-baseline justify-between gap-3 border-b border-line pb-1.5 text-sm font-semibold">
                {sector}
                <span className="text-xs font-normal text-ink-soft tabular-nums">
                  {t.sectorNew(nAdded, list.length)}
                </span>
              </h3>
              <ul className="flex flex-wrap gap-1.5">
                {list.map((c) => {
                  const r = rank(c);
                  const what = t.what[r];
                  return (
                    <li key={c.ticker}>
                      <Link
                        href={localePath(lang, `/company/${c.ticker}`)}
                        title={`${c.name}: ${what}`}
                        className={`flex min-h-11 min-w-16 items-center justify-center rounded-md border px-2.5 text-sm font-semibold tracking-wide transition hover:brightness-125 ${
                          r === 1 ? "border-ink-soft/60 text-ink" : r === 0 ? "border-dashed border-ink-soft/35 text-ink-soft/70" : ""
                        }`}
                        style={r === 2 ? tileStyle(heat.step) : undefined}
                      >
                        {c.ticker}
                        <span className="sr-only">: {what}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <div className="flex flex-col gap-4">
        <p className="max-w-[70ch] border-l-2 border-line pl-3 text-sm text-ink-soft">{t.nothingNew}</p>
        <ProgressNote labelled={grid.labelled} total={grid.total} />
      </div>
    </main>
  );
}
