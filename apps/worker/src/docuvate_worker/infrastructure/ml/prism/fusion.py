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
from collections.abc import Mapping, Sequence
from dataclasses import dataclass, field
from functools import lru_cache
from typing import Protocol

import numpy as np
import numpy.typing as npt

from .options import ELIGIBLE, KINDS, Option, plain
from .registration import Anchors, anchors_of, closeness, expect
from .sums import SumModel

F32 = npt.NDArray[np.float32]
Logits = npt.NDArray[np.float32] | npt.NDArray[np.float64]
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
    "inner",
    "has_right",
    "has_head",
    "caption",
    "sum_total",
    "tax_total",
    "tax_base",
    "tax_part",
    "begins",
    "ends",
    "more_lines",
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
    "name_left",
    "name_above",
    "name_left_rank",
    "name_above_rank",
    "name_right",
    "about_left",
    "about_above",
    "about_value",
    "name_head",
    "ex_head",
    "ex_whole",
    "ex_page",
    "ex_agree",
    "reg_best",
    "reg_mean",
    "reg_evidence",
    "reg_fit",
    "typical",
    "typical_shape",
    "typical_words",
    "typical_same",
    "ex_extent",
)
FEATURES = STATIC_FEATURES + PAIR_FEATURES
NULL_FEATURES: tuple[str, ...] = (
    "bias",
    *(f"type_{t}" for t in FIELD_TYPES),
    "options",
    "best_lex",
    "ex_count",
    "best_ex_context",
    "best_name",
    "best_reg",
    "reg_evidence",
    "best_typical",
)
#: Features that say how an option was cut out of the page.
PRIOR_KINDS = ("inner", "begins", "ends", "more_lines")
#: Learned matches appended to the features as network input, per embedding view.
MATCHES = ("left", "above", "value", "context", "right", "head")
#: What the first fusion models were trained with. A model names its inputs in its file, so older
#: files keep working when inputs are added.
FIRST_MATCHES = MATCHES[:4]
_ADDED = {
    *NULL_FEATURES[NULL_FEATURES.index("best_name") :],
    *STATIC_FEATURES[STATIC_FEATURES.index("inner") :],
    *PAIR_FEATURES[PAIR_FEATURES.index("name_left") :],
}
FIRST_FEATURES = tuple(f for f in FEATURES if f not in _ADDED)
FIRST_NULL_FEATURES = tuple(f for f in NULL_FEATURES if f not in _ADDED)
#: Similarity of two names (character n-grams) from which they count as the same field.
FAMILIAR = 0.6
#: Similarity of two fields in the learned space from which they may share one value.
SAME_MEANING = 0.7
#: Weight of a field's description next to its name.
ABOUT_WEIGHT = 0.5
#: Amounts of a page, largest first, among which sums are looked for.
_MAX_AMOUNTS = 80
_CENT = 0.0101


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


def query_vector(label: str, about: str, together: bool) -> F32:
    """(1, HASH_DIM) for one field. The first models read name and description as one text; later
    ones weigh the description less, so a long description does not hide a short name."""
    if together or not about:
        return dense([f"{label} {about}".strip()])
    vector = dense([label]) + ABOUT_WEIGHT * dense([about])
    return np.asarray(vector / np.linalg.norm(vector), dtype=np.float32)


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


def extent_of(o: Option) -> tuple[bool, bool, int]:
    return (o.begins, o.ends, o.lines)


