# SPDX-FileCopyrightText: 2026 Thomas Faust
# SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
"""Prism's fusion path: one small network over format, layout, wording and confirmed examples.

A field is matched with the words left of and above an option by learned projections of character
n-grams (and optionally of the shared E5 vectors), so wordings are learned from data instead of
being listed in code. Everything runs in NumPy; there is no other runtime.
"""

from __future__ import annotations

import hashlib
import re
from collections.abc import Sequence
from dataclasses import dataclass
from functools import lru_cache
from typing import Protocol

import numpy as np
import numpy.typing as npt

from .options import ELIGIBLE, KINDS, Option

F32 = npt.NDArray[np.float32]
HASH_DIM = 4096
FIELD_TYPES = ("date", "currency", "number", "text")

STATIC_FEATURES: tuple[str, ...] = (
    *(f"kind_{k}" for k in KINDS),
    "marked",
    "x",
    "y",
    "width",
    "first_page",
    "last_page",
    "height_rel",
    "length",
    "words",
    "digit_share",
    "upper_share",
    "column",
    "line_top",
    "has_left",
    "has_above",
    "left_length",
    "left_has_digit",
    "above_has_digit",
    "repeats",
    "amount_rank",
    "amount_max",
    "amount_last",
    "date_first",
    "date_last",
)
PAIR_FEATURES: tuple[str, ...] = (
    *(f"type_{t}" for t in FIELD_TYPES),
    "lex_left",
    "lex_above",
    "lex_left_rank",
    "lex_above_rank",
    "lex_value",
    "ex_count",
    "ex_left",
    "ex_above",
    "ex_context",
    "ex_context_rank",
    "ex_shape",
    "ex_place",
    "ex_same_value",
)
FEATURES = STATIC_FEATURES + PAIR_FEATURES
NULL_FEATURES: tuple[str, ...] = (
    "bias",
    *(f"type_{t}" for t in FIELD_TYPES),
    "options",
    "best_lex",
    "ex_count",
    "best_ex_context",
)
#: Learned matches appended to FEATURES as network input, per embedding view.
#: Similarity of two names (character n-grams) from which they count as the same field.
FAMILIAR = 0.6
MATCHES = ("left", "above", "value", "context")


@lru_cache(maxsize=400_000)
def _bucket(gram: str) -> int:
    digest = hashlib.blake2b(gram.encode(), digest_size=4).digest()
    return int.from_bytes(digest, "little") % HASH_DIM


@lru_cache(maxsize=60_000)
def ngrams(text: str) -> tuple[npt.NDArray[np.int32], F32]:
    """Character 3- to 5-grams of a text as hashed positions with L2-normalised counts."""
    s = f" {re.sub(r'\s+', ' ', re.sub(r'\d', '0', text.casefold())).strip() or '-'} "
    counts: dict[int, float] = {}
    for n in (3, 4, 5):
        for i in range(len(s) - n + 1):
            b = _bucket(s[i : i + n])
            counts[b] = counts.get(b, 0.0) + 1.0
    index = np.fromiter(counts, dtype=np.int32, count=len(counts))
    value = np.fromiter(counts.values(), dtype=np.float32, count=len(counts))
    norm = float(np.linalg.norm(value))
    return index, value / norm if norm else value


@dataclass(frozen=True)
class Grams:
    """N-gram vectors of many texts, each distinct text stored once."""

    which: npt.NDArray[np.intp]
    start: npt.NDArray[np.intp]
    index: npt.NDArray[np.int32]
    value: F32

    @classmethod
    def of(cls, texts: Sequence[str]) -> Grams:
        order = {t: i for i, t in enumerate(dict.fromkeys(texts))}
        parts = [ngrams(t) for t in order]
        sizes = [len(i) for i, _ in parts]
        return cls(
            which=np.array([order[t] for t in texts], dtype=np.intp),
            start=np.cumsum([0, *sizes[:-1]], dtype=np.intp) if parts else np.zeros(0, np.intp),
            index=np.concatenate([i for i, _ in parts]) if parts else np.zeros(0, np.int32),
            value=np.concatenate([v for _, v in parts]) if parts else np.zeros(0, np.float32),
        )

    def take(self, rows: npt.NDArray[np.intp]) -> Grams:
        return Grams(self.which[rows], self.start, self.index, self.value)

    def dot(self, matrix: F32) -> F32:
        """Rows times ``matrix`` (HASH_DIM x k). Every text has at least one n-gram."""
        if not len(self.which):
            return np.zeros((0, matrix.shape[1]), dtype=np.float32)
        products = matrix[self.index] * self.value[:, None]
        return np.asarray(np.add.reduceat(products, self.start, axis=0)[self.which])


