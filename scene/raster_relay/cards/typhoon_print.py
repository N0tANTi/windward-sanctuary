"""Build printed paper, die-cut portraits and hand-lettered stickers in memory."""

import io
import math
import random
import zipfile
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageOps

# Coordinates on the supplied portrait sheets, measured in hundredths.
# A narrow uncertain band lets GrabCut follow the hair and clothing linework.
TRIMS = {
    "denji": "0,76 0,64 15,59 29,54 35,48 34,41 27,35 25,30 21,26 24,21 30,15 39,8 52,5 58,3 62,6 69,6 80,15 83,21 80,26 80,36 75,40 70,37 62,45 62,48 68,52 71,55 92,61 100,64 100,76",
    "chainsaw": "0,76 2,68 12,61 40,55 45,52 44,44 36,48 32,47 30,43 33,38 41,35 39,26 36,23 0,3 0,0 28,0 49,14 62,16 67,20 69,22 73,16 76,15 75,29 72,38 66,54 69,57 78,64 88,70 100,70 100,76",
    "reze": "17,76 24,68 26,61 34,58 44,55 48,51 39,48 32,46 30,55 26,49 23,55 20,47 14,37 12,26 15,17 21,10 33,3 45,2 55,4 62,8 69,15 74,19 74,27 79,29 80,34 75,39 71,39 75,47 71,49 77,54 85,57 90,62 92,69 92,76",
    "bomb": "1,76 8,71 15,65 20,58 26,54 36,53 40,49 33,48 27,46 23,49 18,45 16,40 12,36 13,29 17,23 24,18 37,14 49,13 66,15 75,9 79,7 73,18 80,23 73,23 65,22 60,32 58,41 63,45 66,49 81,50 87,52 91,59 93,66 90,76",
    "power": "0,76 0,66 7,60 15,56 18,47 23,40 26,30 31,21 39,15 48,11 57,4 60,1 59,9 65,11 68,3 69,1 70,12 75,18 76,28 75,36 78,45 81,49 100,51 100,76",
    "aki": "0,76 0,61 7,56 16,54 33,54 45,50 38,45 35,40 31,36 29,25 30,20 36,13 46,9 63,8 69,9 75,0 84,0 76,10 78,14 82,19 83,24 85,26 82,34 81,44 84,53 100,57 100,76",
    "angel": "0,76 0,50 7,52 13,52 13,44 19,40 19,32 23,25 34,17 43,14 54,14 63,17 70,25 72,35 71,42 74,50 80,54 89,53 98,49 100,49 100,76",
    "makima": "0,76 8,64 10,60 16,57 29,55 25,47 24,37 23,24 23,17 29,9 38,4 50,3 60,6 67,12 73,22 75,32 73,40 70,53 78,57 94,62 98,68 99,76",
    "pochita": "12,53 14,51 20,54 17,47 17,38 19,33 23,31 21,27 17,20 18,16 23,12 30,11 37,12 42,16 50,25 53,26 57,24 82,29 84,31 81,34 71,39 75,44 77,53 76,62 73,67 78,70 73,72 63,74 58,74 54,72 47,74 40,74 36,72 36,70 25,71 22,70 20,66 19,61",
}


def read_art(archive, catalog):
    result = {}
    with zipfile.ZipFile(archive) as src:
        names = {(Path(n).parent.name[:2], Path(n).stem): n for n in src.namelist() if n.endswith(".jpg")}
        for tag, key in catalog.items():
            with Image.open(io.BytesIO(src.read(names[key]))) as im:
                im.thumbnail((1800, 2100), Image.Resampling.LANCZOS)
                result[tag] = im.convert("RGB")
    return result


