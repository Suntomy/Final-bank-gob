#!/usr/bin/env python3
"""Generate Global Pilgrim PWA icons: navy field, gold arc ring, GP monogram."""
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import os

OUT = "assets"
os.makedirs(OUT, exist_ok=True)

GOLD = (217, 173, 80)
GOLD_L = (243, 212, 140)
FONT_BOLD = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"


def gradient(S):
    g = Image.new("RGBA", (S, S))
    px = g.load()
    top, bot = (13, 36, 63), (3, 11, 22)
    for y in range(S):
        t = y / (S - 1)
        row = (
            int(top[0] + (bot[0] - top[0]) * t),
            int(top[1] + (bot[1] - top[1]) * t),
            int(top[2] + (bot[2] - top[2]) * t),
            255,
        )
        for x in range(S):
            px[x, y] = row
    glow = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gd.ellipse([-S * 0.35, -S * 0.45, S * 0.75, S * 0.65], fill=(217, 173, 80, 30))
    glow = glow.filter(ImageFilter.GaussianBlur(S * 0.10))
    g.alpha_composite(glow)
    return g


def vertical_fade(S, stop=0.78):
    col = Image.new("L", (1, S))
    for y in range(S):
        col.putpixel((0, y), int(255 * max(0.0, 1.0 - (y / (S * stop)))))
    return col.resize((S, S))


def make(size, path, rounded=True):
    S = size * 4
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    bg = gradient(S)
    if rounded:
        mask = Image.new("L", (S, S), 0)
        ImageDraw.Draw(mask).rounded_rectangle(
            [0, 0, S - 1, S - 1], radius=int(S * 0.22), fill=255
        )
        img.paste(bg, (0, 0), mask)
    else:
        img.paste(bg, (0, 0))

    d = ImageDraw.Draw(img)

    # gold arc ring (open at the bottom-right)
    pad = int(S * 0.105)
    box = [pad, pad, S - pad, S - pad]
    d.ellipse(box, outline=(255, 255, 255, 26), width=int(S * 0.006))
    for i in range(250):
        a0 = -215 + i
        d.arc(box, start=a0, end=a0 + 1.5, fill=GOLD, width=int(S * 0.016))

    # monogram
    txt = "GP"
    font = ImageFont.truetype(FONT_BOLD, int(S * 0.40))
    bb = d.textbbox((0, 0), txt, font=font)
    tw, th = bb[2] - bb[0], bb[3] - bb[1]
    tx = (S - tw) / 2 - bb[0]
    ty = (S - th) / 2 - bb[1] - int(S * 0.055)

    glow = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    ImageDraw.Draw(glow).text((tx, ty), txt, font=font, fill=(217, 173, 80, 130))
    img.alpha_composite(glow.filter(ImageFilter.GaussianBlur(S * 0.022)))

    d = ImageDraw.Draw(img)
    d.text((tx, ty), txt, font=font, fill=GOLD)

    # lighter top gradient over the letters
    top = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    ImageDraw.Draw(top).text((tx, ty), txt, font=font, fill=GOLD_L)
    img.paste(top, (0, 0), Image.composite(vertical_fade(S), Image.new("L", (S, S), 0), top.split()[3]))

    d = ImageDraw.Draw(img)

    # divider + caption
    bar_y = int(S * 0.688)
    d.rounded_rectangle(
        [S * 0.375, bar_y, S * 0.625, bar_y + int(S * 0.010)],
        radius=int(S * 0.005), fill=(255, 255, 255, 80),
    )
    cap = "GLOBAL PILGRIM"
    f2 = ImageFont.truetype(FONT_BOLD, int(S * 0.050))
    b2 = d.textbbox((0, 0), cap, font=f2)
    d.text(
        ((S - (b2[2] - b2[0])) / 2 - b2[0], int(S * 0.712)),
        cap, font=f2, fill=(228, 237, 250),
    )

    img.resize((size, size), Image.LANCZOS).save(path, "PNG", optimize=True)
    print("wrote", path, size)


if __name__ == "__main__":
    make(192, os.path.join(OUT, "icon-192.png"))
    make(512, os.path.join(OUT, "icon-512.png"))
    make(180, os.path.join(OUT, "icon-180.png"))
    make(512, os.path.join(OUT, "icon-maskable-512.png"), rounded=False)
    make(32, os.path.join(OUT, "favicon-32.png"))
