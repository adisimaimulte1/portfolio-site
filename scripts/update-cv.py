"""Render the single-page CV for the terminal. Requires PyMuPDF and Pillow."""
from pathlib import Path

import pymupdf
from PIL import Image


source = Path(__file__).resolve().parents[1] / "assets" / "adrian-contras-cv.pdf"
preview = source.with_suffix(".webp")

with pymupdf.open(source) as document:
    if len(document) != 1 or document[0].rect.width >= document[0].rect.height:
        raise ValueError("The CV must be one portrait page.")

    page = document[0]
    # Render at twice the maximum display width to keep small text sharp.
    scale = 1640 / page.rect.width
    pixels = page.get_pixmap(matrix=pymupdf.Matrix(scale, scale), alpha=False)
    image = Image.frombytes("RGB", (pixels.width, pixels.height), pixels.samples)
    image.save(preview, format="WEBP", lossless=True, method=6)
