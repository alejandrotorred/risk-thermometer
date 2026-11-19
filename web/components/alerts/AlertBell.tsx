"use client";
// [CODE] The bell in the header: a link to /alerts with the number of unread alerts that pass
// the visitor's preferences. The count is worked out in the browser (lib/alert-store.ts).
import { Bell } from "lucide-react";
import Link from "next/link";
import { useAlertState, useNow } from "@/lib/alert-store";
import { unreadCount, type Alert } from "@/lib/alerts";
import { dict, localePath, type Locale } from "@/lib/i18n";

export default function AlertBell({ lang, alerts }: { lang: Locale; alerts: Alert[] }) {
  const [state, , ready] = useAlertState();
  const now = useNow(alerts[0]?.eventDate ?? "2026-01-01");
  const n = ready ? unreadCount(alerts, state, now) : 0;
  const label = dict(lang).alerts.bell(n);
  return (
    <Link
      href={localePath(lang, "/alerts")}
      aria-label={label}
      title={label}
      className="relative grid size-9 shrink-0 place-items-center rounded-full border border-line text-ink-soft hover:border-ink/50 hover:text-ink"
    >
      <Bell className="size-4" aria-hidden />
      {n > 0 && (
        <span
          aria-hidden
          className="absolute -top-1.5 -right-1.5 min-w-5 rounded-full bg-heat-4 px-1 text-center text-[11px] leading-5 font-semibold text-paper tabular-nums"
        >
          {n > 99 ? "99+" : n}
        </span>
      )}
    </Link>
  );
}
