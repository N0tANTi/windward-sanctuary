"""Cut the local ensemble zine to Kensuke Ushio's eye of the typhoon."""

import argparse
import math
import shutil
import subprocess
import tempfile
import wave
from bisect import bisect_right
from pathlib import Path

import moderngl
import numpy as np
from build_cards import (
    ART,
    ASPECT,
    DESIGN_FPS,
    HERE,
    OUT,
    VERTEX,
    ease,
    render_movie,
    rgb,
)
from build_overdrive import EXTRA, Overdrive
from PIL import Image
from typhoon_print import TRIMS, cutout, lettering, phone, read_art, symbol, wall

BEAT = 0.375
FIRST_HIT = 0.197
DEST = OUT / "typhoon"
CATALOG = ART | EXTRA | {"blackcoat": ("03", "00b-reze-black-aiomita"), "night": ("03", "02-reze-blue-night")}

# Beat, page layout, leading figure or illustration, counter-image.
CUES = (
    (0, "sleeve", "denji", "reze"),
    (6, "stack", "reze", "blackcoat"),
    (10, "handset", "reze", "street"),
    (16, "vinyl", "reze", "cafe"),
    (21, "eye", "denji", "reze"),
    (24, "portrait", "power", "power_denji"),
    (28, "portrait", "aki", "aki_city"),
    (32, "portrait", "angel", "pair"),
    (36, "portrait", "makima", "makima_veil"),
    (40, "portrait", "pochita", "denji"),
    (44, "orbit", "denji", "reze"),
    (52, "film", "reze", "hand"),
    (56, "stack", "bomb", "inkburst"),
    (60, "stack", "chainsaw", "fire"),
    (64, "mouth", "chainsaw", "reze"),
    (68, "duet", "fire", "neon"),
    (72, "xerox", "bomb", "inkburst"),
    (76, "still", "reze", "flower"),
    (82, "still", "reze", "night"),
    (88, "eye", "reze", "spark"),
    (95, "rupture", "chainsaw", "fire"),
    (101, "film", "power", "power_denji"),
    (104, "handset", "makima", "makima_veil"),
    (108, "orbit", "chainsaw", "bomb"),
    (116, "duet", "denji", "reze"),
    (122, "eye", "denji", "denji"),
    (125, "mouth", "reze", "neon"),
    (128, "xerox", "chainsaw", "fire"),
    (132, "portrait", "angel", "pair"),
    (135, "portrait", "aki", "aki_city"),
    (138, "vinyl", "pochita", "denji"),
    (142, "rupture", "bomb", "inkburst"),
    (148, "duet", "fire", "inkburst"),
    (153, "stack", "reze", "flower"),
    (157, "sleeve", "denji", "reze"),
    (162, "credit", "reze", "flower"),
)
PINK = "#f9519d"
YELLOW = "#ffd139"
GREEN = "#b8e73e"
BLUE = "#4db4d3"
PAPER = "#ede4cf"
DARK = "#201922"
NAMES = {
    "denji": "DENJI",
    "reze": "REZE",
    "chainsaw": "CHAINSAW",
    "bomb": "BOMB",
    "power": "POWER",
    "aki": "AKI",
    "angel": "ANGEL",
    "makima": "MAKIMA",
    "pochita": "POCHITA",
}
SPOT = {
    "denji": YELLOW,
    "reze": "#bb85df",
    "power": "#ff8250",
    "aki": BLUE,
    "angel": "#f9cfcc",
    "makima": "#ff544d",
    "pochita": "#ffa535",
    "chainsaw": "#ff712a",
    "bomb": GREEN,
}
FOCUS = {
    "denji": (0.49, 0.27),
    "reze": (0.47, 0.28),
    "chainsaw": (0.55, 0.31),
    "bomb": (0.47, 0.32),
    "hand": (0.42, 0.26),
    "power_denji": (0.34, 0.40),
    "aki_city": (0.53, 0.44),
    "pair": (0.49, 0.27),
    "makima_veil": (0.54, 0.32),
    "street": (0.48, 0.24),
    "cafe": (0.52, 0.29),
    "inkburst": (0.50, 0.31),
    "fire": (0.52, 0.29),
    "neon": (0.57, 0.28),
    "blackcoat": (0.70, 0.26),
    "spark": (0.56, 0.27),
    "night": (0.53, 0.41),
    "flower": (0.48, 0.49),
    "pochita": (0.48, 0.44),
    "violet": (0.53, 0.34),
}


