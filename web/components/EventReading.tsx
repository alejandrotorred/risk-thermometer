// [AI] + [CODE] One risk 8-K as read by the AI agent (pipeline/event_reader.py): what happened, why
// it matters, the 8-K's own words, and "did they warn about it before?" with the 10-K's own words.
// "How the AI read it" lists the agent's steps (which documents, which searches), so anyone can see
// the work. Quotes are exact source text (the pipeline checks them); the rest is labelled as AI.
import { ArrowUpRight, ChevronDown, Sparkles } from "lucide-react";
import type { EventReading as Reading } from "@/lib/timeline";
import { TIMELINE_COPY } from "@/lib/timeline-copy";
import type { Locale } from "@/lib/i18n";

// "Warned before?" in ink tones only: a warning in the 10-K is not a risk level, so no heat colours.
const WARNED_STYLE = {
  yes: "bg-ink text-paper border-ink",
  partly: "border-ink text-ink",
  no: "border-line text-ink-soft",
} as const;

export default function EventReading({
  r,
  lang,
}: {
  r: Reading;
  lang: Locale;
}) {
  const t = TIMELINE_COPY[lang].reading;
  return (
    <div className="flex flex-col gap-4 border-t border-line pt-4">
      <p className="inline-flex w-fit items-center gap-1.5 rounded-full border border-line px-2.5 py-0.5 text-xs text-ink-soft">
        <Sparkles aria-hidden className="size-3.5" />
        {t.badge}
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <h4 className="text-xs font-semibold tracking-wide text-ink-soft uppercase">
            {t.what}
          </h4>
          <p className="mt-1">{r.what[lang]}</p>
        </div>
        <div>
          <h4 className="text-xs font-semibold tracking-wide text-ink-soft uppercase">
            {t.why}
          </h4>
          <p className="mt-1">{r.why[lang]}</p>
        </div>
      </div>

      <figure className="border-l-2 border-ink pl-3">
        <blockquote className="font-serif text-[15px] leading-relaxed">
          “{r.quote}”
        </blockquote>
        <figcaption className="mt-1 text-xs text-ink-soft">
          <a
            href={r.quoteUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 underline underline-offset-4 hover:text-ink"
          >
            {t.from8k}
            <ArrowUpRight aria-hidden className="size-3" />
          </a>
        </figcaption>
      </figure>

      <div className="flex flex-col gap-2 rounded-lg bg-panel p-3">
        <h4 className="flex flex-wrap items-center gap-2 text-sm font-semibold">
          {t.warnedTitle}
          {r.warned && (
            <span
              className={`rounded-full border px-2 py-0.5 text-xs font-semibold ${WARNED_STYLE[r.warned]}`}
            >
              {t.warned[r.warned]}
            </span>
          )}
        </h4>
        <p className="text-sm">{r.warned ? r.warnedText?.[lang] : t.noTenk}</p>
        {r.tenkQuote && r.tenkYear && (
          <figure className="border-l-2 border-line pl-3">
            <blockquote className="font-serif text-[15px] leading-relaxed">
              “{r.tenkQuote}”
            </blockquote>
            <figcaption className="mt-1 text-xs text-ink-soft">
              {r.tenkUrl ? (
                <a
                  href={r.tenkUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 underline underline-offset-4 hover:text-ink"
                >
                  {t.from10k(r.tenkYear)}
                  <ArrowUpRight aria-hidden className="size-3" />
                </a>
              ) : (
                t.from10k(r.tenkYear)
              )}
            </figcaption>
          </figure>
        )}
      </div>

      <details className="group text-sm">
        <summary className="inline-flex cursor-pointer list-none items-center gap-1 py-1 text-ink-soft hover:text-ink">
          <ChevronDown
            aria-hidden
            className="size-4 transition-transform group-open:rotate-180"
          />
          {t.how}
        </summary>
        <ol className="mt-2 flex flex-col gap-1.5 border-l border-line pl-4">
          {/* A tool call that failed (e.g. a wrong document name) did not read anything: not listed. */}
          {r.steps
            .filter((s) => s.ok || s.tool === "finish")
            .map((s, i) => (
              <li
                key={i}
                className="relative text-ink-soft before:absolute before:top-2 before:-left-[19px] before:size-1.5 before:rounded-full before:bg-ink-soft"
              >
                {s.tool === "finish"
                  ? s.ok
                    ? t.steps.finish
                    : t.steps.rejected
                  : s.tool === "read_document"
                    ? t.steps.read_document(s.doc)
                    : s.tool === "search_10k"
                      ? t.steps.search_10k(s.query, r.tenkYear)
                      : t.steps.list_documents}
              </li>
            ))}
        </ol>
      </details>
      <p className="text-xs text-ink-soft">{t.note}</p>
    </div>
  );
}
