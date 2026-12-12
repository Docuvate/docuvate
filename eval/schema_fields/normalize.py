# SPDX-FileCopyrightText: 2026 Thomas Faust
# SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
"""Deterministic value normalization for scoring (format, not meaning)."""

from __future__ import annotations

import re
from datetime import date

_MONTHS = {
    m.lower(): i + 1
    for i, m in enumerate(
        [
            "januar",
            "februar",
            "märz",
            "april",
            "mai",
            "juni",
            "juli",
            "august",
            "september",
            "oktober",
            "november",
            "dezember",
        ]
    )
}
_MONTHS.update(
    {
        m.lower(): i + 1
        for i, m in enumerate(
            [
                "january",
                "february",
                "march",
                "april",
                "may",
                "june",
                "july",
                "august",
                "september",
                "october",
                "november",
                "december",
            ]
        )
    }
)
_MONTHS["maerz"] = 3
_MONTHS["m?rz"] = 3


def norm_date(raw: str) -> str | None:
    s = raw.strip().rstrip(".,")
    m = re.search(r"\b(\d{1,2})\.(\d{1,2})\.(\d{2,4})\b", s)
    if m:
        d, mo, y = (int(x) for x in m.groups())
        y = y + 2000 if y < 100 else y
        return _safe(y, mo, d)
    m = re.search(r"\b(\d{4})-(\d{2})-(\d{2})\b", s)
    if m:
        return _safe(*(int(x) for x in m.groups()))
    m = re.search(r"\b(\d{1,2})\.\s*([A-Za-zäÄ?]+)\s+(\d{4})\b", s)
    if m and m.group(2).lower() in _MONTHS:
        return _safe(int(m.group(3)), _MONTHS[m.group(2).lower()], int(m.group(1)))
    m = re.search(r"\b([A-Za-z]+)\s+(\d{1,2}),\s*(\d{4})\b", s)
    if m and m.group(1).lower() in _MONTHS:
        return _safe(int(m.group(3)), _MONTHS[m.group(1).lower()], int(m.group(2)))
    return None


def _safe(y: int, m: int, d: int) -> str | None:
    try:
        return date(y, m, d).isoformat()
    except ValueError:
        return None


def norm_amount_cents(raw: str) -> str | None:
    s = re.sub(r"[^\d.,]", "", raw)
    if not s or not re.search(r"\d", s):
        return None
    if re.search(r",\d{2}$", s):
        s = s.replace(".", "").replace(",", ".")
    elif re.search(r"\.\d{2}$", s):
        s = s.replace(",", "")
    else:
        s = s.replace(".", "").replace(",", "")
    try:
        return str(round(float(s) * 100))
    except ValueError:
        return None


def norm_text(raw: str) -> str:
    return re.sub(r"\s+", "", raw).strip(" :.,").casefold()


def normalize(field_type: str, raw: str) -> str | None:
    if field_type == "date":
        return norm_date(raw)
    if field_type == "currency":
        return norm_amount_cents(raw)
    return norm_text(raw) or None
