// [CODE] The company brief (lib/brief.ts): two short lines under the takeaway, before the risk
// cards. What most of this year's new text is about, and the latest event worth knowing (an 8-K),
// with the AI agent's "did they warn about it before?" when the 8-K was read. No new AI.
import { eventItems, latestEvent, newTextTopics, type BriefParagraph } from "@/lib/brief";
import { formatDay } from "@/lib/alert-names";
import type { Locale } from "@/lib/i18n";
import type { TimelineFiling } from "@/lib/timeline";
import { TIMELINE_COPY } from "@/lib/timeline-copy";

const COPY = {
  en: {
    newLabel: "New this year",
    newLine: (a: string, b?: string) => (
      <>
        Most of the new and rewritten text is about <strong>{a}</strong>
        {b && <> and <strong>{b}</strong></>}.
      </>
    ),
    eventLabel: (day: string) => `Latest event · ${day}`,
    timeline: "See it on the timeline",
    aiNote: "Read by AI from the filing; quotes checked by code. Not investment advice.",
    askLabel: "Questions to ask in a job interview",
    askNote: "Written by AI from the risk lines below and checked by code. Not career or investment advice.",
  },
  es: {
    newLabel: "Nuevo este año",
    newLine: (a: string, b?: string) => (
      <>
        La mayor parte del texto nuevo o reescrito trata de <strong>{a}</strong>
        {b && <> y <strong>{b}</strong></>}.
      </>
    ),
    eventLabel: (day: string) => `Último hecho · ${day}`,
    timeline: "Verlo en la línea de tiempo",
    aiNote: "Leído por IA a partir del documento; el código revisa las citas. No es una recomendación de inversión.",
    askLabel: "Preguntas para hacer en una entrevista de trabajo",
    askNote: "Escritas por IA a partir de las líneas de riesgo de abajo y revisadas por el código. No es una recomendación laboral ni de inversión.",
  },
};

export default function CompanyBrief({
  body,
  topicNames,
  filings,
  questions,
  today,
  lang,
}: {
  body: BriefParagraph[];
  topicNames: Map<string, string>; // slug -> name in this language, in the page's topic order
  filings: TimelineFiling[];
  questions: { topic: string; en: string; es: string }[];
  today: string;
  lang: Locale;
}) {
  const c = COPY[lang];
  const tl = TIMELINE_COPY[lang];
  const topics = newTextTopics(body, [...topicNames.keys()]).map((s) => topicNames.get(s) ?? s);
  const event = latestEvent(filings, today);
  if (!topics.length && !event && !questions.length) return null;

  const r = event?.reading;
  // Plain-language line: the AI's "what happened" when read, else the item names.
  const what = r ? r.what[lang] : event ? eventItems(event.items).map((i) => tl.items[i] ?? i).join(" · ") : "";

  const label = "font-mono text-xs uppercase tracking-[0.08em] text-ink-soft";
  return (
    <section aria-label={c.newLabel} className="-mt-6 flex max-w-[62ch] flex-col divide-y divide-line border-y border-line">
      {topics.length > 0 && (
        <div className="flex flex-col gap-1 py-3">
          <p className={label}>{c.newLabel}</p>
          <p>{c.newLine(topics[0], topics[1])}</p>
        </div>
      )}
      {event && (
        <div className="flex flex-col gap-1 py-3">
          <p className={label}>{c.eventLabel(formatDay(lang, event.filed))}</p>
          <p>{what}</p>
          {r?.warned && (
            <p>
              {tl.reading.warnedTitle} <strong>{tl.reading.warned[r.warned]}</strong>
            </p>
          )}
          <p className="text-sm text-ink-soft">
            <a href="#timeline-title" className="text-ink underline underline-offset-4 hover:text-ink-soft">
              {c.timeline}
            </a>
            {r && <span> · {c.aiNote}</span>}
          </p>
        </div>
      )}
      {questions.length > 0 && (
        <div className="flex flex-col gap-2 py-3">
          <p className={label}>{c.askLabel}</p>
          <ol className="flex list-decimal flex-col gap-2 pl-5">
            {questions.map((q) => (
              <li key={q.topic}>{q[lang]}</li>
            ))}
          </ol>
          <p className="text-sm text-ink-soft">{c.askNote}</p>
        </div>
      )}
    </section>
  );
}
