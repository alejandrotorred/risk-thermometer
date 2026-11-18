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
    return [{ source: "/:path*", headers: securityHeaders }];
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
