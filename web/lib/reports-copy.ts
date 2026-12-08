// [CODE] All text of the monthly report pages (/reports), English and Spanish.
import type { Locale } from "./i18n";

const en = {
  h1: "Monthly report",
  intro:
    "Once a month, what moved in the risks that big US companies admit to: new annual reports (10-K), big rewrites, which kinds of serious events grew or fell in 8-K filings, and the risks most companies are writing new text about.",
  draft: "In progress: updated every night until the month ends",
  final: "Final",
  byAi: (model: string) =>
    `Summary written by AI (${model}) from the facts below only. Code checked every sentence: each one cites a fact, and every number in it is in that fact.`,
  byCode: "Summary written by code from the facts below (the AI was not available).",
  updated: (when: string) => `Updated ${when}`,
  factsTitle: "The facts",
  factsText: "Counted by code from our database. The summary above can only use these.",
  filingsTitle: "New 10-Ks this month",
  filingsText: "Annual reports filed by companies on this site, the most rewritten first.",
  colCompany: "Company",
  colFiled: "Filed",
  colMoved: "New or rewritten",
  movedHelp: "Share of the risk-section paragraphs that are new or rewritten compared with the year before.",
  noFilings: "No company on the site filed a 10-K this month.",
  changesTitle: "Big changes inside the reports",
  rewrote: (topic: string, moved: number, of: number) => `rewrote most of its “${topic}” risk (${moved} of ${of} paragraphs)`,
  added: (topic: string) => `added a risk it did not cover before: “${topic}”`,
  eventsTitle: "Events companies must announce (8-K)",
  eventsText: (days: number, total: number) =>
    `On ${days} checked ${days === 1 ? "day" : "days"}, US companies filed ${total} reports (form 8-K) about events they must announce. This counts all US companies, not only the ones on this site.`,
  noEvents: "No 8-K events were collected this month.",
  split: (serious: number, routine: number) =>
    `${serious} were about serious problems. The other ${routine} were mostly routine paperwork.`,
  movesTitle: "What grew or fell since last month",
  movesText: "Serious kinds of report, per checked day, so months with more or fewer checked days compare fairly.",
  perDay: (rate: number, n: number) => `${rate} a day (${n})`,
  vs: "vs",
  grew: "grew",
  fell: "fell",
  seriousTitle: "Serious problems",
  routineTitle: "Mostly routine",
  severeTitle: "The most serious ones",
  oursTitle: "From companies on this site",
  source: "SEC filing",
  topicsTitle: "Risks with the most new text",
  topicsText: (total: number) =>
    `Companies (of ${total}) whose latest 10-K added new text about each risk. Not only this month: the latest report of every company.`,
  read: (pct: number) => `Our AI has read ${pct}% of the risk paragraphs in the latest 10-Ks so far, so these counts can still grow.`,
  archive: "All reports",
  empty: "No monthly report yet. The first one appears after the nightly job runs.",
  back: "All reports",
  notAdvice: "Facts from public SEC filings. Not investment advice.",
};

const es: typeof en = {
  h1: "Informe mensual",
  intro:
    "Una vez al mes, qué se movió en los riesgos que admiten las grandes empresas de EE. UU.: nuevos informes anuales (10-K), grandes reescrituras, qué tipos de hechos graves subieron o bajaron en los formularios 8-K y los riesgos sobre los que más empresas escriben texto nuevo.",
  draft: "En curso: se actualiza cada noche hasta que termine el mes",
  final: "Final",
  byAi: (model: string) =>
    `Resumen escrito por IA (${model}) solo con los datos de abajo. El código revisó cada frase: cada una cita un dato, y cada número está en ese dato.`,
  byCode: "Resumen escrito por código con los datos de abajo (la IA no estaba disponible).",
  updated: (when: string) => `Actualizado el ${when}`,
  factsTitle: "Los datos",
  factsText: "Contados por código en nuestra base de datos. El resumen de arriba solo puede usar estos.",
  filingsTitle: "Nuevos 10-K este mes",
  filingsText: "Informes anuales presentados por empresas de este sitio, primero los más reescritos.",
  colCompany: "Empresa",
  colFiled: "Presentado",
  colMoved: "Nuevo o reescrito",
  movedHelp: "Parte de los párrafos de la sección de riesgos que son nuevos o reescritos respecto al año anterior.",
  noFilings: "Ninguna empresa del sitio presentó un 10-K este mes.",
  changesTitle: "Grandes cambios dentro de los informes",
  rewrote: (topic: string, moved: number, of: number) => `reescribió casi todo su riesgo «${topic}» (${moved} de ${of} párrafos)`,
  added: (topic: string) => `agregó un riesgo que antes no cubría: «${topic}»`,
  eventsTitle: "Hechos que las empresas deben anunciar (8-K)",
  eventsText: (days: number, total: number) =>
    `En ${days} ${days === 1 ? "día revisado" : "días revisados"}, empresas de EE. UU. presentaron ${total} informes (formulario 8-K) sobre hechos que deben anunciar. Cuenta todas las empresas de EE. UU., no solo las de este sitio.`,
  noEvents: "No se recogieron eventos 8-K este mes.",
  split: (serious: number, routine: number) =>
    `${serious} fueron sobre problemas graves. Los otros ${routine} fueron casi siempre trámites de rutina.`,
  movesTitle: "Qué subió o bajó respecto al mes pasado",
  movesText: "Tipos de informe graves, por día revisado, para comparar bien meses con más o menos días revisados.",
  perDay: (rate: number, n: number) => `${String(rate).replace(".", ",")} por día (${n})`,
  vs: "frente a",
  grew: "subió",
  fell: "bajó",
  seriousTitle: "Problemas graves",
  routineTitle: "Casi siempre de rutina",
  severeTitle: "Los más graves",
  oursTitle: "De empresas de este sitio",
  source: "Documento en la SEC",
  topicsTitle: "Riesgos con más texto nuevo",
  topicsText: (total: number) =>
    `Empresas (de ${total}) cuyo último 10-K agregó texto nuevo sobre cada riesgo. No solo este mes: el último informe de cada empresa.`,
  read: (pct: number) => `Nuestra IA ya leyó el ${pct}% de los párrafos de riesgo de los últimos 10-K, así que estas cifras aún pueden crecer.`,
  archive: "Todos los informes",
  empty: "Todavía no hay informe mensual. El primero aparece después de la tarea nocturna.",
  back: "Todos los informes",
  notAdvice: "Datos de documentos públicos de la SEC. No es asesoramiento de inversión.",
};

export const reportsCopy = (lang: Locale) => (lang === "en" ? en : es);
