// [CODE] Tests for lib/countries.ts. Run: npm test.
import { test } from "node:test";
import assert from "node:assert/strict";
import { byTopic, COUNTRIES, countryStats, risers, topicMix, type CountryCount, type CountryHit } from "./countries.ts";

const match = (key: string, text: string) => {
  const re = new RegExp(COUNTRIES.find((c) => c.key === key)!.pattern.source, "i");
  return re.test(text);
};

test("patterns find the country and skip known false hits", () => {
  assert.ok(match("MX", "our plants in Mexico"));
  assert.ok(!match("MX", "a data center in New Mexico"));
  assert.ok(match("IE", "subsidiaries organized in Ireland"));
  assert.ok(!match("IE", "operations in Northern Ireland"));
  assert.ok(match("GB", "the U.K. and the EU"));
  assert.ok(!match("GB", "our mill in British Columbia"));
  assert.ok(match("KR", "suppliers in South Korea"));
  assert.ok(match("KR", "Korea and Japan"));
  assert.ok(!match("KR", "sanctions on North Korea"));
  assert.ok(match("KP", "sanctions on North Korea"));
  assert.ok(!match("TR", "turkey products sold at Thanksgiving"));
  assert.ok(match("TR", "operations in Türkiye"));
  assert.ok(!match("IN", "our facility in Indiana"));
  assert.ok(match("CN", "fine china and porcelain")); // known limit: matching ignores case, so the dishes count too (rare in 10-Ks)
  assert.equal(COUNTRIES.length <= 40, true); // check_theme_patterns allows at most 40 per call
  assert.equal(new Set(COUNTRIES.map((c) => `${c.x},${c.y}`)).size, COUNTRIES.length); // no two tiles on one spot
});

test("patterns obey the database safety check (no quantified groups, no backreferences)", () => {
  for (const c of COUNTRIES) {
    assert.ok(!/\\[1-9k]/.test(c.pattern.source), c.key);
    assert.ok(!/\)[*+{?]/.test(c.pattern.source), c.key);
    assert.ok(c.pattern.source.length <= 300, c.key);
  }
});

const hit = (country: string, ticker: string, extra: Partial<CountryHit> = {}): CountryHit => ({
  country, ticker, status: "unchanged", nFilings: 2, topics: ["supply-chain"], paragraphId: Math.floor(Math.random() * 1e6), chars: 400, ...extra,
});
const count = (country: string, ticker: string, rank: 1 | 2): CountryCount => ({ country, ticker, rank, mentions: 1 });

test("companies, shares, new text, before / after and topic mix", () => {
  const d = countryStats(
    [
      hit("TW", "NVDA", { paragraphId: 1, topics: ["supply-chain", "geopolitics"] }),
      hit("TW", "NVDA", { paragraphId: 2, status: "new", topics: ["geopolitics"] }),
      hit("TW", "AAPL", { paragraphId: 3 }),
      hit("TW", "NEWCO", { paragraphId: 4, status: "new", nFilings: 1 }), // first 10-K: "new" means nothing
      hit("IE", "AAPL", { paragraphId: 5, topics: ["tax", "other"] }),
    ],
    [count("TW", "NVDA", 1), count("TW", "NVDA", 2), count("TW", "AAPL", 1), count("IE", "AAPL", 2)],
    { NVDA: "Technology", AAPL: "Technology", NEWCO: "Industrials" },
    10, 8,
  );
  const tw = d.stats[0];
  assert.equal(tw.key, "TW");
  assert.deepEqual(tw.companies, ["AAPL", "NEWCO", "NVDA"]);
  assert.equal(tw.share, 0.3);
  assert.equal(tw.paragraphs, 4);
  assert.equal(tw.newParagraphs, 1);
  assert.deepEqual(tw.newCompanies, ["NVDA"]);
  assert.deepEqual([tw.before, tw.after, tw.started, tw.stopped], [1, 2, ["AAPL"], []]);
  assert.deepEqual(tw.sectors, { Technology: 2, Industrials: 1 });
  assert.equal(tw.quoteId, 2); // new text is quoted first
  assert.deepEqual(topicMix(tw, 2), [{ slug: "supply-chain", share: 0.75 }, { slug: "geopolitics", share: 0.5 }]);

  const ie = d.stats.find((s) => s.key === "IE")!;
  assert.deepEqual(ie.topics, { tax: 1 }); // "other" is internal only
  assert.deepEqual([ie.before, ie.after, ie.stopped], [1, 0, ["AAPL"]]);

  assert.deepEqual(byTopic(d, "supply-chain").map((x) => x.key), ["TW"]);
  assert.deepEqual(risers(d).map((s) => s.key), ["TW"]);
  assert.equal(d.stats.find((s) => s.key === "BR")!.companies.length, 0); // countries without hits stay, at zero
});
