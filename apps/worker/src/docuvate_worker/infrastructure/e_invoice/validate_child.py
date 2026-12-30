# SPDX-FileCopyrightText: 2026 Thomas Faust
# SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0

"""Applies XML schema and compiled Schematron to one invoice, in a process of its own.

Usage: validate_child <rules directory> <invoice.xml> <schema> <xslt>...

Writes the findings as JSON to stdout. The invoice has already been read without a DTD.
"""

from __future__ import annotations

import json
import re
import sys
from collections.abc import Iterable, Iterator
from pathlib import Path
from typing import Any, cast

from lxml import etree

_SVRL = "{http://purl.oclc.org/dsdl/svrl}"
_NAMESPACE = re.compile(r"\{[^}]*\}|Q\{[^}]*\}")
_STEP_NOISE = re.compile(r"\[namespace-uri\(\)=[^\]]*\]|\*:|[A-Za-z_][\w.-]*:(?=[A-Za-z_])")
# "[BR-02]-An Invoice shall …": Factur-X names the rule only in the message.
_RULE_IN_MESSAGE = re.compile(r"^\s*\[([A-Z][A-Za-z0-9._-]{1,40})\]\s*-?\s*")
_MESSAGE_MAX = 600


def _location(text: str) -> str | None:
    steps = [step for step in _STEP_NOISE.sub("", _NAMESPACE.sub("", text)).split("/") if step]
    return "/".join(step.removesuffix("[1]") for step in steps[-3:]) or None


def _schema_findings(document: Any, schema: Path) -> Iterator[dict[str, object]]:  # noqa: ANN401
    validator = etree.XMLSchema(etree.parse(str(schema)))
    validator.validate(document)
    for error in cast("Iterable[Any]", validator.error_log):
        yield {
            "rule": "XSD",
            "severity": "error",
            "message": _NAMESPACE.sub("", error.message)[:_MESSAGE_MAX],
            "location": f"Zeile {error.line}",
        }


def _schematron_findings(invoice: Path, stylesheets: list[Path]) -> Iterator[dict[str, object]]:
    from saxonche import PySaxonProcessor  # noqa: PLC0415 (large native library)

    with PySaxonProcessor(license=False) as processor:
        xslt = processor.new_xslt30_processor()
        node = processor.parse_xml(xml_file_name=str(invoice))
        for stylesheet in stylesheets:
            transform = xslt.compile_stylesheet(stylesheet_file=str(stylesheet))
            report = etree.fromstring(transform.transform_to_string(xdm_node=node).encode())
            for failed in report.iter(f"{_SVRL}failed-assert"):
                text = failed.find(f"{_SVRL}text")
                parts = () if text is None else text.itertext()
                message = " ".join("".join(str(part) for part in parts).split())
                named = _RULE_IN_MESSAGE.match(message)
                rule = failed.get("id") or (named.group(1) if named else None)
                if named and named.group(1) == rule:
                    message = message[named.end() :]
                flag = failed.get("flag") or failed.get("role") or "fatal"
                yield {
                    "rule": rule,
                    "severity": "error" if flag in ("fatal", "error") else "warning",
                    "message": message[:_MESSAGE_MAX],
                    "location": _location(failed.get("location", "")),
                }


def main(rules: str, invoice: str, schema: str, *stylesheets: str) -> None:
    base = Path(rules)
    parser = etree.XMLParser(resolve_entities=False, no_network=True)
    document = etree.parse(invoice, parser)
    findings = list(_schema_findings(document, base / schema))
    # A file that does not follow the schema gives Schematron nothing reliable to read.
    if not findings:
        sheets = [base / sheet for sheet in stylesheets]
        findings = list(_schematron_findings(Path(invoice), sheets))
    json.dump(findings, sys.stdout)


if __name__ == "__main__":
    main(*sys.argv[1:])
