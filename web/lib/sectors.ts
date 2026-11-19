// [CODE] The Sectors heatmap (MASTER_PLAN, growth release 3), built from the Topics grid data.
// Heat = share of a sector's companies that ADDED a new paragraph about a risk this year:
// the same rule as everywhere else on the site (lib/heat.ts, topicHeat).
import type { TopicGrid } from "./data";
import { dict, sectorName, type Locale } from "./i18n";

/** Sectors with fewer companies are grouped: 1 company would show as 0% or 100%, which misleads. */
export const MIN_SECTOR_SIZE = 2;
export const OTHER = "__other";

export type SectorCol = { key: string; tickers: string[]; members: string[] }; // members = English sector names
export type SectorCell = { added: string[]; share: number }; // share in %, 0-100
export type SectorMatrix = {
  sectors: SectorCol[]; // biggest first, "Other" last
  topics: { slug: string; name: string; overall: number }[]; // hottest overall first; overall in %
  cells: Record<string, Record<string, SectorCell>>; // topic slug -> sector key -> cell
};

export function sectorMatrix(grid: TopicGrid): SectorMatrix {
  const bySector = Map.groupBy(grid.companies, (c) => c.sector);
  const big: SectorCol[] = [];
  const other: SectorCol = { key: OTHER, tickers: [], members: [] };
  for (const [sector, list] of bySector) {
    const tickers = list.map((c) => c.ticker);
    if (list.length >= MIN_SECTOR_SIZE) big.push({ key: sector, tickers, members: [sector] });
    else {
      other.tickers.push(...tickers);
      other.members.push(sector);
    }
  }
  big.sort((a, b) => b.tickers.length - a.tickers.length || a.key.localeCompare(b.key));
  const sectors = other.tickers.length ? [...big, other] : big;

  const total = grid.companies.length;
  const topics = grid.topics
    .map((t) => ({ ...t, overall: total ? ((grid.added[t.slug]?.length ?? 0) / total) * 100 : 0 }))
    .toSorted((a, b) => b.overall - a.overall || a.name.localeCompare(b.name));

  const cells: SectorMatrix["cells"] = {};
  for (const t of topics) {
    const addedSet = new Set(grid.added[t.slug] ?? []);
    cells[t.slug] = Object.fromEntries(
      sectors.map((s) => {
        const added = s.tickers.filter((tk) => addedSet.has(tk));
        return [s.key, { added, share: (added.length / s.tickers.length) * 100 }];
      }),
    );
  }
  return { sectors, topics, cells };
}

/** One "stands out" finding: a sector far hotter on a risk than the 30 companies overall. */
export type Standout = { sector: SectorCol; slug: string; name: string; cell: SectorCell; overall: number };

/**
 * The biggest gaps between a sector and all companies, at most one per sector.
 * Needs at least 2 companies that added text, so one company alone never makes a headline.
 */
export function standouts(m: SectorMatrix, max = 3): Standout[] {
  const best = new Map<string, Standout>();
  for (const t of m.topics) {
    for (const s of m.sectors) {
      if (s.key === OTHER) continue; // a mixed group says nothing about one industry
      const cell = m.cells[t.slug][s.key];
      if (cell.added.length < 2) continue;
      const gap = cell.share - t.overall;
      const seen = best.get(s.key);
      if (gap > 0 && (!seen || gap > seen.cell.share - seen.overall)) {
        best.set(s.key, { sector: s, slug: t.slug, name: t.name, cell, overall: t.overall });
      }
    }
  }
  return [...best.values()]
    .toSorted((a, b) => b.cell.share - b.overall - (a.cell.share - a.overall) || a.sector.key.localeCompare(b.sector.key))
    .slice(0, max);
}

/** A column's name in this language ("Other sectors" for the grouped small ones). */
export function colName(lang: Locale, s: SectorCol): string {
  return s.key === OTHER ? dict(lang).sectorsPage.other : sectorName(lang, s.key);
}
