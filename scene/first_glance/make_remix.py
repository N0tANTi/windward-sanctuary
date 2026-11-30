"""Render the Paper Butterfly Letter cut from a local First Glance reference or trace.

Usage: python make_remix.py reference.mp4 output.mp4
Requires FFmpeg, NumPy, Pillow, OpenCV, and a CJK typeface for the shop sign.
"""

import argparse
from functools import lru_cache
from pathlib import Path
import shutil
import subprocess
import tempfile

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

from butterflies import draw_butterflies
from paper_insert import render_insert
from score import build_audio


WIDTH, HEIGHT = 1280, 720
TOP, BOTTOM = 92, 628
INSERT_BEFORE, INSERT_FRAMES = 602, 66
SOURCE_FRAMES = 1522
TONES = (0, 25, 62, 103, 145, 190, 226, 255)
COLD = ("091323", "16293d", "344e67", "526f83", "7c999e", "abc4c1", "d6ded2", "f3f0df")
WARM = ("102027", "293438", "52594f", "83836c", "b3ad88", "dac69b", "f3dfb7", "fff5dd")


def tonal_map(colors):
    stops = np.asarray([tuple(bytes.fromhex(c))[::-1] for c in colors])
    channels = [np.interp(np.arange(256), TONES, stops[:, i]) for i in range(3)]
    return np.rint(np.stack(channels, axis=1)).astype(np.uint8).reshape(256, 1, 3)


COLD_MAP, WARM_MAP = tonal_map(COLD), tonal_map(WARM)


@lru_cache(maxsize=1)
def distance_from_hand():
    # The open palm is at (405, 275) in the release shot.
    y, x = np.ogrid[TOP:BOTTOM, :WIDTH]
    return np.hypot((x - 405) * 0.95, (y - 275) * 1.12).astype(np.float32)


def smoothstep(x):
    x = np.clip(x, 0.0, 1.0)
    return x * x * (3.0 - 2.0 * x)


def grade(frame, index):
    picture = frame[TOP:BOTTOM]
    tone = cv2.cvtColor(picture, cv2.COLOR_BGR2GRAY)
    if index < 640:
        cold = cv2.addWeighted(cv2.applyColorMap(tone, COLD_MAP), 0.85, picture, 0.15, 0)
    if index >= 596:
        warm = cv2.addWeighted(cv2.applyColorMap(tone, WARM_MAP), 0.60, picture, 0.40, 0)
    if index < 596:
        picture[:] = cold
    elif index >= 640:
        picture[:] = warm
    else:
        # A pool of lamplight has formed around her fingers during the cutaway.
        elapsed = index - 595 + (7 if index >= INSERT_BEFORE else 0)
        radius = -120 + 1200 * smoothstep(elapsed / 44)
        front = smoothstep((radius - distance_from_hand() + 96) / 192).astype(np.float32)
        picture[:] = cv2.blendLinear(cold, warm, 1 - front, front)


def find_sign_font(explicit):
    candidates = [explicit] if explicit else [
        Path("C:/Windows/Fonts/simsun.ttc"),
        Path("/System/Library/Fonts/Supplemental/Songti.ttc"),
        Path("/usr/share/fonts/opentype/noto/NotoSerifCJK-Regular.ttc"),
    ]
    for font in candidates:
        if font.is_file():
            return font
    raise FileNotFoundError("Pass --sign-font with a Chinese or Japanese typeface")


def paint_shop_sign(font_path):
    # A weathered postmark and five separately spaced painted characters.
    scale = 3
    panel = Image.new("L", (420 * scale, 66 * scale))
    draw = ImageDraw.Draw(panel)
    font = ImageFont.truetype(str(font_path), 42 * scale)
    for i, letter in enumerate("風待郵便室"):
        draw.text(((86 + i * 66) * scale, 9 * scale), letter, fill=245, font=font, anchor="lt")
    emblem = Image.new("L", panel.size)
    stamp = ImageDraw.Draw(emblem)
    def points(coords):
        return [tuple(v * scale for v in point) for point in coords]
    stamp.ellipse((12 * scale, 8 * scale, 62 * scale, 57 * scale), outline=230, width=2 * scale)
    stamp.line(points([(24, 25), (50, 25), (50, 41), (24, 41), (24, 25)]),
               fill=244, width=2 * scale)
    stamp.line(points([(24, 25), (37, 35), (50, 25)]), fill=244, width=2 * scale)
    masks = [np.asarray(layer.resize((420, 66), Image.Resampling.LANCZOS)).astype(np.float32) / 255
             for layer in (panel, emblem)]
    speckle = np.random.default_rng(2026).uniform(0.84, 1.0, masks[0].shape).astype(np.float32)
    return [cv2.GaussianBlur(m * speckle, (3, 3), 0.55) for m in masks]