class Music:
    def __init__(self, source, folder):
        if source.suffix.lower() == ".ncm":
            reader = shutil.which("ncmdump")
            if not reader:
                raise RuntimeError("Put ncmdump on PATH or pass a playable copy of the same track.")
            converted = folder / "input"
            converted.mkdir()
            subprocess.run([reader, "-o", str(converted), str(source)], check=True)
            choices = [
                p for p in converted.rglob("*") if p.suffix.lower() in (".mp3", ".flac", ".wav", ".m4a")
            ]
            if len(choices) != 1:
                raise ValueError("Expected one audio track in the supplied container.")
            source = choices[0]
        self.path = folder / "track.wav"
        subprocess.run(
            [
                "ffmpeg",
                "-v",
                "error",
                "-i",
                str(source),
                "-map",
                "0:a:0",
                "-ar",
                "48000",
                "-ac",
                "2",
                "-c:a",
                "pcm_s16le",
                str(self.path),
            ],
            check=True,
        )
        with wave.open(str(self.path), "rb") as wav:
            duration = wav.getnframes() / wav.getframerate()
            samples = np.frombuffer(wav.readframes(wav.getnframes()), "<i2").reshape(-1, 2)
        if abs(duration - 62.67) > 0.15:
            raise ValueError("The edit is timed to the 62.67-second recording.")
        self.duration = round(duration * 60) / 60
        mono = samples.astype("float32").mean(axis=1) / 32768
        hop = 480
        slices = np.lib.stride_tricks.sliding_window_view(mono, 2048)[::hop]
        spec = np.log1p(abs(np.fft.rfft(slices * np.hanning(2048))) * 2)
        flux = np.maximum(0, np.diff(spec[:, 3:330], axis=0, prepend=spec[:1, 3:330])).mean(axis=1)
        self.flux = np.clip(flux / (np.percentile(flux, 96) + 1e-8), 0, 1.0)

    def pulse(self, t):
        i = max(0, min(len(self.flux) - 1, round((t - 0.0213) * 100)))
        return max(self.flux[max(0, i - j)] * math.exp(-j * 0.17) for j in range(12))


