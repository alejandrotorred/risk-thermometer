// [CODE] Supply-chain map (pipeline/supply_mapper.py): who and what each company says it depends
// on in its latest 10-K risk section. Types and pure helpers only (Node tests this file directly:
// lib/supply-map.test.mts). The links are found by AI; every quote is checked by code.
import { COUNTRIES } from "./countries.ts";
import type { Locale } from "./i18n";

export type SupplyKind = "manufacturer" | "supplier" | "customer" | "material" | "place";
export type Dependency = "sole" | "key" | "named";

export type SupplyLink = {
  ticker: string;
  year: number;
  kind: SupplyKind;
  entity: string;
  dependency: Dependency;
  role: { en: string; es: string };
  quote: string;
};

/** Order of the groups on the page: the strongest kinds of dependency first. */
export const KIND_ORDER: SupplyKind[] = ["manufacturer", "supplier", "material", "place", "customer"];
const DEP_RANK: Record<Dependency, number> = { sole: 0, key: 1, named: 2 };

/** One company's links grouped by kind (KIND_ORDER), sole sources first inside each group. */
export function groupByKind(links: SupplyLink[]): { kind: SupplyKind; links: SupplyLink[] }[] {
  return KIND_ORDER.map((kind) => ({
    kind,
    links: links
      .filter((l) => l.kind === kind)
      .toSorted((a, b) => DEP_RANK[a.dependency] - DEP_RANK[b.dependency] || a.entity.localeCompare(b.entity)),
  })).filter((g) => g.links.length > 0);
}

export type NetworkNode = {
  entity: string;
  kind: SupplyKind;
  companies: SupplyLink[]; // one per company, strongest dependency first
  sole: number; // how many of them call it a sole / single source
};

/**
 * "Who depends on whom": every name, with the companies that name it. Kind = the kind most
 * companies give it (TSMC is a manufacturer for most). Most companies first.
 */
export function buildNetwork(links: SupplyLink[]): NetworkNode[] {
  const byEntity = Map.groupBy(links, (l) => l.entity.toLowerCase());
  const nodes: NetworkNode[] = [];
  for (const list of byEntity.values()) {
    const perCompany = [...Map.groupBy(list, (l) => l.ticker).values()].map(
      (ls) => ls.toSorted((a, b) => DEP_RANK[a.dependency] - DEP_RANK[b.dependency])[0],
    );
    const kinds = Map.groupBy(perCompany, (l) => l.kind);
    const kind = [...kinds.entries()].toSorted((a, b) => b[1].length - a[1].length)[0][0];
    nodes.push({
      entity: perCompany[0].entity,
      kind,
      companies: perCompany.toSorted(
        (a, b) => DEP_RANK[a.dependency] - DEP_RANK[b.dependency] || a.ticker.localeCompare(b.ticker),
      ),
      sole: perCompany.filter((l) => l.dependency === "sole").length,
    });
  }
  return nodes.toSorted((a, b) => b.companies.length - a.companies.length || b.sole - a.sole || a.entity.localeCompare(b.entity));
}

/** The ticker of one of OUR companies when a link names it (e.g. Micron named by NVIDIA). */
export function tickerFor(entity: string, companies: { ticker: string; name: string }[]): string | null {
  const e = entity.toLowerCase();
  for (const c of companies) {
    const first = c.name.toLowerCase().replace(/[,.]/g, "").split(" ")[0];
    if (e === c.ticker.toLowerCase() || e === first || e === c.name.toLowerCase()) return c.ticker;
  }
  return null;
}

// Critical materials in Spanish (names come from English 10-Ks). Unknown ones keep the English word.
const MATERIALS_ES: Record<string, string> = {
  "rare earths": "tierras raras", "rare earth elements": "tierras raras", "rare earth": "tierras raras",
  gallium: "galio", germanium: "germanio", cobalt: "cobalto", lithium: "litio", helium: "helio", neon: "neón",
  tungsten: "tungsteno", copper: "cobre", nickel: "níquel", silicon: "silicio", palladium: "paladio",
  tantalum: "tántalo", graphite: "grafito", aluminum: "aluminio", steel: "acero", tin: "estaño", gold: "oro",
  silver: "plata", platinum: "platino", antimony: "antimonio", indium: "indio", "critical minerals": "minerales críticos",
  titanium: "titanio", aluminium: "aluminio", zinc: "zinc", magnesium: "magnesio", lead: "plomo", iron: "hierro",
  wafers: "obleas", "silicon wafers": "obleas de silicio", semiconductors: "semiconductores", "memory chips": "chips de memoria", oil: "petróleo", "natural gas": "gas natural",
};

/** The name to show: places through the site's country list (Spanish names), materials capitalised. */
export function displayName(entity: string, kind: SupplyKind, lang: Locale): string {
  if (kind === "place") {
    const c = COUNTRIES.find((x) => new RegExp(`^(?:${x.pattern.source})$`, "i").test(entity));
    if (c) return c.name[lang];
  }
  if (kind === "material") {
    const e = entity.toLowerCase();
    const name = lang === "es" ? (MATERIALS_ES[e] ?? e) : e;
    return name.charAt(0).toUpperCase() + name.slice(1);
  }
  return entity;
}
