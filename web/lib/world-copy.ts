// [CODE] All text of the "companies vs the world" chapter (/year/2026/world), English and Spanish.
// From the preview the owner approved (docs/design/previews/year-2026-world-preview.html, sources chart = option C).
import type { Locale } from "./i18n";

const en = {
  meta: (year: number) => `${year}: what companies wrote vs what the world talked about`,
  back: (year: number) => `← ${year}: the year in risk`,
  eyebrow: (year: number) => `${year} in review · extra chapter`,
  title: "What companies wrote, and what the world talked about",
  lede: (n: number) =>
    `Companies write their list of risks once a year. The news talks about risks every day. We put the two side by side for ${n} risks, using the share of all news articles that mention each one.`,
  answer: (k: number, m: number, year: number, watch: string) =>
    `Short answer: of the ${k} risks the news talked about more in ${year - 1}, companies wrote more about ${m === k ? "all of them" : m}. For ${year + 1}, watch ${watch}.`,
  and: "and",
  timing: (year: number) =>
    `One thing to keep in mind: an annual report filed in early ${year} was written about ${year - 1}. So we compare ${year - 1}'s news with what companies wrote in their newest reports, and we use ${year}'s news to guess what their next reports will say.`,

  scEyebrow: "1 · Did companies follow the news?",
  scTitle: "Each dot is one risk",
  scAcross: (year: number) => `Left to right: did the news talk more or less about this risk in ${year - 1} than in ${year - 2}?`,
  scUp: "Bottom to top: did companies write more or less about it in their newest annual report?",
  scHow: "Top right means both grew. Hover or tap a dot for the numbers.",
  corners: { both: "Both louder", companiesAhead: "Companies ahead", newsAhead: "News ahead of companies", quiet: "Both quieter" },
  moreNews: "More news →",
  lessNews: "← Less news",
  wroteMore: "↑ Companies wrote more",
  wroteLess: "↓ Companies wrote less",
  axisNote: (year: number) =>
    `News: share of world articles, ${year - 1} vs ${year - 2} · Companies: risk paragraphs, newest annual report vs the one before`,
  tipNews: (year: number, v: string) => `News, ${year} vs ${year - 1}: ${v}`,
  tipCo: (v: string, before: number, after: number) => `Company text: ${v} (${before} → ${after} paragraphs)`,
  keyLine: (news: string, text: string) => `news ${news} · companies ${text}`,
  readBoth: "Both got louder:",
  readAhead: "Companies wrote more while the news talked less:",
  readGap: "The news talked more, companies did not follow:",
  readQuiet: "Both got quieter:",
  scChartLabel: "News change vs company text change, one dot per risk",

  srcEyebrow: "2 · Checking the news numbers",
  srcTitle: (topic: string, all: boolean) => (all ? `${topic}: every source saw the same jump` : `${topic}: do the sources agree?`),
  srcText: (topic: string, year: number) =>
    `One news database could be wrong, so we counted the same searches in other places too. Here is how much more each source wrote about ${topic.toLowerCase()} in ${year} than in ${year - 1}. +100% means twice as much. We count each source's share of all its articles, so a busier news year does not inflate the number.`,
  times: (x: string) => `${x}× as much`,
  gdelt: "GDELT (world news)",
  tallyTitle: (year: number) => `And the other risks? Do the sources agree on the direction (${year} vs ${year - 1})?`,
  tally: { all: "risks: every source agrees", most: "risks: most sources agree", split: "risks: sources split, so we make no claim" },
  srcNote: "Sources: GDELT (world news); The Guardian's own archive search; BBC and CNBC through GDELT, outlet by outlet. A source with fewer than 30 matching articles in a year is left out. Reuters and AP are not shown: GDELT has almost none of their recent articles.",
  offTitle: "What official risk indices say",
  offText: "Economists at the US Federal Reserve and at universities publish monthly risk indices built from newspapers. 100 = normal level. They are a check made by someone else, with their own method. The trade index moves like our tariff numbers. The policy index measures uncertainty about government decisions, which is not the same as a weak economy.",
  offChange: (a: string, ya: number, b: string, yb: number) => `${a} in ${ya} · ${b} in ${yb}`,
  offRange: (from: string, to: string) => `${from} – ${to} · dashed line = 100, normal level`,
  official: { "Trade Policy Uncertainty": "Trade policy uncertainty (Federal Reserve)", "Economic Policy Uncertainty": "Economic policy uncertainty (Baker, Bloom, Davis)" } as Record<string, string>,
  fedBar: "Federal Reserve trade uncertainty index",

  predEyebrow: "3 · Our prediction",
  predTitle: (next: number) => `What the ${next} annual reports should add`,
  predText: (next: number) =>
    `If companies follow the news with about a year of delay, these are the risks their next reports (most arrive in February ${next}) should write more about, and the ones that should cool down. We only use risks where most news sources agree on the direction. We will check this on this site when the reports come in.`,
  predUp: "Should get more text",
  predDown: "Should cool down",
  predNone: "No risk got clearly louder.",
  predLine: (v: string, year: number) => `news ${v} in ${year}`,
  stamp: (fetched: string, next: number) => `Based on news up to ${fetched} · to check in Feb–Mar ${next}`,

  methodEyebrow: "How we measured",
  methodTitle: "Sources and searches",
  methodText: "Every news number is a share: articles about the risk divided by all articles from the same source, so a busier news year does not inflate it. Three risks (competition, innovation, patents) are left out: no search finds them without catching lots of unrelated news. Not a buy or sell signal.",
  thSource: "Source", thWhat: "What it is", thCount: "What we count",
  sources: [
    ["GDELT", "A free, open research database that collects news articles from websites around the world, every 15 minutes.", "Share of all world news articles that match the search, per month"],
    ["The Guardian", "UK newspaper with a free, open archive search (Open Platform)", "Matching articles as a share of all Guardian articles, per year"],
    ["BBC, CNBC", "Major news outlets, counted one at a time through GDELT", "Matching articles as a share of that outlet's articles, per year"],
    ["Trade Policy Uncertainty Index", "Caldara, Iacoviello and others, Federal Reserve Board", "Share of newspaper articles about trade policy uncertainty, monthly"],
    ["Economic Policy Uncertainty Index", "Baker, Bloom and Davis (policyuncertainty.com)", "US newspaper articles about economic policy uncertainty, monthly"],
    ["Our annual reports (10‑Ks)", "Annual reports of big US companies, from SEC EDGAR", "Risk paragraphs per topic, newest report vs the one before"],
  ] as [string, string, string][],
  thRisk: "Risk", thSearch: "News search (GDELT)",
  thChange: (year: number) => `${year} vs ${year - 1}`,
  fetched: (d: string) => `News data fetched on ${d}; the last month is not complete.`,
};

