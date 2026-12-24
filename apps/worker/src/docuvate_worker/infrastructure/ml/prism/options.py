# SPDX-FileCopyrightText: 2026 Thomas Faust
# SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
"""Answer options of the fusion path: typed spans and phrases with the text to their left and above.

Only formats are decided here (what is written like a date, an amount, a number). Which option
belongs to which field is learned.
"""

from __future__ import annotations

import re
from collections.abc import Iterable
from dataclasses import dataclass

from docuvate_worker.infrastructure.ml.schema_fields.blocks import BlockLike, blocks_to_words
from docuvate_worker.infrastructure.ml.schema_fields.candidates import (
    Line,
    Word,
    group_lines,
)

Box = tuple[float, float, float, float]

KINDS = ("date", "currency", "number", "text")
#: Which written forms can answer a field of a type.
ELIGIBLE = {
    "date": {"date"},
    "currency": {"currency", "number"},
    "number": {"number", "currency"},
    "text": {"text", "number"},
}
MAX_OPTIONS = 4000
_ABOVE_MAX_GAP = 0.05
_MIN_PHRASE = 2
_MAX_PHRASE = 90
_MAX_NUMBER_WORDS = 2
_GAP_IN_CHARS = 1.8

_MONTH = r"[^\W\d_]{3,10}\.?"
WRITTEN_DATE = re.compile(
    r"(?<![\w.,/-])(?:"
    r"\d{4}[-/.]\d{1,2}[-/.]\d{1,2}"
    r"|\d{1,2}[./-]\s?\d{1,2}[./-]\s?(?:\d{4}|\d{2})"
    rf"|\d{{1,2}}(?:\.|st|nd|rd|th|er|º)?[\s-](?:de\s|day\sof\s)?{_MONTH}(?:\sde)?[\s,-]{{1,3}}\d{{4}}"
    rf"|{_MONTH}\s\d{{1,2}}(?:st|nd|rd|th)?[\s,.]{{1,3}}\d{{4}}"
    r")(?![\w/-])"
)
_MARK = r"(?:EUR|CHF|USD|GBP|CZK|PLN|INR|IDR|Rp\.?|RM|Kč|zł|kr|€|\$|£|¥|₹|฿|₫|₱)"
_NUMBER = r"\d{1,3}(?:[.,'\u2019\s]\d{2,3})+(?:[.,]\d{1,2})?|\d+[.,]\d{1,2}|\d+"
_AMOUNT = re.compile(
    rf"(?<![\w.,/-])(?:{_MARK}\s?[-(]?(?:{_NUMBER})(?:\s?-)?|[-(]?(?:{_NUMBER})\s?{_MARK}"
    r"|\d{1,3}(?:\s\d{3})+(?:[.,]\d{2})?(?!\s?\d)|[-(]?\d{1,3}(?:[.,'\u2019]\d{2,3})*[.,]\d{2}|[-(]?\d+[.,]\d{2}|\d{1,3}(?:[.,]\d{3})+)\)?"
    r"(?![\w%]|[.,/-]\d)"
)
_CURRENCY = re.compile(_MARK)
_IBAN = re.compile(r"\b[A-Z]{2}\d{2}(?:\s?[A-Z0-9]{4}){3,7}(?:\s?[A-Z0-9]{1,3})?\b")
_HAS_DIGIT = re.compile(r"\d")
_HAS_LETTER = re.compile(r"[^\W\d_]{2}")
_PARTS = re.compile(r"\s[·•|]\s|;\s")
_LABEL_SPLIT = re.compile(r"^(.{2,60}?)\s?:\s?(\S.*)$")


@dataclass(frozen=True)
class Option:
    kind: str
    text: str
    #: Zero-based page index.
    page: int
    box: Box
    left: str
    above: str
    line: int
    #: 0 for a phrase that starts its line, 1 for the next one, and so on.
    column: int
    marked: bool


def _box(words: list[Word]) -> Box:
    return (
        min(w.x0 for w in words),
        min(w.top for w in words),
        max(w.x1 for w in words),
        max(w.bottom for w in words),
    )


def _segments(line: Line) -> list[list[Word]]:
    """Phrases of a line: split where the gap is clearly wider than a space of that text."""
    out = [[line.words[0]]]
    for prev, cur in zip(line.words, line.words[1:], strict=False):
        size = (prev.x1 - prev.x0 + cur.x1 - cur.x0) / max(1, len(prev.text) + len(cur.text))
        if cur.x0 - prev.x1 > max(0.006, _GAP_IN_CHARS * size):
            out.append([cur])
        else:
            out[-1].append(cur)
    return out


def _kind(phrase: str) -> str:
    """A short phrase that starts with a digit is a number, with or without a unit."""
    words = phrase.split()
    if len(words) == 1 and _HAS_DIGIT.search(phrase):
        return "number"
    return "number" if len(words) <= _MAX_NUMBER_WORDS and phrase[0].isdigit() else "text"


def plain(text: str) -> str:
    """A value without spacing, case, edge punctuation and currency mark, for comparing."""
    return "".join(_CURRENCY.sub("", text).split()).casefold().strip(".,:;()")