def shop_sign(frame, index, masks):
    if index < 1426:
        return
    # Track measured facade edges through the slow push-in. Extrapolate the
    # same camera move through the white fade, where the edges disappear.
    dt = index - 1451
    left, right = 221 - dt * 0.28, 1065 + dt * 0.285
    ledge = 210 + dt * 0.08
    w = int(round((right - left) * 0.44))
    h = int(round(66 * w / 420))
    x = round((left + right - w) / 2)
    y = round(ledge - 0.51 * (ledge - TOP) - h / 2)
    patch = frame[y:y + h, x:x + w]
    fade = float(smoothstep((index - 1425) / 25))
    # Pigment picks up local wall light so the sign belongs on the facade.
    for mask, ink in zip(masks, ((0.34, 0.39, 0.40), (0.33, 0.39, 0.64))):
        alpha = (cv2.resize(mask, (w, h), interpolation=cv2.INTER_AREA) * fade)[:, :, None]
        patch[:] = np.rint(patch * (1 - alpha * (1 - np.asarray(ink, np.float32)))).astype(np.uint8)


def render(base, output, font_path):
    ffmpeg = shutil.which("ffmpeg")
    if not ffmpeg:
        raise FileNotFoundError("FFmpeg is required")
    probe = Path(ffmpeg).with_name("ffprobe" + Path(ffmpeg).suffix)
    dims = subprocess.check_output([str(probe) if probe.is_file() else "ffprobe", "-v", "error",
                                    "-select_streams", "v:0", "-show_entries", "stream=width,height,r_frame_rate",
                                    "-of", "csv=p=0", str(base)], text=True).strip()
    if dims != "1280,720,24000/1001":
        raise ValueError(f"Expected the 1280x720, 24000/1001 reference. Received {dims}")
    masks = paint_shop_sign(font_path)
    cv2.setNumThreads(2)
    output.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=output.parent) as scratch:
        wav = Path(scratch) / "score.wav"
        movie = Path(scratch) / "cut.mp4"
        build_audio(base, wav, insert_before=INSERT_BEFORE, insert_frames=INSERT_FRAMES)
        decode = [ffmpeg, "-v", "error", "-xerror", "-nostdin", "-i", str(base), "-map", "0:v:0",
                  "-fps_mode", "passthrough", "-pix_fmt", "bgr24", "-f", "rawvideo", "pipe:1"]
        filters = ("scale=in_range=full:out_range=limited:out_color_matrix=bt709,"
                   "format=yuv420p,setparams=range=limited:color_primaries=bt709:color_trc=bt709:colorspace=bt709,setsar=1")
        encode = [ffmpeg, "-v", "error", "-xerror", "-nostdin", "-f", "rawvideo", "-pix_fmt", "bgr24",
                  "-s", f"{WIDTH}x{HEIGHT}", "-r", "24000/1001", "-i", "pipe:0", "-i", str(wav),
                  "-map", "0:v", "-map", "1:a", "-vf", filters, "-c:v", "libx264", "-preset", "fast",
                  "-crf", "16", "-color_range", "tv", "-colorspace", "bt709", "-color_trc", "bt709",
                  "-color_primaries", "bt709", "-c:a", "aac", "-b:a", "256k", "-movflags", "+faststart", str(movie)]
        with subprocess.Popen(decode, stdout=subprocess.PIPE) as reader, subprocess.Popen(encode, stdin=subprocess.PIPE) as writer:
            try:
                for index in range(SOURCE_FRAMES):
                    raw = reader.stdout.read(WIDTH * HEIGHT * 3)
                    if len(raw) != WIDTH * HEIGHT * 3:
                        raise RuntimeError(f"Reference ended before source frame {index}")
                    if index == INSERT_BEFORE:
                        for j in range(INSERT_FRAMES):
                            writer.stdin.write(render_insert(j / (INSERT_FRAMES - 1)).tobytes())
                    frame = np.frombuffer(raw, np.uint8).reshape(HEIGHT, WIDTH, 3).copy()
                    grade(frame, index)
                    shop_sign(frame, index, masks)
                    draw_butterflies(frame, index)
                    writer.stdin.write(frame.tobytes())
                    if (index + 1) % 300 == 0:
                        print(f"Rendered {index + 1}/{SOURCE_FRAMES} reference frames", flush=True)
                if reader.stdout.read(1) or reader.wait():
                    raise RuntimeError("Reference duration or decode error")
                writer.stdin.close()
                if writer.wait():
                    raise RuntimeError("Encoding failed")
            finally:
                if reader.poll() is None:
                    reader.kill()
                if writer.poll() is None:
                    writer.kill()
        movie.rename(output)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("base", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--sign-font", type=Path)
    args = parser.parse_args()
    if not args.base.is_file() or args.output.exists():
        parser.error("Supply an existing reference and a new output path")
    render(args.base, args.output, find_sign_font(args.sign_font))


if __name__ == "__main__":
    main()
