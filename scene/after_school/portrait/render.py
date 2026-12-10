"""Rebuild the portrait-based cast from the local reference drawings and plates."""

import argparse
import json
import shutil
import subprocess as sp
import sys
import tempfile
from pathlib import Path

import cv2
import numpy as np
from figure import Figure
from PIL import Image
from plates import shoes

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "dusk"))
sys.path.insert(0, str(HERE.parent))
from compose import compose
from performance import motion

BASE = HERE.parents[2] / "output/after_school"


def write(path, img):
    ok, data = cv2.imencode(path.suffix, img)
    if not ok:
        raise OSError(path)
    data.tofile(path)


def source_frames(movie, w, h, indices=None):
    cmd = ["ffmpeg", "-v", "error", "-i", str(movie), "-an"]
    if indices:
        expr = "+".join(f"eq(n\\,{i})" for i in indices)
        cmd += ["-vf", f"select={expr}", "-fps_mode", "passthrough"]
    cmd += ["-threads", "2", "-f", "rawvideo", "-pix_fmt", "bgra", "-"]
    with sp.Popen(cmd, stdout=sp.PIPE) as reader:
        try:
            while data := reader.stdout.read(w * h * 4):
                yield np.frombuffer(data, np.uint8).reshape(h, w, 4)
            if reader.wait():
                raise RuntimeError("Incomplete pose reference.")
        finally:
            reader.stdout.close()
            if reader.poll() is None:
                reader.kill()


def build(standing, warm, rain, base, dest, still, side_sheet=None):
    cfg = json.loads((base / "layers.json").read_text(encoding="utf8"))
    dusk = base / "dusk"
    x, y, w, h = cfg["actor"]["rect"]
    standing = Image.open(standing).convert("RGBA")
    if standing.size != (244, 408):
        raise ValueError("Use the supplied 244 x 408 transparent illustration.")
    poses = motion(base)
    rain_image = Image.open(rain).convert("RGB")
    if side_sheet:
        from watching import Watching, clear_profile_silhouette

        side = Watching(Image.open(side_sheet).convert("RGB"), rain_image, poses)
    else:
        side = None
    figure = Figure(standing, Image.open(warm).convert("RGB"), rain_image, watching=side)
    room = cv2.imdecode(np.fromfile(dusk / cfg["room"], np.uint8), 1)
    if side_sheet:
        clear_profile_silhouette(room)
    shoes(standing, room)
    ref = base / cfg["actor"]["file"]
    if still:
        cat = cv2.imdecode(np.fromfile(dusk / cfg["foreground"], np.uint8), -1)
        ids = [0, 117, 371]
        for i, src in zip(ids, source_frames(ref, w, h, ids)):
            actor = figure.frame(src, poses[i], i)
            out = room.copy()
            a = actor[:, :, 3:4].astype("f") / 255
            patch = out[y : y + h, x : x + w]
            patch[:] = np.rint(patch * (1 - a) + actor[:, :, :3] * a)
            ca = cat[:, :, 3:4].astype("f") / 255
            write(dest / f"pose-{i}.jpg", np.uint8(out * (1 - ca) + cat[:, :, :3] * ca + 0.5))
        return
    write(dest / cfg["room"], room)
    for file in (cfg["foreground"], cfg["tv"]["file"], cfg["audio"], "layers.json"):
        shutil.copyfile(dusk / file, dest / file)
    args = [
        "ffmpeg",
        "-v",
        "error",
        "-y",
        "-f",
        "rawvideo",
        "-pixel_format",
        "bgra",
        "-video_size",
        f"{w}x{h}",
        "-framerate",
        "30",
        "-i",
        "-",
        "-c:v",
        "qtrle",
        "-pix_fmt",
        "argb",
        "-threads",
        "2",
        str(dest / cfg["actor"]["file"]),
    ]
    with sp.Popen(args, stdin=sp.PIPE) as proc:
        count = 0
        for i, src in enumerate(source_frames(ref, w, h)):
            drawn = figure.frame(src, poses[i], i)
            proc.stdin.write(drawn.tobytes())
            if i in (0, 117):
                write(dest / f"pose-{i:03d}.png", drawn)
            count += 1
            if count % 100 == 0:
                print(f"{count}/401", flush=True)
        proc.stdin.close()
        if proc.wait() or count != 401:
            raise RuntimeError("Incomplete character layer")
    compose(dest, dest / ("watching.mp4" if side_sheet else "portrait.mp4"))


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("standing", type=Path)
    p.add_argument("warm", type=Path)
    p.add_argument("rain", type=Path)
    p.add_argument("--base", type=Path, default=BASE)
    p.add_argument("--out", type=Path)
    p.add_argument(
        "--side-sheet", type=Path, help="Render the watching-TV variant using the supplied model sheet."
    )
    p.add_argument("--still", action="store_true")
    args = p.parse_args()
    name = "watching" if args.side_sheet else "portrait"
    args.out = args.out or args.base / name
    other = "portrait" if args.side_sheet else "watching"
    if args.out.resolve() in (
        args.base.resolve(),
        (args.base / "dusk").resolve(),
        (args.base / other).resolve(),
    ):
        p.error("Use a separate output folder.")
    cv2.setNumThreads(3)
    args.out.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=args.out, prefix="render-") as tmp:
        staging = Path(tmp)
        build(args.standing, args.warm, args.rain, args.base, staging, args.still, args.side_sheet)
        for f in staging.iterdir():
            f.replace(args.out / f.name)
