"""Makes transparent, cropped copies of Senah's hand-drawn assets for /links.

    python3 -I scripts/links-assets.py
"""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "public" / "img"
OUT = ROOT / "public" / "links"
OUT.mkdir(exist_ok=True)


def ink_to_alpha(src: Path, dst: Path, max_w: int = 1200) -> None:
    """Black ink on white → black with alpha = darkness, cropped to the ink."""
    src_img = Image.open(src).convert("RGBA")
    flat = Image.new("RGBA", src_img.size, (255, 255, 255, 255))
    flat.alpha_composite(src_img)  # sources may already be transparent (ink on clear)
    img = flat.convert("L")
    alpha = img.point(lambda v: 255 - v)
    bbox = alpha.point(lambda v: 255 if v > 24 else 0).getbbox()
    out = Image.new("RGBA", img.size, (0, 0, 0, 0))
    out.putalpha(alpha)
    out = out.crop(bbox)
    if out.width > max_w:
        out = out.resize((max_w, round(out.height * max_w / out.width)), Image.LANCZOS)
    out.save(dst, optimize=True)
    print(f"{dst.relative_to(ROOT)} {out.size}")


def whites_to_alpha(src: Path, dst: Path, max_w: int = 400) -> None:
    """Colored drawing on white → near-white pixels transparent, cropped."""
    img = Image.open(src).convert("RGBA")
    px = [
        (r, g, b, 0 if min(r, g, b) > 245 else a)
        for (r, g, b, a) in img.getdata()
    ]
    img.putdata(px)
    img = img.crop(img.getbbox())
    if img.width > max_w:
        img = img.resize((max_w, round(img.height * max_w / img.width)), Image.LANCZOS)
    img.save(dst, optimize=True)
    print(f"{dst.relative_to(ROOT)} {img.size}")


ink_to_alpha(SRC / "newsenahsig.png", OUT / "signature.png")
ink_to_alpha(SRC / "hi-index.png", OUT / "hi.png")
for i in range(1, 5):
    whites_to_alpha(SRC / "flower" / f"flower{i}.png", OUT / f"flower-{i}.png")
