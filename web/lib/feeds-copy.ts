// [CODE] All text of the Feeds page (app/[lang]/feeds), English and Spanish. The feeds
// themselves are in English (lib/feed-data.ts).
import type { Locale } from "./i18n";

const en = {
  title: "Feeds (RSS)",
  h1: "Follow risks in your feed reader",
  lead: "Free feeds for every company, every risk topic and every type of risk event. No account, no email.",
  how: "How to use them",
  howSteps: [
    "Open a feed reader: Feedly, Inoreader, NetNewsWire, Thunderbird or Outlook all work.",
    "Copy a feed address below and paste it as a new subscription (\"Add feed\" or \"Follow\").",
    "New items appear by themselves. Risk events are checked every hour while the SEC is open; annual reports every night.",
  ],
  note: "The feeds are in English. Format: Atom, which every RSS reader understands.",
  copy: "Copy",
  copied: "Copied",
  all: "Everything",
  allText: "Every alert: new annual reports, new and rewritten risks, risks spreading in a sector, and risk 8-Ks of the companies we follow.",
  allName: "All alerts",
  eightK: "Risk events (8-K) of every US company",
  eightKText: "Not only our companies: every US public company that reports a serious event to the SEC. The free version of alerts that paid tools sell.",
  eightKAll: "Every risk event",
  topics: "By risk topic",
  topicsText: "Companies adding or rewriting risks about one topic.",
  companies: "By company",
  companiesText: "Everything about one company. The same feed is linked on each company page.",
};

type Copy = typeof en;

const es: Copy = {
  title: "Feeds (RSS)",
  h1: "Sigue los riesgos en tu lector de feeds",
  lead: "Feeds gratis para cada empresa, cada tema de riesgo y cada tipo de evento de riesgo. Sin cuenta y sin email.",
  how: "Cómo usarlos",
  howSteps: [
    "Abre un lector de feeds: Feedly, Inoreader, NetNewsWire, Thunderbird u Outlook sirven.",
    "Copia una dirección de abajo y pégala como nueva suscripción (\"Añadir feed\" o \"Seguir\").",
    "Lo nuevo aparece solo. Los eventos de riesgo se revisan cada hora mientras la SEC está abierta; los informes anuales, cada noche.",
  ],
  note: "Los feeds están en inglés. Formato: Atom, que cualquier lector RSS entiende.",
  copy: "Copiar",
  copied: "Copiado",
  all: "Todo",
  allText: "Todas las alertas: informes anuales nuevos, riesgos nuevos y reescritos, riesgos que se extienden en un sector y 8-K de riesgo de las empresas que seguimos.",
  allName: "Todas las alertas",
  eightK: "Eventos de riesgo (8-K) de todas las empresas de EE. UU.",
  eightKText: "No solo nuestras empresas: toda empresa cotizada de EE. UU. que informe un evento grave a la SEC. La versión gratis de las alertas que venden herramientas de pago.",
  eightKAll: "Todos los eventos de riesgo",
  topics: "Por tema de riesgo",
  topicsText: "Empresas que añaden o reescriben riesgos sobre un tema.",
  companies: "Por empresa",
  companiesText: "Todo sobre una empresa. El mismo feed está enlazado en la página de cada empresa.",
};

export const FEEDS_COPY: Record<Locale, Copy> = { en, es };