def dense(texts: Sequence[str]) -> F32:
    out = np.zeros((len(texts), HASH_DIM), dtype=np.float32)
    for row, text in enumerate(texts):
        index, value = ngrams(text)
        out[row, index] = value
    return out


def tail(text: str, words: int = 5) -> str:
    return " ".join(text.split()[-words:])


def shape(text: str) -> str:
    s = re.sub(r"\d", "9", text)
    s = re.sub(r"[^\W\d_]", "a", s)
    return re.sub(r"(.)\1{3,}", r"\1\1\1", s)


def amount(text: str) -> float | None:
    s = re.sub(r"[^\d.,]", "", text)
    if not s:
        return None
    if re.search(r"[.,]\d{1,2}$", s):
        head, cents = re.split(r"[.,](?=\d{1,2}$)", s)
        s = re.sub(r"[.,]", "", head) + "." + cents
    else:
        s = re.sub(r"[.,]", "", s)
    try:
        return float(s)
    except ValueError:
        return None


def _date_key(text: str) -> int | None:
    m = re.search(r"(\d{4})\D(\d{1,2})\D(\d{1,2})", text)
    if m:
        return int(m[1]) * 10000 + int(m[2]) * 100 + int(m[3])
    m = re.search(r"(\d{1,2})\D+(\d{1,2})\D+(\d{4}|\d{2})\b", text)
    if m:
        year = int(m[3]) + (2000 if len(m[3]) == 2 else 0)  # noqa: PLR2004 - two-digit year
        return year * 10000 + int(m[2]) * 100 + int(m[1])
    m = re.search(r"\b(\d{4})\b", text)
    return int(m[1]) * 10000 if m else None


@dataclass(frozen=True)
class Confirmed:
    """One value a person confirmed in another document, reduced to what the model compares."""

    left: str
    above: str
    text: str
    kind: str
    place: tuple[float, float]


@dataclass(frozen=True)
class Page:
    """Field-independent part of one document, computed once."""

    options: list[Option]
    static: F32
    lefts: list[str]
    aboves: list[str]
    left_grams: Grams
    above_grams: Grams
    value_grams: Grams
    shape_grams: Grams


