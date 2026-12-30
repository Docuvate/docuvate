# SPDX-FileCopyrightText: 2026 Thomas Faust
# SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0

"""The official rules for a file that was stored before they were checked."""

from __future__ import annotations

from threading import BoundedSemaphore

from docuvate_worker.domain.e_invoice import EInvoiceValidation
from docuvate_worker.infrastructure.e_invoice.embedded import read_embedded_e_invoice
from docuvate_worker.infrastructure.e_invoice.parse import parse_e_invoice
from docuvate_worker.infrastructure.e_invoice.validate import validate
from docuvate_worker.infrastructure.office.mimes import MIME_PDF, XML_MIMES, normalize_mime

# Each check starts a process of about 200 MB; opening many invoices must not exhaust the worker.
_CONCURRENT_CHECKS = BoundedSemaphore(2)


def validate_stored_e_invoice(content: bytes, mime_type: str) -> EInvoiceValidation | None:
    """None when the file holds no e-invoice."""
    mime = normalize_mime(mime_type)
    with _CONCURRENT_CHECKS:
        if mime == MIME_PDF:
            invoice = read_embedded_e_invoice(content)
        elif mime in XML_MIMES:
            parsed = parse_e_invoice(content, "xml")
            invoice = validate(parsed, content) if parsed else None
        else:
            invoice = None
    return invoice.validation if invoice else None
