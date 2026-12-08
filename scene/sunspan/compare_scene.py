"""Compare three local shots at the crank, on the bridge and at the lens."""
import argparse
import os
from pathlib import Path
import subprocess
import tempfile

from PIL import Image, ImageDraw, ImageFont

from build import OUTPUT


def compare(reference, previous):
    current = OUTPUT / "sunspan.mp4"
    shots = [(8.75, 4.6, 3.4), (12.9, 8.75, 2.6), (29.1, 13.2, 3)]
    with tempfile.TemporaryDirectory(dir=OUTPUT) as directory:
        tmp = Path(directory)
        strip = Image.new("RGB", (1920, 44), "#f5e6cf")
        label = ImageDraw.Draw(strip)
        font = ImageFont.truetype(str(Path(os.environ["WINDIR"]) / "Fonts/msyh.ttc"), 19)
        for i, text in enumerate(("关卡参考", "上一版", "本版")):
            label.text((i*640+20, 7), text, font=font, fill="#3d4051")
        strip.save(tmp / "labels.png")
        # Seeks are per source. All three play at native speed; the right pair
        # shares the exact same route. Only the newest mix is heard.
        args = ["ffmpeg", "-v", "error", "-y", "-filter_complex_threads", "3"]
        filters = []
        for i, (ref_t, t, duration) in enumerate(shots):
            for j, (movie, start) in enumerate(((reference, ref_t), (previous, t), (current, t))):
                stream = i*3+j
                args += ["-threads", "2", "-ss", str(start), "-t", str(duration), "-i", str(movie)]
                filters.append(f"[{stream}:v]scale=640:360,setsar=1,fps=60,setpts=PTS-STARTPTS[v{stream}]")
            filters.append("".join(f"[v{i*3+j}]" for j in range(3))+f"hstack=inputs=3[h{i}]")
            filters.append(f"[{i*3+2}:a]asetpts=PTS-STARTPTS,afade=t=in:d=0.025,"
                           f"afade=t=out:st={duration-.035}:d=0.035[a{i}]")
        filters += ["[h0][h1][h2]concat=n=3:v=1:a=0,pad=1920:404[panels]",
                    "[panels][9:v]overlay=0:360:eof_action=repeat[v]",
                    "[a0][a1][a2]concat=n=3:v=0:a=1[a]"]
        movie = tmp / "scene-comparison.mp4"
        subprocess.run(args+["-i", str(tmp/"labels.png"), "-filter_complex", ";".join(filters),
            "-map", "[v]", "-map", "[a]", "-c:v", "libx264", "-crf", "17", "-preset", "fast",
            "-pix_fmt", "yuv420p", "-threads", "6", "-c:a", "aac", "-b:a", "192k",
            "-movflags", "+faststart", str(movie)], check=True)
        subprocess.run(["ffmpeg", "-v", "error", "-xerror", "-i", str(movie), "-f", "null", "-"], check=True)
        movie.replace(OUTPUT / movie.name)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("reference", type=Path)
    parser.add_argument("previous", type=Path)
    inputs = parser.parse_args()
    compare(inputs.reference, inputs.previous)
