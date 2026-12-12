"""Read the first sheet of an .xlsx file with the standard library only (no openpyxl).

An .xlsx file is a zip of XML files. We read the shared strings table and the first
worksheet, and return the rows as lists of cell values (str or float, None if empty).
Enough for simple data files such as the official risk indices in world_attention.py.
"""

import re
import zipfile
import xml.etree.ElementTree as ET

NS = {"m": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}


def _col(ref: str) -> int:
    """'C7' -> 2 (zero-based column index)."""
    n = 0
    for ch in re.match(r"[A-Z]+", ref).group():
        n = n * 26 + ord(ch) - 64
    return n - 1


def read_rows(path, sheet: int = 1) -> list[list]:
    with zipfile.ZipFile(path) as z:
        strings = []
        if "xl/sharedStrings.xml" in z.namelist():
            for si in ET.fromstring(z.read("xl/sharedStrings.xml")).findall("m:si", NS):
                strings.append("".join(t.text or "" for t in si.iter(f"{{{NS['m']}}}t")))
        root = ET.fromstring(z.read(f"xl/worksheets/sheet{sheet}.xml"))
    rows = []
    for r in root.iter(f"{{{NS['m']}}}row"):
        row: list = []
        for c in r.findall("m:c", NS):
            i = _col(c.get("r"))
            v = c.find("m:v", NS)
            if v is None:
                t = c.find("m:is/m:t", NS)  # inline string
                val = t.text if t is not None else None
            elif c.get("t") == "s":
                val = strings[int(v.text)]
            elif c.get("t") in ("str", "b", "e"):
                val = v.text
            else:
                val = float(v.text) if v.text is not None else None
            row.extend([None] * (i + 1 - len(row)))
            row[i] = val
        rows.append(row)
    return rows
