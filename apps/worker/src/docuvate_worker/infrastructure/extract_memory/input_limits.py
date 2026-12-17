# SPDX-FileCopyrightText: 2026 Thomas Faust
# SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0

"""Explicit size limits for untrusted documents before any parser touches them.

Together with the per-job wall-clock deadline (extract_deadline.py), the per-page raster pixel cap
(pdf_raster.py) and the isolated extract subprocess, these bound the CPU and memory one crafted
file can take. See docs/threat-model.md (G7).
"""

from __future__ import annotations

import os

from PIL import Image

from docuvate_worker.domain.extract_errors import ExtractPermanentError
from docuvate_worker.infrastructure.extractors.pdf_chunk_extract import pdf_page_count

_ENV_MAX_PAGES = "DOCUVATE_EXTRACT_MAX_PAGES"
_ENV_MAX_IMAGE_PIXELS = "DOCUVATE_MAX_IMAGE_PIXELS"
DEFAULT_MAX_PAGES = 1000
# Pillow warns above this and refuses images with more than twice as many pixels.
DEFAULT_MAX_IMAGE_PIXELS = 60_000_000
TOO_LARGE_ERROR_TYPE = "DocumentTooLarge"


def _non_negative_int(raw: str | None, fallback: int) -> int:
    if raw is None or not raw.strip():
        return fallback
    try:
        value = int(raw.strip())
    except ValueError:
        return fallback
    return value if value >= 0 else fallback


def max_document_pages() -> int:
    """0 disables the page limit."""
    return _non_negative_int(os.environ.get(_ENV_MAX_PAGES), DEFAULT_MAX_PAGES)


def apply_image_pixel_limit() -> int:
    """Sets Pillow's decompression-bomb threshold; returns the value in effect."""
    limit = _non_negative_int(os.environ.get(_ENV_MAX_IMAGE_PIXELS), DEFAULT_MAX_IMAGE_PIXELS)
    Image.MAX_IMAGE_PIXELS = limit if limit > 0 else None
    return limit


def assert_document_within_limits(content: bytes, mime_type: str) -> None:
    """Refuses documents with more pages than allowed (permanent: retrying will not help)."""
    limit = max_document_pages()
    if limit <= 0 or "pdf" not in mime_type.casefold():
        return
    pages = pdf_page_count(content)
    if pages > limit:
        raise ExtractPermanentError(
            reason=f"document has {pages} pages; the limit is {limit} ({_ENV_MAX_PAGES})",
            error_type=TOO_LARGE_ERROR_TYPE,
        )
