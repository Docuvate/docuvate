# SPDX-FileCopyrightText: 2026 Thomas Faust
# SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0

import json
from pathlib import Path

import pytest

from docuvate_worker.infrastructure.layout.build import build_layout_ir
from docuvate_worker.infrastructure.office import text_pages
from docuvate_worker.infrastructure.office.extract_born_digital import extract_office_born_digital

_FIXTURE = json.loads(
    (Path(__file__).parent / "fixtures" / "text_pages.json").read_text(encoding="utf-8")
)


def test_grid_matches_the_editor() -> None:
    assert _FIXTURE["grid"] == {
        "cols": text_pages.TEXT_COLS,
        "rows": text_pages.TEXT_ROWS,
        "marginX": text_pages.TEXT_MARGIN_X,
        "marginY": text_pages.TEXT_MARGIN_Y,
    }


@pytest.mark.parametrize("case", _FIXTURE["cases"], ids=lambda c: c["name"])
def test_pages_match_the_editor(case: dict[str, object]) -> None:
    text = str(case["text"]) * int(str(case.get("repeat", 1)))
    assert text_pages.paginate_text(text) == case["pages"]


def test_plain_text_gets_a_block_per_line_on_every_page() -> None:
    raw = ("\n".join(f"Zeile {n}" for n in range(1, 101))).encode()
    result = extract_office_born_digital(raw, "text/plain")
    assert result is not None
    assert len(result.blocks) == 100
    assert result.blocks[-1].page == 2
    assert all(b.y + b.height <= 1 for b in result.blocks)
    layout = build_layout_ir(raw, "text/plain", list(result.blocks))
    assert layout is not None
    assert [p.page for p in layout.pages] == [1, 2]


@pytest.mark.parametrize("encoding", ["utf-8", "utf-8-sig", "utf-16", "cp1252"])
def test_decodes_common_encodings(encoding: str) -> None:
    assert text_pages.decode_text("Größe 5 €".encode(encoding)) == "Größe 5 €"
