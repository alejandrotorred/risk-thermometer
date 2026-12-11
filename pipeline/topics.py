"""The fixed list of risk topics the LLM may choose from.

[CODE] Single source of truth: the prompt, the validation and (later) the
website all read this dictionary. Change a topic here and it changes everywhere.

Status: ACCEPTED, decision 002 (docs/decisions/002-topic-list.md):
17 topics + "other". "other" is internal only (not shown on the website).
"""

# slug -> what it covers (shown to the LLM so it knows where each risk goes)
TOPICS: dict[str, str] = {
    "macroeconomy": "Recession, inflation, interest rates, consumer demand. Not currency (-> financial), not energy or commodity prices (-> energy-commodities).",
    "tariffs-trade": "Tariffs, export controls, trade restrictions, sanctions on trade. Not wars or political tension in general (-> geopolitics).",
    "geopolitics": "Conflicts, US-China tensions, political instability, terrorism. Not cyberattacks, unless the paragraph is mainly about war or conflict between states (-> cybersecurity).",
    "supply-chain": "Supplier dependence, component shortages, manufacturing outsourced to one region. Not how products reach customers: resellers, carriers, distributors, sales channels or internet access (-> competition or other).",
    "competition": "Competitors, price pressure, new entrants, market share.",
    "innovation-rd": "Failing to develop or launch new products and technologies, R&D spending that may not pay off, technology bets. Not AI specifically (-> artificial-intelligence).",
    "energy-commodities": "Oil, gas and electricity prices, raw-material and commodity prices and availability. Not shortages of finished components (-> supply-chain).",
    "cybersecurity": "Hacking, ransomware, data leaks, system outages. Not privacy laws (-> regulation-legal).",
    "artificial-intelligence": "Risks from building, using or regulating AI.",
    "regulation-legal": "New laws, privacy laws, antitrust, litigation, government investigations. Not taxes or tax laws (-> tax only).",
    "tax": "Tax rate changes, tax disputes, global minimum tax.",
    "climate-environment": "Climate change, extreme weather, earthquakes, environmental rules.",
    "talent-labor": "Hiring, key people, labor costs, strikes, workforce changes.",
    "financial": "Currency exchange, credit risk, debt, liquidity, investments, stock price volatility.",
    "intellectual-property": "Patents, trademarks, IP lawsuits, counterfeits.",
    "product-quality": "Defects, recalls, product safety, quality problems.",
    "health-crises": "COVID-19, future pandemics, public health emergencies.",
    "other": "Anything that does not fit the topics above.",
}

# Words that NAME each risk (Postgres regex, case-insensitive). Used only to choose the
# example quote on the website (topic_examples in pipeline/sql/schema_views.sql): a paragraph that names
# the risk near its start is a better example than one that mentions it in passing.
QUOTE_HINTS: dict[str, str] = {
    "macroeconomy": r"recession|inflation|interest rate|economic (condition|downturn|uncertaint|slowdown)|consumer (spending|demand|confidence)|macroeconomic",
    "tariffs-trade": r"tariff|export control|export restriction|import|trade (polic|restriction|war|barrier|disput)|sanction",
    "geopolitics": r"geopolitic|war\y|conflict|terroris|political (instabilit|tension|unrest)|china|taiwan|russia|ukraine|israel|middle east",
    "supply-chain": r"supplier|supply chain|supply of|shortage|sole.source|single.source|manufactur|component",
    "competition": r"compet|rival|market share|pricing pressure|new entrant",
    "innovation-rd": r"new product|innovat|research and development|r&d|technolog(y|ies|ical) (change|develop|shift)|develop(ing|ment) of new",
    "energy-commodities": r"energy|electricit|\yoil\y|natural gas|commodit|raw material|fuel",
    "cybersecurity": r"cyber|hack|ransomware|data breach|security (breach|incident)|malware|unauthorized access|outage",
    "artificial-intelligence": r"artificial intelligence|\yAI\y|machine learning|generative|large language model",
    "regulation-legal": r"\ylaws?\y|regulat|litigation|lawsuit|legal proceeding|antitrust|competition law|investigation|privacy|compliance",
    "tax": r"\ytax",
    "climate-environment": r"climate|weather|natural disaster|earthquake|flood|hurricane|wildfire|environmental|emission|sustainab",
    "talent-labor": r"employee|personnel|talent|workforce|labor|key (people|person|executive)|union|staff",
    "financial": r"currenc|exchange rate|foreign exchange|\ydebt|indebtedness|credit|liquidity|stock price|share price|investment|borrow",
    "intellectual-property": r"intellectual property|patent|trademark|copyright|trade secret|counterfeit|proprietary",
    "product-quality": r"defect|recall|product (safety|liabilit|quality)|quality (problem|issue|control)|warranty",
    "health-crises": r"pandemic|epidemic|covid|outbreak|public health|health (crisis|crises|emergenc)|infectious|disease",
}

# Plain-language names for readers (charts, website). From decision 002.
DISPLAY_NAMES: dict[str, str] = {
    "macroeconomy": "The economy",
    "tariffs-trade": "Tariffs and trade",
    "geopolitics": "Wars and political tension",
    "supply-chain": "Supply chain",
    "competition": "Competition",
    "innovation-rd": "Innovation and new products",
    "energy-commodities": "Energy and raw materials",
    "cybersecurity": "Cyberattacks and data breaches",
    "artificial-intelligence": "Artificial intelligence",
    "regulation-legal": "Laws, lawsuits, investigations",
    "tax": "Taxes",
    "climate-environment": "Climate and natural disasters",
    "talent-labor": "Workers and talent",
    "financial": "Money and markets",
    "intellectual-property": "Patents and ideas",
    "product-quality": "Product defects and safety",
    "health-crises": "Pandemics and health crises",
    "other": "Other",
}

ALLOWED_TOPICS = set(TOPICS)
MAX_TOPICS = 3
