// [CODE] All text of the supply-chain map (components/SupplyMap.tsx, components/SupplyNetwork.tsx),
// English and Spanish.
import type { Locale } from "./i18n";
import type { Dependency, SupplyKind } from "./supply-map";

const en = {
  title: "Who and what it depends on",
  intro: (company: string, year: number) =>
    `The suppliers, factories, customers, materials and places ${company} names in its ${year} 10‑K risk section. Pick one to read the sentence it comes from.`,
  none: (company: string) =>
    `${company}'s risk section names no specific supplier, customer, material or place. It talks about its supply chain in general words only.`,
  kind: {
    manufacturer: "Makes its products",
    supplier: "Suppliers",
    material: "Materials",
    place: "Places",
    customer: "Customers",
  } satisfies Record<SupplyKind, string>,
  dep: { sole: "Only source", key: "Relies on it", named: "Named" } satisfies Record<Dependency, string>,
  depHelp: {
    sole: "The company says this is its only or single source.",
    key: "The company says it relies on it, or on a few like it.",
    named: "Named in the text, without saying how much the company needs it.",
  } satisfies Record<Dependency, string>,
  pickOne: "Pick a name from the list.",
  quoteLabel: "In the 10‑K",
  alsoNamed: (n: number) => (n === 1 ? "Also named by 1 other company" : `Also named by ${n} other companies`),
  ourCompany: "See this company",
  aiNote:
    "Found by AI in the company's own 10‑K, then checked by code: every quote is real text and the name is in it. The 10‑K is the source; read the quote to be sure.",
  network: {
    title: "Who depends on whom",
    intro: (cos: number) =>
      `The suppliers, factories, materials and places named in the latest risk sections of the ${cos} companies we have mapped so far. The more companies name one, the more widely it is relied on. Pick a name to see who depends on it and how.`,
    filterAll: "All",
    companies: (n: number) => (n === 1 ? "1 company" : `${n} companies`),
    sole: (n: number) => (n === 1 ? "1 company calls it its only source" : `${n} companies call it their only source`),
    pick: "Pick a name above.",
    showAll: (n: number) => `Show all ${n}`,
    showLess: "Show fewer",
  },
};

const es: typeof en = {
  title: "De quién y de qué depende",
  intro: (company: string, year: number) =>
    `Los proveedores, fábricas, clientes, materiales y lugares que ${company} nombra en la sección de riesgos de su 10‑K de ${year}. Elige uno para leer la frase de donde sale.`,
  none: (company: string) =>
    `La sección de riesgos de ${company} no nombra ningún proveedor, cliente, material ni lugar concreto. Habla de su cadena de suministro solo en términos generales.`,
  kind: {
    manufacturer: "Fabrica sus productos",
    supplier: "Proveedores",
    material: "Materiales",
    place: "Lugares",
    customer: "Clientes",
  },
  dep: { sole: "Única fuente", key: "Depende de esto", named: "Mencionado" },
  depHelp: {
    sole: "La empresa dice que es su única fuente.",
    key: "La empresa dice que depende de esto, o de unos pocos similares.",
    named: "Aparece en el texto, sin decir cuánto lo necesita la empresa.",
  },
  pickOne: "Elige un nombre de la lista.",
  quoteLabel: "En el 10‑K",
  alsoNamed: (n: number) => (n === 1 ? "También lo nombra 1 empresa más" : `También lo nombran ${n} empresas más`),
  ourCompany: "Ver esta empresa",
  aiNote:
    "Lo encuentra una IA en el propio 10‑K de la empresa y luego lo revisa el código: cada cita es texto real y el nombre aparece en ella. La fuente es el 10‑K; lee la cita para confirmarlo.",
  network: {
    title: "Quién depende de quién",
    intro: (cos: number) =>
      `Los proveedores, fábricas, materiales y lugares que nombran las últimas secciones de riesgos de las ${cos} empresas revisadas hasta ahora. Cuantas más empresas nombran uno, más empresas dependen de él. Elige un nombre para ver quién depende de él y cómo.`,
    filterAll: "Todos",
    companies: (n: number) => (n === 1 ? "1 empresa" : `${n} empresas`),
    sole: (n: number) => (n === 1 ? "1 empresa la llama su única fuente" : `${n} empresas la llaman su única fuente`),
    pick: "Elige un nombre arriba.",
    showAll: (n: number) => `Ver los ${n}`,
    showLess: "Ver menos",
  },
};

export const supplyCopy = (lang: Locale) => (lang === "es" ? es : en);
