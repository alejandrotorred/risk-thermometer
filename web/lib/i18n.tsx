// [CODE] Every piece of website text, in English and in Latin American Spanish.
//
// How it works (Next.js guide "Internationalization"):
//  - English lives at the normal addresses (/risks), Spanish under /es (/es/risks).
//    proxy.ts sends "/risks" to the app/[lang] folder with lang = "en".
//  - Server Components get the language with getLang() (lib/i18n-server.ts) and pass
//    it to Client Components as a `lang` prop. Both then call dict(lang).
//  - `es` must have exactly the same shape as `en` (TypeScript checks it), so a
//    missing Spanish text is an error before the site is even built.
//  - The 10-K quotes are NOT translated: they are the companies' own legal words.
//
// Spanish: neutral Latin American ("ustedes", "computadora"), plain words, short sentences.
// Draft by Claude (2026-11-17): owner to review the wording.
import type { ReactNode } from "react";
import Link from "next/link";
import site from "@/site.config.json";
import type { Alert } from "@/lib/alerts";

/** How alert texts name things in the page's language (built in lib/alert-names.ts). */
export type AlertNames = {
  company: (a: Alert) => string;
  topic: (slug: string | null) => string;
  topicLower: (slug: string | null) => string;
  sector: (s: string | null) => string;
  items: (items: string[]) => string[];
};

export const LOCALES = ["en", "es"] as const;
export type Locale = (typeof LOCALES)[number];
export const isLocale = (s: string | undefined): s is Locale => LOCALES.includes(s as Locale);

/** The value for <html lang>: "es-419" = Spanish as used in Latin America. */
export const HTML_LANG: Record<Locale, string> = { en: "en", es: "es-419" };
/** For numbers: 1,234 in both (es-419 also uses a comma for thousands). */
export const NUMBER_LOCALE: Record<Locale, string> = { en: "en", es: "es-419" };

/** An internal address in a language: "/risks" -> "/es/risks", "/#how" -> "/es#how". */
export function localePath(lang: Locale, path: string): string {
  if (lang === "en") return path;
  if (path === "/") return "/es";
  if (path.startsWith("/#")) return `/es${path.slice(1)}`;
  return `/es${path}`;
}

/** The same page without any language prefix: "/es/risks" -> "/risks". */
export function stripLocale(pathname: string): string {
  const rest = pathname.replace(/^\/(en|es)(?=\/|$)/, "");
  return rest === "" ? "/" : rest;
}

const b = (x: ReactNode) => <b className="font-semibold text-ink">{x}</b>;
const num = (x: ReactNode) => <span className="tabular-nums">{x}</span>;

