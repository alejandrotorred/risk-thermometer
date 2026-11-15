import Link from "next/link";
import site from "@/site.config.json";
import { getCompanies, type Company } from "@/lib/data";

export default async function Home() {
  const companies = await getCompanies();

  // Group the companies by sector: { "Technology": [Apple, ...], ... }
  const bySector = Map.groupBy(companies, (c: Company) => c.sector);

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-4 py-16 sm:px-6">
      <header className="flex flex-col gap-2">
        <h1 className="text-4xl font-semibold tracking-tight">{site.name}</h1>
        <p className="text-lg text-zinc-600 dark:text-zinc-400">{site.tagline}</p>
      </header>

      <section className="flex flex-col gap-4">
        <h2 className="text-xl font-semibold">Pick a company</h2>
        <p className="text-zinc-600 dark:text-zinc-400">
          See what each company added, removed or rewrote in the risk section of its latest
          annual report (10-K).
        </p>
        {[...bySector].map(([sector, list]) => (
          <div key={sector}>
            <h3 className="mb-1 text-sm font-medium text-zinc-500">{sector}</h3>
            <ul className="flex flex-wrap gap-2">
              {list.map((c) => (
                <li key={c.ticker}>
                  <Link
                    href={`/company/${c.ticker}`}
                    className="inline-block rounded-md border border-zinc-200 px-3 py-1.5 hover:bg-zinc-100 dark:border-zinc-800 dark:hover:bg-zinc-900"
                  >
                    {c.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>
    </main>
  );
}
