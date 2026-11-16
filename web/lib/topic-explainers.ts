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