def describe(options: list[Option]) -> Page:
    n = len(options)
    static = np.zeros((n, len(STATIC_FEATURES)), dtype=np.float32)
    col = {name: i for i, name in enumerate(STATIC_FEATURES)}
    if n:
        boxes = np.array([o.box for o in options], dtype=np.float32)
        pages = np.array([o.page for o in options])
        heights = boxes[:, 3] - boxes[:, 1]
        counts: dict[str, int] = {}
        for o in options:
            counts[o.text] = counts.get(o.text, 0) + 1
        for i, o in enumerate(options):
            size = max(1, len(o.text))
            static[i, col[f"kind_{o.kind}"]] = 1
            static[i, col["marked"]] = o.marked
            static[i, col["length"]] = min(size, 60) / 60
            static[i, col["words"]] = min(o.text.count(" "), 8) / 8
            static[i, col["digit_share"]] = sum(c.isdigit() for c in o.text) / size
            static[i, col["upper_share"]] = sum(c.isupper() for c in o.text) / size
            static[i, col["column"]] = min(o.column, 5) / 5
            static[i, col["has_left"]] = bool(o.left)
            static[i, col["has_above"]] = bool(o.above)
            static[i, col["left_length"]] = min(len(o.left), 80) / 80
            static[i, col["left_has_digit"]] = any(c.isdigit() for c in o.left)
            static[i, col["above_has_digit"]] = any(c.isdigit() for c in o.above)
            static[i, col["repeats"]] = min(counts[o.text] - 1, 4) / 4
        static[:, col["x"]] = boxes[:, 0]
        static[:, col["y"]] = boxes[:, 1]
        static[:, col["width"]] = boxes[:, 2] - boxes[:, 0]
        static[:, col["first_page"]] = pages == 0
        static[:, col["last_page"]] = pages == pages.max()
        static[:, col["height_rel"]] = np.clip(heights / max(float(np.median(heights)), 1e-6), 0, 3)
        lines = np.array([o.line for o in options], dtype=np.float32)
        static[:, col["line_top"]] = 1 / (1 + lines)
        amounts = np.array(
            [(amount(o.text) or 0.0) if o.kind == "currency" else 0.0 for o in options]
        )
        known = np.unique(amounts[amounts > 0])[::-1]
        for rank, value in enumerate(known[:20]):
            static[amounts == value, col["amount_rank"]] = 1 / (1 + rank)
        if len(known):
            static[:, col["amount_max"]] = amounts == known[0]
            last = max(i for i, o in enumerate(options) if o.kind == "currency")
            static[last, col["amount_last"]] = 1
        keys = [_date_key(o.text) if o.kind == "date" else None for o in options]
        real = sorted({k for k in keys if k is not None})
        if real:
            static[:, col["date_first"]] = [k == real[0] for k in keys]
            static[:, col["date_last"]] = [k == real[-1] for k in keys]
    lefts, aboves = [tail(o.left) for o in options], [o.above[:80] for o in options]
    return Page(
        options=options,
        static=static,
        lefts=lefts,
        aboves=aboves,
        left_grams=Grams.of(lefts),
        above_grams=Grams.of(aboves),
        value_grams=Grams.of([o.text for o in options]),
        shape_grams=Grams.of([shape(o.text) for o in options]),
    )


def eligible(options: list[Option], field_type: str) -> npt.NDArray[np.bool_]:
    kinds = ELIGIBLE.get(field_type, ELIGIBLE["text"])
    return np.array([o.kind in kinds for o in options], dtype=bool)


def _rank(score: F32) -> F32:
    order = np.argsort(-score, kind="stable")
    rank = np.empty(len(score), dtype=np.float32)
    rank[order] = np.arange(len(score))
    return np.asarray(np.where(score > 0, 1 / (1 + rank), 0), dtype=np.float32)


def pair_features(
    page: Page,
    label: str,
    field_type: str,
    confirmed: Sequence[Confirmed],
    rows: npt.NDArray[np.intp],
) -> tuple[F32, F32]:
    """(eligible options x FEATURES, NULL_FEATURES) for one field."""
    n = len(rows)
    out = np.zeros((n, len(PAIR_FEATURES)), dtype=np.float32)
    col = {name: i for i, name in enumerate(PAIR_FEATURES)}
    if field_type in FIELD_TYPES:
        out[:, col[f"type_{field_type}"]] = 1
    query = dense([label]).T
    near_left, near_above = page.left_grams.take(rows), page.above_grams.take(rows)
    left, above = near_left.dot(query)[:, 0], near_above.dot(query)[:, 0]
    out[:, col["lex_left"]], out[:, col["lex_above"]] = left, above
    if n:
        out[:, col["lex_left_rank"]], out[:, col["lex_above_rank"]] = _rank(left), _rank(above)
    out[:, col["lex_value"]] = page.value_grams.take(rows).dot(query)[:, 0]
    best_context = 0.0
    if confirmed and n:
        lefts = near_left.dot(dense([tail(c.left) for c in confirmed]).T)
        aboves = near_above.dot(dense([c.above[:80] for c in confirmed]).T)
        shapes = page.shape_grams.take(rows).dot(dense([shape(c.text) for c in confirmed]).T)
        # An example says on which side its label stands; the better side counts.
        has_left = np.array([bool(c.left) for c in confirmed])
        has_above = np.array([bool(c.above) for c in confirmed])
        lefts, aboves = lefts * has_left, aboves * has_above
        context = np.maximum(lefts, aboves)
        places = np.array([c.place for c in confirmed], dtype=np.float32)
        here = page.static[rows][:, [STATIC_FEATURES.index("x"), STATIC_FEATURES.index("y")]]
        distance = np.linalg.norm(here[:, None, :] - places[None, :, :], axis=2)
        out[:, col["ex_count"]] = min(len(confirmed), 3) / 3
        out[:, col["ex_left"]], out[:, col["ex_above"]] = lefts.max(1), aboves.max(1)
        out[:, col["ex_context"]] = context.max(1)
        # Ties between options with the same label are broken by the form of the value.
        out[:, col["ex_context_rank"]] = _rank(context.max(1) + 0.1 * shapes.max(1))
        out[:, col["ex_shape"]] = shapes.max(1)
        out[:, col["ex_place"]] = np.exp(-6 * distance.min(1))
        known = {"".join(c.text.split()).casefold() for c in confirmed}
        out[:, col["ex_same_value"]] = [
            "".join(page.options[i].text.split()).casefold() in known for i in rows
        ]
        best_context = float(context.max())
    null = np.zeros(len(NULL_FEATURES), dtype=np.float32)
    null[0] = 1
    if field_type in FIELD_TYPES:
        null[1 + FIELD_TYPES.index(field_type)] = 1
    null[5] = np.log1p(n) / 8
    null[6] = max(float(left.max()), float(above.max())) if n else 0
    null[7] = min(len(confirmed), 3) / 3
    null[8] = best_context
    return np.concatenate([page.static[rows], out], axis=1), null


