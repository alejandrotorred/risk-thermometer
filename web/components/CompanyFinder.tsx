"use client";
// [CODE] Homepage "Which company are you curious about?": type a name or ticker, pick a match,
// land on the company page. Enter opens the first match. Popular companies sit underneath.
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import CompanyLogo from "@/components/CompanyLogo";
import { localePath, type Locale } from "@/lib/i18n";

type Co = { ticker: string; name: string };
type Texts = { title: string; label: string; placeholder: string; go: string; popular: string; none: string };

/** Ticker that starts with the text first, then names that start with it, then names that contain it. */
export function matchCompanies(companies: Co[], q: string, max = 6): Co[] {
  const s = q.trim().toLowerCase();
  if (!s) return [];
  const rank = (c: Co) =>
    c.ticker.toLowerCase() === s ? 0
    : c.ticker.toLowerCase().startsWith(s) ? 1
    : c.name.toLowerCase().startsWith(s) ? 2
    : c.name.toLowerCase().includes(s) ? 3
    : 9;
  return companies
    .map((c) => ({ c, r: rank(c) }))
    .filter((x) => x.r < 9)
    .sort((a, b) => a.r - b.r || a.c.name.localeCompare(b.c.name))
    .slice(0, max)
    .map((x) => x.c);
}

export default function CompanyFinder({ companies, popular, lang, t }: { companies: Co[]; popular: Co[]; lang: Locale; t: Texts }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const hits = useMemo(() => matchCompanies(companies, q), [companies, q]);
  const href = (c: Co) => localePath(lang, `/company/${c.ticker}`);

  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-xl font-semibold tracking-tight">{t.title}</h2>
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          if (hits[0]) router.push(href(hits[0]));
        }}
        className="flex gap-2"
      >
        <label htmlFor="find-co" className="sr-only">{t.label}</label>
        <input
          id="find-co"
          type="search"
          value={q}
          autoComplete="off"
          placeholder={t.placeholder}
          onChange={(e) => setQ(e.target.value)}
          className="min-h-11 min-w-0 flex-1 rounded-md border border-line bg-paper px-3.5 text-ink placeholder:text-ink-soft/70 focus:border-ink-soft"
        />
        <button type="submit" className="min-h-11 rounded-md bg-ink px-4 text-sm font-semibold text-paper hover:opacity-90">
          {t.go}
        </button>
      </form>

      {q.trim() && (
        <ul aria-live="polite" className="flex flex-col">
          {hits.length === 0 && <li className="text-sm text-ink-soft">{t.none}</li>}
          {hits.map((c) => (
            <li key={c.ticker}>
              <Link href={href(c)} className="flex items-center justify-between gap-4 rounded-md px-2 py-1.5 hover:bg-off">
                <span className="flex items-center gap-2.5">
                  <CompanyLogo ticker={c.ticker} className="size-5" />
                  {c.name}
                </span>
                <span className="text-xs font-semibold tracking-wide text-ink-soft">{c.ticker}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm text-ink-soft">{t.popular}:</span>
        {popular.map((c) => (
          <Link
            key={c.ticker}
            href={href(c)}
            className="flex min-h-9 items-center gap-1.5 rounded-full border border-line px-3 text-sm font-medium transition-colors hover:border-ink"
          >
            <CompanyLogo ticker={c.ticker} className="size-4" />
            {c.name}
          </Link>
        ))}
      </div>
    </div>
  );
}
