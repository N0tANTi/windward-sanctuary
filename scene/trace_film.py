"""Retrace the tonal regions and ink of a constant-frame-rate film.

Requires NumPy, OpenCV, and FFmpeg (with ffprobe).
Usage: python trace_film.py reference.mp4 traced.mp4
"""

import argparse
from collections import deque
from concurrent.futures import ThreadPoolExecutor
import json
from pathlib import Path
import shutil
import subprocess
import tempfile

import cv2
import numpy as np


INK_BRUSH = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))
# Anchor the endpoints to video black and white, including a few superwhite levels.
LUMA_LEVELS = np.unique(np.r_[0, 8, np.rint(np.linspace(16, 235, 36)), 242, 249, 255]).astype(int)
CHROMA_LEVELS = np.unique(np.r_[np.arange(0, 253, 4), 255]).astype(int)


def paint_regions(plane, levels):
    """Trace nested isobrightness contours and paint their enclosed regions."""
    low, high, _, _ = cv2.minMaxLoc(plane)
    cuts = (levels[1:] + levels[:-1]) // 2
    start = int(np.searchsorted(cuts, int(low), side="left"))
    stop = int(np.searchsorted(cuts, int(high), side="left"))
    canvas = np.full(plane.shape, int(levels[start]), np.uint8)
    for index in range(start, stop):
        mask = cv2.compare(plane, int(cuts[index]), cv2.CMP_GT)
        # RETR_LIST retains holes; a single filled draw uses their even/odd rule.
        contours, _ = cv2.findContours(mask, cv2.RETR_LIST, cv2.CHAIN_APPROX_SIMPLE)
        if contours:
            cv2.drawContours(canvas, contours, -1, int(levels[index + 1]), cv2.FILLED)
    return canvas


def restore_wash(drawn, reference, radius):
    """Keep slow gradients and local colour balance after the contour pass."""
    source_wash = cv2.GaussianBlur(reference, (0, 0), radius)
    painted_wash = cv2.GaussianBlur(drawn, (0, 0), radius)
    delta = cv2.subtract(source_wash, painted_wash, dtype=cv2.CV_16S)
    return cv2.addWeighted(drawn, 1, delta, 0.85, 0, dtype=cv2.CV_8U)


def trace_luma(luma):
    clean = cv2.bilateralFilter(luma, 5, 9, 2)
    # Temporarily lift fine dark strokes off the colour plate.
    paper = cv2.morphologyEx(clean, cv2.MORPH_CLOSE, INK_BRUSH)
    ink = cv2.subtract(paper, clean)
    plate = cv2.resize(paper, None, fx=0.90, fy=0.90, interpolation=cv2.INTER_AREA)
    drawn = paint_regions(plate, LUMA_LEVELS)
    drawn = cv2.resize(drawn, (luma.shape[1], luma.shape[0]), interpolation=cv2.INTER_LINEAR)
    return cv2.subtract(restore_wash(drawn, paper, 3), ink)


def trace_chroma(plane):
    clean = cv2.bilateralFilter(plane, 5, 5, 2)
    drawn = paint_regions(clean, CHROMA_LEVELS)
    drawn = cv2.GaussianBlur(drawn, (3, 3), 0.55)
    return restore_wash(drawn, clean, 2)


def trace_frame(frame, width, height):
    y_size = width * height
    uv_size = y_size // 4
    data = np.frombuffer(frame, np.uint8)
    y = data[:y_size].reshape(height, width)
    u = data[y_size:y_size + uv_size].reshape(height // 2, width // 2)
    v = data[y_size + uv_size:].reshape(height // 2, width // 2)
    return b"".join(plane.tobytes() for plane in (trace_luma(y), trace_chroma(u), trace_chroma(v)))


def transcode(source, dest, workers):
    ffmpeg = shutil.which("ffmpeg")
    if not ffmpeg:
        raise RuntimeError("ffmpeg is missing")
    # Prefer matching binaries; some Windows installations also expose a stale ffprobe shim.
    sibling = Path(ffmpeg).with_name("ffprobe" + Path(ffmpeg).suffix)
    probe = str(sibling) if sibling.is_file() else "ffprobe"
    info = subprocess.check_output([
        probe, "-v", "error", "-select_streams", "v:0", "-show_streams",
        "-of", "json", str(source),
    ])
    video = json.loads(info)["streams"][0]
    width, height = video["width"], video["height"]
    if width % 2 or height % 2:
        raise ValueError("4:2:0 rendering requires even frame dimensions")
    color_tags = []
    for key, flag in (("color_range", "-color_range"), ("color_space", "-colorspace"),
                      ("color_transfer", "-color_trc"), ("color_primaries", "-color_primaries")):
        if video.get(key) not in (None, "unknown", "unspecified"):
            color_tags.extend([flag, video[key]])
    decode = [
        ffmpeg, "-v", "error", "-xerror", "-nostdin", "-i", str(source), "-map", "0:v:0",
        "-fps_mode", "passthrough", "-pix_fmt", "yuv420p", "-f", "rawvideo", "pipe:1",
    ]
    aspect = video.get("sample_aspect_ratio", "1:1")
    if aspect in ("N/A", "0:1"):
        aspect = "1:1"
    encode = [
        ffmpeg, "-v", "error", "-xerror", "-nostdin", "-y", "-f", "rawvideo",
        "-pixel_format", "yuv420p", "-video_size", f"{width}x{height}",
        "-framerate", video["r_frame_rate"], *color_tags, "-i", "pipe:0", "-i", str(source),
        "-map", "0:v:0", "-map", "1:a:0?", "-vf", f"setsar={aspect.replace(':', '/')}",
        "-c:v", "libx264", "-threads:v", "4",
        "-preset", "fast", "-crf", "15", *color_tags, "-c:a", "copy",
        "-movflags", "+faststart", str(dest),
    ]
    cv2.setNumThreads(1)
    frame_size = width * height * 3 // 2
    count = 0
    with subprocess.Popen(decode, stdout=subprocess.PIPE) as reader:
        try:
            with subprocess.Popen(encode, stdin=subprocess.PIPE) as writer:
                try:
                    with ThreadPoolExecutor(max_workers=workers) as pool:
                        pending = deque()
                        while raw := reader.stdout.read(frame_size):
                            if len(raw) != frame_size:
                                raise RuntimeError("Incomplete decoded frame")
                            pending.append(pool.submit(trace_frame, raw, width, height))
                            count += 1
                            if len(pending) >= workers * 2:
                                writer.stdin.write(pending.popleft().result())
                            if count % 240 == 0:
                                print(f"Traced {count} frames", flush=True)
                        if reader.wait() != 0 or not count:
                            raise RuntimeError("Failed to decode the full input")
                        for task in pending:
                            writer.stdin.write(task.result())
                    writer.stdin.close()
                    if writer.wait() != 0:
                        raise RuntimeError("FFmpeg encoding failed")
                finally:
                    if writer.poll() is None:
                        writer.kill()
        finally:
            reader.stdout.close()
            if reader.poll() is None:
                reader.kill()
    print(f"Finished {count} frames", flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--workers", type=int, default=5)
    args = parser.parse_args()
    if args.source.resolve() == args.output.resolve() or args.output.exists():
        parser.error("Choose a new output path")
    if args.workers < 1:
        parser.error("--workers must be positive")
    args.output.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=args.output.parent) as staging:
        staged = Path(staging) / "trace.mp4"
        transcode(args.source, staged, args.workers)
        staged.rename(args.output)


if __name__ == "__main__":
    main()
