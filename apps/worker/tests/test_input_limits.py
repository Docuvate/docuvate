import io

import pytest
from PIL import Image
from pypdf import PdfWriter

from docuvate_worker.domain.extract_errors import ExtractPermanentError
from docuvate_worker.infrastructure.extract_memory.input_limits import (
    DEFAULT_MAX_IMAGE_PIXELS,
    apply_image_pixel_limit,
    assert_document_within_limits,
    max_document_pages,
)


def _pdf(pages: int) -> bytes:
    writer = PdfWriter()
    for _ in range(pages):
        writer.add_blank_page(width=200, height=200)
    out = io.BytesIO()
    writer.write(out)
    return out.getvalue()


def test_page_limit_refuses_long_pdfs(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("DOCUVATE_EXTRACT_MAX_PAGES", "3")
    assert_document_within_limits(_pdf(3), "application/pdf")
    with pytest.raises(ExtractPermanentError) as exc:
        assert_document_within_limits(_pdf(4), "application/pdf")
    assert exc.value.error_type == "DocumentTooLarge"


def test_page_limit_can_be_disabled_and_ignores_images(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("DOCUVATE_EXTRACT_MAX_PAGES", "0")
    assert max_document_pages() == 0
    assert_document_within_limits(_pdf(5), "application/pdf")
    monkeypatch.setenv("DOCUVATE_EXTRACT_MAX_PAGES", "1")
    assert_document_within_limits(b"not a pdf", "image/png")


def test_image_pixel_limit(monkeypatch: pytest.MonkeyPatch) -> None:
    previous = Image.MAX_IMAGE_PIXELS
    try:
        monkeypatch.delenv("DOCUVATE_MAX_IMAGE_PIXELS", raising=False)
        assert apply_image_pixel_limit() == DEFAULT_MAX_IMAGE_PIXELS
        monkeypatch.setenv("DOCUVATE_MAX_IMAGE_PIXELS", "100")
        apply_image_pixel_limit()
        buf = io.BytesIO()
        Image.new("L", (20, 20)).save(buf, format="PNG")
        with pytest.raises(Image.DecompressionBombError):
            Image.open(io.BytesIO(buf.getvalue())).load()
    finally:
        Image.MAX_IMAGE_PIXELS = previous
