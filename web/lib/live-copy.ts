// [CODE] Text of the "live" pieces, English and Spanish: the freshness badge (LiveStatus), the
// "Since your last visit" banner and the Follow button.
import type { Locale } from "./i18n";
import type { JobKey } from "./live";

type Unit = "now" | "min" | "h" | "d";

const en = {
  badge: {
    label: "Data freshness",
    jobs: { "8k-live": "8-K risk events", "8k-daily": "Full daily 8-K list", "10k-nightly": "Annual reports" } as Record<JobKey, string>,
    checked: (when: string) => `checked ${when}`,
    ago: (n: number, unit: Unit) =>
      unit === "now" ? "just now" : unit === "min" ? `${n} min ago` : unit === "h" ? `${n} h ago` : `${n} ${n === 1 ? "day" : "days"} ago`,
    state: {
      ok: "On time",
      late: "Late: the last check is older than expected. The data shown may be behind.",
      closed: "The SEC is closed now (nights and weekends), so no check is due.",
    },
    open: "The SEC is open: we check for new 8-Ks every hour.",
    how: "How we check",
  },
  visit: {
    title: "Since your last visit",
    first: "Welcome. Next time you come back, this box shows what is new since today.",
    when: (ago: string) => `You were last here ${ago}.`,
    events: (n: number) => (n === 1 ? "1 new risk event (8-K)" : `${n} new risk events (8-Ks)`),
    reports: (n: number) => (n === 1 ? "1 new annual report" : `${n} new annual reports`),
    followed: (n: number) => (n === 1 ? "1 about a company you follow" : `${n} about companies you follow`),
    nothing: "Nothing new in our data yet. Filings arrive on SEC working days.",
    see: "See them",
    stored: "Saved only in this browser.",
  },
  follow: {
    follow: "Follow",
    following: "Following",
    hint: "Saved only in this browser. Its new events show up in your alerts and on the homepage.",
  },
};

type Copy = typeof en;

const es: Copy = {
  badge: {
    label: "Actualidad de los datos",
    jobs: { "8k-live": "Eventos de riesgo 8-K", "8k-daily": "Lista diaria completa de 8-K", "10k-nightly": "Informes anuales" },
    checked: (when) => `revisado ${when}`,
    ago: (n, unit) =>
      unit === "now" ? "ahora mismo" : unit === "min" ? `hace ${n} min` : unit === "h" ? `hace ${n} h` : `hace ${n} ${n === 1 ? "día" : "días"}`,
    state: {
      ok: "Al día",
      late: "Con retraso: la última revisión es más antigua de lo normal. Los datos pueden estar atrasados.",
      closed: "La SEC está cerrada ahora (noches y fines de semana), así que no toca revisar.",
    },
    open: "La SEC está abierta: buscamos 8-K nuevos cada hora.",
    how: "Cómo revisamos",
  },
  visit: {
    title: "Desde tu última visita",
    first: "Bienvenido. La próxima vez que vuelvas, este recuadro mostrará qué hay de nuevo desde hoy.",
    when: (ago) => `Tu última visita fue ${ago}.`,
    events: (n) => (n === 1 ? "1 evento de riesgo nuevo (8-K)" : `${n} eventos de riesgo nuevos (8-K)`),
    reports: (n) => (n === 1 ? "1 informe anual nuevo" : `${n} informes anuales nuevos`),
    followed: (n) => (n === 1 ? "1 de una empresa que sigues" : `${n} de empresas que sigues`),
    nothing: "Todavía nada nuevo en nuestros datos. Los documentos llegan en días hábiles de la SEC.",
    see: "Verlos",
    stored: "Guardado solo en este navegador.",
  },
  follow: {
    follow: "Seguir",
    following: "Siguiendo",
    hint: "Guardado solo en este navegador. Sus eventos nuevos aparecen en tus alertas y en la portada.",
  },
};

export const LIVE_COPY: Record<Locale, Copy> = { en, es };
