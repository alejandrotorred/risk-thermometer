// [CODE] Texts for the short homepage (2026-11-28) and the two pages that took its long parts:
// /companies (the company list) and /events (the live 8-K filings). Visitors said the old
// homepage was too long and did not say what the site does, so the first screen now answers
// one question in plain words, and everything else is one click away.
import type { Locale } from "@/lib/i18n";

export const HOME_COPY = {
  en: {
    h1: "What are big companies worried about?",
    intro: (n: number) =>
      `Every year, ${n} big US companies like Apple and Nvidia must publish a list of their risks. We compare it with last year's and show you what is new, in plain words.`,
    find: "Find a company",
    hottest: "See the hottest risks",
    how: {
      title: "How it works, in 3 steps",
      steps: [
        ["They publish", "Each company lists its risks in its annual report (the 10‑K)."],
        ["We compare", "We match it with last year's report. An AI labels what is new."],
        ["You see the trend", "When many companies add the same risk, that risk is heating up."],
      ] as [string, string][],
      more: "The full method",
    },
    reading: { title: "What the reports say this year", more: "All risks" },
    now: {
      title: "Right now",
      text: "Serious events companies must report within days: a cyberattack, a bankruptcy, layoffs.",
      more: "See all recent events",
    },
    explore: {
      title: "Explore more",
      links: [
        ["/companies", "Companies", "Every company, by sector."],
        ["/compare", "Compare", "Two companies side by side."],
        ["/topics", "Risks", "From hottest to coldest."],
        ["/emerging", "Emerging", "New dangers on the rise."],
        ["/sectors", "Sectors", "Which industries worry about what."],
        ["/trends", "Trends", "How each risk changes over the years."],
        ["/countries", "Countries", "Countries named in the risks."],
        ["/reports", "Monthly report", "This month, on one page."],
      ] as [string, string, string][],
    },
    companies: {
      meta: "Companies",
      h1: "Companies",
      intro: (n: number) =>
        `${n} big US companies, grouped by sector. Open one to see which risks it added, removed or rewrote this year.`,
    },
    events: {
      meta: "Right now: recent risk events",
      h1: "Right now",
      intro:
        "The annual report comes once a year. These filings (8‑Ks) come days after something serious happens, at any US public company.",
    },
  },
  es: {
    h1: "¿Qué les preocupa a las grandes empresas?",
    intro: (n: number) =>
      `Cada año, ${n} grandes empresas de EE. UU., como Apple y Nvidia, deben publicar una lista de sus riesgos. La comparamos con la del año pasado y te mostramos lo nuevo, en palabras simples.`,
    find: "Buscar una empresa",
    hottest: "Ver los riesgos más calientes",
    how: {
      title: "Cómo funciona, en 3 pasos",
      steps: [
        ["Ellas publican", "Cada empresa enumera sus riesgos en su informe anual (el 10‑K)."],
        ["Nosotros comparamos", "Lo comparamos con el informe del año pasado. Una IA etiqueta lo nuevo."],
        ["Tú ves la tendencia", "Si muchas empresas agregan el mismo riesgo, ese riesgo se está calentando."],
      ] as [string, string][],
      more: "El método completo",
    },
    reading: { title: "Lo que dicen los informes este año", more: "Todos los riesgos" },
    now: {
      title: "Ahora mismo",
      text: "Eventos graves que las empresas deben informar en pocos días: un ciberataque, una quiebra, despidos.",
      more: "Ver todos los eventos recientes",
    },
    explore: {
      title: "Explorar más",
      links: [
        ["/companies", "Empresas", "Todas las empresas, por sector."],
        ["/compare", "Comparar", "Dos empresas lado a lado."],
        ["/topics", "Riesgos", "Del más caliente al más frío."],
        ["/emerging", "Emergentes", "Peligros nuevos en aumento."],
        ["/sectors", "Sectores", "Qué preocupa a cada industria."],
        ["/trends", "Tendencias", "Cómo cambia cada riesgo con los años."],
        ["/countries", "Países", "Los países que aparecen en los riesgos."],
        ["/reports", "Informe mensual", "Este mes, en una página."],
      ] as [string, string, string][],
    },
    companies: {
      meta: "Empresas",
      h1: "Empresas",
      intro: (n: number) =>
        `${n} grandes empresas de EE. UU., agrupadas por sector. Abre una para ver qué riesgos agregó, eliminó o reescribió este año.`,
    },
    events: {
      meta: "Ahora mismo: eventos de riesgo recientes",
      h1: "Ahora mismo",
      intro:
        "El informe anual llega una vez al año. Estos documentos (8‑K) llegan pocos días después de que pasa algo grave, en cualquier empresa que cotiza en EE. UU.",
    },
  },
} satisfies Record<Locale, unknown>;
