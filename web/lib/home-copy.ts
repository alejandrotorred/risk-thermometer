// [CODE] Texts for the cream homepage (redesign brief 2026-11-28, section 5) and the pages that
// took the old homepage's long parts: /risks, /companies and /now. The hero headline, intro,
// buttons, numbers strip and finder keep their texts in lib/i18n.tsx (dict(lang).home).
import type { Locale } from "@/lib/i18n";

export const HOME_COPY = {
  en: {
    updated: (date: string) => `Updated ${date}`,
    wall: {
      title: (co: string, changed: string, total: string) => `${co} rewrote or added ${changed} of the ${total} risk paragraphs this year`,
      note: "One square = one paragraph, in reading order",
    },
    hot: {
      title: "Hottest risks this year",
      text: (total: number) => `How many of our ${total} companies wrote something new about each risk.`,
      more: (n: number) => `See all ${n} risks`,
    },
    compare: "Compare two companies",
    all: (n: number) => `All ${n}`,
    filed: "Just filed",
    now: "Right now",
    riskOfDay: "Risk of the day",
    riskOfDayMore: "Read it",
    thisMonth: "This month",
    thisMonthMore: "Monthly report",
    risksPage: { more: "More ways to read the risks" },
    footer: {
      groups: [
        ["Risks", [["/risks", "Every risk, hottest to coldest"], ["/emerging", "Emerging"], ["/risks#cooling", "Cooling down"], ["/trends", "Trends"], ["/sectors", "Sectors"], ["/countries", "Countries"], ["/affects-me", "Which risks affect me?"]]],
        ["Companies", [["/companies", "All companies"], ["/compare", "Two side by side"], ["/portfolio", "My portfolio"], ["/search", "Search the filings"], ["/analyst", "AI Risk Analyst"]]],
        ["Right now", [["/now", "8‑K risk events"], ["/now#just-filed", "Just filed"], ["/now#risk-of-day", "Risk of the day"], ["/reports", "Monthly report"], ["/alerts", "Alerts"], ["/feeds", "RSS feeds"]]],
        ["About", [["/method", "How it works"], ["/about", "What this is, and is not"], ["/privacy", "Privacy"], ["/contact", "Contact"]]],
      ] as [string, [string, string][]][],
      stats: (companies: string, paragraphs: string, risks: string) =>
        `${companies} big US companies · ${paragraphs} risk paragraphs read · ${risks} risks tracked · new 8‑K filings checked hourly while the SEC is open`,
      source: "Source: SEC EDGAR 10‑K and 8‑K filings. Not investment advice.",
      by: (name: string) => `Read and built by ${name}.`,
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
    updated: (date: string) => `Actualizado el ${date}`,
    wall: {
      title: (co: string, changed: string, total: string) => `${co} reescribió o agregó ${changed} de los ${total} párrafos de riesgo este año`,
      note: "Un cuadrado = un párrafo, en orden de lectura",
    },
    hot: {
      title: "Los riesgos más calientes este año",
      text: (total: number) => `Cuántas de nuestras ${total} empresas escribieron algo nuevo sobre cada riesgo.`,
      more: (n: number) => `Ver los ${n} riesgos`,
    },
    compare: "Comparar dos empresas",
    all: (n: number) => `Las ${n}`,
    filed: "Documentos recién presentados",
    now: "Ahora mismo",
    riskOfDay: "Riesgo del día",
    riskOfDayMore: "Leerlo",
    thisMonth: "Este mes",
    thisMonthMore: "Informe mensual",
    risksPage: { more: "Más formas de leer los riesgos" },
    footer: {
      groups: [
        ["Riesgos", [["/risks", "Todos los riesgos, del más caliente al más frío"], ["/emerging", "Emergentes"], ["/risks#cooling", "Enfriándose"], ["/trends", "Tendencias"], ["/sectors", "Sectores"], ["/countries", "Países"], ["/affects-me", "¿Qué riesgos me afectan?"]]],
        ["Empresas", [["/companies", "Todas las empresas"], ["/compare", "Dos lado a lado"], ["/portfolio", "Mi cartera"], ["/search", "Buscar en los informes"], ["/analyst", "Analista de riesgos con IA"]]],
        ["Ahora mismo", [["/now", "Eventos de riesgo 8‑K"], ["/now#just-filed", "Documentos recién presentados"], ["/now#risk-of-day", "Riesgo del día"], ["/reports", "Informe mensual"], ["/alerts", "Alertas"], ["/feeds", "Fuentes RSS"]]],
        ["Acerca de", [["/method", "Cómo funciona"], ["/about", "Qué es este sitio, y qué no es"], ["/privacy", "Privacidad"], ["/contact", "Contacto"]]],
      ] as [string, [string, string][]][],
      stats: (companies: string, paragraphs: string, risks: string) =>
        `${companies} grandes empresas de EE. UU. · ${paragraphs} párrafos de riesgo leídos · ${risks} riesgos monitoreados · 8‑K nuevos revisados cada hora mientras la SEC está abierta`,
      source: "Fuente: documentos 10‑K y 8‑K de SEC EDGAR. No es una recomendación de inversión.",
      by: (name: string) => `Leído y construido por ${name}.`,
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
        "El informe anual llega una vez al año. Estos documentos (8‑K) llegan días después de que pasa algo grave, en cualquier empresa que cotiza en EE. UU.",
    },
  },
} satisfies Record<Locale, unknown>;
