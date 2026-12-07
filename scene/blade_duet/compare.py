"""Create the local, frame-aligned 14–17 s reference / Blender review movie."""

import argparse
import json
from pathlib import Path
import shutil
import subprocess
from tempfile import TemporaryDirectory

import numpy as np
from PIL import Image, ImageDraw, ImageFont


DEFAULT = Path(__file__).resolve().parents[2] / "output" / "blade_duet" / "v2"


def luminance(ffmpeg, path, filters):
    data = subprocess.check_output(
        [
            ffmpeg,
            "-v",
            "error",
            "-i",
            str(path),
            "-an",
            "-vf",
            filters + ",scale=256:144:flags=area,format=gray",
            "-fps_mode",
            "passthrough",
            "-f",
            "rawvideo",
            "pipe:1",
        ]
    )
    return np.frombuffer(data, dtype=np.uint8).reshape(72, 144, 256).astype(np.int16)


def compare(reference, render):
    ffmpeg = shutil.which("ffmpeg")
    if not ffmpeg:
        raise RuntimeError("FFmpeg is required")
    candidate = Path(ffmpeg).with_name("ffprobe" + Path(ffmpeg).suffix)
    probe = str(candidate) if candidate.exists() else "ffprobe"
    for path in (reference, render):
        data = json.loads(
            subprocess.check_output(
                [
                    probe,
                    "-v",
                    "error",
                    "-select_streams",
                    "v:0",
                    "-show_entries",
                    "stream=width,height,r_frame_rate,avg_frame_rate,nb_frames",
                    "-of",
                    "json",
                    str(path),
                ]
            )
        )
        stream = data["streams"][0]
        if (stream["width"], stream["height"], stream["avg_frame_rate"], stream["r_frame_rate"]) != (
            1920,
            1080,
            "24/1",
            "24/1",
        ):
            raise ValueError(f"Expected 1080p at 24 fps: {path}")
        count = int(stream["nb_frames"])
        if (path == reference and count < 408) or (path == render and count != 72):
            raise ValueError(f"Unexpected frame count {count} in {path}")

    with TemporaryDirectory(dir=render.parent) as tmp:
        folder = Path(tmp)
        header = Image.new("RGB", (3840, 56), "#14141a")
        draw = ImageDraw.Draw(header)
        face = ImageFont.truetype("msyh.ttc", 29)
        for x, title in [(26, "原片  ·  14–17 秒"), (1946, "新版  ·  Blender")]:
            draw.text((x, 27), title, font=face, fill="#efeffa", anchor="lm")
        header.save(folder / "labels.png")
        out = folder / "comparison.mp4"
        graph = (
            "[0:v]trim=start_frame=336:end_frame=408,setpts=N/(24*TB),setsar=1[l];"
            "[1:v]setpts=N/(24*TB),setsar=1[r];[l][r]hstack=shortest=1[pair];"
            "[2:v]scale=3840:56:out_color_matrix=bt709:out_range=tv,format=yuv420p,setsar=1[legend];"
            "[pair][legend]vstack=shortest=1[v];"
            "[0:a]atrim=start=14:end=17,asetpts=PTS-STARTPTS[a]"
        )
        subprocess.run(
            [
                ffmpeg,
                "-v",
                "error",
                "-i",
                str(reference),
                "-i",
                str(render),
                "-loop",
                "1",
                "-framerate",
                "24",
                "-i",
                str(folder / "labels.png"),
                "-filter_complex",
                graph,
                "-map",
                "[v]",
                "-map",
                "[a]",
                "-c:v",
                "libx264",
                "-preset",
                "fast",
                "-crf",
                "16",
                "-pix_fmt",
                "yuv420p",
                "-color_range",
                "tv",
                "-colorspace",
                "bt709",
                "-color_primaries",
                "bt709",
                "-color_trc",
                "bt709",
                "-c:a",
                "aac",
                "-b:a",
                "192k",
                "-movflags",
                "+faststart",
                str(out),
            ],
            check=True,
        )
        for offset, path, selection in [
            (0, reference, "trim=start_frame=336:end_frame=408"),
            (1920, render, "trim=end_frame=72"),
        ]:
            target = luminance(ffmpeg, path, selection)
            actual = luminance(ffmpeg, out, f"crop=1920:1080:{offset}:0")
            errors = np.abs(actual - target).mean(axis=(1, 2))
            nearest = [int(np.abs(target - frame).mean(axis=(1, 2)).argmin()) for frame in actual]
            if nearest != list(range(72)) or errors.max() > 2:
                raise ValueError(f"Frame alignment or color mismatch on {path}: {errors.max():.3f}")
            print(f"{path.name}: all 72 frames match in order, max downsampled luma MAE {errors.max():.3f}")
        out.replace(render.parent / "comparison.mp4")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("reference", type=Path)
    parser.add_argument("--render", type=Path, default=DEFAULT / "blade-duet.mp4")
    args = parser.parse_args()
    compare(args.reference, args.render)
