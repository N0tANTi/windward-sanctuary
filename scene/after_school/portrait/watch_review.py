"""Check side-view motion in the encoded movie and export a real-time detail shot."""

import argparse
import subprocess as sp
import sys
from pathlib import Path

import cv2
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "dusk"))
from check import check_timing, check_tracks, frame


def displacements(movie):
    ref = np.asarray(frame(movie, 117, 2560))
    ref = cv2.cvtColor(ref, cv2.COLOR_RGB2GRAY)
    # Stable ink corners on the actual controller, shoulder seam, ear and nape.
    anchors = [(958, 1055, 15, 52), (1267, 834, 16, 29), (1226, 695, 15, 37), (1302, 808, 13, 38)]
    templates = [ref[y - r : y + r + 1, x - r : x + r + 1] for x, y, r, _ in anchors]
    x0, y0, w, h = 831, 515, 550, 624
    cmd = [
        "ffmpeg",
        "-v",
        "error",
        "-i",
        str(movie),
        "-vf",
        f"crop={w}:{h}:{x0}:{y0}",
        "-threads",
        "2",
        "-an",
        "-f",
        "rawvideo",
        "-pix_fmt",
        "gray",
        "-",
    ]
    coords = []
    with sp.Popen(cmd, stdout=sp.PIPE) as proc:
        while packet := proc.stdout.read(w * h):
            img = np.frombuffer(packet, "u1").reshape(h, w)
            points = []
            for template, (x, y, r, reach) in zip(templates, anchors):
                left, top = x - x0 - r - reach, y - y0 - r - reach
                size = 2 * (r + reach) + 1
                window = img[top : top + size, left : left + size]
                score = cv2.matchTemplate(window, template, cv2.TM_CCOEFF_NORMED)
                _, quality, _, (px, py) = cv2.minMaxLoc(score)
                points.append((px - reach, py - reach, quality))
            coords.append(points)
        if proc.wait() or len(coords) != 401:
            raise RuntimeError("Incomplete motion check.")
    return np.array(coords)


def review(folder, source):
    movie = folder / "watching.mp4"
    check_timing(movie, source)
    check_tracks(folder)
    trace = displacements(movie)
    grip, shoulder, ear, tail = trace.transpose(1, 0, 2)
    shoulder_travel = np.ptp(shoulder[:, :2], axis=0)
    relative = np.ptp(tail[:, :2] - ear[:, :2], axis=0)
    correlation = np.corrcoef(shoulder[:, 0], grip[:, 0])[0, 1]
    assert np.min(shoulder[:, 2]) > 0.78 and 6 < shoulder_travel[0] < 26, shoulder_travel
    assert correlation > 0.70, correlation
    # The hair tip changes position relative to the ear after the recoil.
    assert 3 < relative[0] < 30 and np.min(ear[:, 2]) > 0.78, relative
    # Check the physical iris in the side-view drawing, through one blink.
    counts = []
    for i in (77, 81, 86):
        shot = np.asarray(frame(movie, i, 2560).crop((1117, 654, 1184, 723)), dtype=np.int16)
        r, g, b = shot.transpose(2, 0, 1)
        counts.append(int(np.sum((g > r + 8) & (g > b + 4) & (g > 50) & (r < 160))))
    assert counts[1] < 0.78 * min(counts[0], counts[2]), counts
    shot = frame(movie, 117, 2560)
    shot.crop((740, 440, 1764, 1160)).save(folder / "closeup.jpg", quality=95)
    # Native-resolution crop, all 150 frames are shown at normal speed.
    clip = folder / "motion.mp4"
    sp.run(
        [
            "ffmpeg",
            "-v",
            "error",
            "-y",
            "-i",
            str(movie),
            "-ss",
            "8.333333",
            "-t",
            "5.0",
            "-vf",
            "crop=1024:720:740:440",
            "-c:v",
            "libx264",
            "-preset",
            "fast",
            "-crf",
            "15",
            "-c:a",
            "aac",
            "-b:a",
            "160k",
            "-movflags",
            "+faststart",
            str(clip),
        ],
        check=True,
    )
    print(
        f"401 frames; same AAC; actor switch OK. Shoulder travel {shoulder_travel}, "
        f"grip/shoulder correlation {correlation:.3f}, tip relative to ear {relative}, iris {counts}."
    )


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("folder", type=Path)
    ap.add_argument("source", type=Path)
    args = ap.parse_args()
    review(args.folder, args.source)
