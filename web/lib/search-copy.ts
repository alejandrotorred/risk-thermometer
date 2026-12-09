// [CODE] All text of the search page (/search), English and Spanish.
import type { Locale } from "./i18n";

const en = {
  title: "Search the risk factors",
  h1: "Ask the filings",
  intro:
    "Ask in your own words and get the real paragraphs companies wrote in their latest annual report (10-K). It searches by meaning, not exact words: “chips from Taiwan” also finds “our foundry partner in Asia”.",
  privacy:
    "Private by design: your question is turned into numbers inside your browser by a small AI model. Only those numbers reach our server, never your words, and nothing is stored.",
  label: "Your question",
  placeholder: "e.g. What does Nvidia say about Taiwan?",
  search: "Search",
  tryThese: "Try one:",
  examples: [
    "What does Nvidia say about Taiwan?",
    "Depending on a single supplier",
    "Tariffs on imports from China",
    "Ransomware attack shuts down our systems",
    "New laws regulating artificial intelligence",
    "Extreme weather damages our facilities",
    "Higher interest rates reduce customer demand",
  ],
  englishNote: "",
  filters: "Narrow down",
  company: "Company",
  sector: "Sector",
  topic: "Risk category",
  any: "Any",
  loadingModel: (pct: number | null) => (pct === null ? "Loading the search model…" : `Loading the search model (first time only): ${pct}%`),
  modelSize: "About 25 MB, once. Your browser keeps it for next time.",
  searching: "Searching…",
  results: (n: number, cos: number) => `${n} closest paragraphs from ${cos} ${cos === 1 ? "company" : "companies"}`,
  noResults: "No paragraphs match these filters.",
  byCompany: "Companies in the results",
  byCompanyHelp: "Click one to see only its paragraphs.",
  clearFilters: "Clear filters",
  match: { strong: "Strong match", good: "Good match", weak: "Weak match" } as Record<string, string>,
  similarity: (x: string) => `similarity ${x}`,
  similarityHelp:
    "Cosine similarity between your question and the paragraph, from the AI model's numbers (1 = same meaning). It ranks results; it does not prove a paragraph answers your question.",
  status: { new: "New this year", changed: "Rewritten this year" } as Record<string, string>,
  fy: (y: number) => `10-K FY${y}`,
  under: (c: string) => `Under: “${c}”`,
  openCompany: "Company page",
  openFiling: "Filing at the SEC",
  showMore: "Show the whole paragraph",
  showLess: "Show less",
  errors: {
    model:
      "The search model could not start in this browser (it needs WebAssembly; very old browsers and some locked-down devices block it). Try another browser.",
    server: "The search failed on our side. Please try again in a minute.",
    empty: "Type a question first (at least 3 letters).",
  } as Record<string, string>,
  limitsTitle: "How to read the results",
  limits: [
    "It searches each company's latest 10-K risk section only (the large US companies on this site).",
    "Results are ranked by closeness in meaning, measured by a small AI model. A close paragraph may still not answer your exact question: read it.",
    "The model was trained on English text. Questions in other languages work less well.",
    "The text is what companies wrote about possible risks. It is not a prediction and not investment advice.",
  ],
  methodLink: "How the data is made",
};

type Copy = typeof en;

const es: Copy = {
  title: "Buscar en los factores de riesgo",
  h1: "Pregunta a los informes",
  intro:
    "Pregunta con tus palabras y obtén los párrafos reales que las empresas escribieron en su último informe anual (10-K). Busca por significado, no por palabras exactas: “chips de Taiwán” también encuentra “nuestro socio de fabricación en Asia”.",
  privacy:
    "Privado por diseño: un pequeño modelo de IA convierte tu pregunta en números dentro de tu navegador. A nuestro servidor solo llegan esos números, nunca tus palabras, y no se guarda nada.",
  label: "Tu pregunta",
  placeholder: "p. ej. What does Nvidia say about Taiwan?",
  search: "Buscar",
  tryThese: "Prueba una:",
  examples: [
    "What does Nvidia say about Taiwan?",
    "Depending on a single supplier",
    "Tariffs on imports from China",
    "Ransomware attack shuts down our systems",
    "New laws regulating artificial intelligence",
    "Extreme weather damages our facilities",
    "Higher interest rates reduce customer demand",
  ],
  englishNote: "Consejo: escribe en inglés. Los informes están en inglés y el modelo funciona mucho mejor así.",
  filters: "Acotar",
  company: "Empresa",
  sector: "Sector",
  topic: "Categoría de riesgo",
  any: "Cualquiera",
  loadingModel: (pct: number | null) => (pct === null ? "Cargando el modelo de búsqueda…" : `Cargando el modelo de búsqueda (solo la primera vez): ${pct}%`),
  modelSize: "Unos 25 MB, una sola vez. Tu navegador lo guarda para la próxima.",
  searching: "Buscando…",
  results: (n: number, cos: number) => `${n} párrafos más cercanos de ${cos} ${cos === 1 ? "empresa" : "empresas"}`,
  noResults: "Ningún párrafo coincide con estos filtros.",
  byCompany: "Empresas en los resultados",
  byCompanyHelp: "Haz clic en una para ver solo sus párrafos.",
  clearFilters: "Quitar filtros",
  match: { strong: "Muy parecido", good: "Parecido", weak: "Poco parecido" },
  similarity: (x: string) => `similitud ${x}`,
  similarityHelp:
    "Similitud coseno entre tu pregunta y el párrafo, según los números del modelo de IA (1 = mismo significado). Sirve para ordenar; no prueba que el párrafo responda a tu pregunta.",
  status: { new: "Nuevo este año", changed: "Reescrito este año" },
  fy: (y: number) => `10-K AF${y}`,
  under: (c: string) => `En: “${c}”`,
  openCompany: "Página de la empresa",
  openFiling: "Informe en la SEC",
  showMore: "Ver el párrafo completo",
  showLess: "Ver menos",
  errors: {
    model:
      "El modelo de búsqueda no pudo arrancar en este navegador (necesita WebAssembly; navegadores muy antiguos y algunos dispositivos bloqueados no lo permiten). Prueba con otro navegador.",
    server: "La búsqueda falló en nuestro lado. Inténtalo de nuevo en un minuto.",
    empty: "Escribe primero una pregunta (al menos 3 letras).",
  },
  limitsTitle: "Cómo leer los resultados",
  limits: [
    "Busca solo en la sección de riesgos del último 10-K de cada empresa (las grandes empresas de EE. UU. de este sitio).",
    "Los resultados se ordenan por cercanía de significado, medida por un pequeño modelo de IA. Un párrafo cercano puede no responder exactamente a tu pregunta: léelo.",
    "El modelo se entrenó con texto en inglés. Las preguntas en otros idiomas funcionan peor.",
    "El texto es lo que las empresas escribieron sobre posibles riesgos. No es una predicción ni asesoramiento de inversión.",
  ],
  methodLink: "Cómo se elaboran los datos",
};

export const SEARCH_COPY: Record<Locale, Copy> = { en, es };
