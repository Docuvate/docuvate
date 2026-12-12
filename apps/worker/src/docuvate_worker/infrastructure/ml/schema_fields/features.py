# SPDX-FileCopyrightText: 2026 Thomas Faust
# SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
"""Field-agnostic features of (field definition, candidate) pairs.

Every feature compares a candidate with *this* field's own definition (name, meaning, examples,
confirmed exemplars) or describes layout. That is why one model serves fields it never saw.
"""

from __future__ import annotations

import re
from dataclasses import dataclass, field

import numpy as np

from ._types import FloatArray
from .candidates import Candidate
from .encoder import TextEncoder

FEATURES = (
    "bias",
    "type_match",
    "sim_left",
    "sim_above",
    "sim_ctx",
    "sim_ctx_rank",
    "sim_value_def",
    "shape_pos",
    "shape_neg",
    "exemplar_ctx",
    "exemplar_shape",
    "exemplar_struct",
    "has_key",
    "y",
    "x",
    "first_page",
    "size_rel",
    "bold",
    "amount_rank",
    "amount_is_max",
    "has_currency",
    "date_rank",
    "value_len",
    "is_span",
    "match_x_ctx",
    "match_x_exemplar",
    "match_x_struct",
)

_CENTURY = 2000
_TWO_DIGIT_YEAR = 100

TYPE_COMPAT = {
    "text": {"text"},
    "date": {"date"},
    "currency": {"currency"},
    "number": {"currency", "text"},
}


@dataclass
class FieldDef:
    key: str
    label: str
    field_type: str
    description: str = ""
    positive_examples: list[str] = field(default_factory=list)
    negative_examples: list[str] = field(default_factory=list)
    # Values a person confirmed for this field in this tenant's documents.
    exemplars: list[Exemplar] = field(default_factory=list)


@dataclass
class Exemplar:
    context: str
    value: str
    # Layout signature of the confirmed value (see ``signature``).
    signature: tuple[float, ...] = ()


SIGNATURE = ("y", "x", "amount_rank", "date_rank", "size_rel", "bold")


def shape(value: str) -> str:
    """Character classes: digits → 9, letters → a, rest kept. Used for value-form similarity."""
    s = re.sub(r"\d", "9", value)
    s = re.sub(r"[A-Za-zÄÖÜäöüß]", "a", s)
    return re.sub(r"(a)\1{2,}", "aaa", s)


def _tail(text: str, words: int = 6) -> str:
    return " ".join(text.split()[-words:])


def _amount(value: str) -> float | None:
    s = re.sub(r"[^\d.,]", "", value)
    if re.search(r",\d{2}$", s):
        s = s.replace(".", "").replace(" ", "").replace(",", ".")
    else:
        s = s.replace(",", "").replace(" ", "")
    try:
        return float(s)
    except ValueError:
        return None


def _date_key(value: str) -> float | None:
    m = re.search(r"(\d{4})-(\d{2})-(\d{2})", value)
    if m:
        return float(m.group(1) + m.group(2) + m.group(3))
    m = re.search(r"(\d{1,2})\.(\d{1,2})\.(\d{2,4})", value)
    if m:
        y = int(m.group(3))
        y = y + _CENTURY if y < _TWO_DIGIT_YEAR else y
        return float(f"{y:04d}{int(m.group(2)):02d}{int(m.group(1)):02d}")
    m = re.search(r"(\d{4})", value)
    return float(m.group(1)) * 10000 if m else None


def _cos_max(a: FloatArray, b: FloatArray) -> FloatArray:
    if a.shape[0] == 0 or b.shape[0] == 0:
        return np.zeros(a.shape[0], dtype=np.float64)
    return np.asarray((a @ b.T).max(axis=1), dtype=np.float64)


