// [CODE] All text of the "Just filed" and "Cooling down" homepage blocks, English and Spanish.
import type { Locale } from "./i18n";

const en = {
  filed: {
    title: "Just filed",
    text: "The newest annual reports in our data. Open one to read what it changed.",
    report: (form: string, year: number, date: string) => `${form} for fiscal ${year}, filed ${date}`,
    changes: (n: number, c: number, fmt: (x: number) => string) =>
      n && c
        ? `${fmt(n)} new, ${fmt(c)} rewritten`
        : c
          ? `${fmt(c)} ${c === 1 ? "paragraph" : "paragraphs"} rewritten, none new`
          : n
            ? `${fmt(n)} new ${n === 1 ? "paragraph" : "paragraphs"}, none rewritten`
            : "No risk paragraph changed",
    first: "First report we have for this company",
  },
  cooling: {
    title: "Cooling down",
    text: (n: number) =>
      `What companies write about less this year, across ${n} companies with both reports. A risk can fade because the danger passed, or because companies now describe it in other words.`,
    mentions: (pct: number) => `mentions, −${Math.abs(pct)}% compared with last year`,
    change: (a: string, b: string) => `from ${a} mentions last year to ${b} this year`,
    dropped: (n: number) => (n === 1 ? "1 company stopped mentioning it" : `${n} companies stopped mentioning it`),
    more: "See every fading risk",
  },
};

type Copy = typeof en;

const es: Copy = {
  filed: {
    title: "Recién presentados",
    text: "Los informes anuales más nuevos de nuestros datos. Abre uno para leer qué cambió.",
    report: (form, year, date) => `${form} del año fiscal ${year}, presentado el ${date}`,
    changes: (n, c, fmt) =>
      n && c
        ? `${fmt(n)} ${n === 1 ? "nuevo" : "nuevos"}, ${fmt(c)} ${c === 1 ? "reescrito" : "reescritos"}`
        : c
          ? `${fmt(c)} ${c === 1 ? "párrafo reescrito" : "párrafos reescritos"}, ninguno nuevo`
          : n
            ? `${fmt(n)} ${n === 1 ? "párrafo nuevo" : "párrafos nuevos"}, ninguno reescrito`
            : "Ningún párrafo de riesgo cambió",
    first: "Primer informe que tenemos de esta empresa",
  },
  cooling: {
    title: "Enfriándose",
    text: (n) =>
      `De qué escriben menos las empresas este año, en ${n} empresas con los dos informes. Un riesgo puede bajar porque el peligro pasó, o porque las empresas ahora lo describen con otras palabras.`,
    mentions: (pct) => `menciones, −${Math.abs(pct)}% frente al año pasado`,
    change: (a, b) => `de ${a} menciones el año pasado a ${b} este año`,
    dropped: (n) => (n === 1 ? "1 empresa dejó de mencionarlo" : `${n} empresas dejaron de mencionarlo`),
    more: "Ver todos los riesgos que bajan",
  },
};

export const FRESH_COPY: Record<Locale, Copy> = { en, es };
