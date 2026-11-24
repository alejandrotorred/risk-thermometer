// [CODE] Text for the "common wording vs specific" badges on company pages
// (data: pipeline/commonness.py, shown in components/CompanyExplorer.tsx). English and Spanish.
import type { Locale } from "./i18n";

const en = {
  common: (n: number) => `Common wording · ${n} other companies say almost the same`,
  specific: "Specific to this company",
  commonShort: "Common wording",
  specificShort: "Specific",
  filter: "Show",
  all: "All",
  note:
    "Badges compare each paragraph with every other company's report by meaning (the same vectors as search, not an AI opinion). “Common wording”: 10 or more companies have a paragraph that means almost the same, often standard legal text. “Specific”: no other company has anything close. It describes the wording, not how serious the risk is.",
};

type Copy = typeof en;

const es: Copy = {
  common: (n) => `Texto común · otras ${n} empresas dicen casi lo mismo`,
  specific: "Propio de esta empresa",
  commonShort: "Texto común",
  specificShort: "Propio",
  filter: "Mostrar",
  all: "Todos",
  note:
    "Las etiquetas comparan cada párrafo con el informe de todas las demás empresas por significado (los mismos vectores que la búsqueda, no una opinión de IA). «Texto común»: 10 o más empresas tienen un párrafo que significa casi lo mismo, a menudo texto legal estándar. «Propio»: ninguna otra empresa tiene algo parecido. Describe la redacción, no qué tan grave es el riesgo.",
};

export const WORDING_COPY: Record<Locale, Copy> = { en, es };
