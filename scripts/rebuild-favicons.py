"""Rebuild favicons with a white circular disc so the dark mark stays legible on dark browser tabs."""

from pathlib import Path

from PIL import Image, ImageDraw

public = Path(__file__).resolve().parents[1] / "public"
source_path = public / "favicon-source.png"
if not source_path.exists():
    raise SystemExit(f"Missing source mark: {source_path}")
src = Image.open(source_path).convert("RGBA")


def make_icon(size: int, pad_ratio: float = 0.08) -> Image.Image:
    out = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(out)
    draw.ellipse((0, 0, size - 1, size - 1), fill=(255, 255, 255, 255))

    inset = max(1, int(size * pad_ratio))
    inner = size - inset * 2
    logo = src.resize((inner, inner), Image.Resampling.LANCZOS)
    out.alpha_composite(logo, (inset, inset))
    return out


master = make_icon(512, pad_ratio=0.06)
master.save(public / "android-chrome-512x512.png", optimize=True)
make_icon(192, pad_ratio=0.06).save(public / "android-chrome-192x192.png", optimize=True)
make_icon(180, pad_ratio=0.06).save(public / "apple-touch-icon.png", optimize=True)
make_icon(32, pad_ratio=0.05).save(public / "favicon-32x32.png", optimize=True)
make_icon(16, pad_ratio=0.04).save(public / "favicon-16x16.png", optimize=True)

ico_sizes = [16, 32, 48]
ico_images = [make_icon(s, pad_ratio=0.05 if s >= 32 else 0.04) for s in ico_sizes]
ico_images[0].save(
    public / "favicon.ico",
    format="ICO",
    sizes=[(s, s) for s in ico_sizes],
    append_images=ico_images[1:],
)

print("Favicons rebuilt with white circular background.")
