// [CODE] All text of the "Findings" list on /now (data: lib/findings.ts), English and Spanish.
// Every sentence is a template filled with exact numbers: no AI.
import type { Locale } from "./i18n";

type Fmt = (n: number) => string;

const en = {
  title: "Findings",
  text: "What our data showed lately, one sentence each. Every number is counted from the filings, with no AI.",
  empty: "Nothing new in the last days. Check again tomorrow.",
  label: {
    cyber: "8‑K · Cyber incident",
    events: "8‑K",
    filing: "10‑K",
    rising: "Rising · this year",
    fading: "Fading · this year",
  },
  // What each kind of risk 8-K is, inside a sentence ("3 companies reported ...").
  item: {
    "1.02": "an important contract ending early",
    "1.03": "bankruptcy",
    "2.04": "a debt due sooner than planned",
    "2.05": "a restructuring (job cuts, closures or leaving a business)",
    "2.06": "something they own now worth much less",
    "3.01": "a notice from the stock exchange about their listing",
    "4.01": "a change of auditor",
    "4.02": "past financial statements that can no longer be trusted",
  } as Record<string, string>,
  itemFallback: (item: string) => `an 8‑K item ${item} event`,
  cyber: (company: string) => `${company} reported a major cybersecurity incident (8‑K Item 1.05).`,
  events: (n: number, what: string, fmt: Fmt) => `In the last 7 days, ${fmt(n)} ${n === 1 ? "company" : "companies"} reported ${what}.`,
  filing: (name: string, form: string, n: number, c: number, fmt: Fmt) =>
    `${name} filed its ${form}: ${fmt(n)} new and ${fmt(c)} rewritten risk ${n + c === 1 ? "paragraph" : "paragraphs"}.`,
  rising: (name: string, before: number, after: number, fmt: Fmt) =>
    `${name}: in the annual reports of ${fmt(after)} ${after === 1 ? "company" : "companies"}, up from ${fmt(before)} last year.`,
  fading: (name: string, before: number, after: number, stopped: number, fmt: Fmt) =>
    `${name}: mentions in the risk sections fell from ${fmt(before)} to ${fmt(after)}` +
    (stopped > 0 ? `; ${fmt(stopped)} ${stopped === 1 ? "company" : "companies"} stopped mentioning it.` : "."),
  source: {
    events: "Source: 8‑K filings, SEC EDGAR",
    filing: (form: string, year: number) => `Source: ${form} for fiscal ${year}, risk factors, SEC EDGAR`,
    themes: (n: number) => `Source: word counts in the last two 10‑Ks of ${n} companies`,
  },
  more: { company: "Open the company", events: "See these events", themes: "See all risk words", sec: "Read it on sec.gov" },
};

type Copy = typeof en;

const es: Copy = {
  title: "Hallazgos",
  text: "Lo que mostraron nuestros datos en los últimos días, una frase cada uno. Cada número se cuenta a partir de los documentos, sin IA.",
  empty: "Nada nuevo en los últimos días. Vuelve mañana.",
  label: {
    cyber: "8‑K · Incidente cibernético",
    events: "8‑K",
    filing: "10‑K",
    rising: "Sube · este año",
    fading: "En baja · este año",
  },
  item: {
    "1.02": "el fin anticipado de un contrato importante",
    "1.03": "una quiebra",
    "2.04": "una deuda que deben pagar antes de lo previsto",
    "2.05": "una reestructuración (despidos, cierres o salida de un negocio)",
    "2.06": "algo que poseen y que ahora vale mucho menos",
    "3.01": "un aviso de la bolsa sobre su cotización",
    "4.01": "un cambio de auditor",
    "4.02": "estados financieros pasados en los que ya no se puede confiar",
  },
  itemFallback: (item) => `un evento del punto ${item} del 8‑K`,
  cyber: (company) => `${company} informó un incidente de ciberseguridad importante (punto 1.05 del 8‑K).`,
  events: (n, what, fmt) => `En los últimos 7 días, ${fmt(n)} ${n === 1 ? "empresa informó" : "empresas informaron"} ${what}.`,
  filing: (name, form, n, c, fmt) =>
    `${name} presentó su ${form}: ${fmt(n)} ${n === 1 ? "párrafo de riesgo nuevo" : "párrafos de riesgo nuevos"} y ${fmt(c)} ${c === 1 ? "reescrito" : "reescritos"}.`,
  rising: (name, before, after, fmt) =>
    `${name}: aparece en los informes anuales de ${fmt(after)} ${after === 1 ? "empresa" : "empresas"}, frente a ${fmt(before)} el año pasado.`,
  fading: (name, before, after, stopped, fmt) =>
    `${name}: las menciones en las secciones de riesgo bajaron de ${fmt(before)} a ${fmt(after)}` +
    (stopped > 0 ? `; ${fmt(stopped)} ${stopped === 1 ? "empresa dejó" : "empresas dejaron"} de mencionarlo.` : "."),
  source: {
    events: "Fuente: documentos 8‑K, SEC EDGAR",
    filing: (form, year) => `Fuente: ${form} del año fiscal ${year}, factores de riesgo, SEC EDGAR`,
    themes: (n) => `Fuente: conteo de palabras en los dos últimos 10‑K de ${n} empresas`,
  },
  more: { company: "Abrir la empresa", events: "Ver estos eventos", themes: "Ver todas las palabras de riesgo", sec: "Leerlo en sec.gov (en inglés)" },
};

export const FINDINGS_COPY: Record<Locale, Copy> = { en, es };
