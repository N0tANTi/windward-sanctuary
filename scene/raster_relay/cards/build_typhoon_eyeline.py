"""Produce the revised 32.67-second cut from the local card archive and recording."""

import argparse
import math
from pathlib import Path

from build_cards import ASPECT, FULLSCREEN, HERE, ease, font
from build_typhoon import DEST, PAPER, SPOT, YELLOW
from build_typhoon_short import ShortCut, render_pair
from PIL import Image, ImageDraw, ImageOps
from typhoon_short_audio import FOLEY, beat_time, print_mixes

MATCH = (0.61, 0.45)
PLAYERS = (
    ("power", "power_denji", "帕瓦"),
    ("aki", "aki_city", "早川秋"),
    ("angel", "pair", "天使恶魔"),
    ("makima", "makima_veil", "玛奇玛"),
)


def disc_lettering():
    size = 1000
    image = Image.new("RGBA", (size, size))
    d = ImageDraw.Draw(image)
    for radius, width, colour in (
        (470, 3, "#32313a"),
        (455, 2, "#f7efe1"),
        (316, 5, "#343238"),
        (302, 3, "#eceada"),
    ):
        d.ellipse((500 - radius, 500 - radius, 500 + radius, 500 + radius), outline=colour, width=width)
    d.arc((66, 66, 934, 934), 172, 326, fill="#e6dfca", width=24)
    d.arc((66, 66, 934, 934), 326, 342, fill="#45354b", width=24)
    for i in range(49):
        angle = (187 + 2.65 * i) * math.pi / 180
        x, y = math.cos(angle), math.sin(angle)
        d.line(
            (
                500 + 452 * x,
                500 + 452 * y,
                500 + (462 if i % 4 else 467) * x,
                500 + (462 if i % 4 else 467) * y,
            ),
            fill="#403844",
            width=3,
        )
    d.text((500, 205), "FLIP SIDE", font=font("impact.ttf", 85), anchor="mm", fill="#26232e")
    d.text((500, 747), "EYE OF THE TYPHOON", font=font("consolab.ttf", 28), anchor="mm", fill="#27202b")
    return image


def make_card(still, sticker, name, chinese):
    width, height = 920, 625
    paper = Image.new("RGBA", (width, height))
    inner = Image.new("RGB", (width - 20, height - 20), "#e8decc")
    scene = ImageOps.fit(still, (inner.width, 475), centering=(0.5, 0.26))
    tinted = ImageOps.colorize(ImageOps.grayscale(scene), "#191520", SPOT[name])
    inner.paste(Image.blend(tinted, scene, 0.63), (0, 0))
    d = ImageDraw.Draw(inner)
    d.rectangle((0, 477, inner.width, 485), fill="#27202a")
    right = name in ("aki", "makima")
    d.text(
        (25 if right else inner.width - 25, 537),
        name.upper(),
        font=font("impact.ttf", 95),
        fill="#251e29",
        anchor="lm" if right else "rm",
    )
    # Print the bilingual name clear of the portrait overlapping the footer.
    d.text(
        (29 if right else inner.width - 29, 589),
        chinese,
        font=font("msyhbd.ttc", 25),
        fill="#51434f",
        anchor="ls" if right else "rs",
    )
    sticker = sticker.copy()
    sticker.thumbnail((410, 572), Image.Resampling.LANCZOS)
    inner.paste(
        sticker, (inner.width - sticker.width - 6 if right else 6, inner.height - sticker.height + 2), sticker
    )
    paper.paste("#f3e8ce", (0, 0, width, height))
    paper.paste(inner, (10, 10))
    mask = Image.new("L", paper.size)
    ImageDraw.Draw(mask).rounded_rectangle((1, 1, width - 2, height - 2), radius=17, fill=255)
    paper.putalpha(mask)
    return paper


