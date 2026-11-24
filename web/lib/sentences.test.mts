// Tests for lib/sentences.ts (run: npm test).
import { test } from "node:test";
import assert from "node:assert/strict";
import { sentenceDiff, splitSentences, summarize } from "./sentences.ts";

test("split keeps abbreviations inside one sentence", () => {
  const s = splitSentences("Apple Inc. sells in the U.S. and abroad. Demand may fall. See Note 4.");
  assert.deepEqual(s, ["Apple Inc. sells in the U.S. and abroad.", "Demand may fall.", "See Note 4."]);
});

test("labels added, removed, same, expanded, tightened and reworded", () => {
  const old =
    "We rely on suppliers in Asia. " +
    "Tariffs could raise our costs. " +
    "Our business depends on a small number of customers who buy most of our products every year. " +
    "COVID-19 hurt demand in 2021. " +
    "Competition is strong in all of our markets.";
  const neu =
    "We rely on suppliers in Asia. " +
    "Tariffs and export controls on chips sold to China could raise our costs and reduce our sales. " +
    "Our business depends on a few customers. " +
    "Competition is intense in all of our markets. " +
    "New AI rules may limit our products.";
  const c = sentenceDiff(old, neu);
  const kinds = c.map((x) => x.kind);
  assert.deepEqual(kinds, ["same", "expanded", "tightened", "removed", "reworded", "added"]);
  assert.equal(c[3].text, "COVID-19 hurt demand in 2021.");
  const s = summarize(c);
  assert.equal(s.added, 1);
  assert.equal(s.removed, 1);
  assert.equal(s.same, 1);
});

test("identical texts give only same sentences", () => {
  const t = "One risk. Another risk.";
  assert.ok(sentenceDiff(t, t).every((x) => x.kind === "same"));
});
