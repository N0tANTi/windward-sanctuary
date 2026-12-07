"""Render the 32.67-second Typhoon cut and its music-only A/B copy."""

import argparse
import math
import subprocess
import tempfile
from pathlib import Path

from build_cards import ASPECT, ease, render_movie
from build_typhoon import DEST, GREEN, PAPER, PINK, YELLOW, Music, Typhoon
from typhoon_short_audio import ShortMusic, print_mixes


class ShortCut(Typhoon):
    cues = (
        (0, "sleeve", "denji", "reze"),
        (3, "handset", "reze", "street"),
        (7, "vinyl", "reze", "cafe"),
        (11, "eye", "denji", "reze"),
        (14, "stack", "chainsaw", "fire"),
        (16, "portrait", "power", "power_denji"),
        (18, "portrait", "aki", "aki_city"),
        (20, "portrait", "angel", "pair"),
        (22, "portrait", "makima", "makima_veil"),
        (24, "portrait", "pochita", "denji"),
        (26, "orbit", "denji", "reze"),
        (30, "xerox", "bomb", "inkburst"),
        (32, "still", "reze", "flower"),
        (36, "pin", "hand", "reze"),
        (40, "eye", "reze", "spark"),
        (47, "rupture", "chainsaw", "fire"),
        (51, "stack", "bomb", "inkburst"),
        (54, "duet", "fire", "neon"),
        (58, "mouth", "chainsaw", "reze"),
        (60, "still", "reze", "violet"),
        (62, "rupture", "bomb", "inkburst"),
        (68, "chase", "chainsaw", "bomb"),
        (72, "xerox", "chainsaw", "fire"),
        (74, "stack", "reze", "blackcoat"),
        (76, "duet", "denji", "reze"),
        (82, "credit", "reze", "flower"),
    )
    curls = frozenset({7, 26, 32, 76, 82})
    curl_beats = 0.84
    flybys = ((3, "cut_denji"), (26, "cut_pochita"), (74, "pull"))

    def pin(self, hand, reze, local, u):
        self.backing(3)
        self.window(reze, 0.74, 0.48, 0.49, 0.95, zoom=1.35, roll=0.06, grade=0.60, ink=PINK)
        self.window(hand, 0.43, 0.49, 0.80, 0.91, zoom=1.27 + 0.12 * u, focus=(0.37, 0.24), roll=-0.06)
        release = ease((local - 2) / 1.12)
        x, y = 0.462 - 0.91 * release, 0.650 - 0.47 * release
        radius = 0.068 + 0.24 * release
        roll = -0.35 - 1.62 * release
        self.put("pull", x + 0.004, y + 0.007, radius, mode=7, roll=roll)
        self.put("pull", x, y, radius, roll=roll, depth=1.4)
        self.put("tape", 0.11, 0.15, 0.14, 0.045, mode=5, roll=-0.22, ink=PAPER)

    def chase(self, a, b, local, u):
        # The moving centreline brings both halves of the torn spread back together.
        self.backing(0)
        seam = 0.45 + 0.14 * math.sin(u * math.tau)
        self.window("fire", seam - 0.33, 0.43, 0.72, 1.12, zoom=1.12 + 0.21 * u, roll=0.08, depth=0.65)
        self.window("inkburst", seam + 0.33, 0.52, 0.70, 1.13, zoom=1.41 - 0.26 * u, roll=0.08, depth=0.66)
        self.cut(a, 0.15 + 0.15 * ease(u * 1.8), 0.63, 0.41, roll=-0.08 + 0.10 * u, echo=True)
        self.cut(b, 0.91 - 0.17 * ease(u * 1.7), 0.58, 0.43, roll=0.08 - 0.12 * u)
        self.put("ink", 0.5, 0.49, 1.02, 1.0, mode=8, ink=GREEN, alpha=0.30)
        self.put("storm", seam, 0.23, 0.12, roll=-self.t, depth=1.21)
        self.put("bolt", seam, 0.81, 0.16, 0.11 * ASPECT, roll=-0.22, ink=YELLOW, depth=1.3)


def render_pair(archive, song, dest, title, director_type, mixer):
    dest.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=dest) as tmp:
        work = Path(tmp)
        music = ShortMusic(Music(song, work))
        mixer(music, work)
        director = director_type(archive, 1920, music)
        full = work / f"{title}.mp4"
        clean = work / f"{title} - Music Only.mp4"
        render_movie(director, full, music.duration, lambda _: work / "mix.wav")
        subprocess.run(
            [
                "ffmpeg",
                "-v",
                "error",
                "-i",
                str(full),
                "-i",
                str(work / "music.wav"),
                "-map",
                "0:v:0",
                "-map",
                "1:a:0",
                "-c:v",
                "copy",
                "-c:a",
                "aac",
                "-b:a",
                "256k",
                "-movflags",
                "+faststart",
                str(clean),
            ],
            check=True,
        )
        for movie in (full, clean):
            movie.replace(dest / movie.name)
            print(dest / movie.name)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path)
    parser.add_argument("song", type=Path)
    args = parser.parse_args()
    render_pair(args.archive, args.song, DEST / "short", "Flip Side - Typhoon Short", ShortCut, print_mixes)


if __name__ == "__main__":
    main()
