// [CODE] Text for the sentence-level redline on company pages (lib/sentences.ts,
// shown in components/CompanyExplorer.tsx). English and Spanish.
import type { Locale } from "./i18n";
import type { SentenceKind, SentenceSummary } from "./sentences";

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

const en = {
  views: { words: "Word changes", sentences: "By sentence", sides: "Side by side" },
  label: {
    added: "New",
    removed: "Removed",
    expanded: "Expanded",
    tightened: "Tightened",
    reworded: "Reworded",
    same: "Same",
  } satisfies Record<SentenceKind, string>,
  summary: (s: SentenceSummary) =>
    [
      s.added && plural(s.added, "new sentence", "new sentences"),
      s.removed && `${s.removed} removed`,
      s.expanded && `${s.expanded} expanded`,
      s.tightened && `${s.tightened} tightened`,
      s.reworded && `${s.reworded} reworded`,
    ]
      .filter(Boolean)
      .join(" · ") || "Small edits only",
  note: "Expanded or tightened: the same sentence, now at least 20% longer or shorter. Matched by shared words, not by AI.",
};

type Copy = typeof en;

const es: Copy = {
  views: { words: "Cambios por palabra", sentences: "Por oración", sides: "Lado a lado" },
  label: {
    added: "Nueva",
    removed: "Eliminada",
    expanded: "Ampliada",
    tightened: "Recortada",
    reworded: "Reescrita",
    same: "Igual",
  },
  summary: (s) =>
    [
      s.added && plural(s.added, "oración nueva", "oraciones nuevas"),
      s.removed && plural(s.removed, "eliminada", "eliminadas"),
      s.expanded && plural(s.expanded, "ampliada", "ampliadas"),
      s.tightened && plural(s.tightened, "recortada", "recortadas"),
      s.reworded && plural(s.reworded, "reescrita", "reescritas"),
    ]
      .filter(Boolean)
      .join(" · ") || "Solo cambios pequeños",
  note: "Ampliada o recortada: la misma oración, ahora al menos un 20% más larga o más corta. Emparejadas por palabras en común, no por IA.",
};

export const SENTENCE_COPY: Record<Locale, Copy> = { en, es };