class Typhoon(Overdrive):
    cues = CUES
    curls = frozenset({6, 16, 28, 36, 44, 56, 76, 101, 108, 132, 148, 157, 162})
    curl_beats = 1.43
    clean_entries = frozenset()
    flybys = ((10, "cut_denji"), (52, "pull"), (104, "cut_power"), (153, "pull"))

    def __init__(self, archive, width, music):
        super().__init__(archive, width)
        self.music = music
        self.starts = [row[0] for row in self.cues]
        self.layer = self.gl.program(
            vertex_shader=VERTEX, fragment_shader=(HERE / "typhoon_layer.frag").read_text()
        )
        self.quad = self.gl.vertex_array(self.layer, [])
        self.layer["picture"] = 8
        self.layer["phoneShell"] = 9
        raw = read_art(archive, CATALOG)
        for name in CATALOG.keys() - self.art.keys():
            self.art[name] = self.texture(raw[name])
            self.aspects[name] = raw[name].width / raw[name].height
        self.media = dict(self.art)
        for name in TRIMS:
            self.media["cut_" + name] = self.texture(cutout(raw[name], name))
        for k in range(4):
            self.media["wall" + str(k)] = self.texture(wall(raw, k))
        for k, col in (("storm", YELLOW), ("star", YELLOW), ("bolt", BLUE), ("pull", YELLOW)):
            self.media[k] = self.texture(symbol(k, col))
        self.shell = self.texture(phone())
        self.shell.use(9)
        self.turn = self.gl.program(
            vertex_shader=(HERE / "page_turn.vert").read_text(),
            fragment_shader=(HERE / "page_turn.frag").read_text(),
        )
        self.turn["previous"] = 10
        nx, ny = 86, 22
        vertices = np.stack(np.meshgrid(np.linspace(0, 1, nx), np.linspace(0, 1, ny)), -1).astype("f4")
        base = (np.arange(ny - 1)[:, None] * nx + np.arange(nx - 1)[None, :]).reshape(-1, 1)
        indices = (base + np.array([0, 1, nx, 1, nx + 1, nx])).astype("i4")
        self.sheet = self.gl.vertex_array(
            self.turn, [(self.gl.buffer(vertices.tobytes()), "2f", "pos")], self.gl.buffer(indices.tobytes())
        )
        size = (self.width, self.height)
        surf = self.gl.texture(size, 4)
        surf.repeat_x = surf.repeat_y = False
        self.stage = self.gl.framebuffer([surf], self.gl.depth_renderbuffer(size))
        self.stage.color_attachments[0].use(1)
        prior = self.gl.texture(size, 4)
        prior.repeat_x = prior.repeat_y = False
        self.prior = self.gl.framebuffer([prior])
        prior.use(10)
        self.cached = None

    def put(
        self,
        key,
        x,
        y,
        w,
        h=None,
        *,
        mode=1,
        roll=0.0,
        yaw=0.0,
        pitch=0.0,
        depth=1.0,
        crop=(0, 0, 1, 1),
        ink=PAPER,
        grade=0.0,
        blur=0.0,
        alpha=1.0,
        seed=0.0,
    ):
        tex = self.media.get(key, self.blank)
        if h is None:
            h = w * ASPECT * tex.height / tex.width
        dx, dy, z, bank = self.camera
        scale = 1.0 + (z - 1.0) * depth
        angle = bank * depth
        vx, vy = (x - 0.5) * ASPECT, (y - 0.5)
        x = 0.5 + (vx * math.cos(angle) - vy * math.sin(angle)) * scale / ASPECT + dx * depth
        y = 0.5 + (vx * math.sin(angle) + vy * math.cos(angle)) * scale + dy * depth
        pg = self.layer
        pg["center"] = (x, y)
        pg["size"] = (w * scale, h * scale)
        pg["angles"] = (roll + angle, yaw, pitch)
        pg["time"] = self.t
        pg["material"] = mode
        pg["crop"] = crop
        pg["ink"] = rgb(ink)
        pg["softness"] = blur
        pg["grade"] = grade
        pg["opacity"] = alpha
        pg["seed"] = seed + 2.08
        tex.use(8)
        self.quad.render(moderngl.TRIANGLE_STRIP, vertices=4)

    def window(self, tag, x, y, w, h, *, zoom=1.0, focus=None, mode=0, **kw):
        fx, fy = focus or FOCUS.get(tag, (0.5, 0.32))
        ar = w * ASPECT / h / self.aspects[tag]
        dw = min(1.0, ar) / zoom
        dh = min(1.0, 1 / ar) / zoom
        crop = (np.clip(fx - dw / 2, 0, 1 - dw), np.clip(fy - dh / 2, 0, 1 - dh), dw, dh)
        self.put(tag, x, y, w, h, mode=mode, crop=crop, **kw)

    def cut(self, tag, x, y, w, *, roll=0.0, yaw=0.0, echo=False, grade=0.0):
        key = "cut_" + tag
        self.put(key, x + 0.015, y + 0.024, w, roll=roll, yaw=yaw, mode=7, depth=1.09, blur=1.0)
        if echo:
            self.put(
                key, x - 0.028, y + 0.014, w, roll=roll - 0.028, yaw=yaw, grade=-0.93, ink=PINK, depth=1.1
            )
        self.put(key, x, y, w, roll=roll, yaw=yaw, grade=grade, ink=SPOT[tag], depth=1.13)

    def tag(self, text, x, y, w, col, roll=0.0, style="tag", depth=1.4):
        key = (text, col, style)
        if key not in self.media:
            self.media[key] = self.texture(lettering(text, col, style))
        self.put(key, x, y, w, roll=roll, depth=depth)

    def backing(self, k):
        self.put(
            "wall" + str(k % 4),
            0.50,
            0.5,
            1.27,
            1.29,
            mode=2,
            roll=0.023 * math.sin(self.t * 0.74),
            depth=0.30,
            blur=0.65,
            crop=(0.03, 0.05, 0.93, 0.87),
        )

    def sleeve(self, a, b, local, u):
        self.backing(0)
        self.window("street", 0.38, 0.43, 0.83, 0.79, roll=-0.074, grade=0.33, ink=GREEN, depth=0.56)
        self.window("neon", 0.89, 0.37, 0.40, 0.88, roll=0.103, grade=0.36, ink=PINK, depth=0.62)
        self.tag("FLIP SIDE", 0.25, 0.14, 0.36, YELLOW, -0.091)
        self.cut(b, 0.75 + 0.036 * math.sin(u * 3), 0.48, 0.43, roll=0.09, yaw=-0.13)
        self.cut(a, 0.49 - 0.043 * u, 0.65, 0.48, roll=-0.075, echo=True)
        self.tag("TYPHOON", 0.28, 0.832, 0.49, "#f77343", -0.083)
        self.put("storm", 0.91, 0.81, 0.157, roll=self.t * 0.83)
        self.put("bolt", 0.064, 0.39, 0.22, roll=0.27, depth=1.73)

    def stack(self, a, b, local, u):
        self.backing(self.which)
        for i in (2, 1, 0):
            self.window(
                b,
                0.54 + i * 0.037,
                0.47 - i * 0.047,
                0.79,
                0.79,
                roll=-0.065 + i * 0.067,
                grade=0.08 + i * 0.32,
                ink=SPOT[a],
                depth=0.55 + 0.15 * (2 - i),
            )
        self.cut(a, 0.31 - 0.055 * u, 0.57, 0.49 + 0.07 * u, roll=-0.073 + 0.09 * u, echo=True)
        self.tag(NAMES[a], 0.73, 0.79, 0.45, SPOT[a], -0.13)
        self.put("bolt", 0.93 - 0.12 * u, 0.16, 0.21, roll=0.15, depth=1.61)
        self.put("tape", 0.62, 0.102, 0.164, 0.044, mode=5, roll=0.11, ink=YELLOW)

    def handset(self, a, b, local, u):
        self.backing(2)
        self.window(b, 0.30, 0.54, 0.69, 0.79, roll=-0.06, grade=0.24, ink=BLUE)
        self.cut(a, 0.30 + 0.024 * u, 0.57, 0.405, roll=-0.055)
        swing = math.exp(-local * 1.5)
        self.put(
            b,
            0.746 + swing * 0.14,
            0.515,
            0.293,
            0.91,
            mode=6,
            roll=0.13 - 0.20 * u,
            yaw=-0.26 + 0.37 * u,
            crop=(0.035, 0.07, 0.92, 0.59),
            depth=1.22,
        )
        self.tag(NAMES[a], 0.27, 0.831, 0.35, SPOT[a], -0.09)
        self.put("star", 0.088, 0.15, 0.16, roll=-0.15 - 0.07 * u, depth=1.55)

    def vinyl(self, a, b, local, u):
        self.backing(1)
        self.window(b, 0.73, 0.46, 0.57, 0.87, roll=0.105, depth=0.61, grade=0.12, ink=GREEN)
        self.put(
            b,
            0.367 - 0.035 * u,
            0.50,
            0.526,
            0.526 * ASPECT,
            mode=3,
            roll=self.t * 0.96,
            yaw=0.21 * math.sin(u * 3),
            crop=(0.03, 0.06, 0.94, 0.74),
            depth=0.92,
        )
        self.cut(a, 0.705, 0.57, 0.396, roll=0.062 - 0.09 * u)
        self.put("storm", 0.095, 0.772, 0.156, roll=-self.t * 0.62)
        self.tag(NAMES[a], 0.68, 0.845, 0.43, SPOT[a], -0.042)

    def film(self, a, b, local, u):
        self.backing(2)
        for j in range(-1, 3):
            x = 0.315 + j * 0.50 - 0.14 * u
            tag = (b, a, "spark", "fire")[(j + 4) % 4]
            self.window(
                tag,
                x,
                0.50 + j * 0.013,
                0.516,
                0.80,
                mode=4,
                roll=-0.07,
                zoom=1.23,
                grade=0.55 if j % 2 else 0.03,
                ink=BLUE,
                depth=0.68,
            )
        self.window(b, 0.53, 0.54, 0.74, 0.49, mode=4, zoom=1.57 + 0.22 * u, roll=0.052, depth=1.04)
        self.tag("SIDE B" if a == "power" else "FLIP SIDE", 0.224, 0.79, 0.33, YELLOW, -0.09)
        self.put("bolt", 0.91, 0.16, 0.195, roll=-0.18)

    def portrait(self, a, b, local, u):
        side = -1 if a in ("aki", "makima") else 1
        self.backing(self.which)
        col = SPOT[a]
        self.window(b, 0.5 + 0.17 * side, 0.475, 0.73, 0.84, roll=0.053 * side, ink=col, depth=0.76)
        self.cut(a, 0.5 - 0.22 * side, 0.53, 0.435 + 0.04 * u, roll=-side * 0.08, echo=True)
        w = min(0.42, 0.12 + 0.048 * len(NAMES[a]))
        self.tag(NAMES[a], 0.5 - 0.22 * side, 0.802, w, col, -0.095 * side)
        self.put(
            "star" if a in ("power", "pochita") else "storm",
            0.5 + 0.40 * side,
            0.14,
            0.14,
            roll=side * (0.18 + 0.48 * u),
        )

    def orbit(self, a, b, local, u):
        self.backing(3)
        self.put("street", 0.5, 0.48, 0.58, 1.03, mode=3, roll=self.t * 0.63, crop=(0.04, 0.08, 0.89, 0.67))
        faces = ("power", "aki", "angel", "makima", "pochita", a, b)
        places = []
        for j, tag in enumerate(faces):
            angle = j * math.tau / len(faces) + u * math.tau * 1.12
            z = math.sin(angle)
            places.append((z, tag, 0.5 + 0.535 * math.cos(angle), 0.48 + 0.305 * z, angle))
        for z, tag, x, y, angle in sorted(places):
            self.window(
                tag,
                x,
                y,
                0.20 + 0.092 * (z + 1),
                0.44 + 0.17 * (z + 1),
                mode=4,
                roll=0.23 * math.cos(angle),
                yaw=0.43 * math.cos(angle),
                depth=0.8 + 0.14 * z,
            )
        self.put("storm", 0.50, 0.46, 0.18, roll=-self.t * 1.43, depth=1.19)

    def detail(self, a, b, local, u, kind):
        self.backing(1)
        subject = b if kind == "mouth" and a == "reze" else a
        if kind == "eye":
            # Both irises hit the same point in the frame as the paper changes hands.
            if b == "reze" and local > 1.5:
                subject = "reze"
            focus = {"denji": (0.48, 0.260), "reze": (0.439, 0.292)}[subject]
            zoom = 2.18 + 0.83 * u
        else:
            focus = {"chainsaw": (0.51, 0.35), "neon": (0.565, 0.323)}[subject]
            zoom = 1.97 + 0.75 * u
        self.window(
            subject,
            0.50,
            0.49,
            1.04,
            0.77,
            mode=0,
            zoom=zoom,
            focus=focus,
            roll=0.034 * math.cos(u * 3),
            ink=PINK,
        )
        if b == "spark" and local > 4.5:
            self.window(
                "spark",
                0.50,
                0.49,
                1.04,
                0.77,
                zoom=1.63 + 0.45 * u,
                focus=(0.51, 0.25),
                ink=PINK,
                roll=-0.035,
            )
        self.put("tape", 0.12, 0.135, 0.20, 0.045, mode=5, roll=-0.20, ink=YELLOW)
        self.put("pull", 0.085 + 0.055 * u, 0.82, 0.21, roll=-0.36 + 0.22 * u, depth=1.63)

    def quiet(self, a, b, local, u):
        self.backing(3)
        self.window(
            b, 0.50, 0.495, 0.89, 0.91, roll=0.035 - 0.057 * u, zoom=1.03 + 0.10 * u, grade=0.055, ink=PINK
        )
        self.put("tape", 0.134, 0.143, 0.20, 0.043, mode=5, roll=-0.27, ink=PAPER)
        self.put("tape", 0.865, 0.84, 0.17, 0.042, mode=5, roll=-0.26, ink=PAPER)
        self.tag("REZE", 0.176, 0.865, 0.264, PAPER, -0.094, style="note")

    def xerox(self, a, b, local, u):
        self.backing(0)
        self.window(b, 0.505, 0.48, 1.09, 1.05, grade=-0.93, ink="#e5cadd", roll=-0.022)
        col = SPOT[a]
        self.cut(a, 0.47, 0.57, 0.63, roll=-0.07 + 0.18 * u, echo=True, grade=0.92)
        self.put("ink", 0.50, 0.47, 1.0, 1.0, mode=8, ink=col, alpha=0.78, depth=0.25)
        self.tag(NAMES[a], 0.74, 0.822, 0.43, col, -0.12)

    def battle(self, a, b, local, u, rupture):
        left = "fire"
        right = "inkburst" if b == "inkburst" else "neon"
        if rupture:
            page_mode = 6 if a == "chainsaw" else 3
        else:
            page_mode = 1 if b == "inkburst" else 3
            if a == "denji":
                left, right = a, b
        self.spread_page(
            page_mode,
            left,
            right,
            local,
            8,
            (0.49 + 0.025 * u, 0.29),
            (0.53, 0.28),
            0.84 if page_mode == 6 else 0.67,
            0.66,
            "#ed5332",
            "#ca82e1",
            impact=self.pulse,
        )
        if rupture:
            source = "spark" if a == "chainsaw" else "violet"
            if local < 4.2:
                self.fracture(source, FOCUS[source], 0.99, local * 0.95, SPOT[a])
        self.shock(local % 4, (0.48, 0.45), YELLOW if a == "chainsaw" else PINK, 51.0, 0.85)
        self.put("ink", 0.50, 0.49, 1.05, 1.1, mode=8, ink=DARK, alpha=0.48)
        if rupture and a == "chainsaw":
            if local > 1.1:
                self.tag("CHAINSAW", 0.255, 0.846, 0.43, "#ff8143", -0.08)
        elif left == "denji":
            self.put("pull", 0.50, 0.81, 0.192, roll=-0.18 + 0.19 * u)
        elif local > 0.85 or not rupture:
            self.tag("CHAINSAW", 0.21, 0.858, 0.39, "#ff8143", -0.08)
            self.tag("BOMB", 0.847, 0.82, 0.26, GREEN, 0.047)

    def credit(self, u):
        self.backing(2)
        self.window(
            "flower", 0.69, 0.497, 0.64, 0.92, roll=0.048, zoom=1.04 + 0.045 * u, grade=0.09, ink=PINK
        )
        self.put(
            "violet",
            0.12,
            0.50,
            0.55,
            0.55 * ASPECT,
            mode=3,
            roll=self.t * 0.27,
            crop=(0.05, 0.05, 0.90, 0.71),
            depth=0.64,
        )
        self.tag("EYE OF THE", 0.252, 0.345, 0.33, PAPER, -0.095)
        self.tag("TYPHOON", 0.327, 0.526, 0.53, YELLOW, -0.095)
        self.tag("KENSUKE USHIO", 0.31, 0.714, 0.34, PAPER, -0.075, style="label")
        self.put("storm", 0.089, 0.19, 0.15, roll=-0.32)

    def page(self, index, b):
        start, kind, a, c = self.cues[index]
        end = self.starts[index + 1] if index + 1 < len(self.starts) else (self.music.duration - FIRST_HIT) / BEAT
        local = max(0.0, b - start)
        u = np.clip(local / (end - start), 0.0, 1.0)
        self.which = index
        self.beat = b
        self.t = max(0.0, FIRST_HIT + b * BEAT)
        self.prog["time"] = self.t
        self.pulse = self.music.pulse(self.t)
        sign = 1 if index % 2 else -1
        fast = kind in ("rupture", "orbit", "duet", "xerox", "film", "mouth")
        sweep = math.exp(-local * 2.8) if index else 0.0
        self.camera = (
            sign * (0.045 * sweep + 0.019 * (u - 0.5)),
            0.016 * math.sin(math.pi * u),
            1.0 + 0.058 * u + 0.044 * sweep,
            sign * (0.022 * sweep + 0.013 * (u - 0.5)),
        )
        if fast:
            self.camera = (
                self.camera[0] + 0.012 * self.pulse * math.sin(self.t * 28.0),
                self.camera[1],
                self.camera[2] + 0.043 * self.pulse,
                self.camera[3] + sign * 0.020 * self.pulse,
            )
        if kind in ("mouth", "eye"):
            self.detail(a, c, local, u, kind)
        elif kind == "still":
            self.quiet(a, c, local, u)
        elif kind in ("duet", "rupture"):
            self.battle(a, c, local, u, kind == "rupture")
        elif kind == "credit":
            self.credit(u)
        else:
            getattr(self, kind)(a, c, local, u)
        # Toss a cut object through the lens. It moves on its own depth plane
        # in the final half-beat, then continues offscreen in the incoming shot.
        for seam, object_name in self.flybys:
            delta = b - seam
            if -0.68 < delta < 0.56:
                travel = (delta + 0.68) / 1.24
                self.put(
                    object_name,
                    -0.72 + 2.49 * travel,
                    0.72 - 0.34 * travel,
                    0.73,
                    roll=-0.44 + 0.91 * travel,
                    yaw=0.41 - 0.71 * travel,
                    depth=1.75,
                    blur=4.0,
                )
                break

    def prepare(self, target):
        target.use()
        target.clear(0.09, 0.07, 0.10, 1.0)
        self.gl.disable(moderngl.DEPTH_TEST)
        self.gl.enable(moderngl.BLEND)

    def frame(self, index):
        t = index / DESIGN_FPS
        b = (t - FIRST_HIT) / BEAT
        which = max(0, bisect_right(self.starts, b) - 1)
        mark = self.starts[which]
        local = max(0.0, b - mark)
        turning = mark in self.curls and local < self.curl_beats
        if turning and self.cached != which:
            self.prepare(self.prior)
            self.page(which - 1, mark - 0.065)
            self.cached = which
        self.prepare(self.stage)
        self.page(which, b)
        if turning:
            self.gl.enable(moderngl.DEPTH_TEST)
            self.gl.disable(moderngl.BLEND)
            self.turn["progress"] = ease(local / self.curl_beats)
            self.turn["lean"] = 0.22 if which % 2 else -0.19
            self.sheet.render()
        self.gl.disable(moderngl.DEPTH_TEST | moderngl.BLEND)
        self.targets[1].use()
        hit = (1 - ease(local / 0.64)) if mark and not turning and mark not in self.clean_entries else 0.0
        self.finish["seed"] = mark * 0.61 + 8.0
        # At phase 0.54 the finish shader's lateral shutter comes to rest.
        self.finish["phase"] = 0.54 if mark in self.clean_entries else 0.46 * (1 - hit)
        self.finish["frameIndex"] = float(index)
        self.finish["split"] = 0.11 + 2.71 * hit
        self.finish["tear"] = 0.82 * hit
        self.finish["feedback"] = 0
        self.screen.render(vertices=3)
        return self.targets[1].read(components=3, alignment=1)


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("archive", type=Path)
    ap.add_argument("song", type=Path)
    ap.add_argument("--width", type=int, default=1920)
    ap.add_argument("--still", nargs="+", type=int)
    args = ap.parse_args()
    if args.width <= 0 or args.width % 32:
        ap.error("Width must be a positive multiple of 32")
    DEST.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=DEST) as tmp:
        music = Music(args.song, Path(tmp))
        director = Typhoon(args.archive, args.width, music)
        if args.still:
            if any(i < 0 or i >= math.ceil(music.duration * DESIGN_FPS) for i in args.still):
                ap.error("Frame outside edit")
            for i in args.still:
                Image.frombytes("RGB", (director.width, director.height), director.frame(i)).save(
                    DEST / f"frame-{i:04}.jpg", quality=92
                )
        else:
            name = "Flip Side - Typhoon" + ("" if args.width == 1920 else f"-{args.width}") + ".mp4"
            render_movie(director, DEST / name, music.duration, lambda _: music.path)


if __name__ == "__main__":
    main()
