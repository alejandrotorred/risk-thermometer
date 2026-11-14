"""The fixed list of risk topics the LLM may choose from.

[CODE] Single source of truth: the prompt, the validation and (later) the
website all read this dictionary. Change a topic here and it changes everywhere.

Status: DRAFT, copied from decision 002 (docs/decisions/002-topic-list.md),
which is still "Proposed". Used for the first LLM call; may change.
"""

# slug -> what it covers (shown to the LLM so it knows where each risk goes)
TOPICS: dict[str, str] = {
    "macroeconomy": "Recession, inflation, interest rates, consumer demand. Not currency (-> financial).",
    "tariffs-trade": "Tariffs, export controls, trade restrictions, sanctions on trade. Not wars or political tension in general (-> geopolitics).",
    "geopolitics": "Conflicts, US-China tensions, political instability, terrorism.",
    "supply-chain": "Supplier dependence, component shortages, manufacturing outsourced to one region.",
    "competition": "Competitors, price pressure, new entrants, market share.",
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

ALLOWED_TOPICS = set(TOPICS)
MAX_TOPICS = 3
