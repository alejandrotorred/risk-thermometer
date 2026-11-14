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
    "geopolitics": "Conflicts, US-China tensions, political instability, terrorism.",
    "supply-chain": "Supplier dependence, component shortages, manufacturing outsourced to one region.",
    "competition": "Competitors, price pressure, new entrants, market share.",
    "innovation-rd": "Failing to develop or launch new products and technologies, R&D spending that may not pay off, technology bets. Not AI specifically (-> artificial-intelligence).",
    "energy-commodities": "Oil, gas and electricity prices, raw-material and commodity prices and availability. Not shortages of finished components (-> supply-chain).",
    "cybersecurity": "Hacking, ransomware, data leaks, system outages. Not privacy laws (-> regulation-legal).",
    "artificial-intelligence": "Risks from building, using or regulating AI.",
    "regulation-legal": "New laws, privacy laws, antitrust, litigation, government investigations. Not taxes (-> tax).",
    "tax": "Tax rate changes, tax disputes, global minimum tax.",
    "climate-environment": "Climate change, extreme weather, earthquakes, environmental rules.",
    "talent-labor": "Hiring, key people, labor costs, strikes, workforce changes.",
    "financial": "Currency exchange, credit risk, debt, liquidity, investments, stock price volatility.",
    "intellectual-property": "Patents, trademarks, IP lawsuits, counterfeits.",
    "product-quality": "Defects, recalls, product safety, quality problems.",
    "health-crises": "COVID-19, future pandemics, public health emergencies.",
    "other": "Anything that does not fit the topics above.",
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
