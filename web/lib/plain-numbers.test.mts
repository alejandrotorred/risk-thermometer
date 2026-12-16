// Tests for lib/plain-numbers.ts (run: npm test).
import { test } from "node:test";
import assert from "node:assert/strict";
import { everyPair, oneIn, share } from "./plain-numbers.ts";

test("share: 46 of 78 is almost 6 in 10", () => {
  assert.deepEqual(share(46, 78), { x: 6, den: 10, q: "almost" });
});

test("share: near the top uses twentieths (74 of 78 is 19 in 20)", () => {
  assert.deepEqual(share(74, 78), { x: 19, den: 20, q: "" });
});

test("share: exact halves have no qualifier, small excess says over", () => {
  assert.deepEqual(share(5, 10), { x: 5, den: 10, q: "" });
  assert.deepEqual(share(32, 100), { x: 3, den: 10, q: "over" });
});

test("everyPair: 212 -> 284 is 3 -> 4", () => {
  assert.deepEqual(everyPair(212, 284), [3, 4]);
});

test("everyPair: doubling is 1 -> 2, no change or no data is null", () => {
  assert.deepEqual(everyPair(10, 20), [1, 2]);
  assert.equal(everyPair(10, 10), null);
  assert.equal(everyPair(0, 5), null);
});

test("oneIn: 5 of 983 is about 1 in 200", () => {
  assert.equal(oneIn(5, 983), 200);
  assert.equal(oneIn(1, 7), 7);
  assert.equal(oneIn(0, 10), null);
});

test("share: silly readings are dropped", () => {
  assert.equal(share(1, 78), null); // would be "0 in 20"
  assert.equal(share(77, 78), null); // would be "almost 20 in 20"
  assert.equal(share(78, 78), null);
  assert.equal(share(0, 0), null);
  assert.deepEqual(share(10, 100), { x: 1, den: 10, q: "" });
});

test("oneIn: no '1 in 1'", () => {
  assert.equal(oneIn(5, 6), null);
});
