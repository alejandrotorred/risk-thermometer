// Which pages are built ahead of time ("at build") and which are built on their first visit.
// Every deployment keeps a full copy of the pre-built pages, and the free Vercel plan has
// 10 GB for all copies. One company page is ~1 MB (x2 languages), so building all of them
// filled the 10 GB after ~30 deployments (2026-11-24). Pages not listed here still work:
// the first visitor waits ~1-2 s, then Vercel keeps the page for everyone after.

/** Homepage "popular" chips: the companies most people look at first. */
export const POPULAR = ["NVDA", "AAPL", "MSFT", "AMZN", "TSLA", "KO"];

/** How many of the suggested comparison pairs (lib/compare.ts SUGGESTED) are pre-built. */
export const PREBUILT_PAIRS = 6;

/** How many of the newest alerts are pre-built. */
export const PREBUILT_ALERTS = 20;
