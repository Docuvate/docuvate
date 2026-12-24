# SPDX-FileCopyrightText: 2026 Thomas Faust
# SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0

"""A page view for an e-invoice that is only XML.

The view then goes through the same analysis as every other PDF, so search, fields and markings
work without special cases.
"""

from __future__ import annotations

import json
from pathlib import Path

from docuvate_worker.domain.e_invoice import EInvoice
from docuvate_worker.infrastructure.layout.pixel_compare import compile_typst_to_pdf_bytes

_TEMPLATE = Path(__file__).with_name("invoice.typ")
# Keeps the page view of a very long invoice within what the analysis can take.
_LINES_MAX = 1000


def render_e_invoice_pdf(invoice: EInvoice) -> bytes:
    data = invoice.model_dump(by_alias=True)
    data["hiddenLines"] = max(0, len(invoice.lines) - _LINES_MAX)
    data["lines"] = data["lines"][:_LINES_MAX]
    # The values travel as data, never as markup: ASCII-only JSON inside one string literal.
    literal = json.dumps(data).replace("\\", "\\\\").replace('"', '\\"')
    template = _TEMPLATE.read_text(encoding="utf-8")
    return compile_typst_to_pdf_bytes(f'#let d = json(bytes("{literal}"))\n{template}')
