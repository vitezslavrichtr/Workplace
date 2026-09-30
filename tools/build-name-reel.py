"""Build the web versions of the About name-reel photos.

Reads every image in assets/name-reel/ (left untouched) and writes a WebP of the
same name to site/img/name-reel/. Each one keeps its aspect ratio and colour
profile, and is scaled down only to fit the 3:4 reel frame (168 x 224 CSS px) at
3x pixel density. Which images the reel shows, and in what order, is set by the
NAME_REEL list in site/index.html.

    python3 tools/build-name-reel.py
"""
from pathlib import Path

from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "assets" / "name-reel"
OUT = ROOT / "site" / "img" / "name-reel"
BOX = (168 * 3, 224 * 3)  # reel frame at 3x
QUALITY = 86

OUT.mkdir(parents=True, exist_ok=True)
for src in sorted(SRC.iterdir()):
    if src.suffix.lower() not in {".jpg", ".jpeg", ".png", ".webp"}:
        continue
    with Image.open(src) as im:
        icc = im.info.get("icc_profile")
        im = ImageOps.exif_transpose(im).convert("RGB")
        im.thumbnail(BOX, Image.LANCZOS)  # only ever shrinks, never crops
        dest = OUT / (src.stem + ".webp")
        im.save(dest, "WEBP", quality=QUALITY, method=6, icc_profile=icc)
        print(f"{src.name} -> {dest.relative_to(ROOT)} {im.size[0]}x{im.size[1]} {dest.stat().st_size // 1024} KB")
