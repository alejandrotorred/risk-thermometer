"use client";
// [CODE] Two drop-down lists and a button: opens /compare/<a>-vs-<b>. A plain <form>
// underneath, so the choice is a real address that can be shared or bookmarked.
import { useRouter } from "next/navigation";
import { useState } from "react";
import { pairSlug } from "@/lib/compare";
import type { Company } from "@/lib/data";
import { dict, localePath, type Locale } from "@/lib/i18n";

type Props = { lang: Locale; companies: Company[]; a?: string; b?: string };

export default function ComparePicker({ lang, companies, a = "", b = "" }: Props) {
  const t = dict(lang).compare;
  const router = useRouter();
  const [first, setFirst] = useState(a);
  const [second, setSecond] = useState(b);
  const same = first !== "" && first === second;
  const ready = first !== "" && second !== "" && !same;
  const sorted = companies.toSorted((x, y) => x.name.localeCompare(y.name));

  const select = (id: string, label: string, value: string, set: (v: string) => void) => (
    <label htmlFor={id} className="flex min-w-0 flex-1 flex-col gap-1.5 text-sm text-ink-soft">
      {label}
      <select
        id={id}
        value={value}
        onChange={(e) => set(e.target.value)}
        className="min-h-11 w-full rounded-xl border border-line bg-panel px-3 text-base text-ink focus:border-ink focus:outline-none"
      >
        <option value="">—</option>
        {sorted.map((c) => (
          <option key={c.ticker} value={c.ticker}>
            {c.name} ({c.ticker})
          </option>
        ))}
      </select>
    </label>
  );

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (ready) router.push(localePath(lang, `/compare/${pairSlug(first, second)}`));
      }}
      className="flex flex-col gap-3"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        {select("cmp-a", t.pickA, first, setFirst)}
        <span aria-hidden className="hidden pb-3 text-ink-soft sm:block">vs</span>
        {select("cmp-b", t.pickB, second, setSecond)}
        <button
          type="submit"
          disabled={!ready}
          className="min-h-11 shrink-0 rounded-xl bg-ink px-6 font-semibold text-paper transition disabled:opacity-40"
        >
          {t.go}
        </button>
      </div>
      {same && <p role="status" className="text-sm text-heat-4">{t.same}</p>}
    </form>
  );
}
