# SPDX-FileCopyrightText: 2026 Thomas Faust
# SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0

"""Phone photos: EXIF orientation, colour modes and German characters with the default OCR."""

import io
import subprocess
import sys
from pathlib import Path

import pytest
from PIL import ExifTags, Image

from docuvate_worker.infrastructure.extract_memory.bounded_raster import open_image_bounded
from docuvate_worker.infrastructure.extractors.engine_availability import _cpu_supports_paddle
from docuvate_worker.infrastructure.extractors.rapidocr_engine import ocr_image_bytes
from docuvate_worker.infrastructure.layout.build import build_layout_ir

_PAGE = Path(__file__).parent / "fixtures" / "ocr" / "german_page.png"


def _page() -> Image.Image:
    with Image.open(_PAGE) as image:
        return image.convert("RGB")


def _jpeg(image: Image.Image, orientation: int | None = None) -> bytes:
    out = io.BytesIO()
    exif = Image.Exif()
    if orientation is not None:
        exif[ExifTags.Base.Orientation] = orientation
    image.save(out, format="JPEG", quality=92, exif=exif.tobytes())
    return out.getvalue()


def test_default_backend_never_imports_paddle(tmp_path: Path) -> None:
    # Paddle dies with SIGILL on CPUs without AVX2, so the default path must not load it.
    code = (
        "import sys\n"
        "from docuvate_worker.application.cpu_document_pipeline.stages import ocr_stage\n"
        "assert ocr_stage._ocr_backend() == 'rapidocr'\n"
        "ocr_stage._ocr_image(open(sys.argv[1], 'rb').read())\n"
        "assert not [m for m in sys.modules if m.split('.')[0] in ('paddle', 'paddleocr')]\n"
    )
    path = tmp_path / "photo.jpg"
    path.write_bytes(_jpeg(_page()))
    subprocess.run([sys.executable, "-c", code, str(path)], check=True, timeout=120)


@pytest.mark.parametrize("mode", ["RGB", "L", "CMYK"])
def test_reads_german_characters_in_every_jpeg_mode(mode: str) -> None:
    text, _blocks, _turns = ocr_image_bytes(_jpeg(_page().convert(mode)))
    for expected in ("Größe", "Maß", "Straße", "Überseeallee", "Kündigungsfrist"):
        assert expected in text


@pytest.mark.parametrize("orientation", [3, 6, 8])
def test_exif_photo_matches_the_upright_page(orientation: int) -> None:
    page = _page()
    stored = {
        3: Image.Transpose.ROTATE_180,
        6: Image.Transpose.ROTATE_90,
        8: Image.Transpose.ROTATE_270,
    }[orientation]
    raw = _jpeg(page.transpose(stored), orientation)

    with open_image_bounded(raw, 10_000_000) as shown:
        assert shown.size == page.size
    with open_image_bounded(raw, 10_000_000, upright=False) as pixels:
        assert pixels.size == page.transpose(stored).size

    _text, blocks, turns = ocr_image_bytes(raw)
    assert turns == (0,)
    first = next(b for b in blocks if "Maß" in b.text)
    assert first.x < 0.15
    assert first.y < 0.2

    layout = build_layout_ir(raw, "image/jpeg", blocks)
    assert layout is not None
    assert layout.pages[0].width_pt > layout.pages[0].height_pt


def test_paddle_is_only_offered_with_avx2(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr("platform.machine", lambda: "x86_64")
    cpuinfo = tmp_path / "cpuinfo"
    cpuinfo.write_text("processor\t: 0\nflags\t\t: fpu sse4_2 aes\n", encoding="utf-8")
    assert not _cpu_supports_paddle(cpuinfo)
    cpuinfo.write_text("processor\t: 0\nflags\t\t: fpu avx avx2\n", encoding="utf-8")
    assert _cpu_supports_paddle(cpuinfo)