def cutout(image, tag):
    cv2.setRNGSeed(416)
    work = image.copy()
    work.thumbnail((800, 1050))
    w, h = work.size
    points = [tuple(float(c) * v / 100 for c, v in zip(pt.split(","), (w, h))) for pt in TRIMS[tag].split()]
    guide = Image.new("L", work.size)
    d = ImageDraw.Draw(guide)
    d.polygon(points, fill=255)
    if tag == "angel":
        d.ellipse((0.262 * w, 0.037 * h, 0.688 * w, 0.105 * h), fill=255)
    m = np.asarray(guide)
    k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (29, 29))
    g = np.where(m, cv2.GC_PR_FGD, cv2.GC_PR_BGD).astype("uint8")
    g[cv2.dilate(m, k) == 0] = cv2.GC_BGD
    g[cv2.erode(m, k) > 0] = cv2.GC_FGD
    cv2.grabCut(np.asarray(work), g, None, np.zeros((1, 65)), np.zeros((1, 65)), 3, cv2.GC_INIT_WITH_MASK)
    mask = Image.fromarray(((g % 2) * 255).astype("uint8")).resize(image.size, Image.Resampling.LANCZOS)
    w, h = image.size
    # The busts finish in a torn lower edge. Pochita is a complete silhouette.
    if tag != "pochita":
        y = 0.73 * h
        pts = [
            (x, y + h * 0.012 * math.sin(x * 0.017) + h * 0.003 * math.sin(x * 0.081))
            for x in range(0, w + 9, 8)
        ]
        ImageDraw.Draw(mask).polygon([*pts, (w, h), (0, h)], fill=0)
    box = mask.getbbox()
    portrait = image.convert("RGBA")
    portrait.putalpha(mask)
    portrait = portrait.crop(box)
    portrait.thumbnail((850, 1050), Image.Resampling.LANCZOS)
    margin = 18
    canvas = Image.new("RGBA", (portrait.width + 2 * margin, portrait.height + 2 * margin))
    canvas.alpha_composite(portrait, (margin, margin))
    alpha = np.asarray(canvas.getchannel("A"))
    rim = cv2.dilate(alpha, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (17, 17)))
    sticker = Image.new("RGBA", canvas.size, "#f2e8d7")
    sticker.putalpha(Image.fromarray(rim))
    sticker.alpha_composite(canvas)
    return sticker


def lettering(text, fill, style="tag"):
    size = 116 if style == "tag" else 100
    family = {"tag": "impact.ttf", "note": "comicbd.ttf", "label": "consolab.ttf"}[style]
    font = ImageFont.truetype(family, size)
    w = math.ceil(font.getlength(text)) + 92
    im = Image.new("RGBA", (w, 196))
    d = ImageDraw.Draw(im)
    if style == "tag":
        for offset in range(10, 0, -1):
            d.text(
                (32 + offset, 24 + offset),
                text,
                font=font,
                fill="#17151c",
                stroke_width=12,
                stroke_fill="#f2e8d7",
            )
        d.text((32, 24), text, font=font, fill=fill, stroke_width=6, stroke_fill="#17151c")
        im = im.transform(
            (w + 54, 196), Image.Transform.AFFINE, (1, 0.23, -45, 0, 1, 0), Image.Resampling.BICUBIC
        )
    else:
        d.text((30, 20), text, font=font, fill=fill, stroke_width=3, stroke_fill="#221d24")
    return im.crop(im.getbbox())


def symbol(kind, colour):
    im = Image.new("RGBA", (420, 420))
    d = ImageDraw.Draw(im)
    dark = "#1a171b"
    cream = "#f4eed6"
    if kind == "storm":
        d.ellipse((22, 22, 398, 398), fill=dark, outline=cream, width=11)
        for j in range(4):
            pts = []
            for k in range(110):
                a = j * math.pi / 2 + k * 0.023
                r = 158 * (1 - k / 135)
                pts.append((210 + math.cos(a) * r, 210 + math.sin(a) * r))
            d.line(pts, fill=colour, width=23)
        d.ellipse((179, 179, 241, 241), fill=cream)
    elif kind == "star":
        pts = []
        for i in range(20):
            a = i * math.pi / 10 - 0.16
            r = 188 if i % 2 == 0 else 119
            pts.append((210 + math.cos(a) * r, 210 + math.sin(a) * r))
        d.polygon(pts, fill=colour, outline=dark, width=9)
        d.line(pts + [pts[0]], fill=cream, width=4)
        d.text((155, 95), "!", font=ImageFont.truetype("impact.ttf", 226), fill=dark, stroke_width=2)
    elif kind == "pull":
        # An enamel charm with a metal ring and a short orange fabric tab.
        # Keep the ring open so the next shot shows through it on the lens pass.
        loop = [
            (203, 228),
            (251, 252),
            (304, 272),
            (402, 289),
            (384, 325),
            (299, 318),
            (231, 289),
            (192, 260),
        ]
        d.polygon(loop, fill="#f57937")
        d.line(loop + [loop[0]], fill=dark, width=9, joint="curve")
        d.line([(232, 266), (302, 294), (384, 306)], fill="#fbc66c", width=4)
        rect = (31, 39, 253, 268)
        d.ellipse(rect, outline=dark, width=31)
        d.ellipse((36, 44, 248, 263), outline="#999299", width=21)
        d.arc((38, 46, 245, 260), 194, 318, fill="#fff0cd", width=10)
        d.arc((40, 48, 243, 258), 10, 103, fill="#dfcabb", width=7)
        d.ellipse((195, 230, 240, 269), outline=dark, width=10)
        d.arc((198, 230, 241, 265), 169, 330, fill=cream, width=5)
    else:
        pts = [
            (19, 214),
            (114, 159),
            (156, 174),
            (242, 97),
            (236, 148),
            (383, 83),
            (315, 215),
            (294, 185),
            (212, 263),
            (202, 232),
            (102, 322),
            (119, 254),
            (31, 287),
        ]
        d.polygon(pts, fill=colour, outline=cream, width=9)
        d.line([(63, 254), (147, 206), (142, 232), (222, 162), (218, 187), (316, 127)], fill=dark, width=11)
    return im.crop(im.getbbox())


