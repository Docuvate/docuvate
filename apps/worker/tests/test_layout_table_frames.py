# SPDX-FileCopyrightText: 2026 Thomas Faust
# SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0

"""Ruled rectangles that are no tables: page backgrounds and text boxes."""

from __future__ import annotations

from fpdf import FPDF

from docuvate_worker.infrastructure.layout.extract import extract_layout_pdf_bytes


def _page() -> FPDF:
    pdf = FPDF(unit="pt", format=(595, 842))
    pdf.add_page()
    pdf.set_font("Helvetica", size=11)
    pdf.text(80, 100, "Projektbericht")
    return pdf


def _tables(pdf: FPDF) -> int:
    layout = extract_layout_pdf_bytes(bytes(pdf.output()))
    assert layout is not None
    return sum(len(page.tables) for page in layout.pages)


def test_background_beyond_the_page_is_no_table() -> None:
    pdf = _page()
    pdf.rect(0, 0, 790, 730)
    pdf.rect(0, 730, 790, 730)
    assert _tables(pdf) == 0


def test_box_around_text_is_no_table() -> None:
    pdf = _page()
    pdf.rect(60, 80, 300, 40)
    assert _tables(pdf) == 0


def test_ruled_grid_stays_a_table() -> None:
    pdf = _page()
    for row in range(2):
        for col in range(2):
            pdf.rect(60 + col * 150, 80 + row * 30, 150, 30)
            pdf.text(70 + col * 150, 100 + row * 30, f"Z{row}{col}")
    assert _tables(pdf) == 1
