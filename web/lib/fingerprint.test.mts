// Tests for lib/fingerprint.ts (run: npm test).
import { test } from "node:test";
import assert from "node:assert/strict";
import { longest, maxFresh, petalLength, petalsOf } from "./fingerprint.ts";

const TOPICS = [
  { slug: "tax", name: "Tax", step: 1 as const },
  { slug: "artificial-intelligence", name: "AI", step: 5 as const },
  { slug: "supply-chain", name: "Supply chain", step: 3 as const },
];

test("petals come in a fixed order and count only new + rewritten text as fresh", () => {
  const body = [
    { status: "new", topics: ["artificial-intelligence"] },
    { status: "changed", topics: ["artificial-intelligence", "supply-chain"] },
    { status: "unchanged", topics: ["supply-chain"] },
    { status: "minor", topics: ["supply-chain"] },
  ];
  const petals = petalsOf(body, TOPICS);
  assert.deepEqual(petals.map((p) => p.slug), ["artificial-intelligence", "supply-chain", "tax"]);
  assert.deepEqual(petals.map((p) => [p.fresh, p.total]), [[2, 2], [1, 3], [0, 0]]);
  assert.equal(maxFresh(petals), 2);
});

test("petal length: 0 when nothing new, square root up to 1", () => {
  assert.equal(petalLength(0, 10), 0);
  assert.equal(petalLength(3, 0), 0);
  assert.equal(petalLength(10, 10), 1);
  assert.ok(petalLength(1, 100) > 0.18 && petalLength(1, 100) < 0.3);
  assert.equal(petalLength(50, 10), 1); // never longer than the scale
});

test("longest skips topics with no new text", () => {
  const petals = petalsOf([{ status: "new", topics: ["tax"] }], TOPICS);
  assert.deepEqual(longest(petals).map((p) => p.slug), ["tax"]);
});
