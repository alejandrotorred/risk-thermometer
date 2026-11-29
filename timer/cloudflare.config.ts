// Cloudflare Worker config for the jobs timer (see README.md). Deploy: cd timer; cf deploy
import { bindings, defineConfig, triggers } from "cf/config";

import * as entrypoint from "./src/index.ts" with { type: "cf-worker" };

export default defineConfig({
  worker: {
    name: "jobs-timer",
    entrypoint,
    compatibilityDate: "2026-11-29",
    // One cron trigger (the free plan allows 5). Every 10 minutes; schedule.ts decides
    // which job, if any, is due. 144 runs a day, far below the free 100,000 requests.
    triggers: [triggers.scheduled({ schedule: "*/10 * * * *" })],
    env: {
      GITHUB_REPO: bindings.text("alejandrotorred/risk-thermometer"),
      // GITHUB_TOKEN is a secret the owner sets once on Cloudflare (README.md). Not declared
      // here, so the Worker can be deployed before the token exists.
    },
  },
});
