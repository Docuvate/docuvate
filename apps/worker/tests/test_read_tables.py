# SPDX-FileCopyrightText: 2026 Thomas Faust
# SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
"""Tables whose lines are missing or do not separate the cells, through the layout extraction."""

from __future__ import annotations

import pytest

from docuvate_worker.domain.layout_ir import LayoutIrCellRole, LayoutIrTable
from docuvate_worker.domain.models import ExtractionBlock
from docuvate_worker.infrastructure.layout import read_tables
from docuvate_worker.infrastructure.layout.extract import extract_layout_pdf_bytes
from docuvate_worker.infrastructure.layout.from_blocks import layout_ir_from_extraction_blocks
from tests.synthetic_layout_pdfs import _single_page_pdf, delivery_note_table_pdf

COLUMNS = (60, 330, 410, 500)
ROWS = (
    ("Leistung", "Menge", "Preis", "Betrag"),
    ("Wartung der Heizung im Keller", "2", "1.250,00", "2.500,00"),
    ("Filter", "", "4,90", "49,00"),
    ("Anfahrt und kleine Teile", "1", "35,00", "35,00"),
)


def invoice_pdf(*, across: bool = False, down: bool = False) -> bytes:
    draw = []
    for r, row in enumerate(ROWS):
        y = 600 - 20 * r
        for x, text in zip(COLUMNS, row, strict=True):
            if text:
                draw.append(f"BT /F1 10 Tf {x} {y} Td ({text}) Tj ET")
    if across:
        draw += [f"0.5 w 55 {614 - 20 * r} m 560 {614 - 20 * r} l S" for r in range(5)]
    if across and not down:
        draw += ["55 614 m 55 534 l S", "560 614 m 560 534 l S"]
    if down:
        draw += [f"{x} 614 m {x} 534 l S" for x in (55, 325, 405, 495, 560)]
    draw.append("BT /F1 10 Tf 60 700 Td (Rechnung der Stadtwerke Musterstadt) Tj ET")
    draw.append("BT /F1 10 Tf 60 480 Td (Bitte bezahlen Sie innerhalb von 14 Tagen.) Tj ET")
    return _single_page_pdf("\n".join(draw))


def tables_of(content: bytes) -> tuple[LayoutIrTable, ...]:
    ir = extract_layout_pdf_bytes(content)
    assert ir is not None
    return ir.pages[0].tables


def texts(table: LayoutIrTable) -> list[tuple[str, ...]]:
    return [tuple(cell.text for cell in row) for row in table.rows]


@pytest.mark.parametrize("across", [False, True])
def test_missing_column_lines_do_not_merge_a_row_into_one_cell(across: bool) -> None:
    (table,) = tables_of(invoice_pdf(across=across))
    assert texts(table) == list(ROWS)
    assert table.column_count == len(COLUMNS)
    heads = [{cell.cell_role for cell in row} for row in table.rows]
    assert heads == [{LayoutIrCellRole.HEADER}, {None}, {None}, {None}]


def test_an_empty_cell_keeps_its_place() -> None:
    (table,) = tables_of(invoice_pdf())
    head, row = table.rows[0], table.rows[2]
    assert [c.x for c in row] == [c.x for c in head]
    assert row[1].text == ""


def test_the_frame_of_a_ruled_table_is_kept_and_the_cells_fill_it() -> None:
    (table,) = tables_of(invoice_pdf(across=True))
    assert table.x == pytest.approx(55 / 612, abs=0.005)
    assert table.x + table.width == pytest.approx(560 / 612, abs=0.005)
    for row in table.rows:
        assert sum(c.width for c in row) == pytest.approx(table.width)
    assert sum(row[0].height for row in table.rows) == pytest.approx(table.height)


def test_fully_drawn_tables_stay_as_drawn(monkeypatch: pytest.MonkeyPatch) -> None:
    for content in (invoice_pdf(across=True, down=True), delivery_note_table_pdf()):
        both = tables_of(content)
        with monkeypatch.context() as m:
            m.setattr(read_tables, "tables_from_blocks", lambda *_: [])
            drawn = tables_of(content)
        assert both == drawn


def test_a_failing_reader_costs_no_text(monkeypatch: pytest.MonkeyPatch) -> None:
    def broken() -> None:
        raise ValueError("model file is gone")

    monkeypatch.setattr(read_tables, "shipped_model", broken)
    ir = extract_layout_pdf_bytes(invoice_pdf())
    assert ir is not None
    assert ir.pages[0].tables == ()
    assert "Filter" in {b.text for b in ir.pages[0].blocks}


def test_scanned_pages_get_tables_where_the_words_stand() -> None:
    slope = 0.04
    blocks = [
        ExtractionBlock(1, x / 612, 0.3 + 0.025 * r + slope * (x / 612), 0.0085 * len(t), 0.012, t)
        for r, row in enumerate(ROWS)
        for x, t in zip(COLUMNS, row, strict=True)
        if t
    ]
    ir = layout_ir_from_extraction_blocks(blocks)
    assert ir is not None
    (table,) = ir.pages[0].tables
    assert texts(table) == list(ROWS)
    # The box covers the crooked words, not where they would stand on a straight page.
    top, bottom = min(b.y for b in blocks), max(b.y + b.height for b in blocks)
    assert top - 0.01 < table.y < top
    assert bottom < table.y + table.height < bottom + 0.01
