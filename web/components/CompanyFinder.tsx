"use client";
// [CODE] Homepage "Which company are you curious about?": type a name or ticker, pick a match,
// land on the company page. Enter opens the first match. Popular companies sit underneath.
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import CompanyLogo from "@/components/CompanyLogo";
import { localePath, type Locale } from "@/lib/i18n";

type Co = { ticker: string; name: string };
type Texts = { title: string; hint?: string; label: string; placeholder: string; go: string; popular: string; none: string };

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
      <h2 className="text-[clamp(30px,3.6vw,44px)] leading-[1.1]">{t.title}</h2>
      {/* One use case for the company brief (docs/proposal-direction-2026-12.md, step 3). */}
      {t.hint && <p className="mt-2 text-ink-2">{t.hint}</p>}
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          if (hits[0]) router.push(href(hits[0]));
        }}
        className="mt-2 flex flex-wrap gap-2"
      >
        <label htmlFor="find-co" className="sr-only">{t.label}</label>
        <input
          id="find-co"
          type="search"
          value={q}
          autoComplete="off"
          placeholder={t.placeholder}
          onChange={(e) => setQ(e.target.value)}
          className="min-h-13 min-w-0 flex-[1_1_240px] rounded-[2px] border border-ink bg-raised px-4 text-[17px] text-ink placeholder:text-ink-3"
        />
        <button type="submit" className="min-h-13 rounded-[2px] bg-ink px-6 font-medium text-paper hover:bg-ink-2">
          {t.go}
        </button>
      </form>

      {q.trim() && (
        <ul aria-live="polite" className="flex flex-col">
          {hits.length === 0 && <li className="text-sm text-ink-soft">{t.none}</li>}
          {hits.map((c) => (
            <li key={c.ticker}>
              <Link href={href(c)} className="flex min-h-11 items-center justify-between gap-4 border-b border-rule px-1 hover:bg-band">
                <span className="flex items-center gap-2.5">
                  <CompanyLogo ticker={c.ticker} className="size-5" />
                  {c.name}
                </span>
                <span className="font-mono text-xs tracking-[0.06em] text-ink-3">{c.ticker}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {/* Popular names as plain text links (no pills). */}
      <p className="flex flex-wrap items-center gap-x-1 text-[15px] text-ink-2">
        <span>{t.popular}:</span>
        {popular.map((c, i) => (
          <span key={c.ticker}>
            <Link href={href(c)} className="inline-flex min-h-11 items-center text-ink underline decoration-rule underline-offset-4 hover:decoration-ink">
              {c.name}
            </Link>
            {i < popular.length - 1 && ","}
          </span>
        ))}
      </p>
    </div>
  );
}
