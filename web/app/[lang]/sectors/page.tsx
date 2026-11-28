// The Sectors page: /sectors (MASTER_PLAN, growth release 3). A heatmap of risks by sector:
// which industries added new text about which risks this year. [AI] labels, [CODE] counts.
// Server Component: no JavaScript in the browser (hover text uses the title attribute).
import type { Metadata } from "next";
import Link from "next/link";
import ProgressNote from "@/components/ProgressNote";
import SectorTreemap from "@/components/SectorTreemap";
import { getTopicGrid } from "@/lib/data";
import { heatOf, LEGEND, tileStyle } from "@/lib/heat";
import { dict, localePath, sectorName, topicName } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import { colName, MIN_SECTOR_SIZE, OTHER, sectorMatrix, standouts } from "@/lib/sectors";

export async function generateMetadata(): Promise<Metadata> {
  return { title: dict(await getLang()).meta.sectors };
}

export default async function SectorsPage() {
  const [grid, lang] = await Promise.all([getTopicGrid(), getLang()]);
  const d = dict(lang);
  const t = d.sectorsPage;
  const total = grid.companies.length;
  const m = sectorMatrix(grid);
  const top = standouts(m);
  const nameOf = new Map(grid.companies.map((c) => [c.ticker, c.name]));
  const risk = (slug: string, name: string) => topicName(lang, slug, name);
  const sizes = m.sectors.filter((s) => s.key !== OTHER).map((s) => s.tickers.length);

  return (
    <main className="mx-auto flex w-full max-w-[1180px] flex-col gap-12 px-4 pt-14 pb-20 sm:px-6">
      <header className="flex flex-col gap-5">
        <h1 className="font-condensed max-w-[14ch] text-[clamp(56px,10vw,132px)] leading-[0.86] tracking-[-0.03em]">
          {t.h1}
        </h1>
        {/* The takeaway (design.md, section 6), built from the numbers, never typed by hand. */}
        {top[0] && (
          <p className="font-display max-w-[32ch] text-[clamp(22px,3vw,32px)] leading-[1.15] font-medium tracking-tight">
            {t.takeaway(
              colName(lang, top[0].sector),
              d.inSentence(risk(top[0].slug, top[0].name)),
              top[0].cell.added.length,
              top[0].sector.tickers.length,
              Math.round(top[0].overall),
            )}
          </p>
        )}
        <p className="max-w-[62ch] text-lg text-ink-soft">{t.intro(total)}</p>
      </header>

      {top.length > 0 && (
        <section aria-labelledby="standout" className="flex flex-col gap-6">
          <div className="flex flex-col gap-2">
            <h2 id="standout" className="text-[clamp(32px,5vw,48px)] leading-none">
              {t.standoutTitle}
            </h2>
            <p className="max-w-[62ch] text-ink-soft">{t.standoutText}</p>
          </div>
          <ul className="grid grid-cols-[minmax(0,1fr)] gap-4 md:grid-cols-3">
            {top.map((x) => {
              const step = heatOf(x.cell.share).step;
              return (
                <li key={x.sector.key} className="flex flex-col gap-3 rounded-2xl border border-line bg-panel p-5">
                  <div className="text-sm font-medium text-ink-soft">{colName(lang, x.sector)}</div>
                  <div className="text-xl leading-tight font-semibold">{risk(x.slug, x.name)}</div>
                  {/* Sector vs all companies: two bars, shape and numbers, not colour alone. */}
                  <div className="flex flex-col gap-1.5" aria-hidden>
                    <div className="h-2 rounded-full bg-line">
                      <div className="h-2 rounded-full" style={{ width: `${x.cell.share}%`, background: `var(--heat-${step})` }} />
                    </div>
                    <div className="h-2 rounded-full bg-line">
                      <div className="h-2 rounded-full bg-ink-soft" style={{ width: `${x.overall}%` }} />
                    </div>
                  </div>
                  <p className="text-sm text-ink-soft">
                    {t.standout(x.cell.added.length, x.sector.tickers.length, Math.round(x.overall))}
                  </p>
                  <ul className="mt-auto flex flex-wrap gap-1.5">
                    {x.cell.added.map((tk) => (
                      <li key={tk}>
                        <Link
                          href={localePath(lang, `/company/${tk}`)}
                          title={nameOf.get(tk) ?? tk}
                          className="flex min-h-11 min-w-14 items-center justify-center rounded-md border border-ink/40 px-2.5 text-sm font-semibold tracking-wide transition hover:bg-ink/10"
                        >
                          {tk}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section aria-labelledby="companies-title" id="companies" className="flex scroll-mt-20 flex-col gap-6">
        <div className="flex flex-col gap-2">
          <h2 id="companies-title" className="text-[clamp(32px,5vw,48px)] leading-none">
            {t.treeTitle}
          </h2>
          <p className="max-w-[62ch] text-ink-soft">{t.treeText(m.topics.length)}</p>
        </div>
        <SectorTreemap
          lang={lang}
          data={{
            companies: grid.companies,
            // hottest first, already in this language
            topics: m.topics.map((x) => ({ slug: x.slug, name: risk(x.slug, x.name) })),
            added: grid.added,
            mentions: grid.mentions,
          }}
        />
      </section>

      <section aria-labelledby="map" className="flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <h2 id="map" className="text-[clamp(32px,5vw,48px)] leading-none">
            {t.mapTitle}
          </h2>
          <p className="max-w-[62ch] text-ink-soft">{t.mapText}</p>
          <p className="text-sm text-ink-soft lg:hidden">{t.scroll}</p>
        </div>

        {/* Only this box scrolls sideways on small screens; the risk names stay pinned on the left.
            "relative" keeps the hidden screen-reader labels inside the box (else they widen the page). */}
        <div className="relative overflow-x-auto rounded-2xl border border-line bg-panel">
          <table className="w-full min-w-[860px] border-separate border-spacing-1 text-sm">
            <thead>
              <tr>
                <th scope="col" className="sticky left-0 z-10 bg-panel px-2 py-2 text-left font-medium text-ink-soft">
                  {t.risk}
                </th>
                <th scope="col" className="px-1 py-2 text-center align-bottom font-medium text-ink-soft">
                  {t.all}
                  <span className="block text-xs font-normal tabular-nums opacity-70">{total}</span>
                </th>
                {m.sectors.map((s) => (
                  <th
                    key={s.key}
                    scope="col"
                    title={s.key === OTHER ? s.members.map((x) => sectorName(lang, x)).join(", ") : undefined}
                    className="px-1 py-2 text-center align-bottom font-medium leading-tight"
                  >
                    {colName(lang, s)}
                    <span className="block text-xs font-normal text-ink-soft tabular-nums">{s.tickers.length}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {m.topics.map((x) => {
                const name = risk(x.slug, x.name);
                const allStep = heatOf(x.overall).step;
                return (
                  <tr key={x.slug}>
                    <th scope="row" className="sticky left-0 z-10 max-w-[200px] bg-panel px-2 py-1 text-left font-medium">
                      {name}
                    </th>
                    <td className="p-0">
                      <div
                        className="flex h-11 min-w-14 items-center justify-center rounded-md border font-semibold tabular-nums"
                        style={tileStyle(allStep)}
                        title={t.cell(t.all, name, grid.added[x.slug]?.length ?? 0, total)}
                      >
                        {Math.round(x.overall)}%
                      </div>
                    </td>
                    {m.sectors.map((s) => {
                      const c = m.cells[x.slug][s.key];
                      const n = c.added.length;
                      const label = t.cell(colName(lang, s), name, n, s.tickers.length);
                      return (
                        <td key={s.key} className="p-0">
                          <div
                            title={`${label}${n ? ` (${c.added.join(", ")})` : ""}`}
                            style={n ? tileStyle(heatOf(c.share).step) : undefined}
                            className={`flex h-11 min-w-14 items-center justify-center rounded-md border tabular-nums ${
                              n ? "font-semibold" : "border-transparent bg-off/60 text-ink-soft/60"
                            }`}
                          >
                            <span aria-hidden>
                              {n}/{s.tickers.length}
                            </span>
                            <span className="sr-only">{label}</span>
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Colour is never alone (design.md, section 3): the scale names every step. */}
        <ol aria-label={d.heat.scale} className="grid grid-cols-5 gap-1 text-xs text-ink-soft sm:w-[360px]">
          {LEGEND.map((l) => (
            <li key={l.step} className="flex flex-col gap-1.5">
              <span className="h-2 rounded-full" style={{ background: `var(--heat-${l.step})` }} />
              <span>{d.heat.legend[l.step]}</span>
              <span className="tabular-nums opacity-70">{d.heat.range[l.step]}</span>
            </li>
          ))}
        </ol>
      </section>

      <div className="flex flex-col gap-4">
        <p className="max-w-[70ch] border-l-2 border-line pl-3 text-sm text-ink-soft">{t.method(MIN_SECTOR_SIZE, Math.min(...sizes), Math.max(...sizes))}</p>
        <ProgressNote labelled={grid.labelled} total={grid.total} />
      </div>
    </main>
  );
}
