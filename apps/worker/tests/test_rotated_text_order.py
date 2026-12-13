# SPDX-FileCopyrightText: 2026 Thomas Faust
# SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0

"""Rotated text (table headers written bottom to top or top to bottom) keeps its reading order."""

from __future__ import annotations

from fpdf import FPDF

from docuvate_worker.infrastructure.layout.extract import extract_layout_pdf_bytes


def _pdf_with_rotated_words() -> bytes:
    pdf = FPDF(unit="pt", format="A4")
    pdf.add_page()
    pdf.set_font("Helvetica", size=12)
    # 90 degrees counter-clockwise: reads bottom to top.
    with pdf.rotation(90, x=100, y=400):
        pdf.text(100, 400, "Projected Population")
    # 90 degrees clockwise: reads top to bottom.
    with pdf.rotation(-90, x=300, y=200):
        pdf.text(300, 200, "Blood Pressure")
    pdf.text(60, 700, "Upright footer")
    return bytes(pdf.output())


def test_rotated_words_read_in_order_for_both_directions() -> None:
    document = extract_layout_pdf_bytes(_pdf_with_rotated_words())
    assert document is not None
    rotated = [
        block.text
        for page in document.pages
        for block in page.blocks
        if block.matrix is not None and abs(block.matrix[1]) > 0.05
    ]
    assert "Projected Population" in rotated
    assert "Blood Pressure" in rotated
