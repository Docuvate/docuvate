# SPDX-FileCopyrightText: 2026 Thomas Faust
# SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
"""Headings, lists and running heads, named by form and place."""

from __future__ import annotations

import json

import numpy as np
import pytest

from docuvate_worker.domain.layout_ir import (
    FontWeight,
    LayoutIrBlock,
    LayoutIrPart,
    layout_ir_document_to_json,
)
from docuvate_worker.infrastructure.layout import name_parts as named_parts
from docuvate_worker.infrastructure.layout.extract import extract_layout_pdf_bytes
from docuvate_worker.infrastructure.layout.layout_ir_parse import document_from_dict
from docuvate_worker.infrastructure.layout.name_parts import name_parts
from docuvate_worker.infrastructure.ml.prism import layout
from tests.synthetic_layout_pdfs import _single_page_pdf

BODY = "Der Mieter zahlt die Miete bis zum dritten Werktag eines Monats auf das genannte Konto"


def block(text: str, y: float, *, bold: bool = False, size: float | None = 10.0) -> LayoutIrBlock:
    weight = FontWeight.BOLD if bold else FontWeight.NORMAL
    return LayoutIrBlock(
        1, 0.12, y, min(0.0085 * len(text), 0.76), 0.013, text, font_size_pt=size, weight=weight
    )


def contract(size: float | None = 10.0, *, bold: bool = True) -> list[LayoutIrBlock]:
    """Headings no larger than the text, as in most German contracts."""
    out, y = [], 0.1
    for number, title in enumerate(("Mietgegenstand", "Mietzins", "Kündigung"), start=1):
        out.append(block(f"§ {number} {title}", y, bold=bold, size=size))
        y += 0.03
        for _ in range(5):
            out.append(block(BODY, y, size=size))
            y += 0.017
        y += 0.02
    return out


def headings(blocks: list[LayoutIrBlock]) -> list[str]:
    return [b.text for b in name_parts(blocks).blocks if b.part is LayoutIrPart.HEADING]


def test_bold_headings_in_body_size_are_found() -> None:
    assert headings(contract()) == ["§ 1 Mietgegenstand", "§ 2 Mietzins", "§ 3 Kündigung"]


def test_scans_have_no_fonts_and_still_get_headings() -> None:
    found = headings(contract(size=None, bold=False))
    assert set(found) <= {"§ 1 Mietgegenstand", "§ 2 Mietzins", "§ 3 Kündigung"}
    assert len(found) >= 2


def test_every_named_block_survives_json() -> None:
    draw = [f"BT /F1 10 Tf 60 {700 - 14 * i} Td ({BODY}) Tj ET" for i in range(8)]
    ir = extract_layout_pdf_bytes(_single_page_pdf("\n".join(draw)))
    assert ir is not None
    assert None not in {b.part for b in ir.pages[0].blocks}
    again = document_from_dict(json.loads(json.dumps(layout_ir_document_to_json(ir))))
    assert [b.part for b in again.pages[0].blocks] == [b.part for b in ir.pages[0].blocks]


def test_without_the_model_blocks_stay_as_they_are(monkeypatch: pytest.MonkeyPatch) -> None:
    def broken() -> None:
        raise ValueError("model file is gone")

    monkeypatch.setattr(named_parts, "shipped_model", broken)
    blocks = contract()
    page = name_parts(blocks)
    assert page.blocks == blocks
    assert {b.part for b in page.blocks} == {None}


def test_turned_text_is_not_judged() -> None:
    turned = LayoutIrBlock(1, 0.02, 0.2, 0.02, 0.5, "Entwurf", rotation_deg=90.0)
    page = name_parts([*contract(), turned])
    assert page.blocks[-1].part is None


def test_empty_page_and_model_file_round_trip() -> None:
    model = layout.shipped_model()
    assert model.chances([]).shape == (0, len(layout.PARTS))
    data = json.loads(json.dumps(layout.model_to_json(model)))
    phrases = layout.phrases_of(contract())
    np.testing.assert_allclose(
        layout.model_from_json(data).chances(phrases), model.chances(phrases), atol=1e-6
    )
    with pytest.raises(ValueError, match="parts"):
        layout.model_from_json({**data, "parts": ["text"]})
    with pytest.raises(ValueError, match="inputs"):
        layout.model_from_json({**data, "first": data["second"]})
