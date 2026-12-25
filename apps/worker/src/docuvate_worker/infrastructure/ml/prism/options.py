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
_HEAD_MAX_GAP = 0.5
_HEAD_MAX_LINES = 40
_MAX_HEAD = 40
_MIN_PHRASE = 2
_MAX_PHRASE = 90
_MAX_NUMBER_WORDS = 2
_GAP_IN_CHARS = 1.8
_RIGHT_WORDS = 4
#: Parts of a sentence: from this many words on, up to this length, so many per document.
_MIN_SENTENCE = 4
_MAX_SPAN = 7
_MAX_INNER = 1500
#: Further cuts of a phrase and phrases that run over several lines, for models that ask for them.
_MAX_CUTS = 2500
_MAX_CUT_WORDS = 6
#: Longer phrases are sentences; ``_inner_spans`` finds their parts.
_MAX_CUT_PHRASE = 7
_MAX_JOINED = 3
_SAME_EDGE = 0.012
_SAME_LEADING = 1.9
_STOP = ".,;:)!?"
_OPEN = "(\"'„“»["

_MONTH = r"[^\W\d_]{3,10}\.?"
WRITTEN_DATE = re.compile(
    r"(?<![\w.,/-])(?:"
    r"\d{4}[-/.]\d{1,2}[-/.]\d{1,2}"
    r"|\d{1,2}[./-]\s?\d{1,2}[./-]\s?(?:\d{4}|\d{2})"
    rf"|\d{{1,2}}(?:\.|st|nd|rd|th|er|º)?[\s-](?:de\s|day\sof\s)?{_MONTH}(?:\sde)?[\s,-]{{1,3}}\d{{4}}"
    rf"|{_MONTH}\s\d{{1,2}}(?:st|nd|rd|th)?[\s,.]{{1,3}}\d{{4}}"
    r")(?![\w/-])"
)
_MARK = r"(?:EUR|Euro|CHF|USD|GBP|CZK|PLN|INR|IDR|Rp\.?|RM|Kč|zł|kr|€|\$|£|¥|₹|฿|₫|₱)"
_NUMBER = r"\d{1,3}(?:[.,'\u2019\s]\d{2,3})+(?:[.,]\d{1,2})?|\d+[.,]\d{1,2}|\d+"
_AMOUNT = re.compile(
    rf"(?<![\w.,/-])(?:{_MARK}\s?[-(]?(?:{_NUMBER})(?:\s?-)?|[-(]?(?:{_NUMBER})\s?{_MARK}"
    r"|\d{1,3}(?:\s\d{3})+(?:[.,]\d{2})?(?!\s?\d)|[-(]?\d{1,3}(?:[.,'\u2019]\d{2,3})*[.,]\d{2}|[-(]?\d+[.,]\d{2}|\d{1,3}(?:[.,]\d{3})+)\)?"
    r"(?![\w%]|[.,/-]\d)"
)
_CURRENCY = re.compile(_MARK)
#: Any three capitals next to an amount with cents are read as its currency.
_CODED = re.compile(
    rf"(?<![\w.,/-])(?:-?[A-Z]{{3}}\s?-?(?:{_NUMBER})[.,]\d{{2}}|-?(?:{_NUMBER})[.,]\d{{2}}\s?[A-Z]{{3}})(?![\w%]|[.,/-]\d)"
)
#: Digits in groups, which can be an amount or somebody's number.
_GROUPED = re.compile(r"\d{1,4}(?:[ .]\d{2,4})+")
_DASHES = "\u2013\u2014-"
_DASH = re.compile(rf"\s[{_DASHES}]\s")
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
    #: Words that follow on the same phrase, e.g. "(tenant)" after a name.
    right: str = ""
    #: True for a part of a sentence, which only newer models are offered.
    inner: bool = False
    #: Nearest words above that are not a value themselves: the head of a table column.
    head: str = ""
    #: Whether the value begins and ends where its phrase does.
    begins: bool = True
    ends: bool = True
    #: Lines it runs over.
    lines: int = 1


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


def _words(segment: list[Word]) -> str:
    return " ".join(w.text for w in segment)


def _is_head(text: str) -> bool:
    """Words rather than a value: short and mostly letters."""
    letters = sum(c.isalpha() for c in text)
    return len(text) <= _MAX_HEAD and letters > 0.6 * len(text.replace(" ", ""))


