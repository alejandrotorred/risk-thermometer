// [CODE] The Sectors treemap: pure counting, run in the browser by SectorTreemap
// (a Client Component), so picking a risk recolours the tiles at once.
import type { TopicGrid } from "./data";

/** The part of the Topics grid the treemap needs. */
export type TreeData = Pick<TopicGrid, "companies" | "topics" | "added" | "mentions">;

// Every company as one tile, inside a box per sector (owner's reference image, 2026-11-19).

/** What one company tile shows. `state` is only set when a single risk is picked. */
export type TreeTile = {
  ticker: string;
  name: string;
  added: number; // how many risks it added new text about this year
  share: number; // added / all risks, in % (the tile's heat in the "all risks" view)
  state?: "added" | "mentions" | "none";
};
export type TreeBox = { sector: string; tiles: TreeTile[]; addedRisk: number }; // addedRisk: tiles with state "added"

/**
 * Sectors biggest first, real sectors only (one company per tile, so a 1-company sector is
 * still honest here). Tiles hottest first. With `risk`, each tile also says if the company
 * added new text about that risk, only mentions it, or does not mention it.
 */
export function treemap(grid: TreeData, risk?: string): TreeBox[] {
  const k = grid.topics.length;
  const count = new Map<string, number>();
  for (const list of Object.values(grid.added)) for (const tk of list) count.set(tk, (count.get(tk) ?? 0) + 1);
  const added = new Set(risk ? (grid.added[risk] ?? []) : []);
  const mentions = new Set(risk ? (grid.mentions[risk] ?? []) : []);

  const boxes = [...Map.groupBy(grid.companies, (c) => c.sector)].map(([sector, list]) => {
    const tiles: TreeTile[] = list.map((c) => {
      const n = count.get(c.ticker) ?? 0;
      const state = !risk ? undefined : added.has(c.ticker) ? "added" : mentions.has(c.ticker) ? "mentions" : "none";
      return { ticker: c.ticker, name: c.name, added: n, share: k ? (n / k) * 100 : 0, state };
    });
    const rank = { added: 0, mentions: 1, none: 2 };
    tiles.sort((a, b) =>
      (a.state && b.state ? rank[a.state] - rank[b.state] : 0) || b.added - a.added || a.ticker.localeCompare(b.ticker));
    return { sector, tiles, addedRisk: tiles.filter((t) => t.state === "added").length };
  });
  return boxes.toSorted((a, b) => b.tiles.length - a.tiles.length || a.sector.localeCompare(b.sector));
}
