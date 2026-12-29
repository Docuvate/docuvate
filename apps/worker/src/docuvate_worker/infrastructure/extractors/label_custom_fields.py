# SPDX-FileCopyrightText: 2026 Thomas Faust
# SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0

from __future__ import annotations

import re

from docuvate_worker.domain.models import ExtractedField
from docuvate_worker.infrastructure.extractors.field_value_multiline import (
    extract_multiline_value_after_label,
)
from docuvate_worker.infrastructure.extractors.field_value_normalize import (
    strip_leading_sender_label_prefixes,
)
from docuvate_worker.infrastructure.ml.prism.options import WRITTEN_DATE


def _escape_label(label: str) -> str:
    return re.escape(label.strip())


def _label_search_variants(label: str) -> tuple[str, ...]:
    base = label.strip()
    if not base:
        return ()
    return (base,)


_DATE_TOKEN = re.compile(r"\b(\d{2}[./-]\d{2}[./-]\d{2,4})\b")
#: Currencies the app knows, written before or after an amount on the same line.
_MARK = r"(?:€|\$|£|\b(?:EUR|CHF|USD|GBP)\b)"
_MARK_BEFORE = re.compile(rf"{_MARK}[ \t]*$", re.IGNORECASE)
_MARK_AFTER = re.compile(rf"[ \t]*{_MARK}", re.IGNORECASE)
_AMOUNT_ON_LABEL_LINE = re.compile(
    r"(?i)(?:betrag|bruttobetrag|nettobetrag|summe|total|amount|gesamtbetrag)\s*[:\-\u2013\u2014]\s*"
    rf"((?:{_MARK}\s*)?"
    r"(?:[0-9]{1,3}(?:\.[0-9]{3})*,[0-9]{2}|[0-9]+[.,][0-9]{2})"
    rf"(?:[ \t]*{_MARK})?)"
)
_CURRENCY_VALUE = re.compile(
    rf"^(?:{_MARK}\s*)?"
    r"([0-9]{1,3}(?:\.[0-9]{3})*,[0-9]{2}|[0-9]+[.,][0-9]{2})"
    rf"\s*(?:{_MARK})?$",
    re.IGNORECASE,
)
_DATE_FRAGMENT = re.compile(r"^\d{1,2}[./]\d{1,2}$")


def _parse_date_field_value(raw: str) -> str | None:
    match = _DATE_TOKEN.search(raw)
    if match:
        return match.group(1)
    written = WRITTEN_DATE.search(raw)
    return written.group(0) if written else None


def _parse_currency_field_value(raw: str, *, keep_mark: bool) -> str | None:
    """The amount as written; with its currency when ``keep_mark``."""
    stripped = raw.strip()
    if not stripped or _DATE_FRAGMENT.match(stripped):
        return None
    match = _CURRENCY_VALUE.match(stripped)
    if not match:
        return None
    amount = match.group(1)
    if _DATE_FRAGMENT.match(amount):
        return None
    if re.match(r"^\d{2}[./-]\d{2}[./-]\d{2,4}$", amount):
        return None
    has_currency_hint = stripped != amount
    value = stripped if keep_mark else amount
    if re.match(r"^[0-9]{1,3}(?:\.[0-9]{3})*,[0-9]{2}$", amount):
        return value
    if re.match(r"^[0-9]+,[0-9]{2}$", amount) and has_currency_hint:
        return value
    if re.match(r"^[0-9]+[.,][0-9]{2}$", amount) and has_currency_hint:
        return value
    return None


def _is_single_line_field_type(field_type: str) -> bool:
    return field_type.strip().lower() in ("date", "currency", "number")


def _extract_inline_currency_after_label(text: str, label: str, *, keep_mark: bool) -> str | None:
    if not label.strip():
        return None
    for variant in _label_search_variants(label):
        esc = _escape_label(variant)
        pattern = (
            rf"(?i){esc}\s*(?:\([^)]+\))?\s+"
            rf"((?:{_MARK}[ \t]*)?[0-9]{{1,3}}(?:\.[0-9]{{3}})*,[0-9]{{2}}(?:[ \t]*{_MARK})?)"
        )
        match = re.search(pattern, text)
        if not match:
            continue
        parsed = _parse_currency_field_value(match.group(1), keep_mark=keep_mark)
        if parsed:
            return parsed
    return None



_DATE_NEAR_LABEL_CONFIDENCE = 0.78
_DATE_REGEX_FALLBACK_CONFIDENCE = 0.55


def _extract_inline_date_after_label(text: str, label: str) -> str | None:
    """Match ``Label 30.12.2023`` or ``Label December 30, 2023``, written without a colon."""
    if not label.strip():
        return None
    for variant in _label_search_variants(label):
        esc = _escape_label(variant)
        for label_end in re.finditer(rf"(?im)^\s*{esc}\s+(?:vom\s+)?", text):
            match = _DATE_TOKEN.match(text, label_end.end()) or WRITTEN_DATE.match(
                text, label_end.end()
            )
            if match:
                return match.group(0)
    return None


def _extract_near_label(
    text: str,
    label: str,
    stop_labels: tuple[str, ...],
    *,
    field_type: str,
) -> str | None:
    if not label.strip():
        return None
    allow_continuation = not _is_single_line_field_type(field_type)
    value: str | None = None
    for variant in _label_search_variants(label):
        value = extract_multiline_value_after_label(
            text,
            variant,
            stop_labels=stop_labels,
            max_lines=8,
            max_chars=480,
            allow_continuation=allow_continuation,
        )
        if value:
            break
    kind = field_type.strip().lower()
    if not value and kind in ("currency", "number"):
        value = _extract_inline_currency_after_label(text, label, keep_mark=kind == "currency")
    if not value and field_type.strip().lower() == "date":
        value = _extract_inline_date_after_label(text, label)
    if value:
        value = strip_leading_sender_label_prefixes(value.strip(" ."))
        if value:
            return value[:480]
    return None


