#!/usr/bin/env python3
"""Generate all app icons for Photo Walk Bingo by Storitellah.

Design: coral rounded tile with a white 3x3 bingo grid; the centre cell is
a camera lens, one cell is checked. Run from the icons/ directory:

    python3 generate_icons.py
"""
from PIL import Image, ImageDraw

CORAL = (255, 107, 74, 255)
CORAL_DARK = (224, 78, 46, 255)
CREAM = (247, 244, 238, 255)
INK = (34, 31, 46, 255)
GREEN = (46, 158, 87, 255)


def rounded(draw, box, radius, fill):
    draw.rounded_rectangle(box, radius=radius, fill=fill)


def draw_icon(size, pad_ratio=0.0, bg_full=False):
    """Render the icon at `size`. pad_ratio adds safe-zone padding (maskable)."""
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)

    pad = int(size * pad_ratio)
    tile = (pad, pad, size - pad, size - pad)
    tile_w = size - 2 * pad

    if bg_full:
        d.rectangle((0, 0, size, size), fill=CORAL)
    else:
        rounded(d, tile, int(tile_w * 0.22), CORAL)

    # 3x3 grid of cells inside the tile
    margin = int(tile_w * 0.14)
    gap = max(2, int(tile_w * 0.045))
    grid_x0 = pad + margin
    grid_y0 = pad + margin
    grid_w = tile_w - 2 * margin
    cell = (grid_w - 2 * gap) / 3.0
    r = int(cell * 0.28)

    for row in range(3):
        for col in range(3):
            x0 = grid_x0 + col * (cell + gap)
            y0 = grid_y0 + row * (cell + gap)
            box = (x0, y0, x0 + cell, y0 + cell)
            if row == 1 and col == 1:
                # camera lens cell
                rounded(d, box, r, INK)
                cx, cy = x0 + cell / 2, y0 + cell / 2
                lens_r = cell * 0.30
                d.ellipse((cx - lens_r, cy - lens_r, cx + lens_r, cy + lens_r), fill=CREAM)
                inner = lens_r * 0.45
                d.ellipse((cx - inner, cy - inner, cx + inner, cy + inner), fill=CORAL_DARK)
            elif row == 0 and col == 2:
                # completed cell with a check
                rounded(d, box, r, GREEN)
                w = max(2, int(cell * 0.13))
                d.line(
                    [
                        (x0 + cell * 0.24, y0 + cell * 0.52),
                        (x0 + cell * 0.43, y0 + cell * 0.72),
                        (x0 + cell * 0.78, y0 + cell * 0.30),
                    ],
                    fill=CREAM,
                    width=w,
                    joint="curve",
                )
            else:
                rounded(d, box, r, CREAM)
    return img


def main():
    # Render large then downscale for crisp edges.
    big = draw_icon(1024)
    big.resize((512, 512), Image.LANCZOS).save("icon-512.png")
    big.resize((192, 192), Image.LANCZOS).save("icon-192.png")

    # Apple touch icon: opaque, no transparent corners (iOS rounds it itself)
    apple = draw_icon(1024, bg_full=True)
    apple.resize((180, 180), Image.LANCZOS).save("apple-touch-icon.png")

    # Maskable: full-bleed background, content inside the 80% safe zone
    maskable = draw_icon(1024, pad_ratio=0.11, bg_full=True)
    maskable.resize((512, 512), Image.LANCZOS).save("maskable-512.png")

    # Favicon .ico (multi-size)
    fav = draw_icon(256)
    fav.save("../favicon.ico", sizes=[(16, 16), (32, 32), (48, 48)])

    # Open Graph placeholder (1200x630)
    og = Image.new("RGBA", (1200, 630), CREAM)
    d = ImageDraw.Draw(og)
    d.rectangle((0, 0, 1200, 14), fill=CORAL)
    icon = draw_icon(720)
    og.alpha_composite(icon.resize((360, 360), Image.LANCZOS), (108, 135))
    try:
        from PIL import ImageFont
        font_big = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 84)
        font_small = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 44)
    except OSError:
        font_big = font_small = None
    d.text((540, 220), "Photo Walk", fill=INK, font=font_big)
    d.text((540, 320), "Bingo", fill=CORAL_DARK, font=font_big)
    d.text((540, 440), "by Storitellah \u00b7 storitellah.com", fill=(107, 101, 128, 255), font=font_small)
    og.convert("RGB").save("og-image.png")

    print("Icons generated.")


if __name__ == "__main__":
    main()
