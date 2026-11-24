// [CODE] The freshness badge's rules (docs/research-live-and-for-everyone.md, idea 1). Pure
// functions, no React, no database, so Node tests them directly (lib/live.test.mts).
//
// Honest "live": the badge only says when each automatic job last finished well
// (pipeline_status, written by pipeline/status.py). Nothing moves unless new data arrived.
//   ok      the job ran when it should have
//   late    the last good run is older than expected (amber): something may be broken
//   closed  the SEC accepts no filings right now (nights, weekends), so no check is due

export type JobKey = "8k-live" | "8k-daily" | "10k-nightly";
export type JobStatus = { job: JobKey; lastOk: string; detail: Record<string, number> };
export type Freshness = "ok" | "late" | "closed";

/** How old a good run may be before the badge turns amber, in hours. */
const LATE_AFTER: Record<JobKey, number> = {
  "8k-live": 2.5, // runs hourly at :20; GitHub can start a run late
  "8k-daily": 30, // once a day
  "10k-nightly": 30,
};

/** New York time parts for a moment (EDGAR's clock), whatever the visitor's time zone. */
function newYork(now: Date): { day: number; hour: number } {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York",
    weekday: "short",
    hour: "numeric",
    hourCycle: "h23",
  }).formatToParts(now);
  const wd = parts.find((p) => p.type === "weekday")!.value;
  const hour = Number(parts.find((p) => p.type === "hour")!.value);
  return { day: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(wd), hour };
}

/** EDGAR accepts filings 06:00-22:00 New York time, Monday to Friday (holidays not modelled). */
export function secOpen(now: Date): boolean {
  const { day, hour } = newYork(now);
  return day >= 1 && day <= 5 && hour >= 6 && hour < 22;
}

export function freshness(s: Pick<JobStatus, "job" | "lastOk">, now: Date): Freshness {
  const hours = (now.getTime() - new Date(s.lastOk).getTime()) / 3_600_000;
  if (s.job === "8k-live" && !secOpen(now)) {
    // Closed now: only "late" if it also missed the last hours of the SEC's open time.
    return hours > 14 + 48 ? "late" : "closed"; // a whole weekend + night is normal
  }
  return hours > LATE_AFTER[s.job] ? "late" : "ok";
}

/** "just now", "14 min ago", "3 h ago", "2 days ago" (the copy file translates the units). */
export function ago(from: string, now: Date): { n: number; unit: "now" | "min" | "h" | "d" } {
  const min = Math.max(0, Math.round((now.getTime() - new Date(from).getTime()) / 60_000));
  if (min < 1) return { n: 0, unit: "now" };
  if (min < 60) return { n: min, unit: "min" };
  if (min < 48 * 60) return { n: Math.round(min / 60), unit: "h" };
  return { n: Math.round(min / 1440), unit: "d" };
}
