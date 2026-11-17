// The Supply chain page: /topics/supply-chain (the folder path IS the web address).
// The first topic with its own deep page (design.md, section 8; MASTER_PLAN "Supply chain lens").
// Step 1: takeaway, what it is, and who, with ALL 30 companies visible at once.
// Step 2: "how the worry changed" (word counts, last year vs this year). Step 3 adds more quotes.
import type { Metadata } from "next";
import Link from "next/link";
import ProgressNote from "@/components/ProgressNote";
import ShiftChart, { changeOf } from "@/components/ShiftChart";
import { getSupplyShift, getTopicGrid, type Company } from "@/lib/data";
import { tileStyle, topicHeat } from "@/lib/heat";
import { EXPLAINERS } from "@/lib/topic-explainers";

const SLUG = "supply-chain";

export const metadata: Metadata = { title: "Supply chain" };

export default async function SupplyChainPage() {
  // Promise.all: both questions at the same time. getTopicGrid is the same (cached) data as Home.
  const [grid, shift] = await Promise.all([getTopicGrid(), getSupplyShift()]);
  const total = grid.companies.length;
  const mentions = grid.mentions[SLUG] ?? [];
  const added = grid.added[SLUG] ?? [];
  const heat = topicHeat(grid.added, SLUG, total);
  const explainer = EXPLAINERS[SLUG];

  // For the second takeaway: the words "supply chain" (the 4th theme) vs the biggest rise and fall.
  const words = shift.themes.find((t) => t.name.includes("Supply chain"));
  const byChange = shift.themes.filter((t) => t !== words).toSorted((a, b) => changeOf(b).pct - changeOf(a).pct);
  const up = byChange.filter((t) => changeOf(t).pct >= 5);
  const down = byChange.filter((t) => changeOf(t).pct <= -5);
  const lower = (name: string) => (name.startsWith("COVID") ? name : name.toLowerCase());

  // Group the companies by sector, sectors with the most new text first.
  const bySector = [...Map.groupBy(grid.companies, (c: Company) => c.sector)]
    .map(([sector, list]) => ({
      sector,
      list: list.toSorted((a, b) => rank(b) - rank(a) || a.ticker.localeCompare(b.ticker)),
      nAdded: list.filter((c) => added.includes(c.ticker)).length,
    }))
    .sort((a, b) => b.nAdded - a.nAdded || a.sector.localeCompare(b.sector));

  // 2 = added new text, 1 = mentions it, 0 = does not mention it.
  function rank(c: Company) {
    return added.includes(c.ticker) ? 2 : mentions.includes(c.ticker) ? 1 : 0;
  }

  return (
    <main className="mx-auto flex w-full max-w-[1180px] flex-col gap-12 px-4 pt-10 pb-20 sm:px-6">
      <header className="flex flex-col gap-5">
        <Link href="/topics" className="w-fit text-sm text-ink-soft hover:text-ink">
          <span aria-hidden>← </span>All risks
        </Link>
        <span
          className="w-fit rounded-full border px-2.5 py-0.5 text-xs font-semibold tracking-wide uppercase"
          style={tileStyle(heat.step)}
        >
          {heat.word} · {added.length} of {total} added new text
        </span>
        <h1 className="font-condensed text-[clamp(56px,10vw,132px)] leading-[0.86] tracking-[-0.03em]">
          Supply chain
        </h1>
        {/* The takeaway (design.md, section 6), built from the numbers, never typed by hand. */}
        <p className="font-display max-w-[32ch] text-[clamp(22px,3vw,32px)] leading-[1.15] font-bold tracking-tight">
          <span className="tabular-nums">
            {mentions.length} of {total}
          </span>{" "}
          companies mention supply chain risks, but only{" "}
          <span className="tabular-nums" style={{ color: `var(--heat-${heat.step})` }}>
            {added.length}
          </span>{" "}
          wrote something new about them this year.
        </p>
        {words && up.length > 0 && (
          <p className="max-w-[60ch] text-lg text-ink-soft">
            The words “supply chain” barely moved ({changeOf(words).pct >= 0 ? "+" : "−"}{Math.abs(changeOf(words).pct)}%),
            but what companies worry about inside it did:{" "}
            {up.map((t, i) => (
              <span key={t.name}>
                {i > 0 && (i === up.length - 1 ? " and " : ", ")}
                <b className="font-semibold text-ink">
                  {lower(t.name)} {changeOf(t).label}
                </b>
              </span>
            ))}
            {down.map((t) => (
              <span key={t.name}>
                {", "}while <b className="font-semibold text-ink">{lower(t.name)} fell {changeOf(t).label.replace("−", "")}</b>
              </span>
            ))}
            .
          </p>
        )}
      </header>

      {explainer && (
        <dl className="grid gap-6 border-y border-line py-8 text-[17px] leading-relaxed md:grid-cols-2 md:gap-12">
          <div>
            <dt className="mb-2 text-xs font-semibold tracking-wide text-ink-soft uppercase">What it is</dt>
            <dd>{explainer.what}</dd>
          </div>
          <div>
            <dt className="mb-2 text-xs font-semibold tracking-wide text-ink-soft uppercase">Why it matters</dt>
            <dd>{explainer.why}</dd>
          </div>
        </dl>
      )}

      <section aria-labelledby="shift" className="flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <h2 id="shift" className="text-[clamp(32px,5vw,48px)] leading-none">
            How the worry changed
          </h2>
          <p className="max-w-[62ch] text-ink-soft">
            How often some words appear in the risk sections of the same {shift.companies} companies,
            last year&apos;s 10‑K against this year&apos;s. A plain word count, no AI: every number can be
            checked in the filings.
          </p>
        </div>
        <ShiftChart themes={shift.themes} />
      </section>

      <section aria-labelledby="who" className="flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <h2 id="who" className="text-[clamp(32px,5vw,48px)] leading-none">
            Who wrote about it
          </h2>
          <p className="max-w-[60ch] text-ink-soft">
            All {total} companies, by sector. Click one to read its risk section.
          </p>
          {/* Colour is never alone (design.md, section 3): the legend says what each look means. */}
          <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-2 text-sm text-ink-soft">
            <li className="flex items-center gap-2">
              <span className="size-3.5 rounded-sm border" style={tileStyle(heat.step)} aria-hidden />
              Added new text this year ({added.length})
            </li>
            <li className="flex items-center gap-2">
              <span className="size-3.5 rounded-sm border border-ink-soft/60" aria-hidden />
              Mentions it, nothing new ({mentions.length - added.length})
            </li>
            <li className="flex items-center gap-2">
              <span className="size-3.5 rounded-sm border border-dashed border-ink-soft/35" aria-hidden />
              Does not mention it ({total - mentions.length})
            </li>
          </ul>
        </div>

        <div className="grid grid-cols-[minmax(0,1fr)] gap-x-10 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
          {bySector.map(({ sector, list, nAdded }) => (
            <div key={sector} className="flex flex-col gap-2.5">
              <h3 className="flex items-baseline justify-between gap-3 border-b border-line pb-1.5 text-sm font-semibold">
                {sector}
                <span className="text-xs font-normal text-ink-soft tabular-nums">
                  {nAdded} of {list.length} new
                </span>
              </h3>
              <ul className="flex flex-wrap gap-1.5">
                {list.map((c) => {
                  const r = rank(c);
                  const what = ["does not mention it", "mentions it, nothing new", "added new text this year"][r];
                  return (
                    <li key={c.ticker}>
                      <Link
                        href={`/company/${c.ticker}`}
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
        <p className="max-w-[70ch] border-l-2 border-line pl-3 text-sm text-ink-soft">
          <b className="font-semibold text-ink">What “nothing new” means.</b> The company did not add
          a new supply chain paragraph this year. It can still have big supply chain risks: it may
          simply describe them with the same words as last year.
        </p>
        <ProgressNote labelled={grid.labelled} total={grid.total} />
      </div>
    </main>
  );
}
