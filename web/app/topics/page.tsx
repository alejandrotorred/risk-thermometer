// The Topics page: /topics. Server Component: the data is fetched here, on the
// server, and handed to the grid (a Client Component) as plain data.
import type { Metadata } from "next";
import Link from "next/link";
import CompanyGrid from "@/components/CompanyGrid";
import { getTopicGrid } from "@/lib/data";

export const metadata: Metadata = { title: "Topics" };

export default async function TopicsPage() {
  const grid = await getTopicGrid();
  // The page keeps its data up to an hour, while labels keep arriving. So we round
  // DOWN to the hundred and say "at least": that sentence stays true while the cache is old.
  const atLeast = Math.floor(grid.labelled / 100) * 100;

  return (
    <main className="mx-auto flex w-full max-w-[980px] flex-col gap-7 px-4 py-12 sm:px-6">
      <Link href="/" className="text-sm text-ink-soft hover:underline">
        ← Home
      </Link>

      <header className="flex flex-col gap-4">
        <h1 className="max-w-[14ch] text-[clamp(36px,7vw,72px)] leading-[0.98] tracking-[-0.035em]">
          What are big companies worried about?
        </h1>
        <p className="max-w-[58ch] text-lg text-ink-soft">
          Every year, US public companies must list their risks in an annual report (the 10-K).
          Pick a topic and see which of {grid.companies.length} large companies mention it in
          their latest report. Click a square to read that company&apos;s risks.
        </p>
      </header>

      <CompanyGrid {...grid} />

      {/* Honest about limits (master plan, 2b): the counts are a minimum until every paragraph is labelled. */}
      {grid.labelled < grid.total && (
        <p className="max-w-[60ch] rounded-md border border-line bg-panel px-3 py-2 text-sm text-ink-soft">
          <b className="text-ink">Work in progress.</b> Our AI has read at least{" "}
          <span className="tabular-nums">
            {atLeast.toLocaleString("en")} of {grid.total.toLocaleString("en")}
          </span>{" "}
          risk paragraphs so far, starting with the new and rewritten ones. So each count is a
          minimum: it can only go up as the rest are read.
        </p>
      )}
    </main>
  );
}
