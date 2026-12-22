# SPDX-FileCopyrightText: 2026 Thomas Faust
# SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
"""Labelled-document format, group splits and views shared by the Prism trainer and benchmark."""

from __future__ import annotations

import hashlib
import json
from dataclasses import dataclass
from pathlib import Path

import numpy as np
from docuvate_worker.infrastructure.ml.prism.encoder import encoder_for
from docuvate_worker.infrastructure.ml.prism.features import (
    Array,
    DirectContext,
    direct_context,
    direct_features,
    page_geometry,
    relation_rows,
    zscore,
)
from docuvate_worker.infrastructure.ml.prism.fit import Group


@dataclass
class LabelledField:
    key: str
    label: str
    description: str
    field_type: str
    values: set[int]
    anchors: list[int]


@dataclass
class Document:
    doc_id: str
    group: str
    lang: str
    doc_type: str
    source: str
    texts: list[str]
    unit_ids: list[str]
    pages: np.ndarray
    boxes: Array
    sizes: dict[int, tuple[float, float]]
    fields: list[LabelledField]


def sha256_file(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def load(path: Path) -> list[Document]:
    """One JSON document per line; see README.md. Invalid references fail loudly."""
    docs: list[Document] = []
    for number, line in enumerate(path.read_text().splitlines(), 1):
        if not line.strip():
            continue
        raw = json.loads(line)
        ids = [str(u["id"]) for u in raw["units"]]
        if len(set(ids)) != len(ids) or not ids:
            raise ValueError(f"{path.name}:{number}: unit ids must be unique and non-empty")
        index = {u: i for i, u in enumerate(ids)}
        boxes = np.array([u["box"] for u in raw["units"]], dtype=np.float64)
        if not np.isfinite(boxes).all() or (boxes < 0).any() or (boxes > 1).any():
            raise ValueError(f"{path.name}:{number}: boxes are page-relative (0..1)")
        docs.append(
            Document(
                doc_id=str(raw["id"]),
                group=str(raw["group"]),
                lang=str(raw.get("lang", "und")),
                doc_type=str(raw.get("type", "unknown")),
                source=str(raw.get("source", "unknown")),
                texts=[str(u["text"]) for u in raw["units"]],
                unit_ids=ids,
                pages=np.array([int(u.get("page", 1)) - 1 for u in raw["units"]]),
                boxes=boxes,
                sizes={
                    int(p["page"]) - 1: (float(p["width"]), float(p["height"]))
                    for p in raw.get("page_sizes", [])
                },
                fields=[
                    LabelledField(
                        key=str(f["key"]),
                        label=str(f.get("label", f["key"])),
                        description=str(f.get("description", "")),
                        field_type=str(f.get("type", "text")),
                        values={index[u] for u in f.get("value_unit_ids", [])},
                        anchors=[index[u] for u in f.get("anchor_unit_ids", [])],
                    )
                    for f in raw["fields"]
                ],
            )
        )
    return docs


def split_groups(
    docs: list[Document], seed: int, calibration: float = 0.25
) -> tuple[list[Document], list[Document]]:
    """Fit and calibration documents from disjoint issuer/template groups."""
    groups = sorted({d.group for d in docs})
    if len(groups) < 2:
        raise ValueError("need at least two groups to split")
    order = np.random.default_rng(seed).permutation(len(groups))
    held = {groups[i] for i in order[: max(1, round(len(groups) * calibration))]}
    return [d for d in docs if d.group not in held], [d for d in docs if d.group in held]


class Views:
    """Embeds each document once."""

    def __init__(self, encoder: str) -> None:
        self.encode = encoder_for(encoder == "fixture")
        self._docs: dict[str, DirectContext] = {}
        self._queries: dict[str, Array] = {}

    def context(self, doc: Document) -> DirectContext:
        if doc.doc_id not in self._docs:
            vectors = self.encode([f"passage: {t}" for t in doc.texts])
            geometry = page_geometry(doc.pages, doc.boxes, doc.sizes)
            self._docs[doc.doc_id] = direct_context(vectors, geometry)
        return self._docs[doc.doc_id]

    def query(self, spec: LabelledField) -> Array:
        text = f"{spec.label}: {spec.description}" if spec.description.strip() else spec.label
        if text not in self._queries:
            self._queries[text] = self.encode([f"query: {text}"])[0]
        return self._queries[text]


def direct_groups(
    docs: list[Document], views: Views, columns: list[int], exclude: set[str]
) -> list[Group]:
    out: list[Group] = []
    for doc in docs:
        ctx = views.context(doc)
        for spec in doc.fields:
            if spec.key in exclude:
                continue
            rows = direct_features(ctx, views.query(spec))[:, columns]
            correct = np.zeros(len(rows), dtype=bool)
            correct[list(spec.values)] = True
            out.append(Group(rows, correct))
    return out


def relation_groups(docs: list[Document], views: Views, exclude: set[str]) -> list[Group]:
    """One choice per annotated anchor. Anchor annotations are used for fitting only."""
    out: list[Group] = []
    for doc in docs:
        ctx = views.context(doc)
        for spec in doc.fields:
            if spec.key in exclude:
                continue
            for anchor in spec.anchors:
                for page in ctx.geometry:
                    local = np.flatnonzero(page.index == anchor)
                    if not len(local) or len(page.index) < 2:
                        continue
                    rows = relation_rows(page, local)[0]
                    keep = np.arange(len(page.index)) != local[0]
                    correct = np.isin(page.index[keep], list(spec.values))
                    out.append(Group(rows[keep], correct))
    return out


def semantic_only(ctx: DirectContext, query: Array) -> Array:
    return zscore(ctx.s @ query)
