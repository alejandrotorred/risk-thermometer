// [CODE] Which GitHub workflow is due at a given minute (UTC). Pure function: no network,
// so it is easy to test (schedule.test.ts). The Worker (index.ts) runs every 10 minutes and
// starts whatever this returns. Keep the times in step with the comments in
// .github/workflows/*.yml (GitHub's own "schedule" there is only a late fallback now).

export type Job = { workflow: string; due: (t: Date) => boolean };

const at = (t: Date, hour: number, minute: number) =>
  t.getUTCHours() === hour && t.getUTCMinutes() === minute;

export const JOBS: Job[] = [
  // Every morning 09:00 UTC, after the SEC's nightly index update.
  { workflow: "events-daily.yml", due: (t) => at(t, 9, 0) },
  // Every day 10:30 UTC, after the 8-K job.
  { workflow: "tenk-nightly.yml", due: (t) => at(t, 10, 30) },
  // Sunday 06:00 UTC.
  { workflow: "backup-weekly.yml", due: (t) => t.getUTCDay() === 0 && at(t, 6, 0) },
  // Hourly at :20 while EDGAR accepts filings (06:00-22:00 New York, Mon-Fri):
  // 10:00-23:59 UTC Mon-Fri, plus 00:00-03:59 UTC Tue-Sat (the New York evening).
  {
    workflow: "events-live.yml",
    due: (t) => {
      if (t.getUTCMinutes() !== 20) return false;
      const h = t.getUTCHours();
      const d = t.getUTCDay(); // 0 = Sunday
      return (h >= 10 && d >= 1 && d <= 5) || (h <= 3 && d >= 2 && d <= 6);
    },
  },
];

export function dueWorkflows(t: Date): string[] {
  return JOBS.filter((j) => j.due(t)).map((j) => j.workflow);
}