@dataclass(frozen=True)
class Confirmed:
    """One value a person confirmed in another document, reduced to what the model compares."""

    left: str
    above: str
    text: str
    kind: str
    place: tuple[float, float]
    head: str = ""
    page: int = 0
    #: Whether it was a part of a sentence rather than a whole phrase.
    inner: bool = False
    right_edge: float = 0.0
    #: Wordings of its document that occur once there, to lay the pages over each other.
    anchors: Anchors = field(default_factory=dict)
    #: Where it begins and ends in its phrase, and over how many lines it runs.
    extent: tuple[bool, bool, int] = (True, True, 1)

    @classmethod
    def of(cls, o: Option, anchors: Anchors | None = None) -> Confirmed:
        """An option as an example for other documents."""
        return cls(
            left=o.left,
            above=o.above,
            text=o.text,
            kind=o.kind,
            place=(o.box[0], o.box[1]),
            head=o.head,
            page=o.page,
            inner=o.inner,
            right_edge=o.box[2],
            anchors=anchors or {},
            extent=extent_of(o),
        )


@dataclass(frozen=True)
class Page:
    """Field-independent part of one document, computed once."""

    options: list[Option]
    static: F32
    lefts: list[str]
    aboves: list[str]
    left_grams: Grams
    above_grams: Grams
    right_grams: Grams
    value_grams: Grams
    shape_grams: Grams
    head_grams: Grams
    anchors: Anchors
    #: (options x 4): page, left, top, right.
    places: npt.NDArray[np.float64]


def _tax_like(base: float, part: float) -> bool:
    """Whether ``part`` is a whole or half percentage of ``base``, up to rounding to cents."""
    halves = 200 * part / base
    return 4 <= halves <= 60 and abs(halves - round(halves)) <= 200 * _CENT / base  # noqa: PLR2004


def _mark_sums(options: list[Option], static: F32, col: dict[str, int]) -> None:
    """Amounts that add up on this page, such as net, tax and total. Which field an amount
    belongs to is learned; this only states the arithmetic."""
    rows: dict[float, list[int]] = {}
    for i, o in enumerate(options):
        value = amount(o.text) if o.kind == "currency" else None
        if value:
            rows.setdefault(round(value, 2), []).append(i)
    known = np.array(sorted(rows)[-_MAX_AMOUNTS:])
    for j, base in enumerate(known):
        sums = base + known[:j]
        near = known[np.minimum(np.searchsorted(known, sums - _CENT), len(known) - 1)]
        for k in np.flatnonzero(np.abs(near - sums) <= _CENT):
            part, total = float(known[k]), float(near[k])
            static[rows[total], col["sum_total"]] = 1
            if _tax_like(float(base), part):
                static[rows[total], col["tax_total"]] = 1
                static[rows[float(base)], col["tax_base"]] = 1
                static[rows[part], col["tax_part"]] = 1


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
        captions: dict[str, int] = {}
        for o in options:
            for text in {o.left, o.above, o.head}:
                captions[text] = captions.get(text, 0) + 1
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
            static[i, col["inner"]] = o.inner
            static[i, col["has_right"]] = bool(o.right)
            static[i, col["begins"]] = o.begins
            static[i, col["ends"]] = o.ends
            static[i, col["more_lines"]] = min(o.lines - 1, 2) / 2
            static[i, col["has_head"]] = bool(o.head)
            static[i, col["caption"]] = min(captions.get(o.text, 0), 4) / 4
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
        _mark_sums(options, static, col)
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
        right_grams=Grams.of([o.right for o in options]),
        value_grams=Grams.of([o.text for o in options]),
        shape_grams=Grams.of([shape(o.text) for o in options]),
        head_grams=Grams.of([o.head for o in options]),
        anchors=anchors_of(options),
        places=np.array([(o.page, *o.box[:3]) for o in options], dtype=np.float64).reshape(-1, 4),
    )


def eligible(
    options: list[Option], field_type: str, any_form: bool = False
) -> npt.NDArray[np.bool_]:
    """Which options can answer a field. With ``any_form`` a text field may hold a date or an
    amount: who names a field often leaves its type at "text"."""
    kinds = ELIGIBLE.get(field_type, ELIGIBLE["text"])
    if any_form and kinds is ELIGIBLE["text"]:
        return np.ones(len(options), dtype=bool)
    return np.array([o.kind in kinds for o in options], dtype=bool)


