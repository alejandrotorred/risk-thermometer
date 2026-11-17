// [CODE] The themes for "How the worry changed" on the Supply chain page.
// Same patterns as pipeline/chart_supply_shift.py (Week 2), so the numbers match the LinkedIn chart.
// A pattern is a regular expression: "s?" = optional s, "(?:er|re)" = er OR re, "|" = OR.
// "g" = find every match, "i" = ignore upper/lower case.

// quotes: show real 10-K quotes for this theme under the chart ("In their own words").
// Not for "supply chain" itself (a quote that only says "supply chain" teaches nothing) or
// COVID (it fell, so this year's NEW text is the wrong place to look for it).
export type Theme = { name: string; pattern: RegExp; plain: string; quotes: boolean };

export const SUPPLY_THEMES: Theme[] = [
  { name: "Data centers", pattern: /data cent(?:er|re)s?/gi, plain: "the huge buildings of computers that run AI", quotes: true },
  { name: "Tariffs", pattern: /tariffs?/gi, plain: "taxes on imported goods", quotes: true },
  { name: "Export controls", pattern: /export controls?/gi, plain: "limits on selling chips and tech abroad", quotes: true },
  { name: "“Supply chain” itself", pattern: /supply chains?/gi, plain: "the words “supply chain”", quotes: false },
  { name: "COVID / pandemic", pattern: /pandemic|COVID/gi, plain: "the last big supply shock", quotes: false },
];