class _Above:
    """Nearest line above that overlaps a span horizontally (stacked labels, column heads)."""

    def __init__(self, lines: list[Line]) -> None:
        self.lines = lines
        self.top = [ln.top for ln in lines]
        self.bottom = [ln.bottom for ln in lines]
        self.segments = [_segments(ln) for ln in lines]
        #: Per line: (x0, x1, words) of the phrases that can head a column.
        self.heads = [
            [(g[0].x0, g[-1].x1, text) for g in found if _is_head(text := _words(g))]
            for found in self.segments
        ]

    def head(self, line: Line, x0: float, x1: float) -> str:
        """Nearest wording above in the same column, past any values in between."""
        for i in range(line.index - 1, max(-1, line.index - 1 - _HEAD_MAX_LINES), -1):
            other = self.lines[i]
            if other.page != line.page or self.top[line.index] - self.bottom[i] > _HEAD_MAX_GAP:
                break
            for a, b, text in self.heads[i]:
                if b >= x0 - 0.01 and a <= x1 + 0.01:
                    return text
        return ""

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


def _right_of(text: str, end: int, segments: list[tuple[int, str]]) -> str:
    """The words after a value, up to the end of its own phrase."""
    at, phrase = next(((a, p) for a, p in reversed(segments) if a < end), (0, ""))
    return " ".join(text[end : at + len(phrase)].split()[:_RIGHT_WORDS])


def _inner_spans(words: list[str]) -> list[tuple[int, int]]:
    """Word ranges of a sentence that may be a value of their own.

    A range starts at a capital or a digit after a small word or a stop, and ends before a small
    word, a bracket or a stop. That is how names, places and terms stand in running text.
    """
    if len(words) < _MIN_SENTENCE:
        return []
    core = [w.strip(_OPEN) or w for w in words]
    big = [c[0].isupper() or c[0].isdigit() for c in core]
    out = []
    for i in range(len(words)):
        if not big[i] or (i and big[i - 1] and words[i - 1][-1] not in _STOP):
            continue
        for j in range(i, min(i + _MAX_SPAN, len(words))):
            stop = words[j][-1] in _STOP
            last = j == len(words) - 1
            ends = last or stop or not big[j + 1] or words[j + 1][0] in _OPEN
            if big[j] and ends and (i, j) != (0, len(words) - 1):
                out.append((i, j))
            if words[j][-1] in ".;:" and len(core[j]) > _MIN_SENTENCE:
                break
    return out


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

    def add(
        self,
        kind: str,
        value: str,
        start: int,
        end: int,
        left: str | None = None,
        inner: bool = False,
    ) -> None:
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
            right=_right_of(self.text, end, self.phrases),
            inner=inner,
            head=self.above.head(self.line, box[0], box[2]),
            begins=self._edge(start, start),
            ends=self._edge(end, start, last=True),
        )

    def _edge(self, at: int, start: int, last: bool = False) -> bool:
        """Whether nothing but punctuation lies between ``at`` and the edge of the phrase."""
        begin, phrase = next(((b, p) for b, p in reversed(self.phrases) if b <= start), (0, ""))
        rest = self.text[at : begin + len(phrase)] if last else self.text[begin:at]
        return not any(c.isalnum() for c in rest)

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

    def cuts(self, begin: int, phrase: str) -> None:
        """Beginnings and ends of a phrase: "Smith Ltd Invoice" holds a name and a caption."""
        words = phrase.split(" ")
        if len(words) > _MAX_CUT_PHRASE:
            return
        n, starts = len(words), [begin]
        for w in words:
            starts.append(starts[-1] + len(w) + 1)
        ranges = [(0, j) for j in range(1, min(n, _MAX_CUT_WORDS + 1))]
        ranges += [(i, n) for i in range(max(1, n - _MAX_CUT_WORDS), n)]
        for m in _DASH.finditer(phrase):
            i = phrase[: m.end()].count(" ")
            ranges += [(0, i - 1), (i, n)]
        for i, j in dict.fromkeys(ranges):
            raw = " ".join(words[i:j])
            value = raw.strip(_OPEN + _STOP + _DASHES)
            if len(value) < _MIN_PHRASE or len(value) > _MAX_PHRASE:
                continue
            start = starts[i] + raw.index(value)
            if not any(a < start + len(value) and start < b for a, b in self.taken):
                self.add(_kind(value), value, start, start + len(value), inner=True)

    def coded(self) -> None:
        for m in _CODED.finditer(self.text):
            self.add("currency", m.group(0), *m.span())
        for a, b in self.taken:
            if _GROUPED.fullmatch(self.text[a:b]):
                self.add("number", self.text[a:b], a, b)

    def inside(self, begin: int, phrase: str) -> None:
        words = phrase.split(" ")
        starts = [begin]
        for w in words:
            starts.append(starts[-1] + len(w) + 1)
        for i, j in _inner_spans(words):
            raw = " ".join(words[i : j + 1])
            value = raw.strip(_OPEN + _STOP)
            start = starts[i] + raw.index(value) if value else starts[i]
            end = start + len(value)
            if len(value) < _MIN_PHRASE or any(a < end and start < b for a, b in self.taken):
                continue
            self.add(_kind(value), value, start, end, inner=True)


