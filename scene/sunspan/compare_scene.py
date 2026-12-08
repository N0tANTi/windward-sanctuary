"""Make a local, synchronized scene comparison from rendered films."""
import argparse
import os
from pathlib import Path
import subprocess
import tempfile

from PIL import Image, ImageDraw, ImageFont

from build import OUTPUT


def compare(movies, labels, shots, name):
    panels = len(movies)
    width = 1920 // panels
    height = width * 9 // 16
    with tempfile.TemporaryDirectory(dir=OUTPUT) as directory:
        tmp = Path(directory)
        strip = Image.new("RGB", (1920, 44), "#f5e6cf")
        label = ImageDraw.Draw(strip)
        font = ImageFont.truetype(str(Path(os.environ["WINDIR"]) / "Fonts/msyh.ttc"), 19)
        for i, text in enumerate(labels):
            label.text((i*width+20, 7), text, font=font, fill="#3d4051")
        strip.save(tmp / "labels.png")
        # Seek independently, preserve native speed and take audio from the rightmost panel.
        args = ["ffmpeg", "-v", "error", "-y", "-filter_complex_threads", "3"]
        filters = []
        for i, (starts, duration, crop) in enumerate(shots):
            picture = (f"crop={crop}," if crop else "") + f"scale={width}:{height},setsar=1,fps=60"
            for j, (movie, start) in enumerate(zip(movies, starts, strict=True)):
                stream = i*panels+j
                args += ["-threads", "2", "-ss", str(start), "-t", str(duration), "-i", str(movie)]
                filters.append(f"[{stream}:v]{picture},setpts=PTS-STARTPTS[v{stream}]")
            row = "".join(f"[v{i*panels+j}]" for j in range(panels))
            filters.append(row+f"hstack=inputs={panels}[h{i}]")
            filters.append(f"[{(i+1)*panels-1}:a]asetpts=PTS-STARTPTS,afade=t=in:d=0.025,"
                           f"afade=t=out:st={duration-.035}:d=0.035[a{i}]")
        count = len(shots)
        rows = "".join(f"[h{i}]" for i in range(count))
        audio = "".join(f"[a{i}]" for i in range(count))
        filters += [f"{rows}concat=n={count}:v=1:a=0,pad=1920:{height+44}[panels]",
                    f"[panels][{count*panels}:v]overlay=0:{height}:eof_action=repeat[v]",
                    f"{audio}concat=n={count}:v=0:a=1[a]"]
        movie = tmp / name
        subprocess.run(args+["-i", str(tmp/"labels.png"), "-filter_complex", ";".join(filters),
            "-map", "[v]", "-map", "[a]", "-c:v", "libx264", "-crf", "17", "-preset", "fast",
            "-pix_fmt", "yuv420p", "-threads", "6", "-c:a", "aac", "-b:a", "192k",
            "-movflags", "+faststart", str(movie)], check=True)
        subprocess.run(["ffmpeg", "-v", "error", "-xerror", "-i", str(movie), "-f", "null", "-"], check=True)
        movie.replace(OUTPUT / movie.name)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("reference", type=Path, nargs="?", help="Gameplay reference for the three-column study")
    parser.add_argument("previous", type=Path)
    edition = parser.add_mutually_exclusive_group()
    edition.add_argument("--light", action="store_true", help="Compare the salt bay and daylight renders")
    edition.add_argument("--shore", action="store_true", help="Compare two real-time playthroughs at the bridge and inlet")
    parser.add_argument("--current", type=Path)
    inputs = parser.parse_args()
    current = inputs.current or OUTPUT / ("sunspan-showcase.mp4" if inputs.shore else "sunspan.mp4")
    if inputs.shore and not inputs.reference:
        compare([inputs.previous,current], ["调整前","调整后"], [([6.1,6.1],14,None)], "shore-comparison.mp4")
    elif inputs.light and not inputs.reference:
        cuts = [(1, 1.8, None), (5.4, 2.1, "640:360:295:492"), (8.8, 2.3, None),
                (17.8, 2.1, "640:360:350:433"), (21, 3, None)]
        compare([inputs.previous, current], ["盐湾版", "天光版"],
                [([t, t], d, crop) for t, d, crop in cuts], "light-comparison.mp4")
    elif inputs.reference and not (inputs.light or inputs.shore):
        cuts = [(8.75, 4.6, 3.4), (12.9, 8.75, 2.6), (29.1, 13.2, 3)]
        compare([inputs.reference, inputs.previous, current], ["关卡参考", "上一版", "本版"],
                [([ref, t, t], d, None) for ref, t, d in cuts], "scene-comparison.mp4")
    else:
        parser.error("Pass a previous film with --shore or --light, or a reference and previous film")
