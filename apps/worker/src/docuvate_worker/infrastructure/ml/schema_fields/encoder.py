# SPDX-FileCopyrightText: 2026 Thomas Faust
# SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
"""Text encoders for field matching. e5 is the default; the n-gram encoder needs no weights."""

from __future__ import annotations

import hashlib
import re
from functools import lru_cache
from typing import Protocol

import numpy as np

from ._types import FloatArray


class TextEncoder(Protocol):
    name: str

    def encode(self, texts: list[str], *, query: bool = False) -> FloatArray: ...


class HashedNgramEncoder:
    """Character 3-5-grams hashed into a fixed space; L2-normalized. Deterministic, ~0 MB."""

    name = "ngram-v1"

    def __init__(self, dim: int = 2048) -> None:
        self.dim = dim

    @staticmethod
    @lru_cache(maxsize=200_000)
    def _bucket(gram: str, dim: int) -> int:
        return (
            int.from_bytes(hashlib.blake2b(gram.encode(), digest_size=4).digest(), "little") % dim
        )

    def _one(self, text: str) -> FloatArray:
        v = np.zeros(self.dim, dtype=np.float64)
        s = f" {re.sub(r'\s+', ' ', text.casefold()).strip()} "
        for n in (3, 4, 5):
            for i in range(len(s) - n + 1):
                v[self._bucket(s[i : i + n], self.dim)] += 1.0
        norm = float(np.linalg.norm(v))
        return v / norm if norm else v

    def encode(self, texts: list[str], *, query: bool = False) -> FloatArray:
        if not texts:
            return np.zeros((0, self.dim), dtype=np.float64)
        return np.stack([self._one(t) for t in texts])


class E5Encoder:
    """multilingual-e5-small (MIT, ONNX int8) via the worker's shared encoder."""

    name = "e5-small"

    def __init__(self) -> None:
        self._cache: dict[str, FloatArray] = {}

    def encode(self, texts: list[str], *, query: bool = False) -> FloatArray:
        from docuvate_worker.infrastructure.onnx_e5_encoder import (  # noqa: PLC0415 - loads ONNX
            embed_texts_onnx,
        )

        prefix = "query: " if query else "passage: "
        keys = [prefix + t for t in texts]
        missing = [k for k in dict.fromkeys(keys) if k not in self._cache]
        if missing:
            for k, vec in zip(missing, embed_texts_onnx(missing), strict=True):
                self._cache[k] = np.asarray(vec, dtype=np.float64)
        if not keys:
            return np.zeros((0, 384), dtype=np.float64)
        return np.stack([self._cache[k] for k in keys])