class Vectors(Protocol):
    """Rows of vectors that can be multiplied: ``Grams`` or a plain array."""

    def dot(self, matrix: F32, /) -> F32: ...


@dataclass(frozen=True)
class FusionModel:
    """Weights. ``views`` maps an embedding view ("grams", "e5") to its projection matrices."""

    mean: F32
    std: F32
    views: dict[str, dict[str, F32]]
    hidden: F32
    hidden_bias: F32
    out: F32
    null: F32
    calib_a: float
    calib_b: float
    accept: float | None
    review: float
    #: Field names the model was trained on, and the stricter limit for all other names.
    names: tuple[str, ...] = ()
    accept_unfamiliar: float | None = None

    def familiar(self, label: str) -> bool:
        """Whether training covered a field of (nearly) this name."""
        if not self.names:
            return False
        near = Grams.of(self.names).dot(dense([label]).T)
        return bool(near.max() >= FAMILIAR)

    def decide(self, label: str, confidence: float, examples: int) -> str:
        """accept, review or none. A name the model does not know is never accepted on its own:
        its confidence was measured on known fields and says little about new ones."""
        limit = self.accept
        if not self.familiar(label):
            limit = self.accept_unfamiliar if examples else None
        if limit is not None and confidence >= limit:
            return "accept"
        return "review" if confidence >= self.review else "none"

    def matches(self, view: str, query: F32, left: Vectors, above: Vectors, value: Vectors) -> F32:
        """Learned similarity of a field with each option's surroundings and value."""
        w = self.views[view]
        # A field is one vector, so the projections collapse to one direction per comparison.
        context = (w["context"] @ (query @ w["query"]))[:, None]
        content = (w["value"] @ (query @ w["query_value"]))[:, None]
        s_left, s_above = left.dot(context)[:, 0], above.dot(context)[:, 0]
        return np.stack(
            [s_left, s_above, value.dot(content)[:, 0], np.maximum(s_left, s_above)], axis=1
        )

    def posterior(self, features: F32, matches: Sequence[F32], null: F32) -> F32:
        """(options + 1,) probabilities; the last entry means the value is not in the document."""
        x = np.concatenate([(features - self.mean) / self.std, *matches], axis=1)
        h = np.maximum(x @ self.hidden + self.hidden_bias, 0)
        logits = np.append(h @ self.out, float(null @ self.null))
        e = np.exp(logits - logits.max())
        return np.asarray(e / e.sum(), dtype=np.float32)

    def calibrate(self, probability: float) -> float:
        p = min(max(probability, 1e-7), 1 - 1e-7)
        z = self.calib_a * float(np.log(p / (1 - p))) + self.calib_b
        return float(1 / (1 + np.exp(-max(min(z, 50.0), -50.0))))
