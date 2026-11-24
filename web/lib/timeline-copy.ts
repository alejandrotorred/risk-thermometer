// [CODE] Text for the company event timeline (components/CompanyTimeline.tsx). English and Spanish.
import type { Locale } from "./i18n";
import type { Lane } from "./timeline";

const en = {
  title: "Timeline: every filing since 2023",
  intro:
    "Each dot is a filing to the SEC. Annual and quarterly reports come on a schedule; 8‑Ks report events within 4 working days. Turn lanes on or off, then pick a dot.",
  lanes: {
    annual: "Annual report (10‑K)",
    quarterly: "Quarterly report (10‑Q)",
    risk: "Risk events (8‑K)",
    results: "Results (8‑K)",
    leaders: "Leadership changes (8‑K)",
    deals: "Deals and debt (8‑K)",
    other: "Other news (8‑K)",
  } satisfies Record<Lane, string>,
  items: {
    "1.01": "Signed a major agreement",
    "1.02": "Important contract ended",
    "1.03": "Bankruptcy",
    "1.05": "Material cyberattack",
    "2.01": "Bought or sold a business or assets",
    "2.02": "Results announced",
    "2.03": "New debt",
    "2.04": "Debt became due early",
    "2.05": "Restructuring or closure",
    "2.06": "Big loss in the value of something it owns",
    "3.01": "Stock exchange listing problem or move",
    "3.02": "Sold shares without a public offer",
    "3.03": "Change to shareholders' rights",
    "4.01": "Auditor change",
    "4.02": "Past financial statements can't be trusted",
    "5.02": "Director or top manager joined or left",
    "5.03": "Changed its bylaws or fiscal year",
    "5.04": "Pause in employee pension-plan trading",
    "5.07": "Shareholder vote results",
    "5.08": "Date for shareholder nominations",
    "7.01": "Announcement to investors",
    "8.01": "Other news",
  } as Record<string, string>,
  forms: { "10-K": "Annual report (10‑K)", "10-Q": "Quarterly report (10‑Q)", "8-K": "Event report (8‑K)" },
  count: (n: number) => `${n} filings`,
  change: (added: number, changed: number, body: number) =>
    `Risk section: ${added} new and ${changed} rewritten paragraphs, of ${body}.`,
  noChange: "We did not compare this report's risk section.",
  open: "Open the filing on sec.gov",
  pick: "Pick a dot to see what was filed.",
  note: "Dates are when the filing reached the SEC. The timeline shows what was filed, not what caused what. 8‑Ks with only attachments (item 9.01) are under Other news.",
  filter: "Lanes",
  prev: "Older",
  next: "Newer",
};

type Copy = typeof en;

const es: Copy = {
  title: "Línea de tiempo: cada documento desde 2023",
  intro:
    "Cada punto es un documento enviado a la SEC. Los informes anuales y trimestrales tienen fechas fijas; los 8‑K informan hechos en 4 días hábiles. Activa o quita filas y elige un punto.",
  lanes: {
    annual: "Informe anual (10‑K)",
    quarterly: "Informe trimestral (10‑Q)",
    risk: "Hechos de riesgo (8‑K)",
    results: "Resultados (8‑K)",
    leaders: "Cambios de directivos (8‑K)",
    deals: "Acuerdos y deuda (8‑K)",
    other: "Otras noticias (8‑K)",
  },
  items: {
    "1.01": "Firmó un acuerdo importante",
    "1.02": "Terminó un contrato importante",
    "1.03": "Quiebra",
    "1.05": "Ciberataque grave",
    "2.01": "Compró o vendió un negocio o activos",
    "2.02": "Publicó resultados",
    "2.03": "Nueva deuda",
    "2.04": "Una deuda venció antes de tiempo",
    "2.05": "Reestructuración o cierre",
    "2.06": "Gran pérdida de valor de algo que posee",
    "3.01": "Problema o cambio de bolsa",
    "3.02": "Vendió acciones sin oferta pública",
    "3.03": "Cambio en los derechos de los accionistas",
    "4.01": "Cambio de auditor",
    "4.02": "Cuentas pasadas no confiables",
    "5.02": "Entró o salió un consejero o alto directivo",
    "5.03": "Cambió sus estatutos o su año fiscal",
    "5.04": "Pausa en operaciones del plan de pensiones",
    "5.07": "Resultados de una votación de accionistas",
    "5.08": "Fecha para nominaciones de accionistas",
    "7.01": "Anuncio para inversores",
    "8.01": "Otras noticias",
  },
  forms: { "10-K": "Informe anual (10‑K)", "10-Q": "Informe trimestral (10‑Q)", "8-K": "Informe de hechos (8‑K)" },
  count: (n) => `${n} documentos`,
  change: (added, changed, body) =>
    `Sección de riesgos: ${added} párrafos nuevos y ${changed} reescritos, de ${body}.`,
  noChange: "No comparamos la sección de riesgos de este informe.",
  open: "Abrir el documento en sec.gov (en inglés)",
  pick: "Elige un punto para ver qué se presentó.",
  note: "Las fechas son cuando el documento llegó a la SEC. La línea muestra qué se presentó, no qué causó qué. Los 8‑K que solo traen anexos (item 9.01) están en Otras noticias.",
  filter: "Filas",
  prev: "Anterior",
  next: "Siguiente",
};

export const TIMELINE_COPY: Record<Locale, Copy> = { en, es };
