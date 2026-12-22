# SPDX-FileCopyrightText: 2026 Thomas Faust
# SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
"""The shared pinned E5 encoder, batched. Texts arrive with their query:/passage: prefix."""

from __future__ import annotations

import hashlib
from collections.abc import Callable

import numpy as np

from docuvate_worker.domain.representation.constants import EMBEDDING_DIM

from .features import Array, unit_norm

_BATCH = 32


def _e5(texts: list[str]) -> Array:
    from docuvate_worker.infrastructure.onnx_e5_encoder import (  # noqa: PLC0415 - loads ONNX
        embed_texts_onnx,
    )

    unique = list(dict.fromkeys(texts))
    vectors: dict[str, Array] = {}
    for start in range(0, len(unique), _BATCH):
        batch = unique[start : start + _BATCH]
        for text, vector in zip(batch, embed_texts_onnx(batch), strict=True):
            vectors[text] = np.asarray(vector, dtype=np.float64)
    if not texts:
        return np.zeros((0, EMBEDDING_DIM))
    return unit_norm(np.stack([vectors[t] for t in texts]))


def fixture_encode(texts: list[str]) -> Array:
    """Deterministic character-trigram vectors for tests; no model, no semantic quality."""
    out = np.zeros((len(texts), EMBEDDING_DIM))
    for row, text in enumerate(texts):
        body = f" {text.split(': ', 1)[-1].casefold()} "
        for i in range(len(body) - 2):
            digest = hashlib.blake2b(body[i : i + 3].encode(), digest_size=4).digest()
            out[row, int.from_bytes(digest, "little") % EMBEDDING_DIM] += 1.0
    return unit_norm(out)


def encoder_for(fixture: bool) -> Callable[[list[str]], Array]:
    return fixture_encode if fixture else _e5
