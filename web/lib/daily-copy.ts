// [CODE] All text of the "Risk of the day" card (components/RiskOfDay.tsx), English and Spanish.
import type { Locale } from "./i18n";

type Fmt = (n: number) => string;

const en = {
  label: "Risk of the day",
  // The homepage line: how many companies mention the risk now vs last year (real counts).
  line: (name: string, n: number, total: number, prev: number) =>
    `${name}: ${n} of ${total} ${total === 1 ? "company" : "companies"} ${n === 1 ? "mentions" : "mention"} it, ${
      n > prev ? `up from ${prev} last year` : n < prev ? `down from ${prev} last year` : "same as last year"
    }.`,
  note: "A new risk every day, picked automatically from our data. The numbers are live; no AI wrote this text.",
  topic: {
    headline: (name: string, added: number, total: number) =>
      `${name}: ${added} of ${total} companies added new text about it this year`,
    barMention: "Mention it in their risk section",
    barAdded: "Added a new paragraph about it",
    more: "Read what they wrote",
  },
  theme: {
    cos: (name: string, a: number, b: number) => `${name}: from ${a} to ${b} companies in one year`,
    same: (name: string, a: string, b: string) => `${name}: from ${a} to ${b} mentions in one year`,
    barBefore: "Companies using the words last year",
    barAfter: "This year",
    mentions: (a: number, b: number, fmt: Fmt) => `${fmt(a)} → ${fmt(b)} mentions in the risk sections`,
    of: (n: number) => `out of ${n} companies with both reports`,
    more: "See every rising and fading risk",
  },
  cyber: {
    headline: (n: number, date: string) =>
      n === 1
        ? `A company reported a cybersecurity incident to the SEC on ${date}`
        : `${n} companies reported a cybersecurity incident to the SEC on ${date}`,
    text: "US rules (8-K item 1.05) give a company four working days to tell investors about a serious cyberattack, once it decides the attack matters.",
    filing: "Read the filing",
    more: "Every risk event this month",
  },
};

type Copy = typeof en;

const es: Copy = {
  label: "Riesgo del día",
  line: (name, n, total, prev) =>
    `${name}: ${n} de ${total} ${total === 1 ? "empresa" : "empresas"} ${n === 1 ? "lo menciona" : "lo mencionan"}, ${
      n > prev ? `subió (el año pasado: ${prev})` : n < prev ? `bajó (el año pasado: ${prev})` : "igual que el año pasado"
    }.`,
  note: "Un riesgo nuevo cada día, elegido automáticamente de nuestros datos. Los números están en vivo; ninguna IA escribió este texto.",
  topic: {
    headline: (name, added, total) => `${name}: ${added} de ${total} empresas agregaron texto nuevo sobre esto este año`,
    barMention: "Lo mencionan en su sección de riesgos",
    barAdded: "Agregaron un párrafo nuevo sobre esto",
    more: "Lee lo que escribieron",
  },
  theme: {
    cos: (name, a, b) => `${name}: de ${a} a ${b} empresas en un año`,
    same: (name, a, b) => `${name}: de ${a} a ${b} menciones en un año`,
    barBefore: "Empresas que usaban estas palabras el año pasado",
    barAfter: "Este año",
    mentions: (a, b, fmt) => `${fmt(a)} → ${fmt(b)} menciones en las secciones de riesgos`,
    of: (n) => `de ${n} empresas con los dos informes`,
    more: "Ver los riesgos que suben y bajan",
  },
  cyber: {
    headline: (n, date) =>
      n === 1
        ? `Una empresa informó un incidente de ciberseguridad a la SEC el ${date}`
        : `${n} empresas informaron un incidente de ciberseguridad a la SEC el ${date}`,
    text: "Las reglas de EE. UU. (8-K, punto 1.05) dan a una empresa cuatro días hábiles para avisar a los inversores de un ciberataque grave, desde que decide que el ataque importa.",
    filing: "Leer el documento",
    more: "Todos los eventos de riesgo del mes",
  },
};

export const DAILY_COPY: Record<Locale, Copy> = { en, es };
