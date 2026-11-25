// [CODE] Text for "AI checks AI" on the methodology page (pipeline/ai_audit.py, table ai_audits).
import type { Locale } from "@/lib/i18n";

export type AuditKind = "label" | "summary" | "reading";
export type Verdict = "ok" | "doubtful" | "wrong";

const en = {
  title: "AI checks AI",
  lead: "Every night a second, stronger AI model re-reads a random sample of what our other AI steps wrote and compares it with the same source text. Nothing is hidden or changed automatically: answers it is not sure about go on a list we review by hand.",
  kinds: {
    label: ["Topic labels", "Does each label fit the 10‑K paragraph?"],
    summary: [
      "“In short” lines",
      "Is every fact in the company’s own paragraphs?",
    ],
    reading: [
      "8‑K “warned before?” answers",
      "Does the quoted 10‑K paragraph support the answer?",
    ],
  } satisfies Record<AuditKind, [string, string]>,
  verdicts: {
    ok: "Supported",
    doubtful: "Doubtful",
    wrong: "Not supported",
  } satisfies Record<Verdict, string>,
  checked: (n: string) => `${n} checked`,
  none: "No checks yet: they run every night.",
  note: (model: string, last: string) =>
    `Checker model: ${model}. Last check: ${last}. A second AI is not a human review: it catches clear mistakes, not every one. Our human-labelled test set is still in progress.`,
};

type Copy = typeof en;

const es: Copy = {
  title: "Una IA revisa a la IA",
  lead: "Cada noche, un segundo modelo de IA, más potente, vuelve a leer una muestra al azar de lo que escribieron nuestros otros pasos con IA y lo compara con el mismo texto original. Nada se oculta ni se cambia solo: lo que genera dudas va a una lista que revisamos a mano.",
  kinds: {
    label: ["Etiquetas de tema", "¿Cada etiqueta corresponde al párrafo del 10‑K?"],
    summary: [
      "Líneas “En resumen”",
      "¿Cada dato está en los propios párrafos de la empresa?",
    ],
    reading: [
      "Respuestas “¿Lo advirtieron antes?” de los 8‑K",
      "¿El párrafo citado del 10‑K respalda la respuesta?",
    ],
  },
  verdicts: { ok: "Respaldado", doubtful: "Dudoso", wrong: "Sin respaldo" },
  checked: (n) => `${n} revisados`,
  none: "Todavía no hay revisiones: se hacen cada noche.",
  note: (model, last) =>
    `Modelo revisor: ${model}. Última revisión: ${last}. Una segunda IA no es una revisión humana: detecta errores claros, no todos. Nuestro conjunto de prueba etiquetado por personas todavía está en curso.`,
};

export const AUDIT_COPY: Record<Locale, Copy> = { en, es };