// ---------------------------------------------------------------------------
// English
// ---------------------------------------------------------------------------
const en = {
  meta: { description: site.tagline, risks: "Risks", supply: "Supply chain", emerging: "Emerging risks", sectors: "Risks by sector", compare: "Compare companies", trends: "Risk trends", reports: "Monthly report", about: "About", method: "Methodology" },
  nav: { main: "Main", menu: "Menu", closeMenu: "Close menu", alerts: "Alerts", portfolio: "My portfolio", search: "Search the filings", analyst: "AI Risk Analyst", reports: "Monthly report", countries: "Countries", risks: "Risks", emerging: "Emerging", sectors: "Sectors", compare: "Compare", trends: "Trends", companies: "Companies", how: "How it works", about: "About", language: "Language" },
  heat: {
    // By heat step (lib/heat.ts): 1 = cold ... 5 = very hot.
    word: { 1: "cold", 2: "cool", 3: "warm", 4: "hot", 5: "very hot" } as Record<number, string>,
    legend: { 1: "Cold", 2: "Cool", 3: "Warm", 4: "Hot", 5: "Very hot" } as Record<number, string>,
    range: { 1: "under 10%", 2: "10–25%", 3: "25–50%", 4: "50–75%", 5: "75%+" } as Record<number, string>,
    scale: "Heat scale",
    scaleNote: "The share of our companies that wrote something new about a risk this year.",
  },
  topicNames: {} as Record<string, string>, // English names come from the database
  sectors: {} as Record<string, string>,
  // "Artificial intelligence" stays capitalised inside a sentence; other names go lowercase.
  inSentence: (name: string) => (name.startsWith("Artificial") ? name : name.toLowerCase()),
  progress: (atLeast: string, total: string) => (
    <>
      <b className="font-semibold text-ink">Work in progress.</b> Our AI has read at least{" "}
      {num(`${atLeast} of ${total}`)} risk paragraphs so far, starting with the new and rewritten
      ones. So each count is a minimum: it can only go up as the rest are read.
    </>
  ),
  home: {
    h1: "Every year, companies rewrite their list of dangers. We read the changes.",
    intro: (n: number) => (
      <>
        {n} big US companies, this year&apos;s risk report against last year&apos;s. When many add the same new risk,
        that risk is heating up.
      </>
    ),
    // The redline hero (components/RedlineHero.tsx): a real rewritten paragraph.
    redline: {
      label: (co: string, y0: number, y1: number) => `${co}, Risk Factors, ${y1} report compared with ${y0}`,
      removed: "removed",
      added: "new this year",
      note: (n: number, total: number, topic: string) => `of ${total} companies added new text about ${topic.toLowerCase()} this year.`,
      source: "Read it in the filing",
      pause: "Pause the paragraphs",
      play: "Play the paragraphs",
      slide: "Paragraph",
      of: "of",
    },
    find: "or find a company",
    // The line under the hero buttons. No cookie banner: the site has no cookies (see /privacy).
    reassure: ["Free", "Official SEC filings", "No cookies, no ads"] as [string, string, string],
    // The "start here" block: find a company, or start from a risk.
    finder: {
      title: "Which company are you curious about?",
      label: "Company name or ticker",
      placeholder: "Try Nvidia, Apple or KO",
      go: "Open",
      popular: "Popular",
      none: "No company with that name in our list yet.",
    },
    // "Inside one report" (components/Anatomy10K.tsx).
    anatomy: {
      caption: (co: string, y0: number, y1: number) => `${co}, risk paragraphs, ${y1} report compared with ${y0}`,
      sr: (co: string, a: number, r: number, n: number, b: number) =>
        `${co}: ${a} risk paragraphs last year, ${r} removed, ${n} new, ${b} this year.`,
      paragraphs: "paragraphs",
      removed: "Removed",
      added: "New",
      takeaway: (same: string, total: string, changed: string) =>
        `${same} of ${total} paragraphs say the same as last year. We read the ${changed} that changed.`,
      strip: (y: number) => `The ${y} report, one square per paragraph, in reading order`,
      legend: { same: "same, or tiny edits", rewritten: "rewritten", new: "new this year", removed: "removed", notShown: "(not shown)" },
      link: (co: string) => `Read what ${co} changed`,
    },
    // "What you can read here" (components/PagePreviews.tsx).
    previews: {
      company: {
        title: "One company",
        text: "Every paragraph it added, rewrote or removed.",
        counts: (n: number, r: number) => `${n} new · ${r} rewritten`,
      },
      compare: { title: "Two side by side", text: "Which risks each one wrote about.", risk: "Risk", yes: "new text", no: "nothing new" },
      risks: { title: "Every risk", text: "From hottest to coldest, with real quotes." },
      events: { title: "Right now", text: "Serious events, days after they happen." },
    },
    themes: {
      title: "Or start from a risk",
      text: (total: number) => `of ${total} companies wrote something new`,
    },
    howTitle: "How a reading is made",
    steps: [
      ["Download", "Each company's latest 10-K comes straight from the SEC, the US market regulator."],
      ["Compare", "Every risk paragraph is matched with last year's report: new, rewritten or the same."],
      ["Label", "An AI model tags each new or rewritten paragraph with the risks it talks about."],
      ["Measure", "We count how many companies wrote something new about each risk. More companies, hotter colour."],
    ] as [string, string][],
    readTitle: "Read one company",
    readText: "See what each company added, removed or rewrote in the risk section of its latest annual report.",
    aboutLink: "New here? What this site is, and what it is not",
    // The homepage is one story in 5 chapters; each title is the question a visitor has next.
    onPage: "On this page",
    start: "See the hottest risks",
    // The scroll film in chapter 01 (components/ScrollFilm.tsx).
    film: { page: "10-K · Item 1A, Risk Factors", lastYear: "Last year", isNew: "New", note: "The bars are real: the 4 risks with the most companies writing something new today." },
    chapters: [
      {
        id: "what",
        nav: "What we measure",
        title: "First: what do we measure?",
        text: "By law, every US public company lists its risks in an annual report, the 10-K. Most of that text repeats every year. So we only look at what is new.",
      },
      {
        id: "inside",
        nav: "Inside one report",
        title: "What changes inside one report?",
        text: "One real risk section, cut into its paragraphs. Most of it is copied from last year. The few that change are what we read.",
      },
      {
        id: "hot",
        nav: "Which risks are hot",
        title: "Which risks are hot this year?",
        text: "Pick a risk. Each square is one company, and it lights up if that company wrote something new about it. More companies, hotter colour.",
      },
      {
        id: "companies",
        nav: "Read a company",
        title: "What did each company write?",
        text: "Open one company to see what it added, removed or rewrote. Or put two side by side.",
      },
      {
        id: "events",
        nav: "Right now",
        title: "What is happening right now?",
        text: "The annual report is a slow signal: once a year. These filings are the fast one: days after something serious happens.",
      },
      {
        id: "deeper",
        nav: "Go deeper",
        title: "Where to go next",
        text: "Each part of the thermometer has its own page, with more detail and the real quotes.",
      },
    ],
    deeper: [
      ["/risks", "Risks", "Every risk, from hottest to coldest, with what companies wrote."],
      ["/emerging", "Emerging", "New dangers that almost no company mentioned last year."],
      ["/sectors", "Sectors", "Which industries worry about which risks."],
      ["/trends", "Trends", "How each risk changes from one annual report to the next."],
      ["/countries", "Countries", "Which countries companies name in their risks."],
      ["/reports", "Monthly report", "What changed this month, on one page."],
      ["/method", "How it works", "How every number is made, and its limits."],
    ] as [string, string, string][],
  },
  topics: {
    h1: "Which risks are running hottest?",
    takeaway: (name: string, n: number, total: number, word: string) => (
      <>
        The hottest risk is {name}: {num(`${n} of ${total}`)} companies added new text about it this
        year. <span className="text-ink-soft">That is {word}.</span>
      </>
    ),
    intro: (total: number, home: string) => (
      <>
        Almost every annual report (the 10‑K) mentions almost every risk, often with the same words
        every year. So our thermometer measures what is <em>new</em>: the longer and hotter the bar,
        the more of our {total} large US companies wrote a new paragraph about that risk in their
        latest report. Click a risk to see what it means, who mentions it and what they wrote. For
        all companies at once, use the{" "}
        <Link href={home} className="text-ink underline underline-offset-4">
          company grid
        </Link>
        .
      </>
    ),
    sample: (anyNew: number, total: number) => (
      <>
        {b("A small sample.")} {anyNew} of {total} companies added at least one new risk paragraph
        this year, and many added only a few. So one company more or less can move a risk up or down
        one step on the scale.
      </>
    ),
  },
  grid: {
    allRisks: "All risks",
    pick: "Pick a risk topic",
    featured: "featured",
    fewer: "Fewer topics",
    more: (n: number) => `More topics (${n})`,
    ariaAll: (name: string, k: number, t: number) => `${name}: added new text about ${k} of ${t} risk topics`,
    ariaTopic: (name: string, mentions: boolean, topic: string, fresh: boolean) =>
      `${name}: ${mentions ? "mentions" : "does not mention"} ${topic}${fresh ? ", with new text this year" : ""}`,
    average: (avg: string, t: number, notRead: string[]) => (
      <>
        On average, a company added new text about {num(`${avg} of ${t}`)} risk topics this year.
        {notRead.length > 0 && <span className="text-ink-soft"> {notRead.join(", ")} not read yet.</span>}
      </>
    ),
    topicSentence: (lit: number, n: number, topic: string, fresh: number, word: string) => (
      <>
        {num(`${lit} of ${n}`)} companies mention {topic}. {num(fresh)} added new text about it this
        year. <span className="text-ink-soft">That is {word}.</span>
      </>
    ),
    noteAll: (t: number) =>
      `In this view the colour is the share of the ${t} risk topics each company added new text about this year.`,
    noteTopic: "White dot: the company added new text about this risk this year. The colour comes from how many did.",
  },
  bars: {
    colTopic: "Risk topic",
    colCount: "Companies that added new text about it this year",
    mentionedBy: (m: number, total: number) => `mentioned by ${m} of ${total}`,
    sr: (n: number, total: number, name: string, word: string, m: number) =>
      `${n} of ${total} companies added new text about ${name} this year: ${word}. ${m} mention it.`,
    empty: "Click a risk to see what it means and read what companies wrote about it.",
    badge: (word: string, n: number, total: number) => `${word}, ${n} of ${total} added new text`,
    openSupply: "Open the full supply chain page",
    openTopic: "Open this risk: summary and what each company says",
    what: "What it is",
    why: "Why it matters",
    whoTitle: "Who mentions it",
    whoText: (m: number, total: number, n: number) =>
      `${m} of ${total} companies. In colour: the ${n} that added new text about it this year.`,
    addedTitle: ": added new text this year",
    addedSr: " (added new text)",
    noneYet: "No company yet (labelling is still running).",
    ownWords: "In their own words",
    quotesNote: "", // only Spanish needs a note (the quotes are in English)
    showLess: "Show less",
    readAll: "Read all",
    fiscalYear: (y: number) => `10‑K, fiscal year ${y}`,
    newThisYear: "New this year",
    source: "Source (SEC)",
  },
  company: {
    back: "All companies",
    aiNotice: (name: string) =>
      `Short summaries are written by AI from ${name}’s own report and checked by code. The quotes are the source. Not investment advice.`,
    metaDescription: (name: string) =>
      `What ${name} officially admits about its risks in its annual report, and what changed since last year.`,
    loading: "Loading…",
    subtitle: (newYear: number, oldYear: number | null) =>
      `Risk factors in the ${newYear} annual report${oldYear ? `, compared with ${oldYear}` : ""}.`,
    original: "Read the original filing",
    compareLink: (other: string) => `Compare with ${other}`,
    takeaway: (name: string, added: number, changed: number, share: number, same: number) => (
      <>
        {name} wrote <strong>{added}</strong> new risk {added === 1 ? "paragraph" : "paragraphs"} and
        rewrote <strong>{changed}</strong>. That is {share}% of its risk section. The other {same}{" "}
        {same === 1 ? "paragraph" : "paragraphs"} say the same as last year.
      </>
    ),
  },
  explorer: {
    tabs: { new: "New", changed: "Rewritten", removed: "Removed", same: "Same as last year" },
    profileTitle: (name: string) => `Other risks ${name} writes about`,
    profileText:
      "Each tile is one more risk in the report, with the number of paragraphs on it. The colour shows how many companies added new text about it this year. Click one to follow it below.",
    newAt: (share: number) => `new at ${share}% of companies`,
    notMentioned: "Not mentioned in the paragraphs read so far:",
    stripTitle: "What changed, from start to end",
    following: "Following:",
    stopFollowing: "Stop following",
    paragraphOf: (i: number, n: number) => `paragraph ${i} of ${n}`,
    clickToRead: "Click to read it",
    stripNote: "One line per paragraph, in the order of the report",
    which: "Which paragraphs",
    newIn: (y: number) => `New in ${y}`,
    removedSince: (y: number) => `Removed since ${y}`,
    noneAbout: (tab: string, topic: string) =>
      `No ${tab.toLowerCase()} paragraphs about ${topic.toLowerCase()}. Try another tab, or stop following the topic.`,
    noParagraphs: "No paragraphs here.",
    originalNote: "",
    added: "added this year",
    removed: "removed from last year",
    lastYear: "Last year",
    thisYear: "This year",
  },
  supply: {
    back: "All risks",
    h1: "Supply chain",
    takeaway: (mentions: number, total: number, added: ReactNode) => (
      <>
        {num(`${mentions} of ${total}`)} companies mention supply chain risks, but only {added} wrote
        something new about them this year.
      </>
    ),
    lower: (name: string) => (name.startsWith("COVID") ? name : name.toLowerCase()),
    shiftSentence: (wordsPct: string, up: ReactNode, down: ReactNode) => (
      <>
        The words “supply chain” barely moved ({wordsPct}), but what companies worry about inside it
        did: {up}
        {down}.
      </>
    ),
    and: " and ",
    fell: (name: string, label: string) => (
      <>
        {", "}while {b(`${name} fell ${label}`)}
      </>
    ),
    shiftTitle: "How the worry changed",
    shiftText: (n: number) =>
      `How often some words appear in the risk sections of the same ${n} companies, last year's 10‑K against this year's. A plain word count, no AI: every number can be checked in the filings.`,
    whoTitle: "Who wrote about it",
    whoText: (total: number) => `All ${total} companies, by sector. Click one to read its risk section.`,
    legendAdded: (n: number) => `Added new text this year (${n})`,
    legendMentions: (n: number) => `Mentions it, nothing new (${n})`,
    legendNot: (n: number) => `Does not mention it (${n})`,
    sectorNew: (n: number, of: number) => `${n} of ${of} new`,
    what: ["does not mention it", "mentions it, nothing new", "added new text this year"],
    quotesText:
      "Real paragraphs from this year's 10‑Ks, two per theme, each from a different company. The highlighted words are the ones counted in the chart above.",
    rewritten: "Rewritten this year",
    nothingNew: (
      <>
        {b("What “nothing new” means.")} The company did not add a new supply chain paragraph this
        year. It can still have big supply chain risks: it may simply describe them with the same
        words as last year.
      </>
    ),
    // Theme names and plain words come from lib/supply-themes.ts (English).
    themes: {} as Record<string, { name: string; plain: string }>,
  },
  events: {
    title: "Risk events: what just happened",
    intro: (events: number, filings: string, days: number) => (
      <>
        The annual report says what <em>could</em> happen. A different filing, the{" "}
        <b className="font-medium text-ink">8‑K</b>, says what <em>did</em> happen, within 4 working
        days. We check every 8‑K from every US public company and keep the risk events:{" "}
        {num(events)} in {num(filings)} filings over the last {days} working days we checked.
      </>
    ),
    all: "All",
    filter: "Filter by type of event",
    more: (n: number) => `Show ${n} more`,
    ours: "Our list",
    source: "SEC filing",
    empty: "No events of this type in these days.",
    // One event opened (EventFeed.tsx): the facts in plain words, then the original filing.
    details: "Details",
    hide: "Hide",
    filed: "Filed with the SEC",
    company: "Company",
    howSerious: "How serious",
    whatHappened: "What happened",
    whyMatters: "Why it matters",
    watch: "What to look for in the filing",
    readFull: "Read the full filing on sec.gov",
    openCompany: "Open the company page",
    // When a Finding sends the reader here (only the last 7 days of one type).
    windowNote: (from: string) => `Showing only events since ${from}.`,
    showAllDays: "Show all days",
    // The chip colours = how serious the event is (an editorial choice, see EventFeed.tsx).
    severityTitle: "Colour = how serious",
    severity: { 5: "Very serious", 4: "Serious", 3: "Notable", 2: "Mild" } as Record<number, string>,
    note: "Checked every hour while the SEC accepts filings (06:00–22:00 New York time, Monday to Friday), and once more each morning from the SEC’s full daily list. A “listing problem or move” can also be a simple move to another stock exchange. A company can report a smaller cyberattack under another item, so “material cyberattack” counts only the serious ones.",
    itemNames: {} as Record<string, string>, // English labels come from the database
  },
  shift: {
    lastYear: "Last year's 10‑Ks",
    thisYear: "This year's 10‑Ks",
    note: "Mentions in the risk sections of all companies",
    flat: "flat",
    sentence: (name: string, before: number, after: number, label: string) =>
      `${name}: ${before} mentions last year, ${after} this year (${label}).`,
    axis: (n: number) => `${n} mentions`,
  },
  emerging: {
    h1: "Risks on the rise",
    takeaway: (name: string, before: number, after: number, total: number) => (
      <>
        {name}: from {num(before)} to {num(after)} of {num(total)} companies in one year.
      </>
    ),
    intro: (total: number) =>
      `We compared the two latest annual reports (10‑Ks) of ${total} big US companies and counted the words in their risk sections. Companies must write down what could hurt them, so new words are an early warning of new worries.`,
    risingTitle: "Rising",
    risingText: "Sorted by how many companies started using the words this year.",
    fadingTitle: "Fading",
    fadingText:
      "Fewer words does not mean less risk. The risk may have become normal, or moved to another part of the report.",
    companies: "companies",
    mentions: "mentions",
    lastYear: "last year",
    thisYear: "this year",
    why: "Why it matters",
    started: (n: number) => (n === 1 ? "1 company started this year:" : `${n} companies started this year:`),
    noneStarted: "No new companies: the same ones wrote more about it.",
    ownWords: "In their own words",
    sentence: (name: string, cb: number, ca: number, mb: number, ma: number) =>
      `${name}: ${cb} ${cb === 1 ? "company" : "companies"} and ${mb} ${mb === 1 ? "mention" : "mentions"} last year, ${ca} companies and ${ma} mentions this year.`,
    method: (total: number) => (
      <>
        {b("How this works.")} Plain word counts in the Risk Factors sections of {num(total)} companies, no
        AI. To find the themes, we counted every short phrase in both years and kept the ones that jumped.
        “Started this year” means: not in the company’s previous 10‑K, but in its latest one. Our data goes
        back two years, so it does not prove a company was the first ever. With {num(total)} companies, one
        company can move a number a lot.
      </>
    ),
  },
  trends: {
    h1: "Risk trends",
    intro:
      "How companies change what they say about risk from one annual report (10‑K) to the next: which risks get more space, which ones use stronger words, which are new and which disappear. Every number comes from real filings, with links to the SEC.",
    caution: (
      <>
        {b("More words are not more risk.")} These charts measure what companies write, not what happens to them.
        A company can write more about a risk because lawyers asked for it, because a rule changed, or because
        everyone else did. Use them to see where attention is moving, then read the filings.
      </>
    ),
    filters: "Filters",
    from: "From",
    to: "To",
    fiscal: (y: number) => `FY ${y}`,
    sector: "Sector",
    company: "Company",
    topic: "Risk category",
    form: "Filing type",
    allSectors: "All sectors",
    allCompanies: "All companies",
    allTopics: "All risks",
    formAnnual: "10-K (annual report)",
    formNote: "Only annual reports (10-K) have risk sections read by our AI so far.",
    reset: "Reset filters",
    sample: (cos: number, filings: number) => (
      <>
        Based on {b(`${cos} ${cos === 1 ? "company" : "companies"}`)} and {b(`${filings} filings`)}: each company&apos;s
        previous vs latest 10‑K in the chosen years.
      </>
    ),
    left: (one: number, cov: number) =>
      `Left out: ${one} with only one report in these years, ${cov} whose reports our AI has not finished reading (under 70% of paragraphs labelled). The sample grows as reading continues.`,
    leftList: "Who is left out, and why",
    reasonOne: "one report in range",
    reasonCov: (a: number, c: number) => `labelled ${a}% / ${c}%`,
    emptyTitle: "Not enough data for these filters",
    empty: "No company has two fully read reports inside these filters. Try a wider year range or another sector.",
    highlightsTitle: "Emerging risk trends",
    highlightsText:
      "Risk categories with rising evidence across the same companies. Each signal is measured on its own, so you can see WHY a risk is flagged.",
    noHighlights: "No risk category shows a rising signal in this sample.",
    signal: {
      frequency: "More space",
      severity: "Stronger words",
      "new-topic": "New topic",
      spreading: "Spreading",
    } as Record<string, string>,
    signalHelp: {
      frequency: "Its share of risk paragraphs grew by at least 0.5 points and 15%.",
      severity: "More of its paragraphs use strong words (“material adverse”, “severe”, “catastrophic”…): +5 points.",
      "new-topic": "No company in the sample mentioned it in the previous report.",
      spreading: "At least 2 companies started mentioning it, and more mention it than before.",
    } as Record<string, string>,
    status: {
      emerging: "Emerging",
      rising: "Rising",
      declining: "Declining",
      persistent: "Persistent",
      stable: "Stable",
    } as Record<string, string>,
    shareLabel: "Share of risk paragraphs",
    strongLabel: "Paragraphs with strong words",
    cosLabel: "Companies mentioning it",
    supported: (cos: number, filings: number) => `${cos} companies, ${filings} filings`,
    explorerTitle: "Every risk category, previous vs latest report",
    explorerText:
      "Share of the companies' risk paragraphs about each risk. Hollow dot = previous report, solid dot = latest. Orange line = the share went up, blue line = it went down. Pick a row to see its history.",
    previous: "Previous report",
    latest: "Latest report",
    pp: (x: number) => `${x > 0.05 ? "+" : x < -0.05 ? "−" : "±"}${Math.abs(x).toFixed(1)} pts`,
    sortBy: "Sort by",
    sortChange: "Biggest change",
    sortShare: "Biggest share",
    sortName: "A–Z",
    detailTitle: (name: string) => `${name}: the history`,
    detailAll: "All risks: the history",
    pickTopic: "Pick a risk category above (or in the filters) to see its own history, sectors and companies.",
    byYearTitle: "By fiscal year",
    byYearText:
      "Every usable 10‑K of each fiscal year. Different years hold different companies (n = filings), so read the bars as snapshots, not one line. Years without data stay empty: nothing is filled in.",
    noData: "no data",
    n: (n: number) => `n = ${n}`,
    mentioningTitle: "Companies mentioning it",
    shareTitle: "Share of risk paragraphs",
    newVsTitle: "New vs recurring paragraphs",
    newVsText:
      "New = not in the company's previous 10‑K. Grey = the first report we have for that company, so we cannot tell.",
    newWord: "New",
    recurringWord: "Recurring",
    unknownWord: "First report in our data",
    sectorTitle: "By sector",
    sectorText: "Companies mentioning it, previous → latest report, out of the matched companies in each sector.",
    companiesTitle: "Which companies",
    newCos: "Started mentioning it",
    droppedCos: "Stopped mentioning it",
    persistentCos: "Mention it in both reports",
    none: "None",
    removed: (n: number) =>
      `${n} labelled paragraphs about it were removed from the previous reports (a minimum: many removed paragraphs were never labelled).`,
    companyTitle: (name: string) => `${name}: every report we have`,
    companyText:
      "Paragraphs about each risk in each 10‑K (+ new ones vs the report before). Faded columns: our AI has not finished reading that report.",
    filed: (d: string) => `filed ${d}`,
    labelledPct: (p: number) => `${p}% read`,
    openSec: "SEC filing",
    openCompany: "Open company page",
    sourcesTitle: "Sources",
    sourcesText: (n: number) => `The ${n} filings behind these numbers, with their real SEC filing dates.`,
    colCompany: "Company",
    colYear: "Fiscal year",
    colFiled: "Filed",
    colRead: "Read by AI",
    colLink: "Document",
    method: (min: number) => (
      <>
        {b("How it is measured.")} Before/after numbers use the same companies on both sides: each company&apos;s
        two latest 10‑Ks inside the filters. Shares are normalised by the paragraphs our AI has labelled, because
        reports have different lengths. A report counts only when at least {min}% of its paragraphs are labelled.
        Topic labels come from an AI model (see Methodology); strong words are a fixed word list, no AI.
      </>
    ),
    loading: "Loading the history…",
  },
  sectorsPage: {
    h1: "Risks by sector",
    other: "Other sectors",
    takeaway: (sector: string, risk: string, n: number, size: number, overall: number) => (
      <>
        {sector} stands out on {risk}: {num(`${n} of ${size}`)} companies added new text about it,
        against {num(`${overall}%`)} of all companies.
      </>
    ),
    intro: (total: number) =>
      `Different industries worry about different things. Each square shows how many companies in a sector added a new paragraph about a risk in their latest annual report (10‑K). ${total} companies, grouped by sector.`,
    standoutTitle: "What stands out",
    standoutText: "The biggest gaps between one sector and all companies.",
    standout: (n: number, size: number, overall: number) =>
      `${n} of ${size} companies added new text, against ${overall}% of all companies.`,
    mapTitle: "The full map",
    mapText: "Rows are risks, hottest first. Each square: companies that added new text / companies in the sector.",
    risk: "Risk",
    all: "All",
    companies: (n: number) => (n === 1 ? "1 company" : `${n} companies`),
    cell: (sector: string, risk: string, n: number, size: number) =>
      `${sector}, ${risk}: ${n} of ${size} companies added new text.`,
    scroll: "Scroll sideways to see every sector.",
    treeTitle: "Every company, by sector",
    treeText: (k: number) =>
      `One tile is one company, so a bigger box is a sector with more companies. The colour shows how many of the ${k} risks a company added new text about this year. Pick a risk to see who added text about it. Click a tile to open the company.`,
    lensLabel: "Colour by",
    lensAll: "All risks",
    boxAll: (avg: number, n: number) => `${n}, avg ${avg} risks`,
    boxRisk: (added: number, n: number) => `${added} of ${n} added`,
    tileAll: (name: string, n: number, k: number) => `${name}: added new text about ${n} of ${k} risks this year.`,
    tileRisk: (name: string, risk: string, s: "added" | "mentions" | "none") =>
      s === "added" ? `${name} added new text about ${risk} this year.`
      : s === "mentions" ? `${name} mentions ${risk}, but added nothing new this year.`
      : `${name} does not mention ${risk} in the paragraphs read so far.`,
    stateShort: { added: "new", mentions: "same", none: "—" },
    stateLong: { added: "Added new text this year", mentions: "Mentions it, nothing new", none: "Not mentioned" },
    method: (min: number, lo: number, hi: number) => (
      <>
        {b("Read with care.")} Each sector has only {lo} to {hi} companies here, so one company can move a
        square a lot. Sectors with fewer than {min} companies are grouped as “Other sectors”. Labels come from an AI
        model (see Methodology), and the count only includes paragraphs it has read so far.
      </>
    ),
  },
  compare: {
    h1: "Compare two companies",
    intro:
      "Pick two companies to see their risks side by side: which dangers both added new text about this year, and which only one of them did. Each company writes its own annual report (10‑K), so the differences show what each one is worried about now.",
    pickA: "First company",
    pickB: "Second company",
    go: "Compare",
    same: "Pick two different companies.",
    suggestedTitle: "Try these",
    suggestedText: "Companies from the same industry, where the differences say the most.",
    meta: (a: string, b: string) => `${a} vs ${b}: risks compared`,
    metaDescription: (a: string, b: string) =>
      `Which risks ${a} and ${b} added to their latest annual reports, side by side, with the companies' own words.`,
    back: "Compare other companies",
    takeaway: (a: string, b: string, na: number, nb: number, both: number, k: number) => (
      <>
        {a} added new text about {num(`${na} of ${k}`)} risks this year, {b} about {num(na === nb ? "the same number" : `${nb}`)}.
        {both > 0 ? <> They share {num(both)}.</> : <> They share none.</>}
      </>
    ),
    stat: (year: number, n: number, changed: number) =>
      `${year} report, ${n} new and ${changed} rewritten paragraphs`,
    onlyTitle: (name: string) => `Only ${name} added new text`,
    onlyText: (name: string, other: string) =>
      `Risks where ${name} wrote something new this year and ${other} did not. One new paragraph each, in the company's own words.`,
    otherSays: (other: string, s: "mentions" | "none") =>
      s === "mentions" ? `${other} mentions it, but nothing new.` : `${other} does not mention it in the paragraphs read so far.`,
    noneOnly: (name: string) => `${name} added nothing that the other company did not also add.`,
    noneAtAll: (name: string) => `${name} added no new risk paragraphs this year.`,
    bothTitle: "Both added new text",
    bothText: "Risks that are new for both companies this year: a sign the worry is wider than one company.",
    tableTitle: "Every risk, side by side",
    tableText: "Hottest for this pair first. The number is how many of the company's risk paragraphs are about each risk.",
    risk: "Risk",
    cell: (s: "added" | "mentions" | "none", n: number, added: number) =>
      s === "added" ? `${n}, ${added} new` : s === "mentions" ? `${n}, nothing new` : "—",
    stateLong: { added: "Added new text this year", mentions: "Mentions it, nothing new", none: "Not mentioned" },
    openCompany: (name: string) => `Open ${name}'s full report`,
    readFull: "Read it in the report",
    note: (
      <>
        {b("Read with care.")} Labels come from an AI model (see Methodology). For some companies it has only
        read the new and rewritten paragraphs so far, so “not mentioned” can mean “not read yet”. Fewer new
        paragraphs does not mean a safer company: this is what each company chose to write, not a risk score
        and not investment advice.
      </>
    ),
    notFound: "We do not follow one of these companies.",
  },
  summary: {
    title: "Today’s reading",
    hottest: "Hottest risk",
    hottestText: (n: number, total: number) => `${n} of ${total} companies added new text about it this year.`,
    rising: "Fastest rising",
    risingText: (before: number, after: number) => `From ${before} to ${after} companies in one year.`,
    sector: "Sector that stands out",
    sectorText: (risk: string, n: number, size: number) => `${risk}: ${n} of ${size} companies added new text.`,
    events: "Risk events, last 7 days",
    eventsText: (ours: number) =>
      ours === 0 ? "From all US public companies. None from our list." : `From all US public companies. ${ours} from our list.`,
    eventsUnit: "events",
    compareTitle: "Compare two companies",
    compareText: "Same industry, different worries: see which risks only one of them wrote about this year.",
    compareOwn: "Pick your own",
  },
  notFound: {
    title: "Page not found",
    h1: "Nothing to measure here.",
    lead: "This page does not exist, or it moved. The thermometer reads zero.",
    home: "Go to the home page",
    companies: "See all companies",
  },
  about: {
    h1: "Investing is not that complicated. Risks are.",
    lead: (name: string) =>
      `${name} shows, in plain words, which dangers big US companies say they face, and what changed this year.`,
    whyTitle: "Why it exists",
    // Real images from Apple's latest 10-K (public SEC filing), shown next to "Why it exists".
    filings: {
      cover: "The cover of a real annual report: Apple's 10‑K for the year to September 2026, as filed with the SEC.",
      item1a: "Inside it, the section we read: Item 1A, Risk Factors.",
      paragraph: "One single risk paragraph from that section, about supply chains and trade. Apple's section has dozens like it.",
      source: "Open the original filing",
    },
    why: [
      <>
        By law, every US public company must list what could hurt its business in its annual report,
        the {b("10‑K")}. The list has its own section: {b("Item 1A, “Risk Factors”")}.
      </>,
      <>
        These sections are long, written by lawyers, and often say almost the same as last year. Almost
        nobody reads them all. So we read them, compare them with last year, and point at what is{" "}
        <em>new</em>.
      </>,
    ],
    diffTitle: "What makes it different",
    diff: [
      ["What changed, not the whole report", "The SEC website gives you the full document. Here you see only what is new, rewritten or gone since last year."],
      ["Plain words, in English and Spanish", "Each risk is explained for people who don't read financial reports, with the original text one click away for experts."],
      ["Free, and updated every day", "Most professional tools that track this are paid and made for analysts. This one is free and checks the SEC every day for new 10‑K reports."],
    ] as [string, string][],
    doTitle: "What you can do here",
    // Same order as the links in app/[lang]/about/page.tsx.
    do: [
      {
        title: "See which risks are running hot",
        text: "The thermometer ranks the risks by how many companies wrote something new about them this year.",
        cta: "Open the thermometer",
      },
      {
        title: "Read one company",
        text: "Pick a company and see what it added, removed or rewrote in its risk section, next to last year's words.",
        cta: "Choose a company",
      },
      {
        title: "Follow risk events",
        text: "The 8‑K feed lists events that companies must report within 4 working days, like a bankruptcy or a serious cyberattack.",
        cta: "See the live feed",
      },
    ],
    notTitle: "What it is not",
    notLead: "Please read this before you use anything on this site.",
    not: [
      [
        "Not investment advice.",
        "Nothing here tells you to buy or sell anything. A risk in a 10‑K is not a forecast, and a “hot” risk is not a reason to sell a stock.",
      ],
      [
        "Not news.",
        "We do not follow the press. We only use what companies file with the SEC: annual reports once a year, and 8‑Ks checked every hour while the SEC is open.",
      ],
      [
        "Not the full story of a company.",
        "We count what companies officially say. A company can face a danger it does not write about, and write about a danger that never happens.",
      ],
    ] as [string, string][],
    howTitle: "How it works, in three lines",
    how: [
      ["Download", "Each company's filings come straight from the SEC, the US market regulator."],
      ["Compare", "Every risk paragraph is matched with last year's report: new, rewritten or the same."],
      ["Label", "An AI model tags each new or rewritten paragraph with the risks it talks about. Plain code does the counting."],
    ] as [string, string][],
    methodNote:
      "The full details are on the Methodology page: what the AI does, how often it agrees with itself, and what it can get wrong.",
    methodLink: "Read the methodology",
    whoTitle: "Who made it",
    // TODO(owner): replace this placeholder with your own short bio (2–3 sentences).
    // The "Get in touch" link goes to the Contact page.
    whoPlaceholder:
      "Placeholder: the owner will write a short bio here (who they are and why they built this), with a contact link.",
    contact: "Get in touch",
  },
  method: {
    title: "Methodology",
    h1: "How the thermometer is made.",
    lead: "Every step from a legal filing to a coloured bar: what plain code does, what the AI does, how often the AI agrees with itself, and what can go wrong.",
    minuteTitle: "In one minute",
    minute: [
      <>
        Every US public company lists its risks in its annual report, the {b("10‑K")}. Most of that
        text is copied from last year. So we compare each report with the one before and keep what is{" "}
        {b("new or rewritten")}.
      </>,
      <>
        An {b("AI model")} reads those paragraphs and tags each one with 1 to 3 risks from a fixed
        list of 17. Then {b("plain code")} counts how many companies wrote something new about each
        risk. More companies, hotter colour.
      </>,
      <>
        The AI only labels. It never writes the numbers, never picks the companies and never decides
        what is “hot”.
      </>,
    ],
    stepsTitle: "Step by step",
    tags: { code: "Plain code", ai: "AI", ext: "Outside service" },
    expert: "For experts",
    steps: [
      {
        tag: "ext",
        title: "Download the 10‑K",
        text: "Each company's two latest annual reports come straight from EDGAR, the SEC's public filing system.",
        expert: "edgartools (Python). We identify ourselves to the SEC with a name and email, and send one request at a time, far below the SEC limit of 10 per second.",
      },
      {
        tag: "code",
        title: "Cut out the risk section",
        text: "We keep only “Item 1A, Risk Factors” and split it into paragraphs. Headings are kept apart, so they never count as risks.",
        expert: "A health check stops strange files before they reach the database: Item 1A must have a normal length and a normal number of paragraphs. Files that fail go to a “needs a look” list.",
      },
      {
        tag: "code",
        title: "Compare with last year: the easy cases",
        text: "If a paragraph only changed a year or a number, or a few words, it is “the same” or a “small edit”. It keeps last year's labels.",
        expert: "Layer 1: a fingerprint (hash) of the text after removing years and numbers. Layer 2: word similarity of 0.95 or more.",
      },
      {
        tag: "ai",
        title: "Compare with last year: by meaning",
        text: "For the rest, a small AI model turns each paragraph into numbers that describe its meaning, and finds its closest partner from last year.",
        expert: "Embeddings with all‑MiniLM‑L6‑v2 (runs on a laptop, free). Cosine similarity of 0.90 or more, with every part covered = small edit. From 0.70 = rewritten. Below 0.70, or no partner = new. Last year's paragraphs with no partner = removed.",
      },
      {
        tag: "ai",
        title: "Label the new and rewritten paragraphs",
        text: "A language model reads each paragraph and picks the 1 to 3 risks it is mainly about, only from our fixed list. One paragraph per request.",
        expert: "Gemini 3.5 Flash Lite (free tier), temperature 0, JSON answer. All calls go through one module (llm_client), so the provider can change without touching the rest.",
      },
      {
        tag: "code",
        title: "Check every answer",
        text: "Code checks the AI's answer before it is saved. A wrong answer is never saved.",
        expert: "Valid JSON, a list of 1 to 3 items, only allowed topics. If not, one retry; if it fails again, the paragraph stays unlabelled and is retried later.",
      },
      {
        tag: "code",
        title: "Count and colour",
        text: "For each risk, we count how many companies added a new paragraph about it in their latest report. That count sets the colour.",
        expert: "Saved in Postgres (Supabase); the website reads it and keeps each answer for a few hours.",
      },
    ] as { tag: "code" | "ai" | "ext"; title: string; text: string; expert: string }[],
    numbersTitle: "This year's reports, in numbers",
    numbersLead: (companies: number, paragraphs: string) => (
      <>
        The latest 10‑Ks of our {b(companies)} companies have {b(paragraphs)} risk paragraphs. This is
        how the comparison sorted them:
      </>
    ),
    status: {
      unchanged: ["The same", "only a year or number changed"],
      minor: ["Small edit", "same meaning, a few words changed"],
      changed: ["Rewritten", "same subject, real changes"],
      new: ["New", "no partner in last year's report"],
    } as Record<"unchanged" | "minor" | "changed" | "new", [string, string]>,
    toAi: (pct: string) => (
      <>
        Only the rewritten and new paragraphs ({b(pct)}) need a fresh AI label. The rest reuse last
        year&apos;s, so the same text always gets the same label.
      </>
    ),
    labelled: (done: string, total: string) => `Paragraphs with a topic label so far: ${done} of ${total}.`,
    topicsTitle: "The 17 risks",
    topicsText:
      "The AI can only choose from this list. Each risk has a short written rule, so the model knows where things go (for example, currency is “Money and markets”, not “The economy”).",
    otherNote:
      "There is also an internal “other” box for paragraphs that fit nothing. It is never shown on the site.",
    accuracyTitle: "How often is the AI right?",
    accuracyLead:
      "Honest answer: we have measured how stable the AI is, and compared it with a second AI model. We have not yet compared it with a human. Here is what we know.",
    cards: [
      {
        value: "100%",
        label: "same main risk",
        text: "We asked the AI again about 50 paragraphs it had already labelled. The first (main) risk was the same every time.",
      },
      {
        value: "80%",
        label: "exactly the same risks",
        text: "In the same test, the full list of risks was identical 4 times out of 5. The differences were extra, secondary risks.",
      },
      {
        value: "58%",
        label: "when 10 paragraphs go together",
        text: "Sending 10 paragraphs in one request would save free quota, but the labels changed much more. So we kept one paragraph per request.",
      },
    ],
    cardsNote: "Test: 50 paragraphs from 16 companies, chosen at random, same model and prompt. 17 November 2026.",
    secondTitle: "A second opinion from another AI",
    secondLead:
      "A different, larger model (Claude Opus 5.5) read 50 paragraphs, one or two from each of the 30 companies, and chose the risks itself, without seeing our AI's answers. Then we compared.",
    secondCards: [
      {
        value: "84%",
        label: "same main risk",
        text: "Both models picked the same main risk in 42 of 50 paragraphs.",
      },
      {
        value: "94%",
        label: "main risk not missed",
        text: "The second model's main risk was in our AI's list 47 times out of 50.",
      },
      {
        value: "52%",
        label: "exactly the same risks",
        text: "Often our AI adds one more risk. In 19 of the 24 differences, it kept every risk the other model chose and added an extra one.",
      },
    ],
    secondNote:
      "What this means: our AI rarely gets the main risk wrong, but it labels generously. A risk that shows up as secondary may be a little over-counted. 18 November 2026.",
    notYetTitle: "Not measured yet",
    notYet:
      "Accuracy against a human judge. Two AI models agreeing is not proof that they are right. Next step: a person labels the same 50 paragraphs without looking at either answer. The result, good or bad, will be published here.",
    limitsTitle: "What can go wrong",
    limits: [
      ["The AI can be wrong.", "Mostly on secondary risks: it may add or skip a second or third label. The main risk is much more stable."],
      ["A small edit can matter.", "“May affect us” becoming “has affected us” keeps the same risk, so it keeps the same label. The company page still shows both texts, so you can see the change."],
      ["Amounts are hidden.", "A loss of $5 million becoming $500 million counts as “the same” paragraph today. The risk is the same, but the size is not."],
      ["“This year” is not the same date for everyone.", "We compare each company's two latest 10‑Ks. Their business years end in different months."],
      ["A small sample.", "Large US companies only, not the whole market. One company more or less can move a risk one step on the scale."],
      ["Writing about a risk is not facing it.", "Companies write about dangers that never happen, and can face dangers they do not write about."],
      ["Some files are unusual.", "A few companies put their risks in another document, or use a strange layout. The health check catches them, and they stay out until fixed."],
    ] as [string, string][],
    eventsTitle: "The 8‑K feed: no AI",
    eventsText:
      "The live feed uses a different form, the 8‑K, which companies must file within 4 working days of an important event. Each 8‑K lists numbered “items” (1.05 = material cyberattack, 1.03 = bankruptcy), so plain code is enough to know what happened. It is checked every hour while the SEC accepts filings, then once more each morning from the SEC’s full daily list.",
    toolsTitle: "Tools",
    tools: [
      ["Python + uv", "the pipeline"],
      ["edgartools", "SEC downloads"],
      ["sentence-transformers", "meaning comparison"],
      ["Gemini Flash Lite", "risk labels"],
      ["Supabase (Postgres)", "database"],
      ["Next.js + Vercel", "this website"],
      ["GitHub Actions", "daily 8‑K job"],
    ] as [string, string][],
    toolsNote: "Every tool runs on a free plan. Total cost: €0.",
    checkTitle: "Check our work",
    checkText:
      "Every quote on the site links to the original filing at the SEC. If you think a paragraph has the wrong label, please tell us.",
    checkLink: "How to report a mistake",
  },
  alerts: {
    h1: "Risk alerts",
    intro:
      "What just changed in the filings: new risks a company did not mention last year, big rewrites, new annual reports, serious 8‑K events, and risks spreading across a sector or the market. Made automatically from real SEC filings after every nightly update.",
    privacy: "Your watchlist, preferences and read marks stay in this browser only. No account, no email, nothing sent to us.",
    caution: (
      <>
        {b("Priority is not risk.")} It says how much changed and how much it concerns your watchlist, not how
        dangerous a company is. Every point is explained on the alert.
      </>
    ),
    bell: (n: number) => (n ? `Alerts: ${n} unread` : "Alerts"),
    settingsLink: "Watchlist and preferences",
    lastRun: (when: string) => `Last checked: ${when}`,
    views: { inbox: "Inbox", following: "Following", archived: "Archived" } as Record<string, string>,
    unreadOnly: "Unread only",
    filters: "Filter alerts",
    company: "Company",
    sector: "Sector",
    topic: "Risk category",
    kind: "Type",
    from: "From",
    to: "To",
    all: "All",
    reset: "Clear filters",
    count: (n: number) => (n === 1 ? "1 alert" : `${n} alerts`),
    markAllRead: "Mark all as read",
    markRead: "Mark as read",
    markUnread: "Mark as unread",
    archive: "Archive",
    unarchive: "Move to inbox",
    open: "Why this alert",
    source: "Original filing at the SEC",
    unread: "Unread",
    followed: "On your watchlist",
    daily: (day: string) => `Filed on ${day}`,
    weekly: (day: string) => `Week of ${day}`,
    empty: {
      inbox: "No alerts match. Try clearing the filters or lowering the minimum priority in your preferences.",
      following: "Nothing yet about what you follow. Add companies, risks or sectors to your watchlist.",
      archived: "No archived alerts.",
      none: "No alerts have been generated yet.",
    } as Record<string, string>,
    kinds: {
      "new-topic": "New risk",
      "topic-rewrite": "Big rewrite",
      "sector-spread": "Spreading in a sector",
      "tenk-filed": "New annual report",
      "eightk-event": "8‑K event",
      "market-trend": "Market-wide trend",
    } as Record<string, string>,
    kindHelp: {
      "new-topic": "A risk category the company did not cover in its previous annual report.",
      "topic-rewrite": "Most of what a company writes about one risk is new or rewritten.",
      "sector-spread": "Two or more companies in the same sector started covering the same risk.",
      "tenk-filed": "A new annual report (10‑K), with how much of its risk section changed.",
      "eightk-event": "A report of a major event (8‑K): any risk event for our companies, and the rare serious ones (cyberattack, untrustworthy accounts, bankruptcy) for every US company.",
      "market-trend": "Many companies started covering the same risk, or one type of 8‑K event is filed far more often than usual.",
    } as Record<string, string>,
    levels: { top: "Top", notable: "Notable", fyi: "FYI" } as Record<string, string>,
    priority: (n: number) => `${n} points`,
    parts: {
      novelty: "Novelty",
      magnitude: "Size of the change",
      breadth: "Companies affected",
      relevance: "Your watchlist",
      recency: "How recent",
    } as Record<string, string>,
    partRules: {
      novelty: "Fixed per type: new risk 30, severe 8‑K 30, market trend 25, sector spread 20, other 8‑K 12–20, rewrite 15, new 10‑K 10.",
      magnitude: "From the counts: share of paragraphs new or rewritten, number of paragraphs, or number of 8‑K items.",
      breadth: "More companies in the same change = more points (sector and market alerts only).",
      relevance: "Company you follow +25, risk you follow +15, sector you follow +10 (at most 30).",
      recency: "Filed in the last 7 days +15, 30 days +8, 90 days +3.",
    } as Record<string, string>,
    levelRule: "Top = 60 points or more, Notable = 35 or more, FYI = the rest.",
    title: (a: Alert, n: AlertNames) => {
      const f = a.facts as Record<string, never>;
      switch (a.kind) {
        case "new-topic": return `${n.company(a)} added a new risk: ${n.topic(a.topic)}`;
        case "topic-rewrite": return `${n.company(a)} rewrote its risks about ${n.topicLower(a.topic)}`;
        case "sector-spread": return `${n.topic(a.topic)} is spreading in ${n.sector(a.sector)}`;
        case "tenk-filed": return `${n.company(a)} filed its ${f.year} annual report`;
        case "eightk-event": return `${n.company(a)}: ${n.items(f.items).join(", ")}`;
        default:
          return f.source === "8-K"
            ? `More “${n.items([f.item]).join("")}” 8‑Ks than usual`
            : `${n.topic(a.topic)}: ${(f.companies as string[]).length} companies started covering it`;
      }
    },
    why: (a: Alert, n: AlertNames): ReactNode[] => {
      const f = a.facts as Record<string, never>;
      const pct = (x: number) => `${Math.round(x * 100)}%`;
      const ai = "Topic labels come from an AI model (Gemini); every count is plain code. Both reports have AI labels on 70%+ of their paragraphs, so this is not a gap in labelling.";
      switch (a.kind) {
        case "new-topic":
          return [
            <>Its {f.old_year} annual report had {b("no paragraph")} about {n.topicLower(a.topic)}. The {f.year} report has {num(f.paragraphs)} ({num(f.new)} of them brand-new text).</>,
            ai,
          ];
        case "topic-rewrite":
          return [
            <>{num((f.new as number) + (f.changed as number))} of its {num(f.paragraphs)} paragraphs about {n.topicLower(a.topic)} are new or rewritten since {f.old_year} ({b(pct(f.share_moved))}). Last year it had {num(f.old_paragraphs)}.</>,
            "Only the 2 biggest rewrites of each report become alerts, so one long rewrite does not flood your inbox.",
            ai,
          ];
        case "sector-spread":
          return [
            <>{num((f.companies as string[]).length)} of the {num(f.sample)} {n.sector(a.sector)} companies we can compare did not cover {n.topicLower(a.topic)} last year and do now: {b((f.companies as string[]).join(", "))}.</>,
            "The sample is the companies whose last two reports both have enough AI labels; it grows as labelling continues.",
            ai,
          ];
        case "tenk-filed":
          return [
            <>{num(f.new)} new and {num(f.changed)} rewritten risk paragraphs out of {num(f.body)} ({b(pct(f.share_moved))}), and {num(f.removed)} removed, compared with the {f.old_year} report.</>,
            (f.top_topics as string[]).length
              ? <>Most new or rewritten text is about: {(f.top_topics as string[]).map((t) => n.topicLower(t)).join(", ")}.</>
              : "Topic details appear once both reports have enough AI labels.",
            "New / rewritten / removed comes from comparing the two reports paragraph by paragraph (text fingerprints and meaning vectors), not from an AI opinion.",
          ];
        case "eightk-event":
          return [
            <>The company filed an {b("8‑K")} (a report of a major event, due within 4 working days) with: {n.items(f.items).join(", ")}.</>,
            (f.severe as string[]).length
              ? "This type is rare and serious, so it is shown for every US public company, not only the ones on this site."
              : "It is one of the companies on this site, so every risk event it reports is shown.",
            "The type comes from the item number in the filing itself. No AI.",
          ];
        default:
          return f.source === "8-K"
            ? [<>{num(f.recent)} filings of this type in the last 30 days, against about {num(f.usual)} in a usual 30 days (the 90 days before).</>, "Counted by plain code over every US public company."]
            : [
                <>{num((f.companies as string[]).length)} of the {num(f.sample)} companies we can compare ({b(pct((f.companies as string[]).length / (f.sample as number)))}) started covering {n.topicLower(a.topic)} in their latest annual report: {(f.companies as string[]).join(", ")}.</>,
                ai,
              ];
      }
    },
    detail: {
      back: "All alerts",
      why: "Why you see this alert",
      priority: "How the priority is calculated",
      quote: "From the filing (the company's own words)",
      filed: (d: string) => `Filed at the SEC on ${d}`,
      made: (d: string) => `Alert generated on ${d}`,
      companies: "Companies",
      companyPage: "See what changed on the company page",
    },
    settings: {
      h1: "Watchlist and preferences",
      intro: "Choose what you follow and how alerts appear. Saved in this browser only.",
      back: "Back to alerts",
      watchCompanies: "Companies you follow",
      watchTopics: "Risks you follow",
      watchSectors: "Sectors you follow",
      search: "Search companies",
      none: "Nothing yet.",
      prefs: "Preferences",
      kinds: "Alert types to show",
      minLevel: "Minimum priority",
      minLevelHelp: "Hide alerts below this level in your inbox (Following and filters still find them).",
      frequency: "How to group alerts",
      frequencies: { instant: "One by one", daily: "Daily summary", weekly: "Weekly summary" } as Record<string, string>,
      frequencyHelp: "Today this groups the in-app list. Email summaries need an account system and come later.",
      onlyWatchlist: "Inbox shows only alerts about my watchlist",
      future: "Coming later: email alerts, daily and weekly email summaries, and push notifications. They need to know where to send, so they will come with optional accounts.",
      clear: "Forget everything on this device",
      cleared: "Done: watchlist, preferences and read marks were deleted from this browser.",
    },
  },
  footer: {
    label: "Site information",
    note: "Data: public SEC filings. Not investment advice.",
    method: "Methodology",
    about: "About",
    privacy: "Privacy",
    contact: "Contact",
  },
  privacy: {
    title: "Privacy",
    h1: "We don't know who you are.",
    lead: "No accounts, no cookies, no ads. Here is everything that happens when you visit.",
    updated: "Last updated: 19 December 2026",
    // The short version, shown as a checklist at the top.
    shortTitle: "The short version",
    short: [
      ["No cookies.", "Some features save things in your own browser (local storage), never sent to us: your watchlist and read marks (Alerts, the Follow button), your portfolios, your choices on “Which risks affect me?”, and which filings were on the homepage at your last visit (for “Since your last visit”). You can delete the first two on the alerts settings page and the portfolio page, or all of them by clearing this site’s data in your browser."],
      ["Anonymous visit counts.", "Vercel Web Analytics counts page views, so we can see how many people visit and which pages they read. It uses no cookies and does not know who you are: it tells visits apart with a code made from your request, reset every day, so you cannot be followed from one day to the next or to other sites. No ad networks, no social media buttons that follow you."],
      ["Private search.", "When you search the filings, a small AI model in your browser turns your question into numbers. Only the numbers reach our server, never your words, and they are not stored. The model is downloaded from this site, not from another company."],
      ["AI Risk Analyst.", "If you use the AI Risk Analyst, your question is sent to our server and to Google's Gemini AI to write the answer. On Gemini's free plan Google may use it to improve its products, so don't type personal information. We do not store or log questions. To limit use of the free AI plan we keep, for up to 2 days, a scrambled code made from your IP address and the date (not the IP itself). Your conversation stays in your browser; “New investigation” deletes it. If you choose “Use my portfolio”, only the tickers are sent, never amounts."],
      ["No accounts.", "There is nothing to sign up for, so we hold no names, emails or passwords."],
      ["No selling.", "We have no data about you to sell or share."],
    ] as [string, string][],
    sections: [
      {
        title: "What the hosting service sees",
        body: [
          "The site runs on Vercel, a hosting company. Like every web server, it receives some technical details when your browser asks for a page: your IP address (the number of your internet connection), your browser type and the page you asked for.",
          "Vercel keeps these details in technical logs for a short time, to run the service and protect it from attacks. We do not use them to find out who you are.",
        ],
        link: { href: "https://vercel.com/legal/privacy-policy", label: "Vercel's privacy policy" },
      },
      {
        title: "What does not leave our server",
        body: [
          "Fonts are served from our own address, so your browser never contacts Google Fonts.",
          "The risk data sits in a database (Supabase). Only our server talks to it. Your browser never connects to it.",
        ],
      },
      {
        title: "The data on this site",
        body: [
          "Everything you read here comes from public documents that companies file with the SEC, the US market regulator. None of it is about you.",
        ],
      },
      {
        onlyWithContact: true,
        title: "If you contact us",
        body: [
          "Messages go through LinkedIn (see the Contact page). Only the person who builds this site reads them, and LinkedIn's own privacy policy applies. We do not publish them or pass them on to anyone else.",
        ],
        link: { href: "https://www.linkedin.com/legal/privacy-policy", label: "LinkedIn's privacy policy" },
      },
      {
        title: "Your rights",
        body: [
          "This site is run from Ireland, so EU data protection law (the GDPR) applies. You can ask what data we hold about you, or ask us to delete it. The honest answer today is: none. But you can always ask through the Contact page.",
          "If anything here changes, for example if we add a form, we will update this page and its date first.",
        ],
      },
    ] as { title: string; body: string[]; link?: { href: string; label: string }; onlyWithContact?: boolean }[],
  },
  contact: {
    title: "Contact",
    h1: "Spotted something wrong? Say so.",
    lead: "This site is built in the open by one person. A note about a mistake is the most useful message you can send.",
    whatTitle: "What to write about",
    what: [
      ["A wrong label", "A paragraph tagged with the wrong risk. Tell us the company, the paragraph (copy a few words) and what you think is wrong."],
      ["Something broken", "A page that does not load, looks wrong on your phone, or a number that does not add up."],
      ["An idea", "A risk, company or view you would like to see. No promises, but every idea is read."],
      ["Work or collaboration", "Questions about how it was built, or anything else. Happy to talk."],
    ] as [string, string][],
    howTitle: "How to reach us",
    howText: "Send a message on LinkedIn. You need a free LinkedIn account. Only the person who builds this site reads your message.",
    cta: "Message on LinkedIn",
    publicNote: "LinkedIn's own privacy policy applies to your message. We never publish what you send.",
    soon: "The contact link is coming soon. Thank you for your patience.",
    privacyLink: "How we handle your data",
  },
};

