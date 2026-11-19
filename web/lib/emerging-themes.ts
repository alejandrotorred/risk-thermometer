// [CODE] The themes on the Emerging risks page: words whose use grew (or fell) between each
// company's previous and latest 10-K. Plain word counts, no AI.
//
// How the list was chosen (2026-11-19): every 1-3 word phrase in the risk sections was counted
// in both years, and phrases that jumped (e.g. "AI-enabled": 0 -> 16 mentions, 0 -> 7 companies)
// were turned into the patterns below, next to well-known risks to see which ones are fading.
// The page itself decides "rising" or "fading" from the live numbers, never from this file.
//
// A pattern is a regular expression: "s?" = optional s, "|" = OR, "\b" = word edge, "i" = any case.
import type { Locale } from "./i18n";

type Copy = { name: string; plain: string; why?: string };
export type EmergingTheme = { key: string; pattern: RegExp; copy: Record<Locale, Copy> };

export const EMERGING_THEMES: EmergingTheme[] = [
  {
    key: "agentic",
    pattern: /agentic|AI agents?/gi,
    copy: {
      en: {
        name: "Agentic AI",
        plain: "AI that acts on its own: it plans steps, uses tools and takes decisions, not just answers questions.",
        why: "When AI acts without a person checking, a mistake is no longer a wrong answer. It is a wrong action.",
      },
      es: {
        name: "IA agéntica",
        plain: "IA que actúa por su cuenta: planifica pasos, usa herramientas y toma decisiones, no solo responde preguntas.",
        why: "Cuando la IA actúa sin que una persona revise, un error ya no es una respuesta equivocada. Es una acción equivocada.",
      },
    },
  },
  {
    key: "ai-enabled",
    pattern: /AI[- ](?:enabled|powered)/gi,
    copy: {
      en: {
        name: "“AI-enabled” products",
        plain: "Companies now build AI into what they sell, not only into how they work.",
        why: "If the AI part fails, gives wrong results or breaks a new law, the product and the brand take the hit.",
      },
      es: {
        name: "Productos «con IA»",
        plain: "Las empresas ya ponen IA en lo que venden, no solo en su forma de trabajar.",
        why: "Si la parte de IA falla, da resultados errados o rompe una ley nueva, el golpe lo reciben el producto y la marca.",
      },
    },
  },
  {
    key: "obbba",
    pattern: /OBBBA|One Big Beautiful Bill/gi,
    copy: {
      en: {
        name: "The new US tax law (OBBBA)",
        plain: "The “One Big Beautiful Bill Act”, signed in July 2025. It changed taxes and clean-energy credits.",
        why: "It changes how much tax companies pay and ends some credits that solar, wind and electric cars relied on.",
      },
      es: {
        name: "La nueva ley fiscal de EE. UU. (OBBBA)",
        plain: "La «One Big Beautiful Bill Act», firmada en julio de 2025. Cambió impuestos y créditos para energía limpia.",
        why: "Cambia cuánto pagan las empresas en impuestos y elimina créditos de los que dependían la energía solar, la eólica y los autos eléctricos.",
      },
    },
  },
  {
    key: "critical-minerals",
    pattern: /critical minerals?|rare earths?|gallium|germanium/gi,
    copy: {
      en: {
        name: "Critical minerals",
        plain: "Rare earths, gallium, germanium: materials needed for chips, magnets and batteries.",
        why: "A few countries, mainly China, control the supply, and they have started to limit exports.",
      },
      es: {
        name: "Minerales críticos",
        plain: "Tierras raras, galio, germanio: materiales necesarios para chips, imanes y baterías.",
        why: "Pocos países, sobre todo China, controlan el suministro, y ya empezaron a limitar las exportaciones.",
      },
    },
  },
  {
    key: "data-governance",
    pattern: /data governance/gi,
    copy: {
      en: {
        name: "Data governance",
        plain: "The rules for who can collect, keep and use data, and how.",
        why: "New data and AI laws add new ways to be fined when data is handled the wrong way.",
      },
      es: {
        name: "Gobierno de datos",
        plain: "Las reglas sobre quién puede recolectar, guardar y usar datos, y cómo.",
        why: "Las nuevas leyes de datos y de IA suman formas de recibir multas si los datos se manejan mal.",
      },
    },
  },
  {
    key: "retaliation",
    pattern: /retaliat\w*/gi,
    copy: {
      en: {
        name: "Trade retaliation",
        plain: "Other countries answering US tariffs with their own tariffs or limits.",
        why: "A company can be hit twice: higher costs at home and fewer sales abroad.",
      },
      es: {
        name: "Represalias comerciales",
        plain: "Otros países que responden a los aranceles de EE. UU. con aranceles o límites propios.",
        why: "Una empresa puede recibir dos golpes: costos más altos en casa y menos ventas afuera.",
      },
    },
  },
  {
    key: "tariffs",
    pattern: /tariffs?/gi,
    copy: {
      en: {
        name: "Tariffs",
        plain: "Taxes on imported goods.",
        why: "They raise costs and can break supply chains that took decades to build.",
      },
      es: {
        name: "Aranceles",
        plain: "Impuestos a los productos importados.",
        why: "Suben los costos y pueden romper cadenas de suministro que tardaron décadas en armarse.",
      },
    },
  },
  {
    key: "data-centers",
    pattern: /data cent(?:er|re)s?/gi,
    copy: {
      en: {
        name: "Data centers",
        plain: "The huge buildings full of computers that run AI.",
        why: "They need enormous amounts of power, chips and money. A shortage of any of them slows AI plans.",
      },
      es: {
        name: "Centros de datos",
        plain: "Los enormes edificios llenos de computadoras donde funciona la IA.",
        why: "Necesitan muchísima energía, chips y dinero. Si falta cualquiera de los tres, los planes de IA se frenan.",
      },
    },
  },
  {
    key: "export-controls",
    pattern: /export controls?/gi,
    copy: {
      en: {
        name: "Export controls",
        plain: "Government limits on selling chips and technology abroad.",
        why: "They can close a big market, like China, almost overnight.",
      },
      es: {
        name: "Controles de exportación",
        plain: "Límites del gobierno a la venta de chips y tecnología al exterior.",
        why: "Pueden cerrar un mercado grande, como China, casi de un día para otro.",
      },
    },
  },
  // Well-known risks, to see which ones are fading.
  {
    key: "generative-ai",
    pattern: /generative (?:AI|artificial intelligence)/gi,
    copy: {
      en: { name: "“Generative AI” (the phrase)", plain: "The 2023 buzzword. Companies may now prefer more precise words, like “agentic”." },
      es: { name: "«IA generativa» (la frase)", plain: "La palabra de moda de 2023. Quizás las empresas ahora prefieren palabras más precisas, como «agéntica»." },
    },
  },
  {
    key: "pandemic",
    pattern: /pandemic|COVID/gi,
    copy: {
      en: { name: "COVID / pandemic", plain: "The last big global shock, slowly leaving the reports." },
      es: { name: "COVID / pandemia", plain: "El último gran golpe global, que de a poco sale de los informes." },
    },
  },
  {
    key: "russia-ukraine",
    pattern: /Ukrain\w*|Russia\w*/gi,
    copy: {
      en: { name: "Russia and Ukraine", plain: "The war and the sanctions that came with it." },
      es: { name: "Rusia y Ucrania", plain: "La guerra y las sanciones que llegaron con ella." },
    },
  },
  {
    key: "climate",
    pattern: /climate change|extreme weather|wildfires?/gi,
    copy: {
      en: { name: "Climate and extreme weather", plain: "Climate change, storms, floods and wildfires." },
      es: { name: "Clima y fenómenos extremos", plain: "Cambio climático, tormentas, inundaciones e incendios." },
    },
  },
  {
    key: "immigration",
    // Not plain "visa": Visa is one of our 30 companies and writes its own name everywhere.
    pattern: /immigration|work visas?|H-1B/gi,
    copy: {
      en: { name: "Immigration and visas", plain: "The rules for hiring and moving workers from other countries." },
      es: { name: "Inmigración y visas", plain: "Las reglas para contratar y trasladar trabajadores de otros países." },
    },
  },
];
