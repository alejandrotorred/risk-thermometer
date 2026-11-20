// [CODE] Tests for lib/search.ts. Run: npm test.
import { test } from "node:test";
import assert from "node:assert/strict";
import { byCompany, DIMS, highlight, keywords, parseRequest, strengthOf, toPgVector, type SearchHit } from "./search.ts";

const unit = (): number[] => {
  const v = Array.from({ length: DIMS }, (_, i) => Math.sin(i + 1));
  const n = Math.sqrt(v.reduce((s, x) => s + x * x, 0));
  return v.map((x) => x / n);
};

test("only a 384-number, length-1 vector is accepted", () => {
  assert.equal(parseRequest({ vector: unit() }).ok, true);
  assert.deepEqual(parseRequest(null), { ok: false, error: "body" });
  assert.deepEqual(parseRequest({ vector: unit().slice(1) }), { ok: false, error: "vector" });
  assert.deepEqual(parseRequest({ vector: unit().map((x) => x * 2) }), { ok: false, error: "vector" });
  assert.deepEqual(parseRequest({ vector: [...unit().slice(1), Number.NaN] }), { ok: false, error: "vector" });
  assert.deepEqual(parseRequest({ vector: unit().map(String) }), { ok: false, error: "vector" });
  assert.deepEqual(parseRequest({ text: "the question" }), { ok: false, error: "vector" });
});

test("filters are checked, empty ones dropped", () => {
  const ok = parseRequest({ vector: unit(), ticker: "BRK-B", topic: "supply-chain", sector: "Consumer staples", extra: "x" });
  assert.equal(ok.ok, true);
  if (ok.ok) {
    assert.deepEqual([ok.req.ticker, ok.req.topic, ok.req.sector], ["BRK-B", "supply-chain", "Consumer staples"]);
    assert.equal("extra" in ok.req, false);
  }
  assert.equal(parseRequest({ vector: unit(), ticker: "" }).ok, true);
  assert.deepEqual(parseRequest({ vector: unit(), ticker: "aapl; drop" }), { ok: false, error: "ticker" });
  assert.deepEqual(parseRequest({ vector: unit(), topic: "Supply Chain" }), { ok: false, error: "topic" });
  assert.deepEqual(parseRequest({ vector: unit(), sector: "<script>" }), { ok: false, error: "sector" });
});

test("vector text form and strength bands", () => {
  assert.equal(toPgVector([0.5, -0.25]), "[0.500000,-0.250000]");
  assert.equal(strengthOf(0.6), "strong");
  assert.equal(strengthOf(0.4), "good");
  assert.equal(strengthOf(0.2), "weak");
});

test("keywords and highlighting", () => {
  assert.deepEqual(keywords("What does Nvidia say about Taiwan?"), ["nvidia", "taiwan"]);
  const parts = highlight("Our suppliers in Taiwan, and Taiwanese law.", ["taiwan"]);
  assert.deepEqual(parts.filter((p) => p.hit).map((p) => p.text), ["Taiwan", "Taiwanese"]);
  assert.equal(parts.map((p) => p.text).join(""), "Our suppliers in Taiwan, and Taiwanese law.");
  assert.deepEqual(highlight("abc", []), [{ text: "abc", hit: false }]);
  assert.deepEqual(highlight("a (b) c", ["(b"]).map((p) => p.text).join(""), "a (b) c"); // regex characters are safe
});

test("results grouped by company, best match first", () => {
  const hit = (ticker: string, similarity: number) => ({ ticker, name: ticker, similarity }) as SearchHit;
  assert.deepEqual(byCompany([hit("A", 0.4), hit("B", 0.6), hit("A", 0.5)]), [
    { ticker: "B", name: "B", count: 1, best: 0.6 },
    { ticker: "A", name: "A", count: 2, best: 0.5 },
  ]);
});
