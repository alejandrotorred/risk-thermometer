"""The 30 companies for Week 2. PROPOSED in decision 003 (not yet accepted).

Well-known names, about 3 per sector, so a finding like "X of 30 companies
added AI risks" means something across the economy, not just in tech.
"""

# ticker -> (display name, sector)
COMPANIES: dict[str, tuple[str, str]] = {
    "AAPL": ("Apple", "Technology"),
    "MSFT": ("Microsoft", "Technology"),
    "NVDA": ("Nvidia", "Technology"),
    "INTC": ("Intel", "Technology"),
    "IBM": ("IBM", "Technology"),
    "GOOGL": ("Alphabet (Google)", "Communication"),
    "META": ("Meta", "Communication"),
    "NFLX": ("Netflix", "Communication"),
    "DIS": ("Disney", "Communication"),
    "AMZN": ("Amazon", "Consumer"),
    "TSLA": ("Tesla", "Consumer"),
    "NKE": ("Nike", "Consumer"),
    "MCD": ("McDonald's", "Consumer"),
    "KO": ("Coca-Cola", "Consumer staples"),
    "PG": ("Procter & Gamble", "Consumer staples"),
    "WMT": ("Walmart", "Consumer staples"),
    "JNJ": ("Johnson & Johnson", "Health care"),
    "PFE": ("Pfizer", "Health care"),
    "UNH": ("UnitedHealth", "Health care"),
    "JPM": ("JPMorgan Chase", "Financials"),
    "V": ("Visa", "Financials"),
    "GS": ("Goldman Sachs", "Financials"),
    "XOM": ("ExxonMobil", "Energy"),
    "CVX": ("Chevron", "Energy"),
    "BA": ("Boeing", "Industrials"),
    "CAT": ("Caterpillar", "Industrials"),
    "UPS": ("UPS", "Industrials"),
    # Linde replaces Dow: edgartools can't read Item 1A in Dow's 2025 10-K.
    "LIN": ("Linde", "Materials"),
    "NEE": ("NextEra Energy", "Utilities"),
    "AMT": ("American Tower", "Real estate"),
}

# Tickers that must be looked up by CIK (the SEC's permanent company number).
# XOM now points to "ExxonMobil Holdings Corp", a new holding company with no
# 10-K yet; the 10-K history belongs to the old "Exxon Mobil Corp".
CIK_OVERRIDES: dict[str, int] = {
    "XOM": 34088,
}
