// [CODE] All text of the year review page (/year/2026), English and Spanish.
// Structure reviewed by Criterio 2026-12-11 (docs/proposals/2026-12-year-in-risk.md).
import type { Locale } from "./i18n";

const en = {
  meta: (year: number) => `${year}: the year in risk`,
  eyebrow: (year: number) => `${year} in review`,
  hero: (year: number, topic: string) => `The risk of ${year}: ${topic}`,
  heroLine: (n: number, total: number) => `${n} of ${total} big US companies added new warnings about it in their latest annual report.`,
  heroNext: "Here is what else got hotter, what cooled down, and what happened.",

  movesTitle: "What got hotter, what cooled down",
  movesText: (companies: number) =>
    `Paragraphs written about each risk, last annual report vs the newest one, at the ${companies} companies where we can compare both reports.`,
  calm: "More companies writing about a risk does not always mean it got worse. It can mean companies now feel they must say it in writing.",
  hotter: "Hotter",
  cooler: "Cooler",
  noneCooler: "No risk was cut at more companies than it was added.",
  wroteMore: (more: number, companies: number) => `${more} of ${companies} companies wrote more about it`,
  wroteLess: (fewer: number, companies: number) => `${fewer} of ${companies} companies wrote less about it`,
  paragraphs: (before: number, after: number) => `${before} → ${after} paragraphs`,
  forYou: "What this means for you",
  lastYear: "Last report",
  thisYear: "Newest report",

  eventsTitle: "What actually happened: serious 8‑K events, month by month",
  eventsText:
    "Companies must tell investors within 4 working days when something big happens (form 8‑K). The chart shows only serious kinds, as an average per checked day, for all US public companies, not only the ones on this site.",
  perDay: (n: string) => `${n} a day on average`,
  notChecked: "not checked",
  eventsTotal: (n: string, days: number) => `${n} serious events on ${days} checked days.`,
  topKinds: "The most common serious events",
  eventsPartial: (first: string) => `We have events from ${first} on.`,

  rareTitle: "The rarest new sentence of the year",
  rareText: "New text that is very different from anything any other company on this site writes.",
  rareFrom: (ticker: string) => `From ${ticker}'s newest annual report`,
  rareLink: "See the company",

  watchTitle: (year: number) => `What to watch in ${year}`,
  watchText: "Words that companies started using in their newest annual reports, and why they matter.",
  watchCos: (n: number) => `${n} ${n === 1 ? "company" : "companies"} started using these words`,
  watchLink: "All emerging risks",

  methodTitle: "How we measured",
  scope: "“This year” means each company's newest annual report (10‑K) compared with the one before. Some were filed in late 2025.",
  notAdvice: "Not a buy or sell signal. These are risks companies admit to, not predictions.",
  methodLink: "How every number is made",
  counter: (paragraphs: string, filings: number, eightK: string) =>
    `For this page we compared ${paragraphs} risk paragraphs in ${filings} annual reports and checked ${eightK} 8‑K filings.`,
};

type Copy = typeof en;

const es: Copy = {
  meta: (year) => `${year}: el año en riesgos`,
  eyebrow: (year) => `Resumen de ${year}`,
  hero: (year, topic) => `El riesgo del año ${year}: ${topic}`,
  heroLine: (n, total) => `${n} de ${total} grandes empresas de EE. UU. agregaron nuevas advertencias sobre él en su informe anual más reciente.`,
  heroNext: "Abajo ves qué más subió, qué bajó y qué pasó.",

  movesTitle: "Qué subió y qué bajó",
  movesText: (companies) =>
    `Párrafos escritos sobre cada riesgo, informe anual anterior frente al más reciente, en las ${companies} empresas donde podemos comparar los dos informes.`,
  calm: "Que más empresas escriban sobre un riesgo no siempre significa que haya empeorado. Puede significar que ahora sienten que deben dejarlo por escrito.",
  hotter: "Sube",
  cooler: "Baja",
  noneCooler: "Ningún riesgo se redujo en más empresas de las que lo aumentaron.",
  wroteMore: (more, companies) => `${more} de ${companies} empresas escribieron más sobre él`,
  wroteLess: (fewer, companies) => `${fewer} de ${companies} empresas escribieron menos sobre él`,
  paragraphs: (before, after) => `${before} → ${after} párrafos`,
  forYou: "Qué significa para ti",
  lastYear: "Informe anterior",
  thisYear: "Informe más reciente",

  eventsTitle: "Lo que de verdad pasó: eventos graves en 8‑K, mes a mes",
  eventsText:
    "Las empresas deben avisar a los inversores en 4 días hábiles cuando pasa algo importante (formulario 8‑K). El gráfico muestra solo los tipos graves, como promedio por día revisado, de todas las empresas públicas de EE. UU., no solo las de este sitio.",
  perDay: (n) => `${n} por día en promedio`,
  notChecked: "sin revisar",
  eventsTotal: (n, days) => `${n} eventos graves en ${days} días revisados.`,
  topKinds: "Los eventos graves más comunes",
  eventsPartial: (first) => `Tenemos eventos desde el ${first}.`,

  rareTitle: "La frase nueva más rara del año",
  rareText: "Texto nuevo muy distinto de todo lo que escribe cualquier otra empresa de este sitio.",
  rareFrom: (ticker) => `Del informe anual más reciente de ${ticker} (texto original en inglés)`,
  rareLink: "Ver la empresa",

  watchTitle: (year) => `Qué vigilar en ${year}`,
  watchText: "Palabras que las empresas empezaron a usar en sus informes anuales más recientes, y por qué importan.",
  watchCos: (n) => `${n} ${n === 1 ? "empresa empezó" : "empresas empezaron"} a usar estas palabras`,
  watchLink: "Todos los riesgos emergentes",

  methodTitle: "Cómo lo medimos",
  scope: "“Este año” significa el informe anual (10‑K) más reciente de cada empresa comparado con el anterior. Algunos se presentaron a fines de 2025.",
  notAdvice: "No es una señal para comprar ni vender. Son riesgos que las empresas admiten, no predicciones.",
  methodLink: "Cómo se calcula cada número",
  counter: (paragraphs, filings, eightK) =>
    `Para esta página comparamos ${paragraphs} párrafos de riesgo en ${filings} informes anuales y revisamos ${eightK} formularios 8‑K.`,
};

export function yearCopy(lang: Locale): Copy {
  return lang === "es" ? es : en;
}