class EyelineCut(ShortCut):
    # Keep the song's original cut points. Each uninterrupted gesture is one shot.
    cues = (
        (0, "disc_eye", "denji", "reze"),
        (7, "sleeve", "denji", "reze"),
        (11, "handset", "reze", "street"),
        (14, "stack", "chainsaw", "fire"),
        (16, "relay", "denji", "reze"),
        (30, "xerox", "bomb", "inkburst"),
        *[row for row in ShortCut.cues if 32 <= row[0] < 60],
        (60, "violet_tear", "violet", "neon"),
        *[row for row in ShortCut.cues if 68 <= row[0] < 82],
        (82, "ring_out", "denji", "reze"),
    )
    clean_entries = frozenset({0, 7, 16, 60, 82})
    curls = frozenset({32, 76})
    flybys = ((11, "cut_denji"), (74, "pull"))

    def __init__(self, archive, width, music):
        super().__init__(archive, width, music)
        self.optics = self.gl.program(
            vertex_shader=FULLSCREEN, fragment_shader=(HERE / "eyeline.frag").read_text()
        )
        self.optics["firstArt"] = 11
        self.optics["secondArt"] = 12
        self.optics["discPrint"] = 13
        self.optics["matchPoint"] = MATCH
        self.full_optics = self.gl.vertex_array(self.optics, [])
        self.disc_ink = self.texture(disc_lettering())
        for name, still, chinese in PLAYERS:
            photo = self.art[still]
            matte = self.media["cut_" + name]
            plate = make_card(
                Image.frombytes("RGB", photo.size, photo.read(alignment=1)),
                Image.frombytes("RGBA", matte.size, matte.read(alignment=1)),
                name,
                chinese,
            )
            self.media["card_" + name] = self.texture(plate)

    def optical(self, mode, first, second, local):
        self.art[first].use(11)
        self.art[second].use(12)
        self.disc_ink.use(13)
        self.optics["scene"] = mode
        self.optics["local"] = local
        self.optics["artAspect"] = (self.aspects[first], self.aspects[second])
        self.full_optics.render(vertices=3)

    def disc_eye(self, a, b, local, u):
        self.optical(0, a, b, local)

    def violet_tear(self, a, b, local, u):
        self.optical(1, a, b, local)
        if local > 4.15:
            self.camera = (0, 0, 1, 0)
            reveal = ease((local - 4.15) / 0.75)
            self.tag("REZE", 0.16, 0.86 + 0.22 * (1 - reveal), 0.225, PAPER, -0.065)

    def ring_out(self, a, b, local, u):
        self.optical(2, a, b, local)
        self.camera = (0, 0, 1, 0)
        land = ease(local / 2.05)
        anchor = (
            MATCH[0] + 0.35 * (1 - land),
            MATCH[1] - 0.69 * (1 - land) + 0.027 * math.sin(land * math.pi),
        )
        roll = -1.15 * (1 - land) - 0.07
        width = 0.217 + 0.09 * (1 - land)
        height = width * ASPECT * self.media["pull"].height / self.media["pull"].width
        # Pivot around the centre of the metal loop in the cropped charm texture.
        dx, dy = (0.298 - 0.5) * width * ASPECT, (0.397 - 0.5) * height
        x = anchor[0] - (dx * math.cos(roll) - dy * math.sin(roll)) / ASPECT
        y = anchor[1] - dx * math.sin(roll) - dy * math.cos(roll)
        self.put("pull", x + 0.004, y + 0.007, width, roll=roll, mode=7)
        self.put("pull", x, y, width, roll=roll)
        self.tag("EYE OF THE", 0.177, 0.65, 0.25, PAPER, -0.045)
        self.tag("TYPHOON", 0.238, 0.775, 0.37, YELLOW, -0.045)
        self.tag("KENSUKE USHIO", 0.215, 0.907, 0.27, PAPER, -0.045, style="label")

    def plate(self, name, x, y, w, roll, yaw=0):
        key = "card_" + name
        self.put(key, x + 0.014, y + 0.021, w, mode=7, roll=roll, yaw=yaw, blur=0.75)
        self.put(key, x, y, w, roll=roll, yaw=yaw)

    def relay(self, a, b, local, u):
        self.camera = (
            0.013 * math.sin(u * 4.0),
            0.009 * math.sin(u * 7.0),
            1 + 0.028 * u,
            -0.009 + 0.017 * u,
        )
        self.backing(3)
        self.window("denji", 0.54, 0.46, 0.89, 0.87, zoom=1.25 + 0.12 * u, focus=(0.49, 0.28), roll=-0.045)
        # Power stays pinned under the corner of Aki's card until it flips.
        power = ease((local + 0.09) / 0.80)
        slide = ease((local - 3.7) / 1.8)
        if local < 5.5:
            self.plate(
                "power", -0.49 + 0.86 * power - 0.93 * slide, 0.47 + 0.07 * slide, 0.60, -0.20 + 0.105 * power
            )
        enter = ease((local - 1.67) / 0.89)
        if 1.67 < local < 10.3:
            # Rotate the same physical card through its edge. The reverse reads
            # upright as the angel and then Makima take their turns.
            turn1 = ease((local - 3.6) / 0.85)
            turn2 = ease((local - 5.6) / 0.85)
            face = "aki" if turn1 < 0.5 else ("angel" if turn2 < 0.5 else "makima")
            flip = turn1 if turn1 < 1 else turn2
            yaw = math.pi * (flip if flip <= 0.5 else flip - 1)
            if abs(math.cos(yaw)) > 0.025:
                exit_page = ease((local - 8.8) / 1.5)
                x = 1.48 - 0.85 * enter - 0.15 * turn1 - 0.05 * turn2 - 0.95 * exit_page
                y = 0.48 + 0.035 * turn1 - 0.035 * turn2 + 0.17 * exit_page
                self.plate(face, x, y, 0.63, 0.18 - 0.12 * enter - 0.13 * turn1 + 0.12 * turn2, yaw)
        if 7.66 < local < 10.84:
            arrive = ease((local - 7.66) / 0.77)
            flight = ease((local - 9.22) / 1.62)
            x = 1.32 - 0.71 * arrive - 1.35 * flight
            self.cut(
                "pochita",
                x,
                0.52 - 0.16 * flight,
                0.33 + 0.91 * flight,
                roll=-0.16 + 0.29 * arrive - 0.50 * flight,
            )
            if flight < 0.75:
                self.tag("POCHITA", x - 0.025, 0.79 + 0.31 * flight, 0.30, SPOT["pochita"], -0.085)
        if local > 10.30:
            show = ease((local - 10.3) / 0.74)
            self.tag("DENJI", 0.18, 0.80 + 0.29 * (1 - show), 0.26, YELLOW, -0.074)


def revised_mix(music, folder):
    # The opening phone moved. Move its latch along with it; keep the ring and
    # motor at their original times, with separate arrivals for the paper halves.
    events = []
    for beat, kind, offset, peak, pan, dip in FOLEY:
        if kind == "latch":
            beat = 11
        if beat in (7, 60):
            continue
        if beat == 62:
            if kind == "break":
                kind, peak, pan = "tear", 0.37, -0.20
            else:
                offset += 0.115
        events.append((beat, kind, offset, peak, pan, dip))
    strike = beat_time(62)
    breath = ((strike - 0.165, 0.0), (strike - 0.075, 6.5), (strike - 0.015, 6.5), (strike + 0.105, 0.0))
    print_mixes(music, folder, foley=events, music_dips=(breath,))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path)
    parser.add_argument("song", type=Path)
    args = parser.parse_args()
    render_pair(args.archive, args.song, DEST / "eyeline", "Flip Side - Eyeline", EyelineCut, revised_mix)


if __name__ == "__main__":
    main()
