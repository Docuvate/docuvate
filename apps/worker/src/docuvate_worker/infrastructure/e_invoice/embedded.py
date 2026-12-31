# SPDX-FileCopyrightText: 2026 Thomas Faust
# SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0

"""Finds the invoice XML inside a PDF (ZUGFeRD, Factur-X)."""

from __future__ import annotations

import io
import logging
from itertools import islice

from docuvate_worker.domain.e_invoice import EInvoice
from docuvate_worker.infrastructure.e_invoice.parse import parse_e_invoice
from docuvate_worker.infrastructure.e_invoice.validate import validate

logger = logging.getLogger(__name__)

_XML_MAX_BYTES = 30 * 1024 * 1024
_ATTACHMENTS_MAX = 50


def read_embedded_e_invoice(pdf: bytes) -> EInvoice | None:
    """The invoice embedded in a PDF. A PDF without a readable one is a normal document."""
    from pypdf import PdfReader  # noqa: PLC0415

    try:
        for attachment in islice(PdfReader(io.BytesIO(pdf)).attachment_list, _ATTACHMENTS_MAX):
            # The root element decides, not the name: it differs between versions and programs.
            if not (attachment.alternative_name or attachment.name).lower().endswith(".xml"):
                continue
            xml = attachment.content
            if len(xml) <= _XML_MAX_BYTES and (invoice := parse_e_invoice(xml, "pdf")):
                return validate(invoice, xml)
    except Exception as exc:
        # Damaged or encrypted attachments must not cost the document its page text.
        logger.warning("e_invoice_attachment_unreadable type=%s", type(exc).__name__, exc_info=exc)
    return None
