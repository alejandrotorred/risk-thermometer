// The Home page: /. The thermal grid is the hero; then how a reading is made; then every company.
import Link from "next/link";
import CompanyGrid from "@/components/CompanyGrid";
import ProgressNote from "@/components/ProgressNote";
import { getTopicGrid, type Company } from "@/lib/data";

// A real sequence (it is the pipeline), so numbering the steps is honest here.
const STEPS = [
  ["Download", "Each company's latest 10-K comes straight from the SEC, the US market regulator."],
  ["Compare", "Every risk paragraph is matched with last year's report: new, rewritten or the same."],
  ["Label", "An AI model tags each new or rewritten paragraph with the risks it talks about."],
  ["Measure", "We count how many companies wrote something new about each risk. More companies, hotter colour."],
];

export default async function Home() {
  const grid = await getTopicGrid();

  // Group the companies by sector: { "Technology": [Apple, ...], ... }
  const bySector = [...Map.groupBy(grid.companies, (c: Company) => c.sector)].sort((a, b) =>
    a[0].localeCompare(b[0]),
  );

  return (
    <main className="mx-auto flex w-full max-w-[1180px] flex-col px-4 pb-24 sm:px-6">
      {/* Hero: the question on the left, what the site does on the right. */}
      <section className="grid gap-6 pt-14 pb-8 md:grid-cols-[1fr_340px] md:items-end md:gap-12 md:pt-20">
        <h1 className="font-condensed text-[clamp(56px,10vw,132px)] leading-[0.86] tracking-[-0.03em]">
          Which risks are running hot?
        </h1>
        <p className="max-w-[40ch] text-ink-soft">
          {/* "10‑K" uses a non-breaking hyphen, so it never splits across two lines. */}
          Every year, big US companies must list what could hurt them in their annual report (the
          10‑K). We read the risk sections of{" "}
          <b className="font-medium text-ink">{grid.companies.length} companies</b> and measure how
          many wrote something new about each risk this year.
        </p>
      </section>

      <CompanyGrid {...grid} />
      <div className="mt-6">
        <ProgressNote labelled={grid.labelled} total={grid.total} />
      </div>

      <section id="how" className="mt-24 scroll-mt-8 border-t border-line pt-10">
        <h2 className="mb-8 text-[28px] tracking-tight">How a reading is made</h2>
        <ol className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map(([title, text], i) => (
            <li key={title} className="text-[15px] text-ink-soft">
              <span aria-hidden className="mb-3 block font-display text-[44px] leading-none font-extrabold text-line">
                {i + 1}
              </span>
              <b className="mb-1 block font-semibold text-ink">{title}</b>
              {text}
            </li>
          ))}
        </ol>
      </section>

      <section id="companies" className="mt-24 scroll-mt-8 border-t border-line pt-10">
        <div className="mb-8 flex flex-col gap-2">
          <h2 className="text-[28px] tracking-tight">Read one company</h2>
          <p className="max-w-[60ch] text-ink-soft">
            See what each company added, removed or rewrote in the risk section of its latest
            annual report.
          </p>
        </div>
        <div className="grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
          {bySector.map(([sector, list]) => (
            <div key={sector}>
              <h3 className="mb-2 border-b border-line pb-2 text-sm font-medium text-ink-soft">{sector}</h3>
              <ul>
                {list.map((c) => (
                  <li key={c.ticker}>
                    <Link
                      href={`/company/${c.ticker}`}
                      className="group flex items-baseline justify-between gap-4 rounded-md py-1.5 hover:text-ink"
                    >
                      <span>{c.name}</span>
                      <span className="text-xs font-semibold tracking-wide text-ink-soft group-hover:text-ink">
                        {c.ticker}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