def _joined(lines: list[Line], above: _Above) -> Iterable[Option]:
    """Phrases that go on below with the same left edge and line spacing: addresses, long titles."""
    phrases = [
        (g[0].x0, line, g) for line, found in zip(lines, above.segments, strict=True) for g in found
    ]
    by_page: dict[int, list[tuple[float, Line, list[Word]]]] = {}
    for item in phrases:
        by_page.setdefault(item[1].page, []).append(item)
    for items in by_page.values():
        for at, (x0, line, words) in enumerate(items):
            run, last = [words], words
            for x, _, more in items[at + 1 :]:
                height = max(last[0].bottom - last[0].top, 1e-4)
                step = more[0].top - last[0].top
                if step > _SAME_LEADING * height:
                    break
                if step < 0.5 * height or abs(x - x0) > _SAME_EDGE:
                    continue
                run.append(more)
                last = more
                text = " ".join(_words(w) for w in run)
                if len(run) > _MAX_JOINED or len(text) > 2 * _MAX_PHRASE:
                    break
                box = _box([w for part in run for w in part])
                beside = _label_left(line.text, _start_of(line, words), _phrases(above, line))
                yield Option(
                    kind="text",
                    text=text.strip(" :"),
                    page=line.page,
                    box=box,
                    left=beside.strip(" :"),
                    above=above(line, box[0], box[2]),
                    line=line.index,
                    column=above.segments[line.index].index(words),
                    marked=False,
                    inner=True,
                    head=above.head(line, box[0], box[2]),
                    lines=len(run),
                )


def _phrases(above: _Above, line: Line) -> list[tuple[int, str]]:
    out, at = [], 0
    for segment in above.segments[line.index]:
        out.append((at, _words(segment)))
        at += sum(len(w.text) + 1 for w in segment)
    return out


def _start_of(line: Line, words: list[Word]) -> int:
    at = 0
    for w in line.words:
        if w is words[0]:
            return at
        at += len(w.text) + 1
    return at


def options_from_blocks(
    blocks: Iterable[BlockLike], inner: bool = False, wide: bool = False
) -> list[Option]:
    """All options of a document. ``inner`` adds parts of sentences, ``wide`` further cuts of a
    phrase, phrases over several lines and amounts in any currency."""
    lines = group_lines(blocks_to_words(blocks))
    above = _Above(lines)
    found: dict[tuple[object, ...], Option] = {}
    collectors = []
    for line in lines:
        collector = _Collector(line, above, found)
        collector.typed()
        if wide:
            collector.coded()
        collector.numbers()
        for begin, phrase in collector.phrases:
            collector.phrase(begin, phrase)
        collectors.append(collector)
    if inner:
        most = min(MAX_OPTIONS, len(found) + _MAX_INNER)
        for collector in collectors:
            for begin, phrase in collector.phrases:
                if len(found) < most:
                    collector.inside(begin, phrase)
    if wide:
        for option in _joined(lines, above):
            if len(found) < MAX_OPTIONS:
                found.setdefault((option.text, option.page, *option.box), option)
        most = min(MAX_OPTIONS, len(found) + _MAX_CUTS)
        for collector in collectors:
            for begin, phrase in collector.phrases:
                if len(found) < most:
                    collector.cuts(begin, phrase)
    return sorted(found.values(), key=lambda o: (o.page, o.box[1], o.box[0], o.text))
