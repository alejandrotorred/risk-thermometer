// The Topics page: /topics. Server Component: the data is fetched here, on the
// server, and handed to the grid (a Client Component) as plain data.
import type { Metadata } from "next";
import CompanyGrid from "@/components/CompanyGrid";
import ProgressNote from "@/components/ProgressNote";
import { getTopicGrid } from "@/lib/data";

export const metadata: Metadata = { title: "Risks" };

export default async function TopicsPage() {
  const grid = await getTopicGrid();

  return (
    <main className="mx-auto flex w-full max-w-[1180px] flex-col gap-8 px-4 pt-14 pb-20 sm:px-6">
      <header className="flex flex-col gap-4">
        <h1 className="font-condensed max-w-[16ch] text-[clamp(44px,8vw,96px)] leading-[0.9] tracking-[-0.03em]">
          What are big companies worried about?
        </h1>
        <p className="max-w-[58ch] text-lg text-ink-soft">
          Every year, US public companies must list their risks in an annual report (the 10-K).
          Pick a topic and see which of {grid.companies.length} large companies mention it in
          their latest report. Click a square to read that company&apos;s risks.
        </p>
      </header>

      <CompanyGrid {...grid} />
      <ProgressNote labelled={grid.labelled} total={grid.total} />
    </main>
  );
}