def _rank(score: F32) -> F32:
    order = np.argsort(-score, kind="stable")
    rank = np.empty(len(score), dtype=np.float32)
    rank[order] = np.arange(len(score))
    return np.asarray(np.where(score > 0, 1 / (1 + rank), 0), dtype=np.float32)


def _fit_typical(
    page: Page,
    rows: npt.NDArray[np.intp],
    typical: Sequence[str],
    out: F32,
    col: Mapping[str, int],
) -> float:
    """Form and wording of the options against values the field's author gave as examples."""
    forms = page.shape_grams.take(rows).dot(dense([shape(t) for t in typical]).T).max(1)
    given = {plain(t) for t in typical}
    out[:, col["typical"]] = 1
    out[:, col["typical_shape"]] = forms
    out[:, col["typical_words"]] = page.value_grams.take(rows).dot(dense(list(typical)).T).max(1)
    out[:, col["typical_same"]] = [plain(page.options[i].text) in given for i in rows]
    return float(forms.max())


def _fit_registered(
    page: Page,
    rows: npt.NDArray[np.intp],
    confirmed: Sequence[Confirmed],
    out: F32,
    col: Mapping[str, int],
) -> tuple[float, float]:
    """Options against the place where each example's value should stand on this page."""
    expected = [
        expect(c.anchors, page.anchors, (c.page, *c.place, c.right_edge)) for c in confirmed
    ]
    there = np.stack([closeness(page.places[rows], e) for e in expected], axis=1)
    trust = np.array([e.evidence / (1 + e.evidence) for e in expected])
    alike = np.array([[page.options[i].inner == c.inner for c in confirmed] for i in rows])
    evidence = float(trust.max())
    out[:, col["reg_best"]] = there.max(1)
    out[:, col["reg_mean"]] = there.mean(1)
    out[:, col["reg_evidence"]] = evidence
    out[:, col["reg_fit"]] = (there * trust * alike).mean(1)
    return float((there * trust).max()), evidence


def pair_features(
    page: Page,
    label: str,
    field_type: str,
    confirmed: Sequence[Confirmed],
    rows: npt.NDArray[np.intp],
    about: str = "",
    typical: Sequence[str] = (),
) -> tuple[F32, F32]:
    """(eligible options x FEATURES, NULL_FEATURES) for one field. ``typical`` holds values the
    author of the field gave as examples; they come from no document."""
    n = len(rows)
    out = np.zeros((n, len(PAIR_FEATURES)), dtype=np.float32)
    col = {name: i for i, name in enumerate(PAIR_FEATURES)}
    if field_type in FIELD_TYPES:
        out[:, col[f"type_{field_type}"]] = 1
    query = dense([f"{label} {about}".strip()]).T
    near_left, near_above = page.left_grams.take(rows), page.above_grams.take(rows)
    left, above = near_left.dot(query)[:, 0], near_above.dot(query)[:, 0]
    out[:, col["lex_left"]], out[:, col["lex_above"]] = left, above
    if n:
        out[:, col["lex_left_rank"]], out[:, col["lex_above_rank"]] = _rank(left), _rank(above)
    values = page.value_grams.take(rows)
    out[:, col["lex_value"]] = values.dot(query)[:, 0]
    name = dense([label]).T
    name_left, name_above = near_left.dot(name)[:, 0], near_above.dot(name)[:, 0]
    out[:, col["name_left"]], out[:, col["name_above"]] = name_left, name_above
    out[:, col["name_right"]] = page.right_grams.take(rows).dot(name)[:, 0]
    near_head = page.head_grams.take(rows)
    out[:, col["name_head"]] = near_head.dot(name)[:, 0]
    if n:
        out[:, col["name_left_rank"]] = _rank(name_left)
        out[:, col["name_above_rank"]] = _rank(name_above)
    if about:
        text = dense([about]).T
        out[:, col["about_left"]] = near_left.dot(text)[:, 0]
        out[:, col["about_above"]] = near_above.dot(text)[:, 0]
        out[:, col["about_value"]] = values.dot(text)[:, 0]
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
        same_head = near_head.dot(dense([c.head for c in confirmed]).T)
        out[:, col["ex_head"]] = (same_head * [bool(c.head) for c in confirmed]).max(1)
        near = [page.options[i] for i in rows]
        whole = np.array([[o.inner == c.inner for c in confirmed] for o in near])
        paged = np.array([[o.page == c.page for c in confirmed] for o in near])
        out[:, col["ex_whole"]] = whole.mean(1)
        out[:, col["ex_page"]] = paged.mean(1)
        out[:, col["ex_extent"]] = [
            np.mean([extent_of(o) == c.extent for c in confirmed]) for o in near
        ]
        # How well label, place and extent fit all examples at once: high only where papers of one
        # layout print the value.
        fits = context * np.exp(-6 * distance) * whole * paged
        out[:, col["ex_agree"]] = fits.mean(1)
    best_reg = evidence = 0.0
    if confirmed and n and any(c.anchors for c in confirmed):
        best_reg, evidence = _fit_registered(page, rows, confirmed, out, col)
    best_typical = _fit_typical(page, rows, typical, out, col) if typical and n else 0.0
    null = np.zeros(len(NULL_FEATURES), dtype=np.float32)
    null[0] = 1
    if field_type in FIELD_TYPES:
        null[1 + FIELD_TYPES.index(field_type)] = 1
    null[5] = np.log1p(n) / 8
    null[6] = max(float(left.max()), float(above.max())) if n else 0
    null[7] = min(len(confirmed), 3) / 3
    null[8] = best_context
    null[9] = max(float(name_left.max()), float(name_above.max())) if n else 0
    null[10] = best_reg
    null[11] = evidence
    null[12] = best_typical
    return np.concatenate([page.static[rows], out], axis=1), null


