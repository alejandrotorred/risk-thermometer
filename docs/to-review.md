# Things to review later

Small issues that work for now but could be better. Newest first.

- **2026-11-25: an 8-K the agent always fails on is retried every night** (pre-push-reviewer).
  `pipeline/event_reader.py` reads the newest unread 8-Ks first and saves nothing on a failure, so
  if 8+ of the newest fail every night, older ones are never reached and each failure uses up to
  11 AI calls. Fix: remember failed attempts (date + reason) and skip them for a few days.

- **2026-11-25: first visit to a company page is slow after each deploy.** Only the main pages are
  built ahead of time (`web/lib/prebuild.ts`), so the first visit to any other page waits for Vercel
  to build it: measured 2.4–5.3 s on the live site (later visits ~0.3 s). Possible fix, free: a small
  job that visits every company page right after each deploy ("cache warming"), so no visitor waits.
