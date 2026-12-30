# SPDX-FileCopyrightText: 2026 Thomas Faust
# SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
"""Tables from words and their positions, whether or not lines are drawn around them.

A small network names the part each text line plays: text, table head, row, continuation of a row,
or sum. Columns are then the cheapest description of the rows found: every column costs something,
and so does every word that is cut or every gap that is left inside a cell. Nothing here knows any
wording.
"""

from __future__ import annotations

import base64
import json
import re
from collections.abc import Iterable, Sequence
from dataclasses import dataclass, replace
from functools import lru_cache
from itertools import pairwise
from pathlib import Path
from typing import Any

import numpy as np
import numpy.typing as npt

from docuvate_worker.infrastructure.ml.schema_fields.blocks import BlockLike, blocks_to_words
from docuvate_worker.infrastructure.ml.schema_fields.candidates import Line, Word, group_lines

F32 = npt.NDArray[np.float32]
ROLES = ("text", "head", "row", "more", "sum")
#: Lines before and after that the network sees.
AROUND = 3
_GAP_IN_CHARS = 1.6
_MOST_SPOTS = 500
_WORD_LETTERS = 4
#: Straightening: from this many words on, up to this slope, if lines get this much sharper.
_FEWEST_WORDS = 8
_MAX_SLOPE = 0.09
_SHARPER = 1.2
#: Steps per word height in which levels are counted.
_LEVEL_BINS = 16
_NUMBER = re.compile(r"^[-+(]?[^\w\s]?\d[\d.,:/'\u2019%\-]*\)?[^\w\s]?$")


MODEL_PATH = Path(__file__).resolve().parents[5] / "models" / "prism_tables" / "model.json"


@dataclass(frozen=True)
class Table:
    page: int
    box: tuple[float, float, float, float]
    #: Rows of cells; a cell is the words it holds. The first ``heads`` rows are the head.
    rows: list[list[list[Word]]]
    heads: int
    #: Positions between the columns, one fewer than there are columns.
    cuts: tuple[float, ...] = ()

    @property
    def solid(self) -> bool:
        """Two rows or more, most of them with something in several columns."""
        filled = [sum(bool(cell) for cell in row) > 1 for row in self.rows]
        return len(self.rows) > 1 and sum(filled) > 0.6 * len(filled)

    def texts(self) -> list[list[str]]:
        return [[" ".join(w.text for w in cell) for cell in row] for row in self.rows]


def straighten(words: list[Word]) -> list[Word]:
    """Words of a photographed page, sheared until its lines are sharpest.

    As in tomography: seen from the right angle, words fall into few dense rows. A page that is
    already straight stays as it is.
    """
    out: list[Word] = []
    for page in sorted({w.page for w in words}):
        mine = [w for w in words if w.page == page]
        out += _straight(mine) if len(mine) >= _FEWEST_WORDS else mine
    return out


