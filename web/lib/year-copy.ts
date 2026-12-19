// [CODE] All text of the year review page (/year/2026), English and Spanish.
// Structure reviewed by Criterio 2026-12-11 (docs/proposals/2026-12-year-in-risk.md).
import type { Locale } from "./i18n";
import { share, type Share } from "./plain-numbers";

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const shareEn = (s: Share) => `${s.q === "almost" ? "almost " : s.q === "over" ? "over " : ""}${s.x} in ${s.den}`;
const shareEs = (s: Share) => `${s.q === "almost" ? "casi " : s.q === "over" ? "más de " : ""}${s.x} de cada ${s.den}`;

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
  // Story page (2026-12-13, from docs/design/previews/year-2026-preview.html)
  countLine: (cos: number, year: number) => `risk paragraphs read in the annual reports of ${cos} big US companies. This is what worried them most in ${year}.`,
  riskOfYear: "The risk of the year",
  addedLine: (n: number, total: number) => {
    const s = share(n, total);
    return s ? `${cap(shareEn(s))} companies (${n} of ${total}) added new warnings about it.` : `${n} of ${total} companies added new warnings about it.`;
  },
  startTour: "Start the tour",

  guessEyebrow: "Guess first",
  guessTitle: "Which risk grew the most in companies' annual reports?",
  guessText: "Compared with their annual report one year earlier. Pick one.",
  guessRight: "Right.",
  guessWrong: (name: string, pct: string) => `Not this one: ${name} grew ${pct}.`,
  guessAnswer: (name: string, pct: string, b: number, a: number) => `${name} grew the most: ${pct}, from ${b} to ${a} paragraphs.`,

  aiEyebrow: "The fastest-growing risk",
  aiTitle: (year: number) => `Artificial intelligence: the risk that grew the most in ${year}`,
  aiTitlePlain: "Artificial intelligence, company by company",
  aiMore: "more paragraphs on AI",
  aiMoreSub: (b: number, a: number, n: number) => `${b} → ${a}, at ${n} companies`,
  aiWroteMore: "companies wrote more about it",
  aiWroteMoreSub: (f: number) => (f === 1 ? "only 1 wrote less" : `only ${f} wrote less`),
  aiMention: "companies now mention AI",
  aiMentionSub: (n: number, total: number) => {
    const s = share(n, total);
    return s ? `that is ${shareEn(s)}, in their newest annual report` : "in their newest annual report";
  },
  aiEvery: (b: number, a: number) => `For every ${b === 1 ? "paragraph" : `${b} paragraphs`} on AI in the last report, there are now ${a}.`,
  of: (n: number) => ` of ${n}`,
  tabTech: "Tech and internet",
  tabRest: "Everyone else",
  axisBefore: "Last report",
  axisAfter: "Newest report",
  axisAi: (max: number) => `AI paragraphs (scale 0–${max})`,
  techNote: (name: string, b: number, a: number, fell: string[]) =>
    `${name} wrote the most new text on AI, from ${b} to ${a} paragraphs.` + (fell.length ? ` ${fell.join(", ")} wrote less.` : ""),
  restNote: (first: string[]) =>
    "AI is no longer only a tech risk. Banks, shops, energy and health companies wrote more about it." +
    (first.length ? ` ${first.join(", ")} wrote about AI for the first time.` : ""),

  raceEyebrow: "What got hotter, what cooled down",
  raceTitle: (n: number) => `All ${n} risks, last report vs newest`,
  raceText: (cos: number) => `The ${cos} companies where we can compare both reports. Hover or tap a row to see what the risk means.`,
  viewPct: "Change in paragraphs",
  viewCos: "Companies writing more vs less",
  keyPct: ["fewer paragraphs", "more paragraphs"] as [string, string],
  keyCos: ["more companies wrote less", "more companies wrote more"] as [string, string],
  raceTip: (b: number, a: number, more: number, fewer: number) => `${b} → ${a} paragraphs · ${more} wrote more, ${fewer} wrote less`,

  calEyebrow: "When the reports came out",
  calTitle: (month: string) => `Most big companies publish their annual report in ${month}`,
  calText: "One mark per company, by the month its newest annual report (10‑K) was filed. Tap a month.",
  calPicked: (month: string, n: number) => (n ? `${month}: ${n} ${n === 1 ? "report" : "reports"}` : `${month}: none`),
  newsEyebrow: "Meanwhile, in the news",
  newsTitle: "How loud each risk was in the world's news",
  newsText: (from: string, to: string, year: number) =>
    `Share of all news articles in the world that mention each risk, month by month, ${from} to ${to}. The % compares ${year} with ${year - 1}: warm colours mean louder, blue-grey means quieter.`,
  newsLegend: (year: number) => [`${year - 2}–${year - 1}`, `${year}, louder`, `${year}, quieter`, `loudest month, ${year - 2}–${year}`],
  newsChange: (pct: string, year: number, month: string) => `${pct} in ${year} · loudest: ${month}`,
  newsPeak: (month: string) => `Loudest: ${month}`,
  newsMore: "Did companies follow the news? See the extra chapter",
  newsSource: (date: string) =>
    `News: GDELT, a free, public database of news from around the world. Data up to ${date}, so the last month is not complete.`,
  calMonth: (month: string, n: number) => `${month}: ${n} ${n === 1 ? "report" : "reports"}`,

  whEyebrow: "Warned vs happened",
  whTitle: "What companies warned about, and what actually happened",
  whText: (cos: number, year: number, total: string, serious: number, oneIn: number | null) =>
    `Annual reports say what could go wrong. A form 8‑K must be filed within 4 working days when something big does go wrong: a cyberattack, a restructuring, numbers that were wrong. Our ${cos} companies filed ${total} 8‑Ks in ${year}. Only ${serious} ${serious === 1 ? "was" : "were"} serious` +
    (oneIn ? `, about 1 in ${oneIn}.` : "."),
  laneWarned: "Warned",
  laneWarnedSub: "annual reports",
  laneHappened: "Happened",
  laneHappenedSub: "8‑K filings",
  whKey: "Grey bar = all 8‑Ks that month. Red mark = a serious one. Tap a mark.",
  warnedK: (date: string) => `Warned · annual report, ${date}`,
  warnedT: (name: string, topic: string, n: number) => `${name} listed ${n} risk paragraphs about ${topic}`,
  warnedText: (n: number, total: number) => `${n} of the ${total} risk paragraphs in that annual report.`,
  happenedK: (date: string) => `Happened · ${date}`,
  happenedT: (name: string, what: string) => `${name}: ${what}`,
  filing: "Filing",
  routineNote: (n: number) => `Left out as mostly routine: ${n} filings such as “contract ended” (most are old loans replaced by new ones) or a stock exchange move.`,

  rareHead: "No other company on this site writes anything like it",
  watchHead: "New words companies started using this year",
  watchTap: "Tap a card to see why it matters.",
  whyOpen: "Why it matters",
  whyClose: "Close",

  // Homepage band (until 31 Jan of the next year), app/[lang]/page.tsx
  band: (year: number) => `${year}, the year in risk: which danger grew the most?`,
  bandLink: "See the review",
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
  rareFrom: (ticker) => `Del informe anual más reciente de ${ticker}, texto original en inglés`,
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
  countLine: (cos, year) => `párrafos de riesgo leídos en los informes anuales de ${cos} grandes empresas de EE. UU. Esto es lo que más les preocupó en ${year}.`,
  riskOfYear: "El riesgo del año",
  addedLine: (n, total) => {
    const s = share(n, total);
    return s ? `${cap(shareEs(s))} empresas (${n} de ${total}) agregaron nuevas advertencias sobre él.` : `${n} de ${total} empresas agregaron nuevas advertencias sobre él.`;
  },
  startTour: "Empezar el recorrido",

  guessEyebrow: "Adivina primero",
  guessTitle: "¿Qué riesgo creció más en los informes anuales de las empresas?",
  guessText: "Comparado con su informe anual de un año antes. Elige uno.",
  guessRight: "Correcto.",
  guessWrong: (name, pct) => `No es este: ${name} creció ${pct}.`,
  guessAnswer: (name, pct, b, a) => `${name} fue el que más creció: ${pct}, de ${b} a ${a} párrafos.`,

  aiEyebrow: "El riesgo que más creció",
  aiTitle: (year) => `Inteligencia artificial: el riesgo que más creció en ${year}`,
  aiTitlePlain: "Inteligencia artificial, empresa por empresa",
  aiMore: "más párrafos sobre IA",
  aiMoreSub: (b, a, n) => `${b} → ${a}, en ${n} empresas`,
  aiWroteMore: "empresas escribieron más sobre ella",
  aiWroteMoreSub: (f) => (f === 1 ? "solo 1 escribió menos" : `solo ${f} escribieron menos`),
  aiMention: "empresas ya mencionan la IA",
  aiMentionSub: (n, total) => {
    const s = share(n, total);
    return s ? `es decir, ${shareEs(s)}, en su informe anual más reciente` : "en su informe anual más reciente";
  },
  aiEvery: (b, a) => `Por cada ${b === 1 ? "párrafo" : `${b} párrafos`} sobre IA en el informe anterior, ahora hay ${a}.`,
  of: (n) => ` de ${n}`,
  tabTech: "Tecnología e internet",
  tabRest: "Todas las demás",
  axisBefore: "Informe anterior",
  axisAfter: "Informe más reciente",
  axisAi: (max) => `Párrafos sobre IA (escala 0–${max})`,
  techNote: (name, b, a, fell) =>
    `${name} fue la que más texto nuevo escribió sobre IA: de ${b} a ${a} párrafos.` + (fell.length ? ` ${fell.join(", ")} ${fell.length === 1 ? "escribió" : "escribieron"} menos.` : ""),
  restNote: (first) =>
    "La IA ya no es solo un riesgo de las tecnológicas. Bancos, tiendas, empresas de energía y de salud escribieron más sobre ella." +
    (first.length ? ` ${first.join(", ")} ${first.length === 1 ? "escribió" : "escribieron"} sobre IA por primera vez.` : ""),

  raceEyebrow: "Qué subió y qué bajó",
  raceTitle: (n) => `Los ${n} riesgos, informe anterior frente al más reciente`,
  raceText: (cos) => `Las ${cos} empresas donde podemos comparar los dos informes. Pasa el cursor o toca una fila para ver qué significa el riesgo.`,
  viewPct: "Cambio en párrafos",
  viewCos: "Empresas que escriben más o menos",
  keyPct: ["menos párrafos", "más párrafos"],
  keyCos: ["más empresas escribieron menos", "más empresas escribieron más"],
  raceTip: (b, a, more, fewer) => `${b} → ${a} párrafos · ${more} escribieron más, ${fewer} escribieron menos`,

  calEyebrow: "Cuándo salieron los informes",
  calTitle: (month) => `La mayoría de las grandes empresas publica su informe anual en ${month}`,
  calText: "Una marca por empresa, según el mes en que presentó su informe anual (10‑K) más reciente. Toca un mes.",
  calPicked: (month, n) => (n ? `${month}: ${n} ${n === 1 ? "informe" : "informes"}` : `${month}: ninguno`),
  newsEyebrow: "Mientras tanto, en las noticias",
  newsTitle: "Cuánto se habló de cada riesgo en las noticias del mundo",
  newsText: (from, to, year) =>
    `Porcentaje de todas las noticias del mundo que mencionan cada riesgo, mes a mes, de ${from} a ${to}. El % compara ${year} con ${year - 1}: los colores cálidos indican que se habló más; el gris azulado, que se habló menos.`,
  newsLegend: (year) => [`${year - 2}–${year - 1}`, `${year}, se habló más`, `${year}, se habló menos`, `mes más mencionado, ${year - 2}–${year}`],
  newsChange: (pct, year, month) => `${pct} en ${year} · más mencionado: ${month}`,
  newsPeak: (month) => `Más mencionado: ${month}`,
  newsMore: "¿Las empresas siguieron a las noticias? Mira el capítulo extra",
  newsSource: (date) =>
    `Noticias: GDELT, una base de datos gratuita y pública de noticias de todo el mundo. Datos hasta el ${date}, así que el último mes no está completo.`,
  calMonth: (month, n) => `${month}: ${n} ${n === 1 ? "informe" : "informes"}`,

  whEyebrow: "Lo advertido y lo que pasó",
  whTitle: "Sobre qué advirtieron las empresas, y qué pasó de verdad",
  whText: (cos, year, total, serious, oneIn) =>
    `Los informes anuales dicen qué podría salir mal. Cuando algo importante sí sale mal, hay que presentar un formulario 8‑K en 4 días hábiles: un ciberataque, una reestructuración, cifras que estaban mal. Nuestras ${cos} empresas presentaron ${total} formularios 8‑K en ${year}. Solo ${serious} ${serious === 1 ? "fue grave" : "fueron graves"}` +
    (oneIn ? `, más o menos 1 de cada ${oneIn}.` : "."),
  laneWarned: "Advertido",
  laneWarnedSub: "informes anuales",
  laneHappened: "Pasó",
  laneHappenedSub: "formularios 8‑K",
  whKey: "Barra gris = todos los 8‑K de ese mes. Marca roja = uno grave. Toca una marca.",
  warnedK: (date) => `Advertido · informe anual, ${date}`,
  warnedT: (name, topic, n) => `${name} incluyó ${n} párrafos de riesgo sobre ${topic}`,
  warnedText: (n, total) => `${n} de los ${total} párrafos de riesgo de ese informe anual.`,
  happenedK: (date) => `Pasó · ${date}`,
  happenedT: (name, what) => `${name}: ${what}`,
  filing: "Formulario",
  routineNote: (n) => `Quedaron fuera por ser en su mayoría de rutina: ${n} formularios como “contrato terminado” (la mayoría son préstamos viejos reemplazados por nuevos) o un cambio de bolsa.`,

  rareHead: "Ninguna otra empresa de este sitio escribe algo parecido",
  watchHead: "Palabras nuevas que las empresas empezaron a usar este año",
  watchTap: "Toca una tarjeta para ver por qué importa.",
  whyOpen: "Por qué importa",
  whyClose: "Cerrar",

  band: (year) => `${year}, el año en riesgos: ¿qué peligro creció más?`,
  bandLink: "Ver el resumen",
};

export function yearCopy(lang: Locale): Copy {
  return lang === "es" ? es : en;
}
