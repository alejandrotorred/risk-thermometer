"use client";
// [CODE] Supply-chain page: "Who depends on whom" (pipeline/supply_mapper.py). Every name the
// companies' risk sections mention, most companies first, as a bar of company chips; picking a
// name shows each company's dependency, role and exact quote.
import Link from "next/link";
import { useState } from "react";
import { DepChip } from "@/components/SupplyMap";
import { localePath, type Locale } from "@/lib/i18n";
import { displayName, KIND_ORDER, type NetworkNode, type SupplyKind } from "@/lib/supply-map";
import { supplyCopy } from "@/lib/supply-map-copy";

const FIRST = 12;

export default function SupplyNetwork({
  nodes,
  mapped,
  names,
  lang,
}: {
  nodes: NetworkNode[];
  mapped: number; // companies whose 10-K was mapped
  names: Record<string, string>; // ticker -> company name
  lang: Locale;
}) {
  const t = supplyCopy(lang);
  const [kind, setKind] = useState<SupplyKind | null>(null);
  const [all, setAll] = useState(false);
  const shown = nodes.filter((n) => !kind || n.kind === kind);
  const [open, setOpen] = useState<string | null>(shown[0]?.entity ?? null);
  const picked = nodes.find((n) => n.entity === open);
  const max = Math.max(1, ...nodes.map((n) => n.companies.length));
  const kinds = KIND_ORDER.filter((k) => nodes.some((n) => n.kind === k));
  if (!nodes.length) return null;

  return (
    <section id="network" aria-labelledby="network-h" className="flex scroll-mt-24 flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h2 id="network-h" className="text-[clamp(32px,5vw,48px)] leading-none">{t.network.title}</h2>
        <p className="max-w-[70ch] text-lg text-ink-soft">{t.network.intro(mapped)}</p>
      </div>

      <div className="flex flex-wrap gap-2" role="group">
        {[null, ...kinds].map((k) => (
          <button
            key={k ?? "all"}
            type="button"
            aria-pressed={kind === k}
            onClick={() => setKind(k)}
            className={`rounded-full border px-3 py-1.5 text-sm ${kind === k ? "border-ink bg-ink text-paper" : "border-line hover:border-ink/50"}`}
          >
            {k ? t.kind[k] : t.network.filterAll}
          </button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-2">
          <ol className="flex flex-col gap-1.5">
            {(all ? shown : shown.slice(0, FIRST)).map((n) => {
              const on = n.entity === open;
              return (
                <li key={n.entity}>
                  <button
                    type="button"
                    aria-pressed={on}
                    onClick={() => setOpen(n.entity)}
                    className={`grid w-full grid-cols-[minmax(7rem,9rem)_minmax(0,1fr)] items-center gap-3 rounded-xl border px-3 py-2 text-left ${
                      on ? "border-ink bg-panel" : "border-transparent hover:border-line"
                    }`}
                  >
                    <span className="truncate font-semibold">{displayName(n.entity, n.kind, lang)}</span>
                    <span className="flex min-w-0 items-center gap-2">
                      {/* The bar: one segment per company, dark = only source. */}
                      <span className="flex h-3 min-w-0 gap-px" style={{ width: `${(n.companies.length / max) * 100}%` }} aria-hidden>
                        {n.companies.map((l) => (
                          <span
                            key={l.ticker}
                            className="h-full flex-1 rounded-[2px]"
                            style={{ background: l.dependency === "sole" ? "var(--heat-5)" : l.dependency === "key" ? "var(--heat-3)" : "var(--line)" }}
                          />
                        ))}
                      </span>
                      <span className="shrink-0 text-sm text-ink-soft tabular-nums">{n.companies.length}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
          {shown.length > FIRST && (
            <button type="button" onClick={() => setAll(!all)} className="w-fit text-sm underline underline-offset-4">
              {all ? t.network.showLess : t.network.showAll(shown.length)}
            </button>
          )}
          <p className="flex flex-wrap gap-3 text-xs text-ink-soft">
            {(["sole", "key", "named"] as const).map((d) => (
              <span key={d} className="flex items-center gap-1.5">
                <span className="size-2.5 rounded-[2px]" style={{ background: d === "sole" ? "var(--heat-5)" : d === "key" ? "var(--heat-3)" : "var(--line)" }} />
                {t.dep[d]}
              </span>
            ))}
          </p>
        </div>

        <div aria-live="polite" className="flex flex-col gap-4 rounded-2xl border border-line bg-panel p-5">
          {picked ? (
            <>
              <div className="flex flex-col gap-1">
                <h3 className="font-display text-2xl leading-tight font-medium">{displayName(picked.entity, picked.kind, lang)}</h3>
                <p className="text-sm text-ink-soft">
                  {t.kind[picked.kind]} · {t.network.companies(picked.companies.length)}
                  {picked.sole > 0 && ` · ${t.network.sole(picked.sole)}`}
                </p>
              </div>
              <ul className="flex max-h-[34rem] flex-col gap-4 overflow-y-auto pr-1">
                {picked.companies.map((l) => (
                  <li key={l.ticker} className="flex flex-col gap-1.5 border-t border-line pt-3 first:border-t-0 first:pt-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link href={localePath(lang, `/company/${l.ticker}`)} className="font-semibold underline-offset-4 hover:underline">
                        {names[l.ticker] ?? l.ticker}
                      </Link>
                      <DepChip dep={l.dependency} lang={lang} />
                    </div>
                    <p className="text-[15px]">{l.role[lang]}</p>
                    <blockquote className="border-l-2 border-line pl-3 text-sm text-ink-soft italic">
                      “{l.quote}” <span className="not-italic">({t.quoteLabel} {l.year})</span>
                    </blockquote>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="text-ink-soft">{t.network.pick}</p>
          )}
        </div>
      </div>
      <p className="text-xs text-ink-soft">{t.aiNote}</p>
    </section>
  );
}
