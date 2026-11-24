// [CODE] Plain-language explainer for each risk 8-K item we track (research idea #10).
// Shown in components/EventFeed.tsx: a card when a type is picked, and a one-line tooltip on
// every chip. Written by hand from the SEC's Form 8-K instructions; English and Spanish.
import type { Locale } from "./i18n";

export type Explainer = {
  short: string; // one line, for tooltips
  what: string; // what the company is telling you
  why: string; // why it matters for an everyday reader
  watch: string; // what to look for in the filing
};

const en: Record<string, Explainer> = {
  "1.02": {
    short: "An important contract ended early.",
    what: "The company or its partner ended a major contract before its planned end, outside the normal course of business.",
    why: "If that contract brought a lot of sales, supplies or financing, losing it can hurt revenue or operations.",
    watch: "Who ended it, why, and whether the company says it will pay a penalty.",
  },
  "1.03": {
    short: "The company filed for bankruptcy or a court took control.",
    what: "The company entered bankruptcy (in the US often Chapter 11, a court-supervised restructuring) or a receiver now runs it.",
    why: "Shareholders are usually paid last, often nothing. Workers, suppliers and lenders may also lose money.",
    watch: "Chapter 11 (try to survive) or Chapter 7 (close and sell everything), and any plan for existing shares.",
  },
  "1.05": {
    short: "A cyberattack serious enough that investors need to know.",
    what: "The company decided a cybersecurity incident is material: big enough to matter to investors. The rule exists since December 2023.",
    why: "Attacks can stop operations, leak customer data and lead to fines or lawsuits. Your own data may be involved.",
    watch: "What was affected, whether customer data was taken, and whether the company says the impact is known yet.",
  },
  "2.04": {
    short: "A debt must be paid back sooner than planned.",
    what: "Something happened (for example a missed payment or a broken loan condition) that makes a debt due earlier or bigger.",
    why: "The company may need cash it does not have, which can lead to new borrowing on worse terms or worse.",
    watch: "How much is due, by when, and whether lenders agreed to wait (a \"waiver\").",
  },
  "2.05": {
    short: "Restructuring: closing sites, cutting jobs or leaving a business.",
    what: "The company committed to an exit or cost-cutting plan with material costs, such as layoffs, closures or ending a product line.",
    why: "Often a sign of weaker demand or a change of strategy. It can mean job losses for employees and suppliers.",
    watch: "How many jobs, which sites, the total cost, and the reason the company gives.",
  },
  "2.06": {
    short: "Something the company owns is now worth much less.",
    what: "The company wrote down (an \"impairment\") the value of an asset: a factory, a purchased company, goodwill or an investment.",
    why: "It admits a past purchase or project will earn less than expected. Profits fall on paper, even if no cash leaves.",
    watch: "The size of the write-down and which business or purchase it comes from.",
  },
  "3.01": {
    short: "A stock exchange problem: delisting warning or a move.",
    what: "The exchange told the company it breaks a listing rule (for example a share price under $1 or late reports), or the company moves or leaves the exchange.",
    why: "A delisted share is harder to buy and sell. Often a sign of financial trouble, but sometimes just a planned move.",
    watch: "Which rule, how long the company has to fix it, and whether it is a warning or a final decision.",
  },
  "4.01": {
    short: "The company changed its auditor.",
    what: "The outside accounting firm that checks the company's numbers resigned, was fired, or was replaced.",
    why: "Often routine (cost, a merger). It is a warning sign when the auditor resigns or reports disagreements.",
    watch: "Who decided, and whether the filing mentions any \"disagreements\" or \"reportable events\".",
  },
  "4.02": {
    short: "Past financial statements can no longer be trusted.",
    what: "The company or its auditor says earlier reported numbers contain errors and should not be relied on. They will be corrected (a \"restatement\").",
    why: "Investors made decisions on wrong numbers. It can point to weak controls and often leads to investigations.",
    watch: "Which periods, how big the error is, and whether it was found by the company or by the auditor.",
  },
};

