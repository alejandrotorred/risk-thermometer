"use client";
// [CODE] Follow a company (docs/research/live-and-for-everyone.md, idea 4). Adds it to the alerts
// watchlist that already lives in this browser (lib/alert-store.ts): no account, nothing sent.
// Followed companies get priority in the alerts and are counted in "Since your last visit".
import { Check, Plus } from "lucide-react";
import { useAlertState } from "@/lib/alert-store";
import { LIVE_COPY } from "@/lib/live-copy";
import type { Locale } from "@/lib/i18n";

export default function FollowButton({ ticker, lang }: { ticker: string; lang: Locale }) {
  const t = LIVE_COPY[lang].follow;
  const [state, update, ready] = useAlertState();
  const on = state.watch.companies.includes(ticker);
  const toggle = () =>
    update((s) => ({
      ...s,
      watch: {
        ...s.watch,
        companies: on ? s.watch.companies.filter((x) => x !== ticker) : [...s.watch.companies, ticker],
      },
    }));
  return (
    <button
      type="button"
      onClick={toggle}
      disabled={!ready}
      aria-pressed={on}
      title={t.hint}
      className="inline-flex min-h-9 w-fit items-center gap-1.5 rounded-full border border-ink px-3 py-1.5 text-sm font-semibold transition-colors hover:bg-off disabled:opacity-50 aria-pressed:bg-ink aria-pressed:text-paper"
    >
      {on ? <Check aria-hidden className="size-4" /> : <Plus aria-hidden className="size-4" />}
      {on ? t.following : t.follow}
    </button>
  );
}