def wall(art, theme):
    """A camera-sized wall built from overlapping printed matter, paste, and grit."""
    rng = random.Random(308 + theme)
    w, h = 2048, 1280
    palettes = (
        ("#312637", "#f57f36", "#92bfb0"),
        ("#352938", "#e54f77", "#ddc959"),
        ("#21303b", "#78b9be", "#e49851"),
        ("#39232f", "#ae83d0", "#ed8653"),
    )
    dark, hot, cold = palettes[theme]
    im = Image.new("RGB", (w, h), dark)
    sheets = (
        "street",
        "inkburst",
        "fire",
        "hand",
        "power_denji",
        "aki_city",
        "pair",
        "flower",
        "spark",
        "makima_veil",
    )
    words = ("FLIP SIDE", "DENJI", "REZE", "TYPHOON", "CHAINSAW MAN")
    for row in range(3):
        for col in range(5):
            a = art[sheets[(col + row * 5 + theme * 3) % len(sheets)]]
            size = (rng.randrange(410, 690), rng.randrange(390, 660))
            panel = ImageOps.fit(a, size, centering=(0.48, 0.32))
            mono = ImageOps.colorize(ImageOps.grayscale(panel), dark, hot if (row + col) % 3 else cold)
            panel = Image.blend(mono, panel, 0.18 if col % 2 else 0.48)
            d = ImageDraw.Draw(panel)
            if (row + col) % 2 == 0:
                d.text(
                    (10, size[1] - 94),
                    words[(col + row + theme) % 5],
                    font=ImageFont.truetype("impact.ttf", 91),
                    fill="#ede3c9",
                    stroke_width=2,
                    stroke_fill=dark,
                )
            x = col * 447 + rng.randrange(-142, -44)
            y = row * 420 + rng.randrange(-155, -36)
            panel = (
                ImageOps.expand(panel, border=5, fill="#c7bfa8")
                .convert("RGBA")
                .rotate(rng.randrange(-18, 20), Image.Resampling.BICUBIC, expand=True)
            )
            im.paste(panel, (x, y), panel)
    d = ImageDraw.Draw(im)
    for i in range(92):
        x, y = rng.randrange(w), rng.randrange(h)
        d.line(
            [(x, y), (x + rng.randrange(2, 95), y + rng.randrange(-8, 6))],
            fill=rng.choice((dark, "#c5bcac", dark)),
            width=rng.randrange(1, 3),
        )
    return im


def phone():
    im = Image.new("RGBA", (520, 960))
    d = ImageDraw.Draw(im)

    def plate(rect, radius, fill, outline, width):
        d.rounded_rectangle(rect, radius=radius, fill=fill, outline=outline, width=width)

    plate((13, 9, 507, 535), 65, "#88868a", "#211f29", 10)
    plate((24, 17, 492, 523), 55, "#d2cfc7", "#f7f2df", 5)
    plate((38, 38, 479, 508), 40, "#47434f", "#939098", 5)
    plate((48, 111, 472, 488), 18, "#171520", "#27232f", 8)
    d.rounded_rectangle((202, 58, 314, 68), radius=4, fill="#17151b")
    d.text((192, 84), "FLIP SIDE", font=ImageFont.truetype("consolab.ttf", 24), fill="#f3e9d4")
    plate((25, 525, 497, 948), 56, "#aba7a1", "#292632", 10)
    plate((37, 540, 484, 933), 45, "#d0ccc3", "#e5ddd3", 6)
    for x in (36, 183, 356):
        plate((x, 503, x + 126, 549), 16, "#77737a", "#292632", 5)
        d.line((x + 11, 513, x + 113, 513), fill="#eee6d5", width=5)
    d.ellipse((190, 569, 332, 686), fill="#4a4753", outline="#f7edda", width=5)
    d.ellipse((221, 593, 301, 658), fill="#aaa4a9", outline="#23202a", width=3)
    for x in (71, 343):
        plate((x, 593, x + 103, 640), 17, "#858188", "#3a3741", 3)
        d.line((x + 25, 616, x + 78, 616), fill="#e9e0cf", width=4)
    face = ImageFont.truetype("consolab.ttf", 28)
    for i, s in enumerate("123456789*0#"):
        x = 66 + i % 3 * 134
        y = 696 + i // 3 * 52
        plate((x, y, x + 116, y + 43), 13, "#bcb7b2", "#817c82", 3)
        d.text((x + 48, y + 4), s, font=face, fill="#35323b")
    return im
