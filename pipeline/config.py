"""Project-wide settings.

The display name lives ONLY in web/site.config.json ("Risk Thermometer" is a
working name). The website imports that file directly; Python reads it here.
It sits inside web/ because Next.js does not read files outside its own folder.
"""

import json
from pathlib import Path

# __file__ = this file. .parent = pipeline/, .parent again = the project folder.
_SITE_CONFIG = Path(__file__).resolve().parent.parent / "web" / "site.config.json"
_SITE = json.loads(_SITE_CONFIG.read_text(encoding="utf-8"))

PROJECT_NAME = _SITE["name"]
