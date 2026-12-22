# SPDX-FileCopyrightText: 2026 Thomas Faust
# SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
"""Typed value candidates from page words.

Only *format* is decided here (what looks like a date, an amount, an identifier, a text span).
Which candidate is which field is learned in ``ranker``; no field names or keywords appear here.
"""

from __future__ import annotations

import re
from dataclasses import dataclass, field

_DATE_PATTERNS = (
    re.compile(r"\b\d{1,2}\.\d{1,2}\.\d{2,4}\b"),
    re.compile(r"\b\d{4}-\d{2}-\d{2}\b"),
    re.compile(r"\b\d{1,2}\.\s?[A-Za-zÄÖÜäöü]{3,9}\s\d{4}\b"),
    re.compile(r"\b[A-Z][a-z]{2,8}\s\d{1,2},\s\d{4}\b"),
)
_AMOUNT = re.compile(
    # Never starts or ends inside a longer number: "1644,76" is not "644,76".
    r"(?<![\d.,])(?:(?:EUR|CHF|USD|GBP|€|\$|£)\s?)?-?"
    r"(?:\d{1,3}(?:[.,\s]\d{3})+|\d+)[.,]\d{2}(?![.,]?\d)"
    r"(?:\s?(?:EUR|CHF|USD|GBP|€|\$|£))?"
)
_CURRENCY_MARK = re.compile(r"EUR|CHF|USD|GBP|€|\$|£")
_ABOVE_MAX_GAP = 0.05
_MIN_SEGMENT_CHARS = 3
_ID_TOKEN = re.compile(r"^(?=.*\d)[A-Za-z0-9][A-Za-z0-9\-/_.#]{2,}$")


@dataclass(frozen=True)
class Word:
    text: str
    x0: float
    top: float
    x1: float
    bottom: float
    page: int
    size: float = 0.0
    bold: bool = False


@dataclass
class Line:
    page: int
    words: list[Word]
    index: int

    @property
    def text(self) -> str:
        return " ".join(w.text for w in self.words)

    @property
    def top(self) -> float:
        return min(w.top for w in self.words)

    @property
    def bottom(self) -> float:
        return max(w.bottom for w in self.words)


@dataclass
class Candidate:
    kind: str  # date | currency | number | text
    value: str
    page: int
    x0: float
    top: float
    x1: float
    bottom: float
    line: int
    left: str = ""
    above: str = ""
    size: float = 0.0
    bold: bool = False
    extras: dict[str, float] = field(default_factory=dict)


def group_lines(words: list[Word], tolerance: float = 0.004) -> list[Line]:
    """Words of a line share a baseline; coordinates are page-relative (0..1)."""
    ordered = sorted(words, key=lambda w: (w.page, round(w.top / tolerance), w.x0))
    lines: list[Line] = []
    for w in ordered:
        last = lines[-1] if lines else None
        if last and last.page == w.page and abs(last.words[-1].top - w.top) <= tolerance * 2:
            last.words.append(w)
        else:
            lines.append(Line(w.page, [w], len(lines)))
    for line in lines:
        line.words.sort(key=lambda w: w.x0)
    return lines


def line_segments(line: Line, gap: float = 0.02) -> list[list[Word]]:
    """Split a line where the horizontal gap is wider than a few characters."""
    segs: list[list[Word]] = [[line.words[0]]]
    for prev, cur in zip(line.words, line.words[1:], strict=False):
        if cur.x0 - prev.x1 > gap:
            segs.append([cur])
        else:
            segs[-1].append(cur)
    return segs


def _above(lines: list[Line], line: Line, x0: float, x1: float) -> str:
    """Nearest text above that overlaps horizontally (column headers, stacked labels)."""
    for other in reversed(lines[: line.index]):
        if other.page != line.page or line.top - other.bottom > _ABOVE_MAX_GAP:
            continue
        hit = [w.text for w in other.words if w.x1 >= x0 - 0.01 and w.x0 <= x1 + 0.01]
        if hit:
            return " ".join(hit)
    return ""


def _make(
    kind: str, value: str, ws: list[Word], line: Line, lines: list[Line], left: str
) -> Candidate:
    x0, x1 = min(w.x0 for w in ws), max(w.x1 for w in ws)
    return Candidate(
        kind=kind,
        value=value.strip(),
        page=line.page,
        x0=x0,
        top=min(w.top for w in ws),
        x1=x1,
        bottom=max(w.bottom for w in ws),
        line=line.index,
        left=left.strip(" :"),
        above=_above(lines, line, x0, x1),
        size=max((w.size for w in ws), default=0.0),
        bold=any(w.bold for w in ws),
    )


def _span_words(line: Line, start: int, end: int) -> list[Word]:
    """Words whose characters fall in [start, end) of ``line.text``."""
    out: list[Word] = []
    pos = 0
    for w in line.words:
        a, b = pos, pos + len(w.text)
        if b > start and a < end:
            out.append(w)
        pos = b + 1
    return out


def extract_candidates(lines: list[Line]) -> list[Candidate]:
    cands: list[Candidate] = []
    for line in lines:
        text = line.text
        taken: list[tuple[int, int]] = []
        for pattern in _DATE_PATTERNS:
            for m in pattern.finditer(text):
                ws = _span_words(line, m.start(), m.end())
                if ws:
                    cands.append(_make("date", m.group(0), ws, line, lines, text[: m.start()]))
                    taken.append(m.span())
        for m in _AMOUNT.finditer(text):
            if any(a <= m.start() < b for a, b in taken):
                continue
            ws = _span_words(line, m.start(), m.end())
            if not ws:
                continue
            c = _make("currency", m.group(0), ws, line, lines, text[: m.start()])
            c.extras["has_currency"] = (
                1.0 if _CURRENCY_MARK.search(m.group(0) + " " + text) else 0.0
            )
            cands.append(c)
            taken.append(m.span())
        # Identifier-like single tokens (numbers with letters/dashes) and gap-separated segments.
        pos = 0
        for w in line.words:
            start = pos
            pos += len(w.text) + 1
            if any(a <= start < b for a, b in taken):
                continue
            token = w.text.strip(":,;")
            if _ID_TOKEN.match(token):
                cands.append(_make("text", token, [w], line, lines, text[:start]))
        consumed = ""
        for seg in line_segments(line):
            seg_text = " ".join(w.text for w in seg)
            if len(seg_text) >= _MIN_SEGMENT_CHARS and not seg_text.endswith(":"):
                cands.append(_make("text", seg_text, seg, line, lines, consumed))
            consumed += seg_text + " "
        # Long runs of grouped digits/letters (IBAN-like) as one span.
        for m in re.finditer(
            r"\b[A-Z]{2}\d{2}(?:\s?[A-Z0-9]{4}){3,7}(?:\s?[A-Z0-9]{1,3})?\b", text
        ):
            ws = _span_words(line, m.start(), m.end())
            if ws:
                cands.append(_make("text", m.group(0), ws, line, lines, text[: m.start()]))
    return cands
