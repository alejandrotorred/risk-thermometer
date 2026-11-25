// Tests for lib/supply-map.ts (run: npm test).
import { test } from "node:test";
import assert from "node:assert/strict";
import { buildNetwork, displayName, groupByKind, tickerFor, type SupplyLink } from "./supply-map.ts";

const L = (ticker: string, entity: string, kind: SupplyLink["kind"], dependency: SupplyLink["dependency"]): SupplyLink => ({
  ticker, year: 2026, kind, entity, dependency, role: { en: "r", es: "r" }, quote: "q",
});

test("groups by kind, strongest kinds first, sole sources first", () => {
  const g = groupByKind([L("A", "Taiwan", "place", "key"), L("A", "Zed", "supplier", "named"), L("A", "Acme", "supplier", "sole")]);
  assert.deepEqual(g.map((x) => x.kind), ["supplier", "place"]);
  assert.deepEqual(g[0].links.map((l) => l.entity), ["Acme", "Zed"]);
});

test("network: one entry per name, most companies first, one link per company", () => {
  const n = buildNetwork([
    L("AAPL", "Taiwan", "place", "key"),
    L("NVDA", "Taiwan", "place", "named"),
    L("NVDA", "taiwan", "place", "key"), // same company twice: keep the strongest
    L("ANET", "Broadcom", "supplier", "sole"),
  ]);
  assert.equal(n[0].entity, "Taiwan");
  assert.deepEqual(n[0].companies.map((l) => [l.ticker, l.dependency]), [["AAPL", "key"], ["NVDA", "key"]]);
  assert.equal(n[1].sole, 1);
});

test("links a name to one of our companies", () => {
  const cos = [{ ticker: "MU", name: "Micron Technology, Inc." }, { ticker: "AAPL", name: "Apple Inc." }];
  assert.equal(tickerFor("Micron", cos), "MU");
  assert.equal(tickerFor("Samsung", cos), null);
});

test("display names: countries and materials in Spanish", () => {
  assert.equal(displayName("Ireland", "place", "es"), "Irlanda");
  assert.equal(displayName("South Korea", "place", "es"), "Corea del Sur");
  assert.equal(displayName("rare earths", "material", "es"), "Tierras raras");
  assert.equal(displayName("rare earths", "material", "en"), "Rare earths");
  assert.equal(displayName("Broadcom", "supplier", "es"), "Broadcom");
});