def build_matrix(spec: FieldDef, cands: list[Candidate], encoder: TextEncoder) -> FloatArray:
    """Rows: candidates; columns: ``FEATURES``."""
    n = len(cands)
    if n == 0:
        return np.zeros((0, len(FEATURES)), dtype=np.float64)
    q = encoder.encode([f"{spec.label}. {spec.description}".strip(". ")], query=True)
    q_name = encoder.encode([spec.label], query=True)
    lefts = encoder.encode([_tail(c.left) or "-" for c in cands])
    aboves = encoder.encode([c.above or "-" for c in cands])
    values = encoder.encode([c.value for c in cands])
    sim_left = np.maximum(_cos_max(lefts, q), _cos_max(lefts, q_name))
    sim_above = np.maximum(_cos_max(aboves, q), _cos_max(aboves, q_name))
    sim_left[[not c.left for c in cands]] = 0.0
    sim_above[[not c.above for c in cands]] = 0.0
    sim_ctx = np.maximum(sim_left, sim_above)
    sim_value_def = _cos_max(values, q)

    shapes = encoder.encode([shape(c.value) for c in cands])
    pos = encoder.encode([shape(v) for v in spec.positive_examples])
    neg = encoder.encode([shape(v) for v in spec.negative_examples])
    shape_pos = _cos_max(shapes, pos)
    shape_neg = _cos_max(shapes, neg)

    if spec.exemplars:
        ex_ctx = encoder.encode([_tail(e.context) or "-" for e in spec.exemplars])
        ex_val = encoder.encode([shape(e.value) for e in spec.exemplars])
        exemplar_ctx = np.maximum(_cos_max(lefts, ex_ctx), _cos_max(aboves, ex_ctx))
        exemplar_shape = _cos_max(shapes, ex_val)
    else:
        exemplar_ctx = np.zeros(n, dtype=np.float64)
        exemplar_shape = np.zeros(n, dtype=np.float64)

    compat = TYPE_COMPAT.get(spec.field_type, {"text"})
    type_match = np.array([1.0 if c.kind in compat else 0.0 for c in cands], dtype=np.float64)
    order = np.argsort(-(sim_ctx + 0.001 * type_match))
    rank = np.empty(n, dtype=np.float64)
    rank[order] = np.arange(n)
    sim_ctx_rank = 1.0 / (1.0 + rank)

    sizes = np.array([c.size for c in cands], dtype=np.float64)
    median = float(np.median(sizes[sizes > 0])) if (sizes > 0).any() else 1.0

    amounts = [(_amount(c.value) if c.kind == "currency" else None) for c in cands]
    known = sorted({a for a in amounts if a is not None}, reverse=True)
    amount_rank = np.array(
        [1.0 / (1 + known.index(a)) if a is not None else 0.0 for a in amounts], dtype=np.float64
    )
    amount_is_max = np.array(
        [1.0 if a is not None and a == known[0] else 0.0 for a in amounts], dtype=np.float64
    )
    dates = [(_date_key(c.value) if c.kind == "date" else None) for c in cands]
    known_d = sorted({d for d in dates if d is not None})
    date_rank = np.array(
        [(known_d.index(d) + 1) / len(known_d) if d is not None else 0.0 for d in dates],
        dtype=np.float64,
    )

    m = np.zeros((n, len(FEATURES)), dtype=np.float64)
    cols = {name: i for i, name in enumerate(FEATURES)}
    m[:, cols["bias"]] = 1.0
    m[:, cols["type_match"]] = type_match
    m[:, cols["sim_left"]] = sim_left
    m[:, cols["sim_above"]] = sim_above
    m[:, cols["sim_ctx"]] = sim_ctx
    m[:, cols["sim_ctx_rank"]] = sim_ctx_rank
    m[:, cols["sim_value_def"]] = sim_value_def
    m[:, cols["shape_pos"]] = shape_pos
    m[:, cols["shape_neg"]] = shape_neg
    m[:, cols["exemplar_ctx"]] = exemplar_ctx
    m[:, cols["exemplar_shape"]] = exemplar_shape
    m[:, cols["has_key"]] = np.array([1.0 if (c.left or c.above) else 0.0 for c in cands])
    m[:, cols["y"]] = np.array([c.top for c in cands])
    m[:, cols["x"]] = np.array([c.x0 for c in cands])
    m[:, cols["first_page"]] = np.array([1.0 if c.page == 0 else 0.0 for c in cands])
    m[:, cols["size_rel"]] = np.clip(sizes / median, 0, 3) if median else 0.0
    m[:, cols["bold"]] = np.array([1.0 if c.bold else 0.0 for c in cands])
    m[:, cols["amount_rank"]] = amount_rank
    m[:, cols["amount_is_max"]] = amount_is_max
    m[:, cols["has_currency"]] = np.array([c.extras.get("has_currency", 0.0) for c in cands])
    m[:, cols["date_rank"]] = date_rank
    m[:, cols["value_len"]] = np.array([min(len(c.value), 60) / 60 for c in cands])
    m[:, cols["is_span"]] = np.array([1.0 if " " in c.value else 0.0 for c in cands])
    sigs = m[:, [cols[name] for name in SIGNATURE]]
    exemplar_sigs = [e.signature for e in spec.exemplars if len(e.signature) == len(SIGNATURE)]
    if exemplar_sigs:
        ref = np.asarray(exemplar_sigs, dtype=np.float64)
        dist = np.sqrt(((sigs[:, None, :] - ref[None, :, :]) ** 2).sum(axis=2)).min(axis=1)
        m[:, cols["exemplar_struct"]] = np.exp(-4.0 * dist)
    m[:, cols["match_x_ctx"]] = type_match * sim_ctx
    m[:, cols["match_x_exemplar"]] = type_match * exemplar_ctx
    m[:, cols["match_x_struct"]] = type_match * m[:, cols["exemplar_struct"]]
    return m


def signature(row: FloatArray) -> tuple[float, ...]:
    """Layout signature of one candidate row from ``build_matrix``."""
    cols = {name: i for i, name in enumerate(FEATURES)}
    return tuple(float(row[cols[name]]) for name in SIGNATURE)
