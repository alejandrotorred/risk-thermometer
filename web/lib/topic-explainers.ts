// [CODE] Plain-English text for readers, one entry per risk topic (design.md, section 6:
// "Why it matters"). The topics table in the database also has a description, but that
// one is written FOR THE AI MODEL (rules like "Not currency (-> financial)"), not for people.
//
// Keys = topic slugs from pipeline/topics.py. Draft wording by Claude: owner to review.
// Rules: short sentences, "companies mention", define any term the first time.

export type Explainer = { what: string; why: string };

export const EXPLAINERS: Record<string, Explainer> = {
  "artificial-intelligence": {
    what: "Risks from building, using or being regulated on artificial intelligence (AI).",
    why: "AI can make mistakes, leak data or break new laws. Companies also fear falling behind rivals who use it better.",
  },
  "regulation-legal": {
    what: "New laws, privacy rules, competition (antitrust) cases, lawsuits and government investigations.",
    why: "One court case or new law can bring big fines or force a company to change how it makes money.",
  },
  cybersecurity: {
    what: "Hackers, ransomware (software that locks your files until you pay), data leaks and system outages.",
    why: "An attack can stop a business for days, expose customer data and damage trust for years.",
  },
  financial: {
    what: "Exchange rates, debt, borrowing, investments and swings in the company's own share price.",
    why: "A strong dollar shrinks foreign sales when they are converted back. Expensive debt leaves less money for everything else.",
  },
  "supply-chain": {
    what: "Depending on suppliers: shortages of parts, a single supplier, or factories in one region.",
    why: "If one key supplier stops, the whole product can stop. Chips, batteries and medicines are common examples.",
  },
  "climate-environment": {
    what: "Climate change, extreme weather, earthquakes and environmental rules.",
    why: "Storms and floods can close factories and stores. New climate rules can add costs or change what customers buy.",
  },
  competition: {
    what: "Rivals, price wars, new entrants and losing market share.",
    why: "When a competitor is cheaper or better, a company must cut prices or lose customers. Both hurt profits.",
  },
  macroeconomy: {
    what: "Recessions, inflation, interest rates and how much consumers spend.",
    why: "When the economy slows, people and businesses buy less, whatever the company does.",
  },
  "talent-labor": {
    what: "Hiring and keeping people, key leaders, wages, strikes and changes in the workforce.",
    why: "Without the right people a company cannot build or sell. Losing a key leader or a long strike can hit quickly.",
  },
  "tariffs-trade": {
    what: "Tariffs (taxes on imports), export controls and other limits on trade between countries.",
    why: "A new tariff can raise the cost of parts overnight, or close a market a company sells to.",
  },
  tax: {
    what: "Changes in tax rates, disputes with tax authorities and the new global minimum tax.",
    why: "A higher tax rate takes a bigger share of every dollar of profit, and tax disputes can last years.",
  },
  geopolitics: {
    what: "Wars, tension between countries (for example the US and China), political instability and terrorism.",
    why: "Conflicts can cut off markets, suppliers or staff in a region, often with little warning.",
  },
  "innovation-rd": {
    what: "Failing to launch new products or technologies, or research spending that may not pay off.",
    why: "Markets move fast. A company that misses the next big product can lose its place to someone who didn't.",
  },
  "product-quality": {
    what: "Defects, recalls (taking products back from customers) and product safety.",
    why: "A faulty product can hurt people, bring lawsuits and costly recalls, and damage the brand.",
  },
  "intellectual-property": {
    what: "Patents, trademarks, copying and lawsuits about who owns an idea.",
    why: "Patents protect a company's inventions. If they expire or are copied, rivals can sell the same thing cheaper.",
  },
  "health-crises": {
    what: "COVID-19, future pandemics and other public health emergencies.",
    why: "COVID-19 closed factories, stores and borders at the same time. Companies still plan for the next one.",
  },
  "energy-commodities": {
    what: "Prices and supply of oil, gas, electricity and raw materials such as metals.",
    why: "When energy or materials get more expensive, making and moving products costs more.",
  },
};

