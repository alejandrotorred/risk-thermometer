"use client";
// [CODE] The freshness badge (docs/research/live-and-for-everyone.md, idea 1): when each automatic
// job last finished well, as "checked 14 min ago". Honest "live": the clock text updates every
// 30 seconds, and the page asks the server again every 5 minutes while the tab is visible
// (router.refresh); the server's data is at most 15 minutes old ("live" in next.config.ts). Nothing else moves: no fake counters, no pulsing for decoration.
//  teal dot  on time · amber dot  late (something may be broken) · grey dot  SEC closed now
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ago, freshness, secOpen, type Freshness, type JobKey, type JobStatus } from "@/lib/live";
import { LIVE_COPY } from "@/lib/live-copy";
import { localePath, type Locale } from "@/lib/i18n";

const DOT: Record<Freshness, string> = { ok: "var(--ink-3)", late: "var(--ink)", closed: "var(--line)" };
const ORDER: JobKey[] = ["8k-live", "8k-daily", "10k-nightly"];


/** The current time, read only in the browser (the page is pre-built), ticking every 30 s. */
function useClock(fallback: string): Date {
  // null until the browser runs the effect: the pre-built page must not read the clock.
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const id = setInterval(tick, 30_000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, []);
  return now === null ? new Date(fallback) : new Date(now);
}

export default function LiveStatus({
  jobs,
  lang,
  only,
  className = "",
}: {
  jobs: JobStatus[];
  lang: Locale;
  only?: JobKey[];
  className?: string;
}) {
  const t = LIVE_COPY[lang].badge;
  const router = useRouter();
  const newest = jobs.map((j) => j.lastOk).toSorted().at(-1) ?? "2026-01-01T00:00:00Z";
  const now = useClock(newest);

  // Ask again every 5 minutes, only while someone is looking (server data: at most 15 min old).
  useEffect(() => {
    const id = setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, 5 * 60_000);
    return () => clearInterval(id);
  }, [router]);

  const list = ORDER.filter((k) => !only || only.includes(k)).flatMap((k) => jobs.filter((j) => j.job === k));
  if (list.length === 0) return null;
  const live = list.find((j) => j.job === "8k-live");

  return (
    <div className={`text-sm text-ink-soft ${className}`} aria-label={t.label}>
      <ul className="flex flex-wrap gap-x-5 gap-y-1.5">
        {list.map((j) => {
          const f = freshness(j, now);
          const a = ago(j.lastOk, now);
          return (
            <li key={j.job} className="flex items-center gap-2" title={t.state[f]}>
              <span aria-hidden className="size-2.5 shrink-0 rounded-full" style={{ background: DOT[f] }} />
              <span>
                <b className="font-semibold text-ink">{t.jobs[j.job]}</b>{" "}
                <time dateTime={j.lastOk} suppressHydrationWarning>
                  {t.checked(t.ago(a.n, a.unit))}
                </time>
                {f === "late" && <span className="ml-1 font-medium text-ink underline decoration-ink underline-offset-2">· {t.state.late}</span>}
              </span>
            </li>
          );
        })}
      </ul>
      {live && freshness(live, now) !== "late" && (
        <p className="mt-1.5 text-xs" suppressHydrationWarning>
          {secOpen(now) ? t.open : t.state.closed}{" "}
          <Link href={localePath(lang, "/method")} className="underline decoration-line underline-offset-4 hover:decoration-ink">
            {t.how}
          </Link>
        </p>
      )}
    </div>
  );
}
