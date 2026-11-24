// Tests for lib/affects.ts (run: npm test).
import { test } from "node:test";
import assert from "node:assert/strict";
import { affects, countryTopics, groupOf, levelOf, type GridLike } from "./affects.ts";

const grid: GridLike = {
  companies: [
    { ticker: "AAA", name: "A", sector: "Tech" },
    { ticker: "BBB", name: "B", sector: "Tech" },
    { ticker: "CCC", name: "C", sector: "Food" },
    { ticker: "DDD", name: "D", sector: "Food" },
  ],
  topics: [
    { slug: "cyber", name: "Cyber" },
    { slug: "tariffs", name: "Tariffs" },
    { slug: "other", name: "Other" },
  ],
  mentions: { cyber: ["AAA", "BBB", "CCC", "DDD"], tariffs: ["CCC", "DDD", "AAA"] },
  added: { cyber: ["AAA", "BBB"], tariffs: ["CCC"] },
};

test("group = the sector plus picked companies, unknown tickers dropped", () => {
  assert.deepEqual(groupOf(grid, "Tech", ["CCC", "ZZZ"]), ["AAA", "BBB", "CCC"]);
  assert.deepEqual(groupOf(grid, null, ["DDD"]), ["DDD"]);
  assert.deepEqual(groupOf(grid, null, []), []);
});

test("levels need a 15-point gap", () => {
  assert.equal(levelOf(0.7, 0.5), "more");
  assert.equal(levelOf(0.6, 0.5), "same");
  assert.equal(levelOf(0.3, 0.5), "less");
});

test("affects counts added text in the group and compares with everyone", () => {
  const r = affects(grid, ["AAA", "BBB"]);
  assert.equal(r.length, 2); // "other" is never shown
  assert.equal(r[0].slug, "cyber");
  assert.equal(r[0].added, 2);
  assert.equal(r[0].share, 1);
  assert.equal(r[0].allShare, 0.5);
  assert.equal(r[0].level, "more");
  assert.equal(r[1].slug, "tariffs");
  assert.equal(r[1].added, 0);
  assert.equal(r[1].mentioned, 1);
  assert.equal(r[1].level, "less");
  assert.deepEqual(affects(grid, []), []);
});

test("country topics: top labels, 'other' left out", () => {
  assert.deepEqual(countryTopics({ other: 99, tax: 5, "supply-chain": 9, cyber: 1 }), ["supply-chain", "tax"]);
});