export type Dict = typeof en;

// ---------------------------------------------------------------------------
// Español (Latinoamérica)
// ---------------------------------------------------------------------------
const es: Dict = {
  meta: {
    description: "Lo que las grandes empresas de EE. UU. admiten oficialmente sobre sus riesgos",
    risks: "Riesgos",
    supply: "Cadena de suministro",
    emerging: "Riesgos emergentes",
    sectors: "Riesgos por sector",
    compare: "Comparar empresas",
    trends: "Tendencias de riesgo",
    reports: "Informe mensual",
    about: "Acerca de",
    method: "Metodología",
  },
  nav: {
    main: "Principal",
    menu: "Menú",
    closeMenu: "Cerrar menú",
    alerts: "Alertas",
    portfolio: "Mi cartera",
    search: "Buscar en los informes",
    analyst: "Analista con IA",
    reports: "Informe mensual",
    countries: "Países",
    risks: "Riesgos",
    emerging: "Emergentes",
    sectors: "Sectores",
    compare: "Comparar",
    trends: "Tendencias",
    companies: "Empresas",
    how: "Cómo funciona",
    about: "Acerca de",
    language: "Idioma",
  },
  heat: {
    word: { 1: "frío", 2: "fresco", 3: "templado", 4: "caliente", 5: "muy caliente" },
    legend: { 1: "Frío", 2: "Fresco", 3: "Templado", 4: "Caliente", 5: "Muy caliente" },
    range: { 1: "menos de 10%", 2: "10–25%", 3: "25–50%", 4: "50–75%", 5: "75%+" },
    scale: "Escala de calor",
    scaleNote: "La parte de nuestras empresas que escribió algo nuevo sobre un riesgo este año.",
  },
  topicNames: {
    macroeconomy: "La economía",
    "tariffs-trade": "Aranceles y comercio",
    geopolitics: "Guerras y tensión política",
    "supply-chain": "Cadena de suministro",
    competition: "Competencia",
    "innovation-rd": "Innovación y nuevos productos",
    "energy-commodities": "Energía y materias primas",
    cybersecurity: "Ciberataques y filtraciones de datos",
    "artificial-intelligence": "Inteligencia artificial",
    "regulation-legal": "Leyes, demandas e investigaciones",
    tax: "Impuestos",
    "climate-environment": "Clima y desastres naturales",
    "talent-labor": "Trabajadores y talento",
    financial: "Dinero y mercados",
    "intellectual-property": "Patentes e ideas",
    "product-quality": "Defectos y seguridad de productos",
    "health-crises": "Pandemias y crisis sanitarias",
    other: "Otro",
  },
  sectors: {
    Technology: "Tecnología",
    Communication: "Comunicaciones",
    Consumer: "Consumo",
    "Consumer staples": "Consumo básico",
    "Health care": "Salud",
    Financials: "Finanzas",
    Energy: "Energía",
    Industrials: "Industria",
    Materials: "Materiales",
    Utilities: "Servicios públicos",
    "Real estate": "Bienes raíces",
  },
  // In Spanish, names inside a sentence go in «quotes», so no article is needed.
  inSentence: (name: string) => `«${name}»`,
  progress: (atLeast: string, total: string) => (
    <>
      <b className="font-semibold text-ink">Trabajo en curso.</b> Nuestra IA ya leyó al menos{" "}
      {num(`${atLeast} de ${total}`)} párrafos de riesgo, empezando por los nuevos y los reescritos.
      Por eso cada número es un mínimo: solo puede subir a medida que lee el resto.
    </>
  ),
  home: {
    h1: "Cada año, las empresas reescriben su lista de peligros. Nosotros leemos los cambios.",
    intro: (n: number) => (
      <>
        {n} grandes empresas de EE.&nbsp;UU., su informe de riesgos de este año frente al del año pasado. Cuando
        muchas agregan el mismo riesgo nuevo, ese riesgo se está calentando.
      </>
    ),
    redline: {
      label: (co: string, y0: number, y1: number) => `${co}, factores de riesgo, informe ${y1} comparado con ${y0}`,
      removed: "eliminado",
      added: "nuevo este año",
      note: (n: number, total: number, topic: string) => `de ${total} empresas agregaron texto nuevo sobre ${topic.toLowerCase()} este año.`,
      source: "Leerlo en el informe",
      pause: "Pausar los párrafos",
      play: "Reproducir los párrafos",
      slide: "Párrafo",
      of: "de",
    },
    find: "o busca una empresa",
    reassure: ["Gratis", "Documentos oficiales de la SEC", "Sin cookies, sin anuncios"],
    finder: {
      title: "¿Qué empresa te da curiosidad?",
      label: "Nombre o ticker de la empresa",
      placeholder: "Prueba Nvidia, Apple o KO",
      go: "Abrir",
      popular: "Populares",
      none: "Todavía no hay una empresa con ese nombre en nuestra lista.",
    },
    anatomy: {
      caption: (co: string, y0: number, y1: number) => `${co}, párrafos de riesgo, informe ${y1} comparado con ${y0}`,
      sr: (co: string, a: number, r: number, n: number, b: number) =>
        `${co}: ${a} párrafos de riesgo el año pasado, ${r} eliminados, ${n} nuevos, ${b} este año.`,
      paragraphs: "párrafos",
      removed: "Eliminados",
      added: "Nuevos",
      takeaway: (same: string, total: string, changed: string) =>
        `${same} de ${total} párrafos dicen lo mismo que el año pasado. Leemos los ${changed} que cambiaron.`,
      strip: (y: number) => `El informe ${y}, un cuadrado por párrafo, en orden de lectura`,
      legend: { same: "iguales, o con cambios mínimos", rewritten: "reescritos", new: "nuevos este año", removed: "eliminados", notShown: "(no se muestran)" },
      link: (co: string) => `Leer lo que cambió ${co}`,
    },
    previews: {
      company: {
        title: "Una empresa",
        text: "Cada párrafo que agregó, reescribió o eliminó.",
        counts: (n: number, r: number) => `${n} nuevos · ${r} reescritos`,
      },
      compare: { title: "Dos lado a lado", text: "Sobre qué riesgos escribió cada una.", risk: "Riesgo", yes: "texto nuevo", no: "nada nuevo" },
      risks: { title: "Todos los riesgos", text: "Del más caliente al más frío, con citas reales." },
      events: { title: "Ahora mismo", text: "Eventos graves, días después de que pasan." },
    },
    themes: {
      title: "O empieza por un riesgo",
      text: (total: number) => `de ${total} empresas escribieron algo nuevo`,
    },
    howTitle: "Cómo se hace una medición",
    steps: [
      ["Descargar", "El último 10-K de cada empresa llega directo de la SEC, el regulador del mercado de EE. UU."],
      ["Comparar", "Cada párrafo de riesgo se compara con el informe del año pasado: nuevo, reescrito o igual."],
      ["Etiquetar", "Un modelo de IA marca cada párrafo nuevo o reescrito con los riesgos de los que habla."],
      ["Medir", "Contamos cuántas empresas escribieron algo nuevo sobre cada riesgo. Más empresas, color más caliente."],
    ],
    readTitle: "Lee una empresa",
    readText: "Mira qué agregó, eliminó o reescribió cada empresa en la sección de riesgos de su último informe anual.",
    aboutLink: "¿Primera visita? Qué es este sitio, y qué no es",
    onPage: "En esta página",
    start: "Ver los riesgos más calientes",
    film: { page: "10-K · Item 1A, Factores de riesgo", lastYear: "Año pasado", isNew: "Nuevo", note: "Las barras son reales: los 4 riesgos con más empresas que escribieron algo nuevo hoy." },
    chapters: [
      {
        id: "what",
        nav: "Qué medimos",
        title: "Primero: ¿qué medimos?",
        text: "Por ley, cada empresa pública de EE. UU. enumera sus riesgos en un informe anual, el 10-K. Casi todo ese texto se repite cada año. Por eso solo miramos lo nuevo.",
      },
      {
        id: "inside",
        nav: "Dentro de un informe",
        title: "¿Qué cambia dentro de un informe?",
        text: "Una sección de riesgos real, cortada en sus párrafos. Casi todo está copiado del año pasado. Los pocos que cambian son los que leemos.",
      },
      {
        id: "hot",
        nav: "Riesgos calientes",
        title: "¿Qué riesgos están calientes este año?",
        text: "Elige un riesgo. Cada cuadrado es una empresa, y se enciende si esa empresa escribió algo nuevo sobre él. Más empresas, color más caliente.",
      },
      {
        id: "companies",
        nav: "Lee una empresa",
        title: "¿Qué escribió cada empresa?",
        text: "Abre una empresa para ver qué agregó, eliminó o reescribió. O compara dos lado a lado.",
      },
      {
        id: "events",
        nav: "Ahora mismo",
        title: "¿Qué está pasando ahora mismo?",
        text: "El informe anual es una señal lenta: una vez al año. Estos documentos son la rápida: llegan días después de que pasa algo grave.",
      },
      {
        id: "deeper",
        nav: "Profundizar",
        title: "Adónde ir después",
        text: "Cada parte del termómetro tiene su propia página, con más detalle y las citas reales.",
      },
    ],
    deeper: [
      ["/risks", "Riesgos", "Todos los riesgos, del más caliente al más frío, con lo que escribieron las empresas."],
      ["/emerging", "Emergentes", "Peligros nuevos que casi ninguna empresa mencionaba el año pasado."],
      ["/sectors", "Sectores", "Qué industrias se preocupan por qué riesgos."],
      ["/trends", "Tendencias", "Cómo cambia cada riesgo de un informe anual al siguiente."],
      ["/countries", "Países", "Qué países nombran las empresas en sus riesgos."],
      ["/reports", "Informe mensual", "Qué cambió este mes, en una página."],
      ["/method", "Cómo funciona", "Cómo se hace cada número, y sus límites."],
    ],
  },
  topics: {
    h1: "¿Qué riesgos están más calientes?",
    takeaway: (name: string, n: number, total: number, word: string) => (
      <>
        El riesgo más caliente es {name}: {num(`${n} de ${total}`)} empresas agregaron texto nuevo
        sobre él este año. <span className="text-ink-soft">Está {word}.</span>
      </>
    ),
    intro: (total: number, home: string) => (
      <>
        Casi todos los informes anuales (el 10‑K) mencionan casi todos los riesgos, muchas veces con
        las mismas palabras cada año. Por eso nuestro termómetro mide lo <em>nuevo</em>: cuanto más
        larga y caliente es la barra, más de nuestras {total} grandes empresas de EE. UU. escribieron
        un párrafo nuevo sobre ese riesgo en su último informe. Haz clic en un riesgo para ver qué
        significa, quién lo menciona y qué escribieron. Para ver todas las empresas a la vez, usa la{" "}
        <Link href={home} className="text-ink underline underline-offset-4">
          cuadrícula de empresas
        </Link>
        .
      </>
    ),
    sample: (anyNew: number, total: number) => (
      <>
        {b("Una muestra pequeña.")} {anyNew} de {total} empresas agregaron al menos un párrafo de
        riesgo nuevo este año, y muchas agregaron solo unos pocos. Por eso una empresa más o menos
        puede subir o bajar un riesgo un paso en la escala.
      </>
    ),
  },
  grid: {
    allRisks: "Todos los riesgos",
    pick: "Elige un tema de riesgo",
    featured: "destacado",
    fewer: "Menos temas",
    more: (n: number) => `Más temas (${n})`,
    ariaAll: (name: string, k: number, t: number) => `${name}: agregó texto nuevo sobre ${k} de ${t} temas de riesgo`,
    ariaTopic: (name: string, mentions: boolean, topic: string, fresh: boolean) =>
      `${name}: ${mentions ? "menciona" : "no menciona"} ${topic}${fresh ? ", con texto nuevo este año" : ""}`,
    average: (avg: string, t: number, notRead: string[]) => (
      <>
        En promedio, cada empresa agregó texto nuevo sobre {num(`${avg} de ${t}`)} temas de riesgo
        este año.
        {notRead.length > 0 && <span className="text-ink-soft"> Aún sin leer: {notRead.join(", ")}.</span>}
      </>
    ),
    topicSentence: (lit: number, n: number, topic: string, fresh: number, word: string) => (
      <>
        {num(`${lit} de ${n}`)} empresas mencionan {topic}. {num(fresh)} agregaron texto nuevo este
        año. <span className="text-ink-soft">Está {word}.</span>
      </>
    ),
    noteAll: (t: number) =>
      `En esta vista, el color es la parte de los ${t} temas de riesgo sobre los que cada empresa agregó texto nuevo este año.`,
    noteTopic: "Punto blanco: la empresa agregó texto nuevo sobre este riesgo este año. El color depende de cuántas lo hicieron.",
  },
  bars: {
    colTopic: "Tema de riesgo",
    colCount: "Empresas que agregaron texto nuevo sobre él este año",
    mentionedBy: (m: number, total: number) => `mencionado por ${m} de ${total}`,
    sr: (n: number, total: number, name: string, word: string, m: number) =>
      `${n} de ${total} empresas agregaron texto nuevo sobre ${name} este año: ${word}. ${m} lo mencionan.`,
    empty: "Haz clic en un riesgo para ver qué significa y leer lo que escribieron las empresas.",
    badge: (word: string, n: number, total: number) => `${word}, ${n} de ${total} con texto nuevo`,
    openSupply: "Abrir la página completa de cadena de suministro",
    openTopic: "Abrir este riesgo: resumen y qué dice cada empresa",
    what: "Qué es",
    why: "Por qué importa",
    whoTitle: "Quién lo menciona",
    whoText: (m: number, total: number, n: number) =>
      `${m} de ${total} empresas. En color: las ${n} que agregaron texto nuevo sobre él este año.`,
    addedTitle: ": agregó texto nuevo este año",
    addedSr: " (agregó texto nuevo)",
    noneYet: "Todavía ninguna empresa (el etiquetado sigue en marcha).",
    ownWords: "En sus propias palabras",
    quotesNote: "Citas originales del 10‑K, en inglés.",
    showLess: "Ver menos",
    readAll: "Leer todo",
    fiscalYear: (y: number) => `10‑K, año fiscal ${y}`,
    newThisYear: "Nuevo este año",
    source: "Fuente (SEC)",
  },
  company: {
    back: "Todas las empresas",
    aiNotice: (name: string) =>
      `Los resúmenes cortos los escribe una IA a partir del propio informe de ${name} y los revisa el código. Las citas son la fuente. No es una recomendación de inversión.`,
    metaDescription: (name: string) =>
      `Lo que ${name} admite oficialmente sobre sus riesgos en su informe anual, y qué cambió desde el año pasado.`,
    loading: "Cargando…",
    subtitle: (newYear: number, oldYear: number | null) =>
      `Factores de riesgo del informe anual ${newYear}${oldYear ? `, comparado con ${oldYear}` : ""}.`,
    original: "Leer el documento original (en inglés)",
    compareLink: (other: string) => `Comparar con ${other}`,
    takeaway: (name: string, added: number, changed: number, share: number, same: number) => (
      <>
        {name} escribió <strong>{added}</strong> {added === 1 ? "párrafo de riesgo nuevo" : "párrafos de riesgo nuevos"} y
        reescribió <strong>{changed}</strong>. Eso es el {share}% de su sección de riesgos.{" "}
        {same === 1 ? "El otro párrafo dice" : `Los otros ${same} párrafos dicen`} lo mismo que el año
        pasado.
      </>
    ),
  },
  explorer: {
    tabs: { new: "Nuevos", changed: "Reescritos", removed: "Eliminados", same: "Igual que el año pasado" },
    profileTitle: (name: string) => `Otros riesgos sobre los que escribe ${name}`,
    profileText:
      "Cada recuadro es otro riesgo del informe, con el número de párrafos que le dedica. El color muestra cuántas empresas agregaron texto nuevo sobre él este año. Haz clic en uno para seguirlo abajo.",
    newAt: (share: number) => `nuevo en ${share}% de las empresas`,
    notMentioned: "No aparece en los párrafos leídos hasta ahora:",
    stripTitle: "Qué cambió, de principio a fin",
    following: "Siguiendo:",
    stopFollowing: "Dejar de seguir",
    paragraphOf: (i: number, n: number) => `párrafo ${i} de ${n}`,
    clickToRead: "Haz clic para leerlo",
    stripNote: "Una línea por párrafo, en el orden del informe",
    which: "Qué párrafos",
    newIn: (y: number) => `Nuevos en ${y}`,
    removedSince: (y: number) => `Eliminados desde ${y}`,
    noneAbout: (tab: string, topic: string) =>
      `No hay párrafos «${tab.toLowerCase()}» sobre ${topic.toLowerCase()}. Prueba otra pestaña o deja de seguir el tema.`,
    noParagraphs: "No hay párrafos aquí.",
    originalNote: "Los párrafos son el texto original del 10‑K, en inglés.",
    added: "agregado este año",
    removed: "eliminado del año pasado",
    lastYear: "Año pasado",
    thisYear: "Este año",
  },
  supply: {
    back: "Todos los riesgos",
    h1: "Cadena de suministro",
    takeaway: (mentions: number, total: number, added: ReactNode) => (
      <>
        {num(`${mentions} de ${total}`)} empresas mencionan riesgos en su cadena de suministro, pero
        solo {added} escribieron algo nuevo sobre ellos este año.
      </>
    ),
    lower: (name: string) => (name.startsWith("COVID") ? name : name.toLowerCase()),
    shiftSentence: (wordsPct: string, up: ReactNode, down: ReactNode) => (
      <>
        La frase «supply chain» (cadena de suministro) casi no cambió ({wordsPct}), pero sí cambió lo
        que preocupa dentro de ella: {up}
        {down}.
      </>
    ),
    and: " y ",
    fell: (name: string, label: string) => (
      <>
        {", "}mientras que {b(`${name} bajó ${label}`)}
      </>
    ),
    shiftTitle: "Cómo cambió la preocupación",
    shiftText: (n: number) =>
      `Cuántas veces aparecen algunas palabras (en inglés) en las secciones de riesgo de las mismas ${n} empresas, el 10‑K del año pasado contra el de este año. Un simple conteo de palabras, sin IA: cada número se puede comprobar en los documentos.`,
    whoTitle: "Quién escribió sobre esto",
    whoText: (total: number) => `Las ${total} empresas, por sector. Haz clic en una para leer su sección de riesgos.`,
    legendAdded: (n: number) => `Agregó texto nuevo este año (${n})`,
    legendMentions: (n: number) => `Lo menciona, nada nuevo (${n})`,
    legendNot: (n: number) => `No lo menciona (${n})`,
    sectorNew: (n: number, of: number) => `${n} de ${of} con texto nuevo`,
    what: ["no lo menciona", "lo menciona, nada nuevo", "agregó texto nuevo este año"],
    quotesText:
      "Párrafos reales de los 10‑K de este año, dos por tema, cada uno de una empresa distinta. Las palabras resaltadas son las que se cuentan en el gráfico de arriba.",
    rewritten: "Reescrito este año",
    nothingNew: (
      <>
        {b("Qué significa «nada nuevo».")} La empresa no agregó un párrafo nuevo sobre su cadena de
        suministro este año. Igual puede tener grandes riesgos en ella: quizás solo los describe con
        las mismas palabras que el año pasado.
      </>
    ),
    themes: {
      "Data centers": { name: "Centros de datos", plain: "los enormes edificios de computadoras que hacen funcionar la IA" },
      Tariffs: { name: "Aranceles", plain: "impuestos a los productos importados" },
      "Export controls": { name: "Controles de exportación", plain: "límites para vender chips y tecnología al exterior" },
      "“Supply chain” itself": { name: "La frase «supply chain»", plain: "las palabras «supply chain» (cadena de suministro)" },
      "COVID / pandemic": { name: "COVID / pandemia", plain: "el último gran golpe a las cadenas de suministro" },
    },
  },
  events: {
    title: "Eventos de riesgo: lo que acaba de pasar",
    intro: (events: number, filings: string, days: number) => (
      <>
        El informe anual dice lo que <em>podría</em> pasar. Otro documento, el{" "}
        <b className="font-medium text-ink">8‑K</b>, dice lo que <em>pasó</em>, en un plazo de 4 días
        hábiles. Revisamos cada 8‑K de cada empresa que cotiza en EE. UU. y guardamos los eventos de
        riesgo: {num(events)} en {num(filings)} documentos en los últimos {days} días hábiles revisados.
      </>
    ),
    all: "Todos",
    filter: "Filtrar por tipo de evento",
    more: (n: number) => `Ver ${n} más`,
    ours: "En nuestra lista",
    source: "Documento en la SEC",
    empty: "No hay eventos de este tipo en estos días.",
    details: "Detalles",
    hide: "Ocultar",
    filed: "Presentado ante la SEC",
    company: "Empresa",
    howSerious: "Qué tan grave",
    whatHappened: "Qué pasó",
    whyMatters: "Por qué importa",
    watch: "Qué buscar en el documento",
    readFull: "Leer el documento completo en sec.gov (en inglés)",
    openCompany: "Abrir la página de la empresa",
    windowNote: (from: string) => `Solo se muestran eventos desde el ${from}.`,
    showAllDays: "Ver todos los días",
    severityTitle: "Color = qué tan grave",
    severity: { 5: "Muy grave", 4: "Grave", 3: "Notable", 2: "Leve" },
    note: "Se revisa cada hora mientras la SEC recibe documentos (06:00–22:00 hora de Nueva York, de lunes a viernes), y otra vez cada mañana con la lista diaria completa de la SEC. Un “problema o cambio de bolsa” también puede ser un simple traslado a otra bolsa. Una empresa puede informar un ciberataque menor bajo otro apartado, así que “ciberataque grave” cuenta solo los serios.",
    itemNames: {
      "1.02": "Terminó un contrato importante",
      "1.03": "Quiebra",
      "1.05": "Ciberataque grave",
      "2.04": "Una deuda venció antes de tiempo",
      "2.05": "Reestructuración o cierre",
      "2.06": "Gran pérdida de valor de algo que posee",
      "3.01": "Problema o cambio de bolsa",
      "4.01": "Cambio de auditor",
      "4.02": "Cuentas pasadas no confiables",
    },
  },
  shift: {
    lastYear: "10‑K del año pasado",
    thisYear: "10‑K de este año",
    note: "Menciones en las secciones de riesgo de todas las empresas",
    flat: "sin cambio",
    sentence: (name: string, before: number, after: number, label: string) =>
      `${name}: ${before} menciones el año pasado, ${after} este año (${label}).`,
    axis: (n: number) => `${n} menciones`,
  },
  emerging: {
    h1: "Riesgos en aumento",
    takeaway: (name: string, before: number, after: number, total: number) => (
      <>
        {name}: de {num(before)} a {num(after)} de {num(total)} empresas en un año.
      </>
    ),
    intro: (total: number) =>
      `Comparamos los dos últimos informes anuales (10‑K) de ${total} grandes empresas de EE. UU. y contamos las palabras de sus secciones de riesgo. Las empresas deben poner por escrito lo que podría dañarlas, así que las palabras nuevas son una alerta temprana de preocupaciones nuevas.`,
    risingTitle: "En aumento",
    risingText: "Ordenados según cuántas empresas empezaron a usar esas palabras este año.",
    fadingTitle: "En baja",
    fadingText:
      "Menos palabras no significa menos riesgo. Puede que el riesgo se haya vuelto normal, o que se haya movido a otra parte del informe.",
    companies: "empresas",
    mentions: "menciones",
    lastYear: "año pasado",
    thisYear: "este año",
    why: "Por qué importa",
    started: (n: number) => (n === 1 ? "1 empresa empezó este año:" : `${n} empresas empezaron este año:`),
    noneStarted: "Ninguna empresa nueva: las mismas escribieron más sobre el tema.",
    ownWords: "En sus propias palabras",
    sentence: (name: string, cb: number, ca: number, mb: number, ma: number) =>
      `${name}: ${cb} ${cb === 1 ? "empresa" : "empresas"} y ${mb} ${mb === 1 ? "mención" : "menciones"} el año pasado, ${ca} empresas y ${ma} menciones este año.`,
    method: (total: number) => (
      <>
        {b("Cómo funciona.")} Conteo simple de palabras en las secciones de factores de riesgo de{" "}
        {num(total)} empresas, sin IA. Para encontrar los temas, contamos cada frase corta en ambos años y
        nos quedamos con las que saltaron. «Empezó este año» significa: no estaba en el 10‑K anterior de la
        empresa, pero sí en el último. Nuestros datos cubren dos años, así que no prueba que la empresa haya
        sido la primera de todas. Con {num(total)} empresas, una sola empresa puede mover mucho un número.
      </>
    ),
  },
  trends: {
    h1: "Tendencias de riesgo",
    intro:
      "Cómo cambian las empresas lo que dicen sobre sus riesgos de un informe anual (10‑K) al siguiente: qué riesgos ganan espacio, cuáles usan palabras más fuertes, cuáles son nuevos y cuáles desaparecen. Cada número sale de documentos reales, con enlaces a la SEC.",
    caution: (
      <>
        {b("Más palabras no es más riesgo.")} Estos gráficos miden lo que las empresas escriben, no lo que les pasa.
        Una empresa puede escribir más sobre un riesgo porque se lo pidieron sus abogados, porque cambió una norma o
        porque todas las demás lo hicieron. Úsenlos para ver hacia dónde se mueve la atención y luego lean los documentos.
      </>
    ),
    filters: "Filtros",
    from: "Desde",
    to: "Hasta",
    fiscal: (y: number) => `AF ${y}`,
    sector: "Sector",
    company: "Empresa",
    topic: "Categoría de riesgo",
    form: "Tipo de documento",
    allSectors: "Todos los sectores",
    allCompanies: "Todas las empresas",
    allTopics: "Todos los riesgos",
    formAnnual: "10-K (informe anual)",
    formNote: "Por ahora, nuestra IA solo lee las secciones de riesgo de los informes anuales (10-K).",
    reset: "Restablecer filtros",
    sample: (cos: number, filings: number) => (
      <>
        Basado en {b(`${cos} ${cos === 1 ? "empresa" : "empresas"}`)} y {b(`${filings} documentos`)}: el 10‑K anterior
        y el más reciente de cada empresa en los años elegidos.
      </>
    ),
    left: (one: number, cov: number) =>
      `Quedan fuera: ${one} con un solo informe en estos años y ${cov} cuyos informes nuestra IA aún no terminó de leer (menos del 70% de los párrafos etiquetados). La muestra crece a medida que avanza la lectura.`,
    leftList: "Quiénes quedan fuera y por qué",
    reasonOne: "un solo informe en el rango",
    reasonCov: (a: number, c: number) => `etiquetado ${a}% / ${c}%`,
    emptyTitle: "No hay datos suficientes para estos filtros",
    empty: "Ninguna empresa tiene dos informes completamente leídos con estos filtros. Prueben un rango de años más amplio u otro sector.",
    highlightsTitle: "Tendencias de riesgo emergentes",
    highlightsText:
      "Categorías de riesgo con señales en aumento en las mismas empresas. Cada señal se mide por separado, así se ve POR QUÉ se marca un riesgo.",
    noHighlights: "Ninguna categoría de riesgo muestra una señal en aumento en esta muestra.",
    signal: {
      frequency: "Más espacio",
      severity: "Palabras más fuertes",
      "new-topic": "Tema nuevo",
      spreading: "Se extiende",
    } as Record<string, string>,
    signalHelp: {
      frequency: "Su parte de los párrafos de riesgo creció al menos 0,5 puntos y un 15%.",
      severity: "Más párrafos usan palabras fuertes (“material adverse”, “severe”, “catastrophic”…): +5 puntos.",
      "new-topic": "Ninguna empresa de la muestra lo mencionaba en el informe anterior.",
      spreading: "Al menos 2 empresas empezaron a mencionarlo, y ahora lo mencionan más que antes.",
    } as Record<string, string>,
    status: {
      emerging: "Emergente",
      rising: "En alza",
      declining: "En baja",
      persistent: "Persistente",
      stable: "Estable",
    } as Record<string, string>,
    shareLabel: "Parte de los párrafos de riesgo",
    strongLabel: "Párrafos con palabras fuertes",
    cosLabel: "Empresas que lo mencionan",
    supported: (cos: number, filings: number) => `${cos} empresas, ${filings} documentos`,
    explorerTitle: "Cada categoría de riesgo, informe anterior vs más reciente",
    explorerText:
      "Parte de los párrafos de riesgo de las empresas que habla de cada riesgo. Punto hueco = informe anterior, punto lleno = más reciente. Línea naranja = la parte subió, línea azul = bajó. Elige una fila para ver su historia.",
    previous: "Informe anterior",
    latest: "Informe más reciente",
    pp: (x: number) => `${x > 0.05 ? "+" : x < -0.05 ? "−" : "±"}${Math.abs(x).toFixed(1).replace(".", ",")} pts`,
    sortBy: "Ordenar por",
    sortChange: "Mayor cambio",
    sortShare: "Mayor parte",
    sortName: "A–Z",
    detailTitle: (name: string) => `${name}: la historia`,
    detailAll: "Todos los riesgos: la historia",
    pickTopic: "Elijan una categoría de riesgo arriba (o en los filtros) para ver su historia, sectores y empresas.",
    byYearTitle: "Por año fiscal",
    byYearText:
      "Todos los 10‑K utilizables de cada año fiscal. Cada año tiene empresas distintas (n = documentos), así que las barras son fotos, no una sola línea. Los años sin datos quedan vacíos: no se inventa nada.",
    noData: "sin datos",
    n: (n: number) => `n = ${n}`,
    mentioningTitle: "Empresas que lo mencionan",
    shareTitle: "Parte de los párrafos de riesgo",
    newVsTitle: "Párrafos nuevos vs recurrentes",
    newVsText:
      "Nuevo = no estaba en el 10‑K anterior de la empresa. Gris = el primer informe que tenemos de esa empresa, así que no se puede saber.",
    newWord: "Nuevo",
    recurringWord: "Recurrente",
    unknownWord: "Primer informe en nuestros datos",
    sectorTitle: "Por sector",
    sectorText: "Empresas que lo mencionan, informe anterior → más reciente, de las empresas comparables de cada sector.",
    companiesTitle: "Qué empresas",
    newCos: "Empezaron a mencionarlo",
    droppedCos: "Dejaron de mencionarlo",
    persistentCos: "Lo mencionan en ambos informes",
    none: "Ninguna",
    removed: (n: number) =>
      `Se eliminaron ${n} párrafos etiquetados sobre este tema de los informes anteriores (un mínimo: muchos párrafos eliminados nunca se etiquetaron).`,
    companyTitle: (name: string) => `${name}: todos los informes que tenemos`,
    companyText:
      "Párrafos sobre cada riesgo en cada 10‑K (+ los nuevos frente al informe anterior). Columnas tenues: nuestra IA aún no terminó de leer ese informe.",
    filed: (d: string) => `presentado ${d}`,
    labelledPct: (p: number) => `${p}% leído`,
    openSec: "Documento SEC",
    openCompany: "Abrir la página de la empresa",
    sourcesTitle: "Fuentes",
    sourcesText: (n: number) => `Los ${n} documentos detrás de estos números, con sus fechas reales de presentación ante la SEC.`,
    colCompany: "Empresa",
    colYear: "Año fiscal",
    colFiled: "Presentado",
    colRead: "Leído por IA",
    colLink: "Documento",
    method: (min: number) => (
      <>
        {b("Cómo se mide.")} Los números de antes/después usan las mismas empresas en ambos lados: los dos 10‑K más
        recientes de cada empresa dentro de los filtros. Las partes se normalizan por los párrafos que nuestra IA
        etiquetó, porque los informes tienen largos distintos. Un informe cuenta solo si al menos el {min}% de sus
        párrafos está etiquetado. Las etiquetas de tema vienen de un modelo de IA (ver Metodología); las palabras
        fuertes son una lista fija de palabras, sin IA.
      </>
    ),
    loading: "Cargando la historia…",
  },
  sectorsPage: {
    h1: "Riesgos por sector",
    other: "Otros sectores",
    takeaway: (sector: string, risk: string, n: number, size: number, overall: number) => (
      <>
        {sector} se destaca en {risk}: {num(`${n} de ${size}`)} empresas agregaron texto nuevo sobre el
        tema, frente al {num(`${overall}%`)} de todas las empresas.
      </>
    ),
    intro: (total: number) =>
      `Cada industria se preocupa por cosas distintas. Cada cuadro muestra cuántas empresas de un sector agregaron un párrafo nuevo sobre un riesgo en su último informe anual (10‑K). ${total} empresas, agrupadas por sector.`,
    standoutTitle: "Lo que se destaca",
    standoutText: "Las mayores diferencias entre un sector y todas las empresas.",
    standout: (n: number, size: number, overall: number) =>
      `${n} de ${size} empresas agregaron texto nuevo, frente al ${overall}% de todas las empresas.`,
    mapTitle: "El mapa completo",
    mapText: "Las filas son riesgos, los más calientes primero. Cada cuadro: empresas que agregaron texto nuevo / empresas del sector.",
    risk: "Riesgo",
    all: "Todas",
    companies: (n: number) => (n === 1 ? "1 empresa" : `${n} empresas`),
    cell: (sector: string, risk: string, n: number, size: number) =>
      `${sector}, ${risk}: ${n} de ${size} empresas agregaron texto nuevo.`,
    scroll: "Desliza hacia el costado para ver todos los sectores.",
    treeTitle: "Todas las empresas, por sector",
    treeText: (k: number) =>
      `Cada recuadro es una empresa, así que una caja más grande es un sector con más empresas. El color muestra sobre cuántos de los ${k} riesgos agregó texto nuevo la empresa este año. Elige un riesgo para ver quién escribió sobre él. Haz clic en un recuadro para abrir la empresa.`,
    lensLabel: "Colorear por",
    lensAll: "Todos los riesgos",
    boxAll: (avg: number, n: number) => `${n}, prom. ${avg} riesgos`,
    boxRisk: (added: number, n: number) => `${added} de ${n} agregaron`,
    tileAll: (name: string, n: number, k: number) => `${name}: agregó texto nuevo sobre ${n} de ${k} riesgos este año.`,
    tileRisk: (name: string, risk: string, s: "added" | "mentions" | "none") =>
      s === "added" ? `${name} agregó texto nuevo sobre ${risk} este año.`
      : s === "mentions" ? `${name} menciona ${risk}, pero no agregó nada nuevo este año.`
      : `${name} no menciona ${risk} en los párrafos leídos hasta ahora.`,
    stateShort: { added: "nuevo", mentions: "igual", none: "—" },
    stateLong: { added: "Agregó texto nuevo este año", mentions: "Lo menciona, nada nuevo", none: "No lo menciona" },
    method: (min: number, lo: number, hi: number) => (
      <>
        {b("Léelo con cuidado.")} Cada sector tiene solo de {lo} a {hi} empresas aquí, así que una sola
        empresa puede mover mucho un cuadro. Los sectores con menos de {min} empresas se agrupan como «Otros sectores».
        Las etiquetas vienen de un modelo de IA (ver Metodología), y el conteo solo incluye los párrafos
        que ya leyó.
      </>
    ),
  },
  compare: {
    h1: "Comparar dos empresas",
    intro:
      "Elige dos empresas para ver sus riesgos lado a lado: sobre qué peligros escribieron texto nuevo las dos este año, y sobre cuáles solo una. Cada empresa escribe su propio informe anual (10‑K), así que las diferencias muestran qué le preocupa a cada una ahora.",
    pickA: "Primera empresa",
    pickB: "Segunda empresa",
    go: "Comparar",
    same: "Elige dos empresas distintas.",
    suggestedTitle: "Prueba con estas",
    suggestedText: "Empresas del mismo sector, donde las diferencias dicen más.",
    meta: (a: string, b: string) => `${a} vs ${b}: riesgos comparados`,
    metaDescription: (a: string, b: string) =>
      `Qué riesgos agregaron ${a} y ${b} a sus últimos informes anuales, lado a lado, con las palabras de cada empresa.`,
    back: "Comparar otras empresas",
    takeaway: (a: string, b: string, na: number, nb: number, both: number, k: number) => (
      <>
        {a} escribió texto nuevo sobre {num(`${na} de ${k}`)} riesgos este año, {b} sobre {num(na === nb ? "la misma cantidad" : `${nb}`)}.
        {both > 0 ? <> Comparten {num(both)}.</> : <> No comparten ninguno.</>}
      </>
    ),
    stat: (year: number, n: number, changed: number) =>
      `Informe ${year}, ${n} párrafos nuevos y ${changed} reescritos`,
    onlyTitle: (name: string) => `Solo ${name} escribió texto nuevo`,
    onlyText: (name: string, other: string) =>
      `Riesgos sobre los que ${name} escribió algo nuevo este año y ${other} no. Un párrafo nuevo de cada uno, con las palabras de la empresa (en inglés).`,
    otherSays: (other: string, s: "mentions" | "none") =>
      s === "mentions" ? `${other} lo menciona, pero nada nuevo.` : `${other} no lo menciona en los párrafos leídos hasta ahora.`,
    noneOnly: (name: string) => `${name} no agregó nada que la otra empresa no agregara también.`,
    noneAtAll: (name: string) => `${name} no agregó párrafos de riesgo nuevos este año.`,
    bothTitle: "Las dos escribieron texto nuevo",
    bothText: "Riesgos nuevos para las dos empresas este año: señal de que la preocupación va más allá de una empresa.",
    tableTitle: "Todos los riesgos, lado a lado",
    tableText: "Primero los más calientes para este par. El número es cuántos párrafos de riesgo de la empresa tratan cada riesgo.",
    risk: "Riesgo",
    cell: (s: "added" | "mentions" | "none", n: number, added: number) =>
      s === "added" ? `${n}, ${added} nuevos` : s === "mentions" ? `${n}, nada nuevo` : "—",
    stateLong: { added: "Texto nuevo este año", mentions: "Lo menciona, nada nuevo", none: "No lo menciona" },
    openCompany: (name: string) => `Abrir el informe completo de ${name}`,
    readFull: "Leerlo en el informe",
    note: (
      <>
        {b("Léelo con cuidado.")} Las etiquetas vienen de un modelo de IA (ver Metodología). En algunas empresas
        solo leyó por ahora los párrafos nuevos y reescritos, así que “no lo menciona” puede significar “aún no
        leído”. Menos párrafos nuevos no significa una empresa más segura: esto es lo que cada empresa eligió
        escribir, no una puntuación de riesgo ni un consejo de inversión.
      </>
    ),
    notFound: "No seguimos a una de estas empresas.",
  },
  summary: {
    title: "La lectura de hoy",
    hottest: "Riesgo más caliente",
    hottestText: (n: number, total: number) => `${n} de ${total} empresas agregaron texto nuevo sobre el tema este año.`,
    rising: "El que más sube",
    risingText: (before: number, after: number) => `De ${before} a ${after} empresas en un año.`,
    sector: "Sector que se destaca",
    sectorText: (risk: string, n: number, size: number) => `${risk}: ${n} de ${size} empresas agregaron texto nuevo.`,
    events: "Eventos de riesgo, últimos 7 días",
    eventsText: (ours: number) =>
      ours === 0
        ? "De todas las empresas públicas de EE. UU. Ninguno de nuestra lista."
        : `De todas las empresas públicas de EE. UU. ${ours} de nuestra lista.`,
    eventsUnit: "eventos",
    compareTitle: "Comparar dos empresas",
    compareText: "Mismo sector, preocupaciones distintas: mira sobre qué riesgos escribió solo una de ellas este año.",
    compareOwn: "Elige las tuyas",
  },
  notFound: {
    title: "Página no encontrada",
    h1: "Aquí no hay nada que medir.",
    lead: "Esta página no existe o cambió de lugar. El termómetro marca cero.",
    home: "Ir a la página principal",
    companies: "Ver todas las empresas",
  },
  about: {
    h1: "Invertir no es tan complicado. Los riesgos sí.",
    lead: (name: string) =>
      `${name} muestra, en palabras simples, qué peligros dicen enfrentar las grandes empresas de EE. UU. y qué cambió este año.`,
    whyTitle: "Por qué existe",
    filings: {
      cover: "La portada de un informe anual real: el 10‑K de Apple del año a septiembre de 2026, tal como se presentó ante la SEC.",
      item1a: "Dentro, la sección que leemos: Item 1A, Factores de riesgo.",
      paragraph: "Un solo párrafo de riesgo de esa sección, sobre cadenas de suministro y comercio. La sección de Apple tiene decenas como este.",
      source: "Abrir el informe original",
    },
    why: [
      <>
        Por ley, cada empresa que cotiza en EE. UU. debe contar en su informe anual, el {b("10‑K")}, qué
        podría perjudicar su negocio. Esa lista tiene su propia sección: {b("Item 1A, “Risk Factors”")}{" "}
        (factores de riesgo).
      </>,
      <>
        Estas secciones son largas, las escriben abogados y muchas veces dicen casi lo mismo que el año
        pasado. Casi nadie las lee todas. Por eso nosotros las leemos, las comparamos con el año pasado y
        señalamos lo <em>nuevo</em>.
      </>,
    ],
    diffTitle: "Qué lo hace distinto",
    diff: [
      ["Lo que cambió, no el informe entero", "El sitio de la SEC te da el documento completo. Aquí ves solo lo nuevo, lo reescrito y lo que desapareció desde el año pasado."],
      ["En palabras simples, en inglés y en español", "Cada riesgo se explica para quien no lee informes financieros, con el texto original a un clic para los expertos."],
      ["Gratis, y se actualiza cada día", "La mayoría de las herramientas profesionales que siguen esto son de pago y pensadas para analistas. Esta es gratis y revisa cada día si la SEC tiene nuevos informes 10‑K."],
    ],
    doTitle: "Qué puedes hacer aquí",
    do: [
      {
        title: "Ver qué riesgos están calientes",
        text: "El termómetro ordena los riesgos según cuántas empresas escribieron algo nuevo sobre ellos este año.",
        cta: "Abrir el termómetro",
      },
      {
        title: "Leer una empresa",
        text: "Elige una empresa y mira qué agregó, eliminó o reescribió en su sección de riesgos, junto al texto del año pasado.",
        cta: "Elegir una empresa",
      },
      {
        title: "Seguir los eventos de riesgo",
        text: "La lista de 8‑K muestra hechos que las empresas deben informar en 4 días hábiles, como una quiebra o un ciberataque grave.",
        cta: "Ver los eventos",
      },
    ],
    notTitle: "Qué no es",
    notLead: "Por favor, lee esto antes de usar cualquier cosa de este sitio.",
    not: [
      [
        "No es una recomendación de inversión.",
        "Nada aquí te dice que compres o vendas algo. Un riesgo en un 10‑K no es un pronóstico, y un riesgo «caliente» no es una razón para vender una acción.",
      ],
      [
        "No son noticias.",
        "No seguimos la prensa. Solo usamos lo que las empresas presentan ante la SEC: informes anuales una vez al año y 8‑K revisados cada hora mientras la SEC está abierta.",
      ],
      [
        "No es toda la historia de una empresa.",
        "Contamos lo que las empresas dicen oficialmente. Una empresa puede enfrentar un peligro del que no escribe, y escribir sobre un peligro que nunca ocurre.",
      ],
    ],
    howTitle: "Cómo funciona, en tres líneas",
    how: [
      ["Descargar", "Los documentos de cada empresa llegan directo de la SEC, el regulador del mercado de EE. UU."],
      ["Comparar", "Cada párrafo de riesgo se compara con el informe del año pasado: nuevo, reescrito o igual."],
      ["Etiquetar", "Un modelo de IA marca cada párrafo nuevo o reescrito con los riesgos de los que habla. El conteo lo hace código normal."],
    ],
    methodNote:
      "Todos los detalles están en la página de Metodología: qué hace la IA, cuántas veces coincide consigo misma y en qué se puede equivocar.",
    methodLink: "Leer la metodología",
    whoTitle: "Quién lo hizo",
    // TODO(owner): reemplazar con tu biografía corta.
    whoPlaceholder:
      "Espacio reservado: aquí irá una biografía corta de quien creó este sitio (y por qué lo hizo), con un enlace de contacto.",
    contact: "Contacto",
  },
  method: {
    title: "Metodología",
    h1: "Cómo se hace el termómetro.",
    lead: "Cada paso, desde un documento legal hasta una barra de color: qué hace el código, qué hace la IA, cuántas veces la IA coincide consigo misma y qué puede salir mal.",
    minuteTitle: "En un minuto",
    minute: [
      <>
        Cada empresa que cotiza en EE. UU. cuenta sus riesgos en su informe anual, el {b("10‑K")}. Casi
        todo ese texto se copia del año anterior. Por eso comparamos cada informe con el anterior y nos
        quedamos con lo {b("nuevo o reescrito")}.
      </>,
      <>
        Un {b("modelo de IA")} lee esos párrafos y marca cada uno con 1 a 3 riesgos de una lista fija de
        17. Después, {b("código común")} cuenta cuántas empresas escribieron algo nuevo sobre cada riesgo.
        Más empresas, color más caliente.
      </>,
      <>
        La IA solo etiqueta. Nunca escribe los números, nunca elige las empresas y nunca decide qué está
        “caliente”.
      </>,
    ],
    stepsTitle: "Paso a paso",
    tags: { code: "Código", ai: "IA", ext: "Servicio externo" },
    expert: "Para expertos",
    steps: [
      {
        tag: "ext",
        title: "Descargar el 10‑K",
        text: "Los dos últimos informes anuales de cada empresa llegan directo de EDGAR, el sistema público de la SEC.",
        expert: "edgartools (Python). Nos identificamos ante la SEC con nombre y correo, y enviamos una solicitud a la vez, muy por debajo del límite de 10 por segundo.",
      },
      {
        tag: "code",
        title: "Recortar la sección de riesgos",
        text: "Nos quedamos solo con “Item 1A, Risk Factors” y la dividimos en párrafos. Los títulos van aparte, así nunca cuentan como riesgos.",
        expert: "Un control de salud frena los archivos raros antes de llegar a la base de datos: el Item 1A debe tener un largo y una cantidad de párrafos normales. Los que fallan van a una lista de “revisar”.",
      },
      {
        tag: "code",
        title: "Comparar con el año pasado: los casos fáciles",
        text: "Si un párrafo solo cambió un año, un número o unas pocas palabras, es “igual” o un “retoque”. Conserva las etiquetas del año pasado.",
        expert: "Capa 1: una huella (hash) del texto sin años ni números. Capa 2: similitud de palabras de 0,95 o más.",
      },
      {
        tag: "ai",
        title: "Comparar con el año pasado: por significado",
        text: "Para el resto, un modelo de IA pequeño convierte cada párrafo en números que describen su significado y busca su pareja más parecida del año pasado.",
        expert: "Embeddings con all‑MiniLM‑L6‑v2 (corre en una laptop, gratis). Similitud coseno de 0,90 o más, con todas las partes cubiertas = retoque. Desde 0,70 = reescrito. Menos de 0,70, o sin pareja = nuevo. Párrafos del año pasado sin pareja = eliminados.",
      },
      {
        tag: "ai",
        title: "Etiquetar los párrafos nuevos y reescritos",
        text: "Un modelo de lenguaje lee cada párrafo y elige los 1 a 3 riesgos de los que habla, solo de nuestra lista fija. Un párrafo por solicitud.",
        expert: "Gemini 3.5 Flash Lite (plan gratuito), temperatura 0, respuesta en JSON. Todas las llamadas pasan por un solo módulo (llm_client), así se puede cambiar de proveedor sin tocar el resto.",
      },
      {
        tag: "code",
        title: "Revisar cada respuesta",
        text: "El código revisa la respuesta de la IA antes de guardarla. Una respuesta incorrecta nunca se guarda.",
        expert: "JSON válido, una lista de 1 a 3 elementos, solo temas permitidos. Si no, un segundo intento; si vuelve a fallar, el párrafo queda sin etiqueta y se reintenta después.",
      },
      {
        tag: "code",
        title: "Contar y colorear",
        text: "Para cada riesgo contamos cuántas empresas agregaron un párrafo nuevo sobre él en su último informe. Ese número define el color.",
        expert: "Se guarda en Postgres (Supabase); el sitio lo lee y guarda cada respuesta por unas horas.",
      },
    ],
    numbersTitle: "Los informes de este año, en números",
    numbersLead: (companies: number, paragraphs: string) => (
      <>
        Los últimos 10‑K de nuestras {b(companies)} empresas tienen {b(paragraphs)} párrafos de riesgo.
        Así los clasificó la comparación:
      </>
    ),
    status: {
      unchanged: ["Igual", "solo cambió un año o un número"],
      minor: ["Retoque", "mismo significado, cambiaron unas palabras"],
      changed: ["Reescrito", "mismo tema, cambios reales"],
      new: ["Nuevo", "sin pareja en el informe del año pasado"],
    },
    toAi: (pct: string) => (
      <>
        Solo los párrafos reescritos y nuevos ({b(pct)}) necesitan una etiqueta nueva de la IA. El resto
        usa la del año pasado, así el mismo texto siempre recibe la misma etiqueta.
      </>
    ),
    labelled: (done: string, total: string) => `Párrafos con etiqueta de tema hasta ahora: ${done} de ${total}.`,
    topicsTitle: "Los 17 riesgos",
    topicsText:
      "La IA solo puede elegir de esta lista. Cada riesgo tiene una regla escrita corta, para que el modelo sepa dónde va cada cosa (por ejemplo, las monedas van en “Dinero y mercados”, no en “La economía”).",
    otherNote:
      "También hay una caja interna “otro” para los párrafos que no encajan en nada. Nunca se muestra en el sitio.",
    accuracyTitle: "¿Cuántas veces acierta la IA?",
    accuracyLead:
      "Respuesta honesta: medimos qué tan estable es la IA y la comparamos con un segundo modelo de IA. Todavía no la comparamos con una persona. Esto es lo que sabemos.",
    cards: [
      {
        value: "100%",
        label: "mismo riesgo principal",
        text: "Le preguntamos otra vez a la IA por 50 párrafos que ya había etiquetado. El primer riesgo (el principal) fue el mismo todas las veces.",
      },
      {
        value: "80%",
        label: "exactamente los mismos riesgos",
        text: "En la misma prueba, la lista completa de riesgos fue idéntica 4 de cada 5 veces. Las diferencias fueron riesgos extra, secundarios.",
      },
      {
        value: "58%",
        label: "con 10 párrafos juntos",
        text: "Enviar 10 párrafos en una sola solicitud ahorraría cuota gratuita, pero las etiquetas cambiaban mucho más. Por eso seguimos con un párrafo por solicitud.",
      },
    ],
    cardsNote: "Prueba: 50 párrafos de 16 empresas, elegidos al azar, mismo modelo y mismas instrucciones. 17 de noviembre de 2026.",
    secondTitle: "Una segunda opinión de otra IA",
    secondLead:
      "Un modelo distinto y más grande (Claude Opus 5.5) leyó 50 párrafos, uno o dos de cada una de las 30 empresas, y eligió los riesgos por su cuenta, sin ver las respuestas de nuestra IA. Después comparamos.",
    secondCards: [
      {
        value: "84%",
        label: "mismo riesgo principal",
        text: "Los dos modelos eligieron el mismo riesgo principal en 42 de 50 párrafos.",
      },
      {
        value: "94%",
        label: "riesgo principal no omitido",
        text: "El riesgo principal del segundo modelo estaba en la lista de nuestra IA 47 de 50 veces.",
      },
      {
        value: "52%",
        label: "exactamente los mismos riesgos",
        text: "A menudo nuestra IA agrega un riesgo más. En 19 de las 24 diferencias, mantuvo todos los riesgos del otro modelo y sumó uno extra.",
      },
    ],
    secondNote:
      "Qué significa: nuestra IA casi nunca falla el riesgo principal, pero etiqueta con generosidad. Un riesgo que aparece como secundario puede estar un poco sobrecontado. 18 de noviembre de 2026.",
    notYetTitle: "Todavía no medido",
    notYet:
      "La precisión comparada con una persona. Que dos modelos de IA coincidan no prueba que tengan razón. Próximo paso: una persona etiqueta los mismos 50 párrafos sin mirar ninguna de las dos respuestas. El resultado, bueno o malo, se publicará aquí.",
    limitsTitle: "Qué puede salir mal",
    limits: [
      ["La IA puede equivocarse.", "Sobre todo en riesgos secundarios: puede agregar u omitir una segunda o tercera etiqueta. El riesgo principal es mucho más estable."],
      ["Un retoque puede importar.", "“Podría afectarnos” que pasa a “nos ha afectado” sigue siendo el mismo riesgo, así que conserva la etiqueta. La página de la empresa igual muestra los dos textos, para que veas el cambio."],
      ["Los montos quedan ocultos.", "Una pérdida de 5 millones de dólares que pasa a 500 millones hoy cuenta como el “mismo” párrafo. El riesgo es el mismo, pero el tamaño no."],
      ["“Este año” no es la misma fecha para todos.", "Comparamos los dos últimos 10‑K de cada empresa. Sus años de negocio terminan en meses distintos."],
      ["Una muestra pequeña.", "Solo grandes empresas de EE. UU., no todo el mercado. Una empresa más o menos puede mover un riesgo un paso en la escala."],
      ["Escribir sobre un riesgo no es sufrirlo.", "Las empresas escriben sobre peligros que nunca ocurren, y pueden enfrentar peligros sobre los que no escriben."],
      ["Algunos archivos son raros.", "Algunas empresas ponen sus riesgos en otro documento o usan un formato extraño. El control de salud los detecta y quedan fuera hasta que se corrigen."],
    ],
    eventsTitle: "El feed de 8‑K: sin IA",
    eventsText:
      "El feed en vivo usa otro formulario, el 8‑K, que las empresas deben presentar dentro de 4 días hábiles después de un hecho importante. Cada 8‑K lista “items” numerados (1.05 = ciberataque importante, 1.03 = quiebra), así que basta con código común para saber qué pasó. Se revisa cada hora mientras la SEC recibe documentos, y otra vez cada mañana con la lista diaria completa de la SEC.",
    toolsTitle: "Herramientas",
    tools: [
      ["Python + uv", "el proceso de datos"],
      ["edgartools", "descargas de la SEC"],
      ["sentence-transformers", "comparar significados"],
      ["Gemini Flash Lite", "etiquetas de riesgo"],
      ["Supabase (Postgres)", "base de datos"],
      ["Next.js + Vercel", "este sitio"],
      ["GitHub Actions", "tarea diaria de 8‑K"],
    ],
    toolsNote: "Todas las herramientas usan un plan gratuito. Costo total: 0 €.",
    checkTitle: "Revisa nuestro trabajo",
    checkText:
      "Cada cita del sitio enlaza al documento original en la SEC. Si crees que un párrafo tiene la etiqueta equivocada, avísanos.",
    checkLink: "Cómo reportar un error",
  },
  alerts: {
    h1: "Alertas de riesgo",
    intro:
      "Lo que acaba de cambiar en los documentos: riesgos nuevos que una empresa no mencionaba el año pasado, grandes reescrituras, nuevos informes anuales, eventos 8‑K graves y riesgos que se extienden en un sector o en el mercado. Se generan solas a partir de documentos reales de la SEC después de cada actualización nocturna.",
    privacy: "Tu lista de seguimiento, tus preferencias y lo que marcaste como leído se guardan solo en este navegador. Sin cuenta, sin correo, nada se nos envía.",
    caution: (
      <>
        {b("Prioridad no es riesgo.")} Dice cuánto cambió y cuánto toca tu lista de seguimiento, no qué tan
        peligrosa es una empresa. Cada punto se explica en la alerta.
      </>
    ),
    bell: (n: number) => (n ? `Alertas: ${n} sin leer` : "Alertas"),
    settingsLink: "Seguimiento y preferencias",
    lastRun: (when: string) => `Última revisión: ${when}`,
    views: { inbox: "Bandeja", following: "Siguiendo", archived: "Archivadas" } as Record<string, string>,
    unreadOnly: "Solo sin leer",
    filters: "Filtrar alertas",
    company: "Empresa",
    sector: "Sector",
    topic: "Categoría de riesgo",
    kind: "Tipo",
    from: "Desde",
    to: "Hasta",
    all: "Todas",
    reset: "Quitar filtros",
    count: (n: number) => (n === 1 ? "1 alerta" : `${n} alertas`),
    markAllRead: "Marcar todo como leído",
    markRead: "Marcar como leída",
    markUnread: "Marcar como no leída",
    archive: "Archivar",
    unarchive: "Volver a la bandeja",
    open: "Por qué esta alerta",
    source: "Documento original en la SEC",
    unread: "Sin leer",
    followed: "En tu lista de seguimiento",
    daily: (day: string) => `Presentado el ${day}`,
    weekly: (day: string) => `Semana del ${day}`,
    empty: {
      inbox: "Ninguna alerta coincide. Prueba quitar los filtros o bajar la prioridad mínima en tus preferencias.",
      following: "Todavía nada sobre lo que sigues. Agrega empresas, riesgos o sectores a tu lista.",
      archived: "No hay alertas archivadas.",
      none: "Todavía no se generó ninguna alerta.",
    } as Record<string, string>,
    kinds: {
      "new-topic": "Riesgo nuevo",
      "topic-rewrite": "Gran reescritura",
      "sector-spread": "Se extiende en un sector",
      "tenk-filed": "Nuevo informe anual",
      "eightk-event": "Evento 8‑K",
      "market-trend": "Tendencia del mercado",
    } as Record<string, string>,
    kindHelp: {
      "new-topic": "Una categoría de riesgo que la empresa no cubría en su informe anual anterior.",
      "topic-rewrite": "La mayor parte de lo que una empresa escribe sobre un riesgo es nuevo o reescrito.",
      "sector-spread": "Dos o más empresas del mismo sector empezaron a cubrir el mismo riesgo.",
      "tenk-filed": "Un nuevo informe anual (10‑K), con cuánto cambió su sección de riesgos.",
      "eightk-event": "Un aviso de un hecho importante (8‑K): cualquier evento de riesgo de nuestras empresas, y los raros y graves (ciberataque, cuentas no confiables, quiebra) de cualquier empresa de EE. UU.",
      "market-trend": "Muchas empresas empezaron a cubrir el mismo riesgo, o un tipo de evento 8‑K se presenta mucho más que lo normal.",
    } as Record<string, string>,
    levels: { top: "Alta", notable: "Media", fyi: "Informativa" } as Record<string, string>,
    priority: (n: number) => `${n} puntos`,
    parts: {
      novelty: "Novedad",
      magnitude: "Tamaño del cambio",
      breadth: "Empresas afectadas",
      relevance: "Tu lista de seguimiento",
      recency: "Qué tan reciente",
    } as Record<string, string>,
    partRules: {
      novelty: "Fija por tipo: riesgo nuevo 30, 8‑K grave 30, tendencia del mercado 25, sector 20, otro 8‑K 12–20, reescritura 15, nuevo 10‑K 10.",
      magnitude: "Según los conteos: parte de los párrafos nuevos o reescritos, cantidad de párrafos o cantidad de items del 8‑K.",
      breadth: "Más empresas en el mismo cambio = más puntos (solo alertas de sector y de mercado).",
      relevance: "Empresa que sigues +25, riesgo que sigues +15, sector que sigues +10 (máximo 30).",
      recency: "Presentado en los últimos 7 días +15, 30 días +8, 90 días +3.",
    } as Record<string, string>,
    levelRule: "Alta = 60 puntos o más, Media = 35 o más, Informativa = el resto.",
    title: (a: Alert, n: AlertNames) => {
      const f = a.facts as Record<string, never>;
      switch (a.kind) {
        case "new-topic": return `${n.company(a)} agregó un riesgo nuevo: ${n.topic(a.topic)}`;
        case "topic-rewrite": return `${n.company(a)} reescribió sus riesgos sobre ${n.topicLower(a.topic)}`;
        case "sector-spread": return `${n.topic(a.topic)} se extiende en ${n.sector(a.sector)}`;
        case "tenk-filed": return `${n.company(a)} presentó su informe anual ${f.year}`;
        case "eightk-event": return `${n.company(a)}: ${n.items(f.items).join(", ")}`;
        default:
          return f.source === "8-K"
            ? `Más 8‑K de “${n.items([f.item]).join("")}” que lo normal`
            : `${n.topic(a.topic)}: ${(f.companies as string[]).length} empresas empezaron a cubrirlo`;
      }
    },
    why: (a: Alert, n: AlertNames): ReactNode[] => {
      const f = a.facts as Record<string, never>;
      const pct = (x: number) => `${Math.round(x * 100)}%`;
      const ai = "Las etiquetas de tema vienen de un modelo de IA (Gemini); cada conteo es código común. Los dos informes tienen etiquetas en el 70% o más de sus párrafos, así que no es un hueco en el etiquetado.";
      switch (a.kind) {
        case "new-topic":
          return [
            <>Su informe anual {f.old_year} no tenía {b("ningún párrafo")} sobre {n.topicLower(a.topic)}. El informe {f.year} tiene {num(f.paragraphs)} ({num(f.new)} de ellos con texto totalmente nuevo).</>,
            ai,
          ];
        case "topic-rewrite":
          return [
            <>{num((f.new as number) + (f.changed as number))} de sus {num(f.paragraphs)} párrafos sobre {n.topicLower(a.topic)} son nuevos o reescritos desde {f.old_year} ({b(pct(f.share_moved))}). El año pasado tenía {num(f.old_paragraphs)}.</>,
            "Solo las 2 mayores reescrituras de cada informe se vuelven alertas, para que una reescritura larga no llene tu bandeja.",
            ai,
          ];
        case "sector-spread":
          return [
            <>{num((f.companies as string[]).length)} de las {num(f.sample)} empresas de {n.sector(a.sector)} que podemos comparar no cubrían {n.topicLower(a.topic)} el año pasado y ahora sí: {b((f.companies as string[]).join(", "))}.</>,
            "La muestra son las empresas cuyos dos últimos informes tienen suficientes etiquetas; crece a medida que avanza el etiquetado.",
            ai,
          ];
        case "tenk-filed":
          return [
            <>{num(f.new)} párrafos de riesgo nuevos y {num(f.changed)} reescritos de {num(f.body)} ({b(pct(f.share_moved))}), y {num(f.removed)} eliminados, frente al informe {f.old_year}.</>,
            (f.top_topics as string[]).length
              ? <>La mayor parte del texto nuevo o reescrito trata sobre: {(f.top_topics as string[]).map((t) => n.topicLower(t)).join(", ")}.</>
              : "El detalle por tema aparece cuando los dos informes tengan suficientes etiquetas.",
            "Nuevo / reescrito / eliminado sale de comparar los dos informes párrafo por párrafo (huellas del texto y vectores de significado), no de una opinión de IA.",
          ];
        case "eightk-event":
          return [
            <>La empresa presentó un {b("8‑K")} (aviso de un hecho importante, dentro de 4 días hábiles) con: {n.items(f.items).join(", ")}.</>,
            (f.severe as string[]).length
              ? "Este tipo es raro y grave, así que se muestra para cualquier empresa que cotiza en EE. UU., no solo las de este sitio."
              : "Es una de las empresas de este sitio, así que se muestra cada evento de riesgo que informa.",
            "El tipo sale del número de item del propio documento. Sin IA.",
          ];
        default:
          return f.source === "8-K"
            ? [<>{num(f.recent)} documentos de este tipo en los últimos 30 días, frente a unos {num(f.usual)} en 30 días normales (los 90 días anteriores).</>, "Contado con código común sobre todas las empresas que cotizan en EE. UU."]
            : [
                <>{num((f.companies as string[]).length)} de las {num(f.sample)} empresas que podemos comparar ({b(pct((f.companies as string[]).length / (f.sample as number)))}) empezaron a cubrir {n.topicLower(a.topic)} en su último informe anual: {(f.companies as string[]).join(", ")}.</>,
                ai,
              ];
      }
    },
    detail: {
      back: "Todas las alertas",
      why: "Por qué ves esta alerta",
      priority: "Cómo se calcula la prioridad",
      quote: "Del documento (palabras de la propia empresa)",
      filed: (d: string) => `Presentado en la SEC el ${d}`,
      made: (d: string) => `Alerta generada el ${d}`,
      companies: "Empresas",
      companyPage: "Ver qué cambió en la página de la empresa",
    },
    settings: {
      h1: "Seguimiento y preferencias",
      intro: "Elige qué sigues y cómo aparecen las alertas. Se guarda solo en este navegador.",
      back: "Volver a las alertas",
      watchCompanies: "Empresas que sigues",
      watchTopics: "Riesgos que sigues",
      watchSectors: "Sectores que sigues",
      search: "Buscar empresas",
      none: "Todavía nada.",
      prefs: "Preferencias",
      kinds: "Tipos de alerta que quieres ver",
      minLevel: "Prioridad mínima",
      minLevelHelp: "Oculta en tu bandeja las alertas por debajo de este nivel (Siguiendo y los filtros igual las encuentran).",
      frequency: "Cómo agrupar las alertas",
      frequencies: { instant: "Una por una", daily: "Resumen diario", weekly: "Resumen semanal" } as Record<string, string>,
      frequencyHelp: "Hoy esto agrupa la lista dentro del sitio. Los resúmenes por correo necesitan cuentas y llegarán más adelante.",
      onlyWatchlist: "La bandeja muestra solo alertas de mi lista de seguimiento",
      future: "Más adelante: alertas por correo, resúmenes diarios y semanales por correo, y notificaciones push. Necesitan saber a dónde enviar, así que llegarán con cuentas opcionales.",
      clear: "Olvidar todo en este dispositivo",
      cleared: "Listo: se borraron de este navegador la lista de seguimiento, las preferencias y las marcas de leído.",
    },
  },
  footer: {
    label: "Información del sitio",
    note: "Datos: documentos públicos de la SEC. No es una recomendación de inversión.",
    method: "Metodología",
    about: "Acerca de",
    privacy: "Privacidad",
    contact: "Contacto",
  },
  privacy: {
    title: "Privacidad",
    h1: "No sabemos quién eres.",
    lead: "Sin cuentas, sin cookies, sin anuncios. Esto es todo lo que pasa cuando visitas el sitio.",
    updated: "Última actualización: 19 de diciembre de 2026",
    shortTitle: "En pocas palabras",
    short: [
      ["Búsqueda privada.", "Cuando buscas en los informes, un pequeño modelo de IA en tu navegador convierte tu pregunta en números. A nuestro servidor solo llegan los números, nunca tus palabras, y no se guardan. El modelo se descarga de este sitio, no de otra empresa."],
      ["Analista de riesgos con IA.", "Si usas el analista con IA, tu pregunta se envía a nuestro servidor y a la IA Gemini de Google para escribir la respuesta. En el plan gratuito de Gemini, Google puede usarla para mejorar sus productos, así que no escribas datos personales. No guardamos ni registramos las preguntas. Para limitar el uso del plan gratuito de IA guardamos, hasta 2 días, un código cifrado hecho con tu dirección IP y la fecha (no la IP en sí). Tu conversación se queda en tu navegador; “Nueva investigación” la borra. Si eliges “Usar mi cartera”, solo se envían los tickers, nunca los montos."],
      ["Sin cookies.", "Algunas funciones guardan datos en tu propio navegador (almacenamiento local), nunca se nos envían: tu lista de seguimiento y lo que marcaste como leído (Alertas, el botón Seguir), tus carteras, tus elecciones en “¿Qué riesgos me afectan?” y qué documentos había en la portada en tu última visita (para “Desde tu última visita”). Puedes borrar los dos primeros en la página de ajustes de alertas y en la de la cartera, o todo borrando los datos de este sitio en tu navegador."],
      ["Conteo anónimo de visitas.", "Vercel Web Analytics cuenta las páginas vistas, para que sepamos cuántas personas visitan el sitio y qué páginas leen. No usa cookies y no sabe quién eres: distingue las visitas con un código hecho a partir de tu solicitud, que se reinicia cada día, así que no se te puede seguir de un día a otro ni a otros sitios. Sin redes de anuncios, sin botones de redes sociales que te sigan."],
      ["Sin cuentas.", "No hay nada en lo que registrarse, así que no tenemos nombres, correos ni contraseñas."],
      ["Sin ventas.", "No tenemos datos tuyos para vender ni compartir."],
    ],
    sections: [
      {
        title: "Lo que ve el servicio de alojamiento",
        body: [
          "El sitio funciona en Vercel, una empresa de alojamiento web. Como todo servidor web, recibe algunos datos técnicos cuando tu navegador pide una página: tu dirección IP (el número de tu conexión a internet), el tipo de navegador y la página que pediste.",
          "Vercel guarda esos datos en registros técnicos por poco tiempo, para hacer funcionar el servicio y protegerlo de ataques. Nosotros no los usamos para saber quién eres.",
        ],
        link: { href: "https://vercel.com/legal/privacy-policy", label: "Política de privacidad de Vercel (en inglés)" },
      },
      {
        title: "Lo que no sale de nuestro servidor",
        body: [
          "Las fuentes tipográficas se sirven desde nuestra propia dirección, así que tu navegador nunca contacta a Google Fonts.",
          "Los datos de riesgos están en una base de datos (Supabase). Solo nuestro servidor habla con ella. Tu navegador nunca se conecta a ella.",
        ],
      },
      {
        title: "Los datos de este sitio",
        body: [
          "Todo lo que lees aquí viene de documentos públicos que las empresas presentan ante la SEC, el regulador del mercado de EE. UU. Nada de eso es sobre ti.",
        ],
      },
      {
        onlyWithContact: true,
        title: "Si nos escribes",
        body: [
          "Los mensajes pasan por LinkedIn (mira la página de Contacto). Solo los lee la persona que construye este sitio y se aplica la política de privacidad de LinkedIn. No los publicamos ni se los pasamos a nadie más.",
        ],
        link: { href: "https://www.linkedin.com/legal/privacy-policy", label: "Política de privacidad de LinkedIn (en inglés)" },
      },
      {
        title: "Tus derechos",
        body: [
          "Este sitio se gestiona desde Irlanda, así que se aplica la ley europea de protección de datos (el RGPD). Puedes preguntar qué datos tenemos sobre ti o pedir que los borremos. La respuesta honesta hoy es: ninguno. Pero siempre puedes preguntar desde la página de Contacto.",
          "Si algo de esto cambia, por ejemplo si agregamos un formulario, primero actualizaremos esta página y su fecha.",
        ],
      },
    ],
  },
  contact: {
    title: "Contacto",
    h1: "¿Viste algo mal? Avísanos.",
    lead: "Este sitio lo construye una sola persona, a la vista de todos. Un aviso sobre un error es el mensaje más útil que puedes enviar.",
    whatTitle: "Sobre qué escribir",
    what: [
      ["Una etiqueta equivocada", "Un párrafo marcado con el riesgo equivocado. Dinos la empresa, el párrafo (copia unas palabras) y qué crees que está mal."],
      ["Algo que no funciona", "Una página que no carga, que se ve mal en tu teléfono, o un número que no cuadra."],
      ["Una idea", "Un riesgo, una empresa o una vista que te gustaría ver. No prometemos nada, pero leemos todas las ideas."],
      ["Trabajo o colaboración", "Preguntas sobre cómo se construyó, o cualquier otra cosa. Con gusto conversamos."],
    ],
    howTitle: "Cómo escribirnos",
    howText: "Envía un mensaje por LinkedIn. Necesitas una cuenta gratis de LinkedIn. Solo la persona que construye este sitio lee tu mensaje. Puedes escribir en español.",
    cta: "Escribir en LinkedIn",
    publicNote: "La política de privacidad de LinkedIn se aplica a tu mensaje. Nunca publicamos lo que nos envías.",
    soon: "El enlace de contacto llegará pronto. Gracias por tu paciencia.",
    privacyLink: "Cómo tratamos tus datos",
  },
};

const DICTS: Record<Locale, Dict> = { en, es };

export function dict(lang: Locale): Dict {
  return DICTS[lang];
}

/** A topic's name in this language (the database name is the English one). */
export function topicName(lang: Locale, slug: string, english: string): string {
  return DICTS[lang].topicNames[slug] ?? english;
}

/** A sector's name in this language (the database name is the English one). */
export function sectorName(lang: Locale, english: string): string {
  return DICTS[lang].sectors[english] ?? english;
}
