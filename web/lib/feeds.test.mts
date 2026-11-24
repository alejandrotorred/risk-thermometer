// Tests for lib/feeds.ts (run: npm test).
import { test } from "node:test";
import assert from "node:assert/strict";
import { esc, feedName, toAtom } from "./feeds.ts";

test("special characters are escaped", () => {
  assert.equal(esc(`AT&T <b> "x" 'y'`), "AT&amp;T &lt;b&gt; &quot;x&quot; &apos;y&apos;");
});

test("a feed has its items, newest time and self link", () => {
  const xml = toAtom({
    id: "https://x/feeds/all.xml", title: "T", subtitle: "S", link: "https://x", self: "https://x/feeds/all.xml",
    items: [
      { id: "a", title: "Apple & co", link: "https://x/a", updated: "2026-11-20" },
      { id: "b", title: "B", link: "https://x/b", updated: "2026-11-23", summary: "<sum>", category: "8-K" },
    ],
  });
  assert.match(xml, /^<\?xml version="1.0" encoding="utf-8"\?>/);
  assert.match(xml, /<updated>2026-11-23T00:00:00Z<\/updated>\n  <author>/);
  assert.match(xml, /<title>Apple &amp; co<\/title>/);
  assert.match(xml, /<summary>&lt;sum&gt;<\/summary>/);
  assert.match(xml, /rel="self" type="application\/atom\+xml"/);
  assert.equal(xml.match(/<entry>/g)?.length, 2);
});

test("an empty feed is still valid and does not look new", () => {
  const xml = toAtom({ id: "i", title: "T", subtitle: "S", link: "l", self: "s", items: [] });
  assert.match(xml, /<updated>2026-01-01T00:00:00Z<\/updated>/);
  assert.doesNotMatch(xml, /<entry>/);
});

test("only <name>.xml file names are accepted", () => {
  assert.equal(feedName("AAPL.xml"), "AAPL");
  assert.equal(feedName("1.05.xml"), "1.05");
  assert.equal(feedName("supply-chain.xml"), "supply-chain");
  assert.equal(feedName("AAPL"), null);
  assert.equal(feedName("../x.xml"), null);
  assert.equal(feedName("a b.xml"), null);
});
