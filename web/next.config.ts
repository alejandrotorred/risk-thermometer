import type { NextConfig } from "next";

// [CODE] Security headers: extra instructions sent with every page that tell the
// browser how to protect the visitor (security review 2026-11-17, fix E).
// Vercel already adds Strict-Transport-Security (HTTPS only), so it is not repeated here.
const securityHeaders = [
  // Never show this site inside a frame on another site (stops "clickjacking").
  // X-Frame-Options is the old rule, frame-ancestors the modern one: we send both.
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
  // Trust the file type we send; never guess it.
  { key: "X-Content-Type-Options", value: "nosniff" },
  // When a visitor follows a link to another site, share only our domain.
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // The site never needs these browser features, so nobody may ask for them.
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), browsing-topics=()" },
];

const nextConfig: NextConfig = {
  async headers() {
    // Search by meaning (decision 008): the model (~23 MB) and runtime (~14 MB) skip the
    // browser's HTTP cache. transformers.js fetches the model twice at once, and on Vercel the
    // two parallel writes to the same HTTP cache entry failed (net::ERR_CACHE_WRITE_FAILURE).
    // transformers.js keeps its own copy in the Cache API, so visitors still download it once.
    const noHttpCache = [{ key: "Cache-Control", value: "no-store" }];
    return [
      { source: "/:path*", headers: securityHeaders },
      { source: "/models/:path*", headers: noHttpCache },
      { source: "/ort/:path*", headers: noHttpCache },
    ];
  },
  // Old addresses (before the 2026-11-28 redesign) keep working: permanent redirects.
  async redirects() {
    const moved = [
      ["/topics", "/risks"],
      ["/methodology", "/method"],
      ["/events", "/now"],
    ];
    return moved.flatMap(([from, to]) => [
      { source: from, destination: to, permanent: true },
      { source: `${from}/:path*`, destination: `${to}/:path*`, permanent: true },
      { source: `/es${from}`, destination: `/es${to}`, permanent: true },
      { source: `/es${from}/:path*`, destination: `/es${to}/:path*`, permanent: true },
    ]);
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