def _straight(words: list[Word]) -> list[Word]:
    # Words that a reader returned as one phrase share a box height and move as one.
    first = [i == 0 or not _one_phrase(words[i - 1], w) for i, w in enumerate(words)]
    phrase = np.cumsum(first) - 1
    x = np.array([(w.x0 + w.x1) / 2 for w in words])
    x = (np.bincount(phrase, x) / np.bincount(phrase))[phrase]
    y = np.array([(w.top + w.bottom) / 2 for w in words])
    height = float(np.median([w.bottom - w.top for w in words]))
    if height <= 0:
        return words

    # How many words share a level, smoothed: the sum over all pairs, taken from a histogram.
    fine = _LEVEL_BINS / height
    reach = np.arange(-4 * _LEVEL_BINS, 4 * _LEVEL_BINS + 1) / (0.25 * _LEVEL_BINS)
    kernel = np.exp(-0.5 * reach**2)

    def sharpness(slope: float) -> float:
        level = (y - slope * (x - 0.5)) * fine
        counts = np.bincount(np.round(level - level.min()).astype(np.intp)).astype(np.float64)
        return float(counts @ np.convolve(counts, kernel)[len(reach) // 2 :][: len(counts)])

    slopes = np.linspace(-_MAX_SLOPE, _MAX_SLOPE, 61)
    found = np.array([sharpness(s) for s in slopes])
    best = int(found.argmax())
    if found[best] < _SHARPER * sharpness(0.0):
        return words
    shift = slopes[best] * (x - 0.5)
    # Words of one row also get one height, since photos make them dance.
    return [
        replace(w, top=c - s - height / 2, bottom=c - s + height / 2)
        for w, c, s in zip(words, y, shift, strict=True)
    ]


def _one_phrase(before: Word, word: Word) -> bool:
    letter = (before.x1 - before.x0) / max(1, len(before.text))
    near = 0 <= word.x0 - before.x1 < _GAP_IN_CHARS * letter
    return near and (word.top, word.bottom) == (before.top, before.bottom)


def _letter(line: Line) -> float:
    """Typical width of one character, in page widths."""
    return sum(w.x1 - w.x0 for w in line.words) / max(1, sum(len(w.text) for w in line.words))


def phrases(line: Line) -> list[list[Word]]:
    """Words of a line, split where the gap is wider than a space."""
    size, out = _letter(line), [[line.words[0]]]
    for before, word in pairwise(line.words):
        if word.x0 - before.x1 > _GAP_IN_CHARS * size:
            out.append([word])
        else:
            out[-1].append(word)
    return out


def _edges(line: Line) -> tuple[F32, F32]:
    parts = phrases(line)
    return (
        np.array([p[0].x0 for p in parts], dtype=np.float32),
        np.array([p[-1].x1 for p in parts], dtype=np.float32),
    )


def _aligned(a: tuple[F32, F32], b: tuple[F32, F32], slack: float) -> tuple[float, float]:
    """Share of the phrases of ``a`` that start, or start or end, where one of ``b`` does."""
    starts = np.abs(a[0][:, None] - b[0][None]).min(1) < slack
    ends = np.abs(a[1][:, None] - b[1][None]).min(1) < slack
    return float(starts.mean()), float((starts | ends).mean())


def _own(line: Line, median: float) -> list[float]:
    parts = phrases(line)
    texts = [w.text for w in line.words]
    numbers = [bool(_NUMBER.match(p[-1].text) or _NUMBER.match(p[0].text)) for p in parts]
    gaps = [b[0].x0 - a[-1].x1 for a, b in pairwise(parts)]
    joined = "".join(texts)
    return [
        min(len(parts), 10) / 10,
        float(len(parts) == 1),
        sum(numbers) / len(parts),
        float(numbers[-1]),
        float(numbers[0]),
        line.words[0].x0,
        line.words[-1].x1,
        sum(p[-1].x1 - p[0].x0 for p in parts),
        max(gaps, default=0.0),
        min(len(line.words), 20) / 20,
        min((line.bottom - line.top) / max(median, 1e-6), 3),
        sum(c.isdigit() for c in joined) / max(1, len(joined)),
        sum(c.isupper() for c in joined) / max(1, len(joined)),
        float(joined.endswith(":")),
        float(any(t.endswith(":") for t in texts[:-1])),
        line.top,
    ]


OWN, PAIR = 16, 6


def describe_lines(lines: Sequence[Line]) -> F32:
    """(lines x inputs): what a line looks like and how it lines up with its neighbours."""
    n = len(lines)
    out = np.zeros((n, OWN * (2 * AROUND + 1) + PAIR * 2 * AROUND), dtype=np.float32)
    if not n:
        return out
    median = float(np.median([ln.bottom - ln.top for ln in lines]))
    own = np.array([_own(ln, median) for ln in lines], dtype=np.float32)
    edges = [_edges(ln) for ln in lines]
    for i, line in enumerate(lines):
        at = 0
        for step in range(-AROUND, AROUND + 1):
            j = i + step
            if 0 <= j < n and lines[j].page == line.page:
                out[i, at : at + OWN] = own[j]
            at += OWN
        for step in (*range(-AROUND, 0), *range(1, AROUND + 1)):
            j = i + step
            if 0 <= j < n and lines[j].page == line.page:
                slack = 1.2 * _letter(line)
                there, back = (
                    _aligned(edges[i], edges[j], slack),
                    _aligned(edges[j], edges[i], slack),
                )
                distance = abs(lines[j].top - line.top) / max(median, 1e-6)
                same = float(len(edges[i][0]) == len(edges[j][0]))
                out[i, at : at + PAIR] = (*there, *back, min(distance, 12) / 12, same)
            at += PAIR
    return out


@dataclass(frozen=True)
class TableModel:
    mean: F32
    std: F32
    layers: list[tuple[F32, F32]]
    #: Score for each role after each other role.
    follow: F32
    #: Cost of a column, of a word that is cut, and of a cut at a plain space.
    #: A gap left in a cell costs 1.
    column: float = 0.6
    cut: float = 8.0
    split: float = 0.6
    #: Worth of the change from a number to a word inside a phrase, as a share of a gap.
    change: float = 0.5

    def scores(self, x: F32) -> F32:
        h = (x - self.mean) / self.std
        for k, (w, b) in enumerate(self.layers):
            h = h @ w + b
            if k + 1 < len(self.layers):
                h = np.maximum(h, 0)
        h = h - h.max(1, keepdims=True)
        return np.asarray(h - np.log(np.exp(h).sum(1, keepdims=True)), dtype=np.float32)

    def roles(self, lines: Sequence[Line]) -> list[str]:
        """The most likely sequence of parts, page by page."""
        out: list[str] = []
        if not lines:
            return out
        scores = self.scores(describe_lines(lines))
        pages = np.array([ln.page for ln in lines])
        for page in np.unique(pages):
            s = scores[pages == page]
            best, back = s[0] + self.follow[0], []
            for row in s[1:]:
                step = best[:, None] + self.follow
                back.append(step.argmax(0))
                best = step.max(0) + row
            path = [int(best.argmax())]
            for b in reversed(back):
                path.append(int(b[path[-1]]))
            out += [ROLES[p] for p in reversed(path)]
        return out


def model_to_json(model: TableModel) -> dict[str, Any]:
    def packed(a: F32) -> dict[str, Any]:
        half = np.asarray(a, dtype=np.float16)
        return {"shape": list(a.shape), "float16": base64.b64encode(half.tobytes()).decode()}

    return {
        "roles": list(ROLES),
        "mean": packed(model.mean),
        "std": packed(model.std),
        "layers": [[packed(w), packed(b)] for w, b in model.layers],
        "follow": packed(model.follow),
        "costs": [model.column, model.cut, model.split, model.change],
    }


def model_from_json(data: dict[str, Any]) -> TableModel:
    def full(d: dict[str, Any]) -> F32:
        raw = np.frombuffer(base64.b64decode(d["float16"], validate=True), dtype=np.float16)
        out = raw.reshape([int(n) for n in d["shape"]]).astype(np.float32)
        if not np.isfinite(out).all():
            raise ValueError("tables: weights must be finite")
        return out

    if data.get("roles") != list(ROLES):
        raise ValueError("tables: model names other roles than this worker")
    layers = [(full(w), full(b)) for w, b in data["layers"]]
    if layers[0][0].shape[0] != OWN * (2 * AROUND + 1) + PAIR * 2 * AROUND:
        raise ValueError("tables: model reads other inputs than this worker")
    costs = [float(c) for c in data["costs"]]
    return TableModel(full(data["mean"]), full(data["std"]), layers, full(data["follow"]), *costs)


@lru_cache(maxsize=1)
def shipped_model() -> TableModel:
    return model_from_json(json.loads(MODEL_PATH.read_text()))


def cuts(lines: Sequence[Line], model: TableModel) -> list[float]:
    """Positions between columns: the cheapest description of these lines."""
    parts = [phrases(line) for line in lines]
    spots = {(a.x1 + b.x0) / 2 for ln in lines for a, b in pairwise(ln.words)}
    if not spots:
        return []
    # Only places between two words of some line can be a cut; the ends close the list.
    grid = np.array([-1.0, *sorted(spots), 2.0])
    if len(grid) > _MOST_SPOTS:
        grid = grid[np.unique(np.linspace(0, len(grid) - 1, _MOST_SPOTS).astype(int))]
    crossing = np.zeros(len(grid))
    #: Worth of the gaps that begin at one spot and end at another.
    gaps = np.zeros((len(grid), len(grid)))
    for line, own in zip(lines, parts, strict=True):
        for word in line.words:
            crossing[(grid > word.x0 + 1e-4) & (grid < word.x1 - 1e-4)] += model.cut
        wide = [(a[-1], b[0], 1.0) for a, b in pairwise(own)]
        for part in own:
            for before, word in pairwise(part):
                if _changes(before, word):
                    # "2 Coffee": a number next to a word is part of a gap. One such line proves
                    # nothing, several in the same place are a column.
                    wide.append((before, word, model.change))
                else:
                    crossing[(grid >= before.x1) & (grid <= word.x0)] += model.split
        for before, word, worth in wide:
            gaps[np.searchsorted(grid, before.x1), np.searchsorted(grid, word.x0) - 1] += worth
    # left[a, b]: gaps that lie wholly between the cuts a and b, so no column explains them.
    left = np.cumsum(np.cumsum(gaps[::-1], axis=0)[::-1], axis=1)
    end = len(grid) - 1
    cost = np.full(len(grid), np.inf)
    came = np.zeros(len(grid), dtype=int)
    cost[0] = 0
    for b in range(1, len(grid)):
        total = cost[:b] + left[np.arange(b) + 1, b - 1] + model.column
        came[b] = int(total.argmin())
        cost[b] = total[came[b]] + (crossing[b] if b < end else 0)
    found, b = [], end
    while came[b] > 0:
        b = int(came[b])
        found.append(b)
    words = [w for ln in lines for w in ln.words]
    return [_centre(words, float(grid[b])) for b in reversed(found)]


def _changes(before: Word, word: Word) -> bool:
    """A number followed by a real word, not by a unit such as "kg"."""
    letters = sum(c.isalpha() for c in word.text)
    return bool(_NUMBER.match(before.text)) and letters >= _WORD_LETTERS


def _centre(words: Sequence[Word], at: float) -> float:
    """The middle of the free stretch a cut lies in."""
    low = max((w.x1 for w in words if w.x1 <= at), default=at)
    high = min((w.x0 for w in words if w.x0 >= at), default=at)
    return (low + high) / 2


def find_tables(blocks: Iterable[BlockLike], model: TableModel) -> list[Table]:
    """Tables of a document. Words and boxes are where they stand on the page, not straightened."""
    words = sorted(blocks_to_words(blocks), key=lambda w: w.page)
    straight = straighten(words)
    lines = group_lines(straight)
    placed = {id(s): w for s, w in zip(straight, words, strict=True)}
    out = []
    for table in tables_of(lines, model.roles(lines), model):
        rows = [[[placed[id(w)] for w in cell] for cell in row] for row in table.rows]
        out.append(replace(table, rows=rows, box=_box(rows)))
    return out


def _box(rows: list[list[list[Word]]]) -> tuple[float, float, float, float]:
    words = [w for row in rows for cell in row for w in cell]
    return (
        min(w.x0 for w in words),
        min(w.top for w in words),
        max(w.x1 for w in words),
        max(w.bottom for w in words),
    )


def tables_of(lines: Sequence[Line], roles: Sequence[str], model: TableModel) -> list[Table]:
    groups: list[list[int]] = []
    for i, role in enumerate(roles):
        if role in ("text", "sum"):
            continue
        fresh = (
            not groups
            or groups[-1][-1] != i - 1
            or lines[i].page != lines[i - 1].page
            or (role == "head" and roles[i - 1] != "head")
        )
        if fresh:
            groups.append([i])
        else:
            groups[-1].append(i)
    out = []
    for group in groups:
        if not any(roles[i] == "row" for i in group):
            continue
        at = cuts([lines[i] for i in group], model)
        if not at:
            continue
        rows: list[list[list[Word]]] = []
        heads = 0
        for i in group:
            cells: list[list[Word]] = [[] for _ in range(len(at) + 1)]
            for word in lines[i].words:
                cells[int(np.searchsorted(at, (word.x0 + word.x1) / 2))].append(word)
            joins = roles[i] == "more" or (roles[i] == "head" and heads)
            if joins and rows:
                rows[-1] = [a + b for a, b in zip(rows[-1], cells, strict=True)]
                continue
            rows.append(cells)
            heads += roles[i] == "head"
        out.append(Table(lines[group[0]].page, _box(rows), rows, heads, tuple(at)))
    return out
