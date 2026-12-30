# SPDX-FileCopyrightText: 2026 Thomas Faust
# SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0

"""Checks an e-invoice against the official rules of its guideline.

The rule engine runs as a child process: its memory is returned afterwards, and a crash or a
runaway rule costs this check only, never the reading of the invoice.
"""

from __future__ import annotations

import json
import logging
import os
import subprocess
import sys
import tempfile
from pathlib import Path

from defusedxml.ElementTree import fromstring

from docuvate_worker.domain.e_invoice import (
    EInvoice,
    EInvoiceRuleFinding,
    EInvoiceValidation,
)
from docuvate_worker.infrastructure.e_invoice.rule_sets import rule_sets, unchecked_reason

logger = logging.getLogger(__name__)

RULES_DIR_ENV = "DOCUVATE_E_INVOICE_RULES"
_DEFAULT_RULES_DIR = "/opt/e-invoice-rules"
_CHILD = "docuvate_worker.infrastructure.e_invoice.validate_child"
_TIMEOUT_SECONDS = 60
_FINDINGS_MAX = 50
# Beyond this the rules take minutes and gigabytes; a 25 MB invoice needed 40 s and 1 GB.
_XML_MAX_BYTES = 15 * 1024 * 1024
_LINES_MAX = 5_000


def rules_dir() -> Path:
    return Path(os.environ.get(RULES_DIR_ENV) or _DEFAULT_RULES_DIR)


def _not_checked(invoice: EInvoice, reason: str) -> EInvoice:
    result = EInvoiceValidation.model_validate({"status": "notChecked", "reason": reason})
    return invoice.model_copy(update={"validation": result})


def _run(xml: bytes, files: list[str]) -> list[EInvoiceRuleFinding]:
    with tempfile.TemporaryDirectory(prefix="e-invoice-") as directory:
        invoice = Path(directory, "invoice.xml")
        invoice.write_bytes(xml)
        done = subprocess.run(
            [sys.executable, "-m", _CHILD, str(rules_dir()), str(invoice), *files],
            capture_output=True,
            timeout=_TIMEOUT_SECONDS,
            check=True,
        )
    return [EInvoiceRuleFinding.model_validate(found) for found in json.loads(done.stdout)]


def validate(invoice: EInvoice, xml: bytes) -> EInvoice:
    """The invoice with the result of the check. `xml` is the file `parse_e_invoice` read."""
    credit_note = fromstring(xml, forbid_dtd=True).tag.endswith("}CreditNote")
    sets = rule_sets(invoice, credit_note=credit_note)
    if sets is None:
        return _not_checked(invoice, unchecked_reason(invoice))
    if len(xml) > _XML_MAX_BYTES or len(invoice.lines) > _LINES_MAX:
        return _not_checked(invoice, "tooLarge")
    try:
        findings = _run(xml, [sets.schema, *(path for _, path in sets.schematron)])
    except (OSError, subprocess.SubprocessError, ValueError) as exc:
        stderr = getattr(exc, "stderr", None)
        logger.error(  # noqa: TRY400 (a traceback would quote the invoice)
            "e_invoice_validation_failed type=%s stderr=%s",
            type(exc).__name__,
            # The last line names the error; earlier ones may quote the invoice.
            stderr.decode(errors="replace").strip().rsplit("\n", 1)[-1][:200] if stderr else None,
        )
        return _not_checked(invoice, "failed")
    findings = [
        finding.model_copy(
            update={"severity": sets.levels.get(finding.rule or "", finding.severity)}
        )
        for finding in findings
    ]
    errors = sum(finding.severity == "error" for finding in findings)
    ordered = sorted(findings, key=lambda finding: finding.severity != "error")
    result = EInvoiceValidation(
        status="invalid" if errors else "valid",
        rule_sets=["XML-Schema", *(name for name, _ in sets.schematron)],
        errors=errors,
        warnings=len(findings) - errors,
        findings=ordered[:_FINDINGS_MAX],
    )
    return invoice.model_copy(update={"validation": result})