type Copy = typeof en;

const es: Copy = {
  meta: (year) => `${year}: lo que escribieron las empresas y de qué habló el mundo`,
  back: (year) => `← ${year}: el año en riesgos`,
  eyebrow: (year) => `Resumen de ${year} · capítulo extra`,
  title: "Lo que escribieron las empresas y de qué habló el mundo",
  lede: (n) =>
    `Las empresas escriben su lista de riesgos una vez al año. Las noticias hablan de riesgos todos los días. Pusimos las dos cosas lado a lado para ${n} riesgos, con la proporción de todas las noticias que menciona cada uno.`,
  answer: (k, m, year, watch) =>
    `Respuesta corta: de los ${k} riesgos de los que las noticias hablaron más en ${year - 1}, las empresas escribieron más sobre ${m === k ? "todos" : m}. Para ${year + 1}, atentos a ${watch}.`,
  and: "y",
  timing: (year) =>
    `Un detalle a tener en cuenta: un informe anual presentado a principios de ${year} se escribió sobre ${year - 1}. Por eso comparamos las noticias de ${year - 1} con lo que las empresas escribieron en sus informes más recientes, y usamos las noticias de ${year} para anticipar qué dirán sus próximos informes.`,

  scEyebrow: "1 · ¿Las empresas siguieron a las noticias?",
  scTitle: "Cada punto es un riesgo",
  scAcross: (year) => `De izquierda a derecha: ¿las noticias hablaron más o menos de este riesgo en ${year - 1} que en ${year - 2}?`,
  scUp: "De abajo hacia arriba: ¿las empresas escribieron más o menos sobre él en su informe anual más reciente?",
  scHow: "Arriba a la derecha significa que crecieron las dos cosas. Pasa el cursor o toca un punto para ver los números.",
  corners: { both: "Ambos suben", companiesAhead: "Empresas por delante", newsAhead: "Noticias por delante de las empresas", quiet: "Ambos bajan" },
  moreNews: "Más noticias →",
  lessNews: "← Menos noticias",
  wroteMore: "↑ Las empresas escribieron más",
  wroteLess: "↓ Las empresas escribieron menos",
  axisNote: (year) =>
    `Noticias: proporción de artículos del mundo, ${year - 1} frente a ${year - 2} · Empresas: párrafos de riesgo, informe anual más reciente frente al anterior`,
  tipNews: (year, v) => `Noticias, ${year} frente a ${year - 1}: ${v}`,
  tipCo: (v, before, after) => `Texto de las empresas: ${v} (${before} → ${after} párrafos)`,
  keyLine: (news, text) => `noticias ${news} · empresas ${text}`,
  readBoth: "Subieron las dos cosas:",
  readAhead: "Las empresas escribieron más mientras las noticias hablaban menos:",
  readGap: "Las noticias hablaron más y las empresas no las siguieron:",
  readQuiet: "Bajaron las dos cosas:",
  scChartLabel: "Cambio en las noticias frente al cambio en el texto de las empresas, un punto por riesgo",

  srcEyebrow: "2 · Revisando los números de las noticias",
  srcTitle: (topic, all) => (all ? `${topic}: todas las fuentes vieron el mismo salto` : `${topic}: ¿coinciden las fuentes?`),
  srcText: (topic, year) =>
    `Una sola base de noticias podría equivocarse, así que contamos las mismas búsquedas en otros lugares. Esto es cuánto más escribió cada fuente sobre ${topic.toLowerCase()} en ${year} que en ${year - 1}. +100% significa el doble. Contamos la proporción de todos los artículos de cada fuente, para que un año con más noticias no infle el número.`,
  times: (x) => `multiplicado por ${x}`,
  gdelt: "GDELT (noticias del mundo)",
  tallyTitle: (year) => `¿Y los otros riesgos? ¿Las fuentes coinciden en la dirección (${year} frente a ${year - 1})?`,
  tally: { all: "riesgos: todas las fuentes coinciden", most: "riesgos: la mayoría de las fuentes coincide", split: "riesgos: las fuentes se dividen, así que no afirmamos nada" },
  srcNote: "Fuentes: GDELT (noticias del mundo); el buscador del archivo de The Guardian; BBC y CNBC a través de GDELT, medio por medio. Si una fuente tiene menos de 30 artículos en un año, no se usa. No mostramos Reuters ni AP: GDELT casi no tiene sus artículos recientes.",
  offTitle: "Qué dicen los índices oficiales de riesgo",
  offText: "Economistas de la Reserva Federal de EE. UU. y de universidades publican cada mes índices de riesgo hechos a partir de periódicos. 100 = nivel normal. Son una comprobación hecha por otras personas, con su propio método. El índice comercial se mueve como nuestros números de aranceles. El índice de política mide la incertidumbre sobre decisiones del gobierno, que no es lo mismo que una economía débil.",
  offChange: (a, ya, b, yb) => `${a} en ${ya} · ${b} en ${yb}`,
  offRange: (from, to) => `${from} – ${to} · línea punteada = 100, nivel normal`,
  official: { "Trade Policy Uncertainty": "Incertidumbre de política comercial (Reserva Federal)", "Economic Policy Uncertainty": "Incertidumbre de política económica (Baker, Bloom, Davis)" },
  fedBar: "Índice de incertidumbre comercial de la Reserva Federal",

  predEyebrow: "3 · Nuestra predicción",
  predTitle: (next) => `Qué deberían agregar los informes anuales de ${next}`,
  predText: (next) =>
    `Si las empresas siguen a las noticias con cerca de un año de retraso, estos son los riesgos sobre los que sus próximos informes (la mayoría llega en febrero de ${next}) deberían escribir más, y los que deberían enfriarse. Solo usamos riesgos en los que la mayoría de las fuentes coincide en la dirección. Lo comprobaremos en este sitio cuando lleguen los informes.`,
  predUp: "Deberían tener más texto",
  predDown: "Deberían enfriarse",
  predNone: "Ningún riesgo subió con claridad.",
  predLine: (v, year) => `noticias ${v} en ${year}`,
  stamp: (fetched, next) => `Basado en noticias hasta el ${fetched} · se comprobará en feb–mar de ${next}`,

  methodEyebrow: "Cómo lo medimos",
  methodTitle: "Fuentes y búsquedas",
  methodText: "Cada número de noticias es una proporción: artículos sobre el riesgo divididos por todos los artículos de la misma fuente, para que un año con más noticias no lo infle. Dejamos fuera tres riesgos (competencia, innovación, patentes): ninguna búsqueda los encuentra sin atrapar muchas noticias que no tienen nada que ver. No es una señal para comprar ni vender.",
  thSource: "Fuente", thWhat: "Qué es", thCount: "Qué contamos",
  sources: [
    ["GDELT", "Una base de datos gratuita y abierta para investigación que reúne artículos de sitios de noticias de todo el mundo, cada 15 minutos.", "Proporción de todas las noticias del mundo que coinciden con la búsqueda, por mes"],
    ["The Guardian", "Periódico del Reino Unido con un buscador de archivo abierto y gratuito (Open Platform)", "Artículos que coinciden, como proporción de todos los artículos de The Guardian, por año"],
    ["BBC, CNBC", "Grandes medios de noticias, contados uno por uno a través de GDELT", "Artículos que coinciden, como proporción de los artículos de ese medio, por año"],
    ["Índice de incertidumbre de política comercial", "Caldara, Iacoviello y otros, Junta de la Reserva Federal", "Proporción de artículos de periódicos sobre incertidumbre en política comercial, por mes"],
    ["Índice de incertidumbre de política económica", "Baker, Bloom y Davis (policyuncertainty.com)", "Artículos de periódicos de EE. UU. sobre incertidumbre en política económica, por mes"],
    ["Nuestros informes anuales (10‑K)", "Informes anuales de grandes empresas de EE. UU., de SEC EDGAR", "Párrafos de riesgo por tema, informe más reciente frente al anterior"],
  ],
  thRisk: "Riesgo", thSearch: "Búsqueda de noticias (GDELT)",
  thChange: (year) => `${year} frente a ${year - 1}`,
  fetched: (d) => `Datos de noticias descargados el ${d}; el último mes no está completo.`,
};

export function worldCopy(lang: Locale): Copy {
  return lang === "es" ? es : en;
}