def _tokenize_value_candidates(line: str) -> list[str]:
    tokens: list[str] = []
    buf: list[str] = []
    for ch in line:
        if (
            ch.isalnum()
            or ch in "./-"
            or (ch == "," and buf and any(c.isdigit() for c in buf))
        ):
            buf.append(ch)
        elif buf:
            tokens.append("".join(buf))
            buf = []
    if buf:
        tokens.append("".join(buf))
    return tokens


def _with_mark(line: str, start: int, end: int) -> str:
    """The span of an amount and the currency written next to it."""
    after = _MARK_AFTER.match(line, end)
    before = None if after else _MARK_BEFORE.search(line[:start])
    return line[before.start() if before else start : after.end() if after else end]


def _first_currency_in_value(raw: str, *, keep_mark: bool) -> str | None:
    for line in raw.splitlines():
        stripped = line.strip()
        pos = 0
        for token in _tokenize_value_candidates(stripped):
            start = stripped.index(token, pos)
            pos = start + len(token)
            parsed = _parse_currency_field_value(
                _with_mark(stripped, start, pos), keep_mark=keep_mark
            )
            if parsed:
                return parsed
    return _parse_currency_field_value(raw.strip(), keep_mark=keep_mark)


def _extract_by_type(
    text: str,
    field_type: str,
    label: str,
    stop_labels: tuple[str, ...],
) -> tuple[str | None, float]:
    field_type = field_type.strip().lower()
    near = _extract_near_label(text, label, stop_labels, field_type=field_type)
    if near:
        if field_type == "date":
            parsed = _parse_date_field_value(near)
            if parsed:
                return parsed, _DATE_NEAR_LABEL_CONFIDENCE
        elif field_type in ("currency", "number"):
            parsed = _first_currency_in_value(near, keep_mark=field_type == "currency")
            if parsed:
                return parsed, 0.78
        else:
            return near, 0.78

    if field_type == "date":
        date = re.search(r"\b(\d{2}[./-]\d{2}[./-]\d{2,4})\b", text)
        if date:
            # Bare token only: stays below workspace "normal" (0.62). Prefer near-label.
            return date.group(1), _DATE_REGEX_FALLBACK_CONFIDENCE
    if field_type in ("currency", "number"):
        labeled = _AMOUNT_ON_LABEL_LINE.search(text)
        if labeled:
            parsed = _parse_currency_field_value(
                labeled.group(1), keep_mark=field_type == "currency"
            )
            if parsed:
                return parsed, 0.6

    return None, 0.0


def _correction_anchor_labels(
    example: dict[str, str | list[str]], fallback_label: str
) -> tuple[str, ...]:
    labels: list[str] = []
    raw_label = str(example.get("label", "")).strip()
    if raw_label:
        labels.append(raw_label)
    if fallback_label.strip():
        labels.append(fallback_label.strip())
    if not labels:
        return ()
    variants: list[str] = []
    for label in labels:
        variants.extend(_label_search_variants(label))
    return tuple(dict.fromkeys(variants))


def _extract_from_correction_examples(
    text: str,
    field_key: str,
    field_type: str,
    examples: list[dict[str, str | list[str]]],
    *,
    fallback_label: str,
    stop_labels: tuple[str, ...],
) -> tuple[str | None, float]:
    for example in examples:
        if str(example.get("field_key", "")).strip() != field_key:
            continue
        example_type = str(example.get("field_type", field_type)).strip().lower() or field_type
        for anchor in _correction_anchor_labels(example, fallback_label):
            value = _extract_near_label(
                text,
                anchor,
                stop_labels,
                field_type=example_type,
            )
            if not value:
                continue
            if example_type == "date":
                parsed = _parse_date_field_value(value)
                if parsed:
                    return parsed, 0.88
            elif example_type in ("currency", "number"):
                parsed = _first_currency_in_value(
                    value, keep_mark=example_type == "currency"
                )
                if parsed:
                    return parsed, 0.88
            else:
                return value[:480], 0.88
    return None, 0.0


def extract_label_custom_fields(
    text: str,
    *,
    tag_name: str,
    fields: list[dict[str, str]],
    examples: list[dict[str, str | list[str]]] | None = None,
) -> list[ExtractedField]:
    normalized = text.strip()
    if not normalized or not fields:
        return []

    stop_labels = tuple(
        str(spec.get("label", spec.get("key", ""))).strip()
        for spec in fields
        if str(spec.get("key", "")).strip()
    )
    correction_examples = examples or []
    results: list[ExtractedField] = []
    for spec in fields:
        key = str(spec.get("key", "")).strip()
        label = str(spec.get("label", key)).strip()
        field_type = str(spec.get("field_type", "text"))
        if not key:
            continue
        value, confidence = _extract_by_type(normalized, field_type, label, stop_labels)
        if not value:
            value, confidence = _extract_from_correction_examples(
                normalized,
                key,
                field_type,
                correction_examples,
                fallback_label=label,
                stop_labels=stop_labels,
            )
        if not value:
            continue
        normalized_value = strip_leading_sender_label_prefixes(value)
        if not normalized_value:
            continue
        results.append(
            ExtractedField(
                key=key, value=normalized_value, confidence=round(confidence, 3)
            )
        )
    return results
