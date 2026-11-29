// [EXTERNAL] Cloudflare Worker: an on-time timer for the GitHub jobs (free plan, 1 cron trigger).
// GitHub starts scheduled jobs hours late or skips them when busy (seen 2026-11-28).
// Cloudflare runs this every 10 minutes; it asks GitHub to start the jobs that are due now
// ("workflow_dispatch", the same as the "Run workflow" button). Setup: timer/README.md.

import { dueWorkflows } from "./schedule.ts";

interface Env {
  GITHUB_TOKEN: string; // fine-grained token: this repository only, "Actions: read and write"
  GITHUB_REPO: string; // "owner/name"
}

// One retry after 20 s: a short GitHub hiccup should not cost an hourly run (it has no
// GitHub fallback). A 4xx (bad or expired token) is not retried: it will not fix itself.
async function dispatch(env: Env, workflow: string): Promise<void> {
  try {
    await dispatchOnce(env, workflow);
  } catch (e) {
    if (e instanceof Error && / 4\d\d /.test(e.message)) throw e;
    await new Promise((r) => setTimeout(r, 20_000));
    await dispatchOnce(env, workflow);
  }
}

async function dispatchOnce(env: Env, workflow: string): Promise<void> {
  const res = await fetch(
    `https://api.github.com/repos/${env.GITHUB_REPO}/actions/workflows/${workflow}/dispatches`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.GITHUB_TOKEN}`,
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        "User-Agent": "jobs-timer", // GitHub rejects requests without one
      },
      body: JSON.stringify({ ref: "main" }),
    },
  );
  if (res.status !== 204) {
    // Thrown errors show up in the Worker's logs on Cloudflare. The GitHub fallback
    // schedule and pipeline/job_watch.py still catch a missed run.
    throw new Error(`${workflow}: GitHub answered ${res.status} ${await res.text()}`);
  }
  console.log(`started ${workflow}`);
}

export default {
  async scheduled(controller: ScheduledController, env: Env): Promise<void> {
    const due = dueWorkflows(new Date(controller.scheduledTime));
    const results = await Promise.allSettled(due.map((w) => dispatch(env, w)));
    const failed = results.filter((r) => r.status === "rejected");
    if (failed.length) throw new AggregateError(failed.map((r) => (r as PromiseRejectedResult).reason));
  },

  // No public page: the timer only acts on its schedule.
  async fetch(): Promise<Response> {
    return new Response("Not found", { status: 404 });
  },
};
