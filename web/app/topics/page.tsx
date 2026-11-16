// The Risks page: /topics. Home shows WHO mentions a risk (the company grid);
// this page ranks the risks themselves, hottest first (the thermometer bars).
// Server Component: the data is fetched here and handed to the bars as plain data.
import type { Metadata } from "next";
import Link from "next/link";
import ProgressNote from "@/components/ProgressNote";
import ThermometerBars from "@/components/ThermometerBars";
import { getTopicExamples, getTopicGrid } from "@/lib/data";
import { topicHeat } from "@/lib/heat";

export const metadata: Metadata = { title: "Risks" };

// "Artificial intelligence" stays capitalised inside a sentence; other names go lowercase.
const inSentence = (name: string) => (name.startsWith("Artificial") ? name : name.toLowerCase());

export default async function TopicsPage() {
  // Promise.all: ask both questions at the same time instead of one after the other.
  const [grid, examples] = await Promise.all([getTopicGrid(), getTopicExamples()]);
  const total = grid.companies.length;

  // The takeaway (design.md, section 6): the hottest topic, said as a sentence.
  // Hottest = most companies ADDED new text about it (lib/heat.ts, topicHeat).
  const count = (slug: string) => grid.added[slug]?.length ?? 0;
  const hottest = grid.topics.toSorted((a, b) => count(b.slug) - count(a.slug))[0];
  const n = hottest ? count(hottest.slug) : 0;
  const word = hottest ? topicHeat(grid.added, hottest.slug, total).word : "";
  // How many companies added ANY new risk paragraph (for the honesty note).
  const anyNew = new Set(Object.values(grid.added).flat()).size;

  return (
    <main className="mx-auto flex w-full max-w-[1180px] flex-col gap-10 px-4 pt-14 pb-20 sm:px-6">
      <header className="flex flex-col gap-5">
        <h1 className="font-condensed max-w-[16ch] text-[clamp(44px,8vw,96px)] leading-[0.9] tracking-[-0.03em]">
          Which risks are running hottest?
        </h1>
        {hottest && (
          <p className="font-display max-w-[30ch] text-[clamp(22px,3vw,32px)] leading-[1.15] font-bold tracking-tight">
            The hottest risk is {inSentence(hottest.name)}:{" "}
            <span className="tabular-nums">
              {n} of {total}
            </span>{" "}
            companies added new text about it this year.{" "}
            <span className="text-ink-soft">That is {word}.</span>
          </p>
        )}
        <p className="max-w-[60ch] text-ink-soft">
          Almost every annual report (the 10‑K) mentions almost every risk, often with the same
          words every year. So our thermometer measures what is <em>new</em>: the longer and hotter
          the bar, the more of our {total} large US companies wrote a new paragraph about that
          risk in their latest report. Click a risk to see what it means, who mentions it and
          what they wrote. For all companies at once, use the{" "}
          <Link href="/" className="text-ink underline underline-offset-4">
            company grid
          </Link>
          .
        </p>
      </header>

      <ThermometerBars {...grid} examples={examples} />

      <div className="flex flex-col gap-4">
        {/* Honest about limits (master plan, 2b): a small sample moves easily. */}
        <p className="max-w-[70ch] border-l-2 border-line pl-3 text-sm text-ink-soft">
          <b className="font-semibold text-ink">A small sample.</b> {anyNew} of {total} companies
          added at least one new risk paragraph this year, and many added only a few. So one
          company more or less can move a risk up or down one step on the scale.
        </p>
        <ProgressNote labelled={grid.labelled} total={grid.total} />
      </div>
    </main>
  );
}