const es: Record<string, Explainer> = {
  "1.02": {
    short: "Un contrato importante terminó antes de tiempo.",
    what: "La empresa o su socio terminó un contrato importante antes de la fecha prevista, fuera de lo normal del negocio.",
    why: "Si ese contrato aportaba muchas ventas, suministros o financiación, perderlo puede afectar ingresos u operaciones.",
    watch: "Quién lo terminó, por qué y si la empresa dice que pagará una penalidad.",
  },
  "1.03": {
    short: "La empresa se declaró en quiebra o un tribunal tomó el control.",
    what: "La empresa entró en quiebra (en EE. UU. suele ser el Capítulo 11, una reestructuración supervisada por un juez) o un administrador judicial la dirige.",
    why: "Los accionistas cobran al final, muchas veces nada. Empleados, proveedores y prestamistas también pueden perder dinero.",
    watch: "Capítulo 11 (intentar sobrevivir) o Capítulo 7 (cerrar y vender todo), y qué pasa con las acciones actuales.",
  },
  "1.05": {
    short: "Un ciberataque tan grave que los inversores deben saberlo.",
    what: "La empresa decidió que un incidente de ciberseguridad es importante para los inversores. La norma existe desde diciembre de 2023.",
    why: "Un ataque puede parar operaciones, filtrar datos de clientes y traer multas o demandas. Tus propios datos pueden estar incluidos.",
    watch: "Qué se vio afectado, si se llevaron datos de clientes y si la empresa ya conoce el impacto.",
  },
  "2.04": {
    short: "Una deuda debe pagarse antes de lo previsto.",
    what: "Pasó algo (por ejemplo, un pago no hecho o una condición del préstamo incumplida) que adelanta o aumenta una deuda.",
    why: "La empresa puede necesitar dinero que no tiene, y pedir prestado en peores condiciones, o algo peor.",
    watch: "Cuánto se debe, para cuándo y si los prestamistas aceptaron esperar (una \"dispensa\").",
  },
  "2.05": {
    short: "Reestructuración: cierre de sedes, despidos o salida de un negocio.",
    what: "La empresa aprobó un plan de salida o de recorte de costos importante: despidos, cierres o el fin de una línea de productos.",
    why: "Suele indicar menos demanda o un cambio de estrategia. Puede significar empleos perdidos en la empresa y sus proveedores.",
    watch: "Cuántos empleos, qué sedes, el costo total y el motivo que da la empresa.",
  },
  "2.06": {
    short: "Algo que la empresa posee ahora vale mucho menos.",
    what: "La empresa redujo (un \"deterioro\") el valor de un activo: una fábrica, una empresa comprada, el fondo de comercio o una inversión.",
    why: "Reconoce que una compra o proyecto pasado ganará menos de lo esperado. Las ganancias bajan en papel, aunque no salga dinero.",
    watch: "El tamaño de la reducción y de qué negocio o compra viene.",
  },
  "3.01": {
    short: "Problema con la bolsa: aviso de exclusión o cambio de bolsa.",
    what: "La bolsa avisó que la empresa incumple una regla (por ejemplo, acción por debajo de 1 dólar o informes atrasados), o la empresa cambia o deja la bolsa.",
    why: "Una acción excluida es más difícil de comprar y vender. Suele indicar problemas financieros, pero a veces es solo un cambio planeado.",
    watch: "Qué regla, cuánto tiempo tiene para corregirlo y si es un aviso o una decisión final.",
  },
  "4.01": {
    short: "La empresa cambió de auditor.",
    what: "La firma contable externa que revisa las cuentas renunció, fue despedida o fue reemplazada.",
    why: "Muchas veces es rutina (costo, una fusión). Es señal de alerta si el auditor renuncia o informa desacuerdos.",
    watch: "Quién lo decidió y si el documento menciona \"desacuerdos\" o \"hechos reportables\".",
  },
  "4.02": {
    short: "Ya no se puede confiar en estados financieros pasados.",
    what: "La empresa o su auditor dice que cifras publicadas antes tienen errores y no deben usarse. Se corregirán (una \"reexpresión\").",
    why: "Los inversores decidieron con cifras equivocadas. Puede indicar controles débiles y a menudo trae investigaciones.",
    watch: "Qué periodos, qué tan grande es el error y si lo encontró la empresa o el auditor.",
  },
};

export const EVENT_EXPLAINERS: Record<Locale, Record<string, Explainer>> = { en, es };

export const EXPLAINER_COPY = {
  en: {
    what: "What it means",
    why: "Why it matters",
    watch: "What to look for in the filing",
    count: (n: number, share: string, days: number) =>
      `${n} in the last ${days} working days we checked, ${share} of all 8‑K filings.`,
    hint: "Pick a type above to see what it means in plain words.",
    more: "How to read an 8‑K (Investor.gov, the SEC's site for investors)",
    item: "Item",
  },
  es: {
    what: "Qué significa",
    why: "Por qué importa",
    watch: "Qué buscar en el documento",
    count: (n: number, share: string, days: number) =>
      `${n} en los últimos ${days} días hábiles revisados, el ${share} de todos los 8‑K.`,
    hint: "Elige un tipo arriba para ver qué significa en palabras simples.",
    more: "Cómo leer un 8‑K (Investor.gov, el sitio de la SEC para inversores, en inglés)",
    item: "Item",
  },
} satisfies Record<Locale, unknown>;

export const INVESTOR_GOV_8K =
  "https://www.investor.gov/introduction-investing/general-resources/news-alerts/alerts-bulletins/investor-bulletins/how-read-8";