class _Above:
    """Nearest line above that overlaps a span horizontally (stacked labels, column heads)."""

    def __init__(self, lines: list[Line]) -> None:
        self.lines = lines
        self.top = [ln.top for ln in lines]
        self.bottom = [ln.bottom for ln in lines]
        self.segments = [_segments(ln) for ln in lines]

    def __call__(self, line: Line, x0: float, x1: float) -> str:
        for i in range(line.index - 1, -1, -1):
            other = self.lines[i]
            if other.page != line.page or self.top[line.index] - self.top[i] > 2 * _ABOVE_MAX_GAP:
                break
            if self.top[line.index] - self.bottom[i] > _ABOVE_MAX_GAP:
                continue
            for segment in self.segments[i]:
                a, b = segment[0].x0, segment[-1].x1
                if b >= x0 - 0.01 and a <= x1 + 0.01:
                    return " ".join(w.text for w in segment)
        return ""


def _label_left(text: str, start: int, segments: list[tuple[int, str]]) -> str:
    """Words before ``start`` in its own phrase, or else the nearest phrase to the left that has
    letters. In a row of label/value pairs the phrase next door is often another value."""
    column = max(i for i, (at, _) in enumerate(segments) if at <= start)
    own = text[segments[column][0] : start].strip()
    if _HAS_LETTER.search(own):
        return own
    for _, phrase in reversed(segments[:column]):
        if _HAS_LETTER.search(phrase):
            return phrase
    return ""


def _span(line: Line, start: int, end: int) -> list[Word]:
    out, pos = [], 0
    for w in line.words:
        if pos + len(w.text) > start and pos < end:
            out.append(w)
        pos += len(w.text) + 1
    return out


class _Collector:
    """Options of one line, added to all options found so far."""

    def __init__(self, line: Line, above: _Above, found: dict[tuple[object, ...], Option]) -> None:
        self.line, self.above, self.found = line, above, found
        self.text = line.text
        self.segments = above.segments[line.index]
        self.phrases: list[tuple[int, str]] = []
        at = 0
        for segment in self.segments:
            self.phrases.append((at, " ".join(w.text for w in segment)))
            at += sum(len(w.text) + 1 for w in segment)
        self.taken: list[tuple[int, int]] = []

    def add(self, kind: str, value: str, start: int, end: int, left: str | None = None) -> None:
        """``start`` and ``end`` are character positions of the value in the line."""
        value = value.strip().strip("()" if kind == "currency" else "").strip()
        words = _span(self.line, start, end)
        if not words or not value:
            return
        box = _box(words)
        key = (value, self.line.page, *(round(v, 4) for v in box))
        if key in self.found:
            return
        label = _label_left(self.text, start, self.phrases) if left is None else left
        self.found[key] = Option(
            kind=kind,
            text=value,
            page=self.line.page,
            box=box,
            left=label.strip(" :"),
            above=self.above(self.line, box[0], box[2]),
            line=self.line.index,
            column=sum(1 for at, _ in self.phrases if at <= start) - 1,
            marked=bool(_CURRENCY.search(value)),
        )

    def typed(self) -> None:
        for kind, pattern in (("date", WRITTEN_DATE), ("text", _IBAN), ("currency", _AMOUNT)):
            for m in pattern.finditer(self.text):
                if not any(a < m.end() and m.start() < b for a, b in self.taken):
                    self.add(kind, m.group(0), *m.span())
                    self.taken.append(m.span())

    def numbers(self) -> None:
        start = 0
        for word in self.line.words:
            token = word.text.strip(":,;()")
            inside = any(a <= start < b for a, b in self.taken)
            if not inside and _HAS_DIGIT.search(token):
                self.add("number", token, start, start + len(word.text))
            start += len(word.text) + 1

    def phrase(self, begin: int, phrase: str) -> None:
        if not phrase.endswith(":") and _MIN_PHRASE <= len(phrase) <= _MAX_PHRASE:
            self.add(_kind(phrase), phrase, begin, begin + len(phrase))
        # "Label: value" inside one phrase: the part after the colon is an option of its own.
        at = 0
        for part in _PARTS.split(phrase):
            at = phrase.index(part, at) + len(part)
            split = _LABEL_SPLIT.match(part)
            value, label = (split.group(2), split.group(1)) if split else (part, None)
            if value != phrase and _MIN_PHRASE <= len(value) <= _MAX_PHRASE:
                self.add(_kind(value), value, begin + at - len(value), begin + at, label)


def options_from_blocks(blocks: Iterable[BlockLike]) -> list[Option]:
    lines = group_lines(blocks_to_words(blocks))
    above = _Above(lines)
    found: dict[tuple[object, ...], Option] = {}
    for line in lines:
        collector = _Collector(line, above, found)
        collector.typed()
        collector.numbers()
        for begin, phrase in collector.phrases:
            collector.phrase(begin, phrase)
    return sorted(found.values(), key=lambda o: (o.page, o.box[1], o.box[0], o.text))