// The same explainers in Latin American Spanish (draft by Claude, owner to review).
// Same rules: short sentences, define any term the first time.
export const EXPLAINERS_ES: Record<string, Explainer> = {
  "artificial-intelligence": {
    what: "Riesgos de crear, usar o ser regulado por la inteligencia artificial (IA).",
    why: "La IA puede equivocarse, filtrar datos o violar leyes nuevas. Las empresas también temen quedarse atrás frente a rivales que la usan mejor.",
  },
  "regulation-legal": {
    what: "Leyes nuevas, reglas de privacidad, casos de competencia (antimonopolio), demandas e investigaciones del gobierno.",
    why: "Un solo juicio o una ley nueva puede traer multas enormes u obligar a una empresa a cambiar cómo gana dinero.",
  },
  cybersecurity: {
    what: "Hackers, ransomware (programas que bloquean tus archivos hasta que pagas), filtraciones de datos y caídas de sistemas.",
    why: "Un ataque puede detener un negocio por días, exponer datos de clientes y dañar la confianza por años.",
  },
  financial: {
    what: "Tipos de cambio, deudas, préstamos, inversiones y subidas y bajadas del precio de la propia acción.",
    why: "Un dólar fuerte achica las ventas en el exterior cuando se convierten de vuelta. Una deuda cara deja menos dinero para todo lo demás.",
  },
  "supply-chain": {
    what: "Depender de proveedores: falta de piezas, un único proveedor o fábricas en una sola región.",
    why: "Si un proveedor clave se detiene, todo el producto se puede detener. Chips, baterías y medicamentos son ejemplos comunes.",
  },
  "climate-environment": {
    what: "Cambio climático, clima extremo, terremotos y reglas ambientales.",
    why: "Tormentas e inundaciones pueden cerrar fábricas y tiendas. Las nuevas reglas climáticas pueden sumar costos o cambiar lo que compran los clientes.",
  },
  competition: {
    what: "Rivales, guerras de precios, nuevos competidores y pérdida de participación de mercado.",
    why: "Cuando un competidor es más barato o mejor, la empresa debe bajar precios o perder clientes. Las dos cosas reducen las ganancias.",
  },
  macroeconomy: {
    what: "Recesiones, inflación, tasas de interés y cuánto gastan los consumidores.",
    why: "Cuando la economía se frena, las personas y las empresas compran menos, haga lo que haga la empresa.",
  },
  "talent-labor": {
    what: "Contratar y retener personas, líderes clave, salarios, huelgas y cambios en la fuerza laboral.",
    why: "Sin las personas correctas una empresa no puede fabricar ni vender. Perder a un líder clave o una huelga larga puede pegar rápido.",
  },
  "tariffs-trade": {
    what: "Aranceles (impuestos a las importaciones), controles de exportación y otros límites al comercio entre países.",
    why: "Un arancel nuevo puede subir el costo de las piezas de un día para otro, o cerrar un mercado donde vende la empresa.",
  },
  tax: {
    what: "Cambios en las tasas de impuestos, disputas con las autoridades fiscales y el nuevo impuesto mínimo global.",
    why: "Una tasa más alta se lleva una parte mayor de cada dólar de ganancia, y las disputas fiscales pueden durar años.",
  },
  geopolitics: {
    what: "Guerras, tensión entre países (por ejemplo Estados Unidos y China), inestabilidad política y terrorismo.",
    why: "Los conflictos pueden cortar mercados, proveedores o personal en una región, muchas veces sin aviso.",
  },
  "innovation-rd": {
    what: "No lograr lanzar nuevos productos o tecnologías, o gastos en investigación que quizás no den resultado.",
    why: "Los mercados se mueven rápido. Una empresa que se pierde el próximo gran producto puede perder su lugar frente a otra que no se lo perdió.",
  },
  "product-quality": {
    what: "Defectos, retiros del mercado (pedir a los clientes que devuelvan productos) y seguridad de los productos.",
    why: "Un producto defectuoso puede lastimar a personas, traer demandas y retiros costosos, y dañar la marca.",
  },
  "intellectual-property": {
    what: "Patentes, marcas, copias y demandas sobre quién es dueño de una idea.",
    why: "Las patentes protegen los inventos de una empresa. Si vencen o las copian, los rivales pueden vender lo mismo más barato.",
  },
  "health-crises": {
    what: "COVID-19, futuras pandemias y otras emergencias de salud pública.",
    why: "El COVID-19 cerró fábricas, tiendas y fronteras al mismo tiempo. Las empresas todavía se preparan para la próxima.",
  },
  "energy-commodities": {
    what: "Precios y abastecimiento de petróleo, gas, electricidad y materias primas como los metales.",
    why: "Cuando la energía o los materiales suben de precio, fabricar y transportar productos cuesta más.",
  },
};

/** The explainer for a topic in the page's language. */
export function explainerFor(lang: "en" | "es", slug: string): Explainer | undefined {
  return (lang === "es" ? EXPLAINERS_ES : EXPLAINERS)[slug];
}
