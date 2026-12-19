# Things to review later

Small issues that work for now but could be better. Newest first.

- **2026-11-25: first visit to a company page is slow after each deploy.** Only the main pages are
  built ahead of time (`web/lib/prebuild.ts`), so the first visit to any other page waits for Vercel
  to build it: measured 2.4–5.3 s on the live site (later visits ~0.3 s). Possible fix, free: a small
  job that visits every company page right after each deploy ("cache warming"), so no visitor waits.
