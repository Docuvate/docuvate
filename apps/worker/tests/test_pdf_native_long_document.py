# SPDX-FileCopyrightText: 2026 Thomas Faust
# SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0

import io

import pytest
from PIL import Image
from pypdf import PdfReader, PdfWriter
from pypdf.generic import DecodedStreamObject, DictionaryObject, NameObject

from docuvate_worker.infrastructure.extractors import pdf_native


def _pdf(pages: int, words_per_page: int) -> bytes:
    blank = io.BytesIO()
    Image.new("RGB", (600, 800), "white").save(blank, format="PDF")
    template = PdfReader(blank)
    writer = PdfWriter()
    font = DictionaryObject(
        {
            NameObject("/Type"): NameObject("/Font"),
            NameObject("/Subtype"): NameObject("/Type1"),
            NameObject("/BaseFont"): NameObject("/Helvetica"),
        }
    )
    for number in range(1, pages + 1):
        page = writer.add_page(template.pages[0])
        page[NameObject("/Resources")] = DictionaryObject(
            {NameObject("/Font"): DictionaryObject({NameObject("/F1"): font})}
        )
        lines = "".join(
            f"BT /F1 8 Tf 20 {780 - 10 * line} Td (Seite{number}Wort{line}) Tj ET\n"
            for line in range(words_per_page)
        )
        content = DecodedStreamObject()
        content.set_data(lines.encode())
        page[NameObject("/Contents")] = writer._add_object(content)
    out = io.BytesIO()
    writer.write(out)
    return out.getvalue()


def test_every_word_of_a_long_document_keeps_its_place() -> None:
    native = pdf_native.try_extract_pdf_native(_pdf(pages=45, words_per_page=60))
    assert native is not None
    text, blocks = native
    assert "Seite45Wort59" in text
    assert len(blocks) == 45 * 60


def test_pages_past_the_word_limit_keep_their_text(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(pdf_native, "_MAX_NATIVE_WORD_BLOCKS", 20)
    native = pdf_native.try_extract_pdf_native(_pdf(pages=4, words_per_page=10))
    assert native is not None
    text, blocks = native
    assert "Seite4Wort9" in text
    assert [block.page for block in blocks[20:]] == [3, 4]
    assert "Seite4Wort9" in blocks[-1].text
    assert [block.block_index for block in blocks] == list(range(22))