def posterior(logits: Logits) -> F32:
    """(options + 1,) probabilities; the last entry means the value is not in the document."""
    full = np.append(logits, 0.0)
    e = np.exp(full - full.max())
    return np.asarray(e / e.sum(), dtype=np.float32)


def by_value(chance: F32, texts: Sequence[str]) -> F32:
    """Probability of each option's value, wherever on the page it stands.

    A number printed in the head and in the footer is one answer. Training rewards the sum over all
    places that are right, so each place alone looks less certain than the value is.
    """
    ids: dict[str, int] = {}
    group = np.array([ids.setdefault(t, len(ids)) for t in texts], dtype=np.intp)
    return np.asarray(np.bincount(group, chance)[group], dtype=np.float32)


def value_key(o: Option) -> str:
    """What a value says, however it is written: "04/10/2017" and "2017-10-04" are one day."""
    if o.kind == "currency" and (number := amount(o.text)) is not None:
        return f"={number:.2f}"
    if o.kind == "date" and (day := _date_key(o.text)) and day % 100:
        return f"@{day}"
    return plain(o.text)


def money(options: Sequence[Option], rows: npt.NDArray[np.intp]) -> npt.NDArray[np.float64]:
    """Amounts of the options, NaN for what is no amount or zero."""
    values = [amount(options[i].text) if options[i].kind == "currency" else None for i in rows]
    return np.array([v or np.nan for v in values], dtype=np.float64)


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
    #: The inputs this model was trained with, by name.
    features: tuple[str, ...] = FEATURES
    null_features: tuple[str, ...] = NULL_FEATURES
    match_names: tuple[str, ...] = MATCHES
    #: Whether its limits were measured with all fields of a document decided together.
    joint: bool = False
    #: Whether the places that print one value share its probability, see ``by_value``.
    merged: bool = False
    #: Scale, shift and limit for questions without a confirmed example, where the same
    #: probability means something else. None: the same as with examples.
    first: tuple[float, float, float | None] | None = None
    #: How much more an answer is trusted that fits the confirmed examples in label, place and
    #: extent (``ex_agree``), in logits.
    agree: float = 0.0
    #: Which fields add up, by their names. None: amounts are decided without arithmetic.
    sums: SumModel | None = None
    #: Whether it was trained with the wider set of options, see ``options_from_blocks``.
    wide: bool = False
    #: Correction of the values for fields without a confirmed example: scale, one term for each
    #: of ``PRIOR_KINDS`` and one for "not in the document". See ``without_example``.
    first_prior: tuple[float, ...] | None = None

    @property
    def reads_sentences(self) -> bool:
        """Whether the model was trained with parts of sentences as options."""
        return "inner" in self.features

    def query(self, label: str, about: str) -> F32:
        return np.asarray(query_vector(label, about, together=not self.reads_sentences)[0])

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
        if self.first is not None and not examples:
            limit = self.first[2]
        if not self.familiar(label):
            limit = self.accept_unfamiliar if examples else None
        if limit is not None and confidence >= limit:
            return "accept"
        return "review" if confidence >= self.review else "none"

    def matches(self, view: str, query: F32, sides: Mapping[str, Vectors]) -> F32:
        """Learned similarity of a field with each option's surroundings and value."""
        w = self.views[view]
        # A field is one vector, so the projections collapse to one direction per comparison.
        context = (w["context"] @ (query @ w["query"]))[:, None]
        content = (w["value"] @ (query @ w["query_value"]))[:, None]
        got = {
            side: vectors.dot(content if side == "value" else context)[:, 0]
            for side, vectors in sides.items()
        }
        got["context"] = np.maximum(got["left"], got["above"])
        return np.stack([got[name] for name in self.match_names], axis=1)

    def logits(self, features: F32, matches: Sequence[F32], null: F32) -> F32:
        """One value per option, relative to "not in the document"."""
        if self.features != FEATURES:
            features = features[:, [FEATURES.index(f) for f in self.features]]
        if self.null_features != NULL_FEATURES:
            null = null[[NULL_FEATURES.index(f) for f in self.null_features]]
        x = np.concatenate([(features - self.mean) / self.std, *matches], axis=1)
        h = np.maximum(x @ self.hidden + self.hidden_bias, 0)
        return np.asarray(h @ self.out - float(null @ self.null), dtype=np.float32)

    def without_example(self, values: F32, features: F32) -> F32:
        """Parts of sentences and text over several lines are mostly the answer where an example
        shows it. Without one they are less likely than training made them look."""
        if self.first_prior is None:
            return values
        scale, inner, front, back, lines, null = self.first_prior
        kinds = features[:, [FEATURES.index(k) for k in PRIOR_KINDS]]
        cut = inner * kinds[:, 0] + front * (1 - kinds[:, 1]) + back * (1 - kinds[:, 2])
        return np.asarray(scale * values + cut + lines * kinds[:, 3] - null, dtype=np.float32)

    def meanings(self, queries: F32) -> F32:
        """(fields x rank) learned vectors of field names, each of length one."""
        q = queries @ self.views["grams"]["query"]
        return np.asarray(q / np.maximum(np.linalg.norm(q, axis=1, keepdims=True), 1e-9))

    def alike(self, queries: F32) -> npt.NDArray[np.bool_]:
        """Which fields ask for nearly the same thing, by the learned meaning of their names."""
        q = self.meanings(queries)
        return np.asarray(q @ q.T >= SAME_MEANING)

    def calibrate(self, probability: float, examples: int = 1, agreement: float = 0.0) -> float:
        a, b = self.calib_a, self.calib_b
        if self.first is not None and not examples:
            a, b = self.first[:2]
        p = min(max(probability, 1e-7), 1 - 1e-7)
        z = a * (float(np.log(p / (1 - p))) + self.agree * agreement) + b
        return float(1 / (1 + np.exp(-max(min(z, 50.0), -50.0))))
