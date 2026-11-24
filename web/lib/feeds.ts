// [CODE] Atom feeds (docs/research-live-and-for-everyone.md, idea 7): follow new risks in any
// feed reader (Feedly, Inoreader, Thunderbird, Outlook...) with no account and no email.
// Atom is the modern, stricter cousin of RSS; every feed reader understands both.
// This file only turns a list of items into Atom XML. The routes in app/feeds/ fill it.

export type FeedItem = {
  id: string; // a stable, unique address for the item (never changes)
  title: string;
  link: string; // where a click goes
  updated: string; // ISO date or time
  summary?: string;
  category?: string;
};

export type Feed = { id: string; title: string; subtitle: string; link: string; self: string; items: FeedItem[] };

/** Make text safe inside XML: & < > " ' have special meanings there. */
export function esc(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[c]!);
}

/** "2026-11-24" -> "2026-11-24T00:00:00Z": Atom needs a full time. */
export const atomTime = (d: string) => (d.length === 10 ? `${d}T00:00:00Z` : new Date(d).toISOString());

export function toAtom(feed: Feed): string {
  // The feed's "updated" = its newest item (or 1 Jan 2026 for an empty feed, a fixed date,
  // so an empty feed does not look new on every visit).
  const newest = feed.items.map((i) => atomTime(i.updated)).toSorted().at(-1) ?? "2026-01-01T00:00:00Z";
  const entries = feed.items.map((i) => [
    "  <entry>",
    `    <id>${esc(i.id)}</id>`,
    `    <title>${esc(i.title)}</title>`,
    `    <link href="${esc(i.link)}"/>`,
    `    <updated>${atomTime(i.updated)}</updated>`,
    i.category ? `    <category term="${esc(i.category)}"/>` : "",
    i.summary ? `    <summary>${esc(i.summary)}</summary>` : "",
    "  </entry>",
  ].filter(Boolean).join("\n"));
  return [
    '<?xml version="1.0" encoding="utf-8"?>',
    '<feed xmlns="http://www.w3.org/2005/Atom">',
    `  <id>${esc(feed.id)}</id>`,
    `  <title>${esc(feed.title)}</title>`,
    `  <subtitle>${esc(feed.subtitle)}</subtitle>`,
    `  <link href="${esc(feed.link)}"/>`,
    `  <link rel="self" type="application/atom+xml" href="${esc(feed.self)}"/>`,
    `  <updated>${newest}</updated>`,
    "  <author><name>Risk Thermometer</name></author>",
    ...entries,
    "</feed>",
    "",
  ].join("\n");
}

/** "AAPL.xml" -> "AAPL"; anything that is not "<name>.xml" -> null. */
export function feedName(file: string): string | null {
  const m = /^([A-Za-z0-9.\-]{1,40})\.xml$/.exec(file);
  return m ? m[1] : null;
}

/** The HTTP answer for a feed. Cached by browsers and Vercel's CDN for 15 minutes. */
export function atomResponse(xml: string): Response {
  return new Response(xml, {
    headers: {
      "Content-Type": "application/atom+xml; charset=utf-8",
      "Cache-Control": "public, max-age=900, s-maxage=900",
    },
  });
}
