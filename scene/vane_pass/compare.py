"""Compare the user's reference and the two local films by shot function."""
import argparse
import io
import os
from pathlib import Path
import subprocess
import tempfile

from PIL import Image, ImageDraw, ImageFont


ROOT = Path(__file__).resolve().parents[2]
FIRST = ROOT / "output/vane_pass"
NEW = FIRST / "ironreach"
FFMPEG = os.environ.get("FFMPEG_PATH", "ffmpeg")
TITLES = ["参考片  RED SCARF", "《风刻峡》首版", "《赤锈矿海》改版"]
WIDTH, HEIGHT = 640, 360
DARK, PAPER = "#29282d", "#f1dec1"


def font(size, bold=False):
    folder = Path(os.environ.get("WINDIR", "C:/Windows")) / "Fonts"
    return ImageFont.truetype(str(folder / ("msyhbd.ttc" if bold else "msyh.ttc")), size)


def columns():
    image = Image.new("RGB", (3 * WIDTH, 54), DARK)
    draw = ImageDraw.Draw(image)
    for i, title in enumerate(TITLES):
        draw.text((i * WIDTH + 18, 9), title, font=font(24, True), fill=PAPER)
    return image


def still(path, seconds):
    data = subprocess.check_output([
        FFMPEG, "-v", "error", "-ss", str(seconds), "-i", str(path), "-frames:v", "1",
        "-vf", f"scale={WIDTH}:{HEIGHT}:flags=lanczos", "-f", "image2pipe", "-vcodec", "png", "-"
    ])
    return Image.open(io.BytesIO(data)).convert("RGB")


def contact_sheet(films):
    rows = [("贴地进谷", 10.60, 1.20), ("穿过拱下", 21.40, 6.60), ("远景地标", 40.50, 14.55)]
    sheet = Image.new("RGB", (3 * WIDTH, 54 + len(rows) * (HEIGHT + 35)), DARK)
    sheet.paste(columns())
    draw = ImageDraw.Draw(sheet)
    for i, (label, ref_time, demo_time) in enumerate(rows):
        y = 54 + i * (HEIGHT + 35)
        for col, (film, t) in enumerate(zip(films, [ref_time, demo_time, demo_time])):
            x = col * WIDTH
            sheet.paste(still(film, t), (x, y))
            draw.text((x + 13, y + HEIGHT + 4), f"{label}    {t:.2f} s", font=font(17), fill=PAPER)
    sheet.save(NEW / "comparison.jpg", quality=93)


def comparison_movie(films):
    with tempfile.TemporaryDirectory(dir=NEW) as temporary:
        headers = Path(temporary) / "headers.png"
        target = Path(temporary) / "comparison.mp4"
        columns().save(headers)
        args = [FFMPEG, "-v", "error", "-y"]
        for start in [9.6, 19.0, 36.5]:
            args += ["-ss", str(start), "-t", "5", "-i", str(films[0])]
        args += ["-i", str(films[1]), "-i", str(films[2]), "-loop", "1", "-framerate", "30", "-i", str(headers)]
        tracks = [f"[{i}:v]fps=30,scale={WIDTH}:{HEIGHT},setsar=1,format=yuv420p,setpts=PTS-STARTPTS[v{i}]"
                  for i in range(5)]
        tracks += ["[v0][v1][v2]concat=n=3:v=1:a=0[ref]", "[ref][v3][v4]hstack=inputs=3[views]",
                   "[5:v]format=yuv420p,setsar=1[head]", "[head][views]vstack=inputs=2:shortest=1[out]"]
        subprocess.run(args + [
            "-filter_complex_threads", "2", "-filter_complex", ";".join(tracks), "-map", "[out]",
            "-map", "4:a:0", "-t", "15", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "18",
            "-preset", "fast", "-c:a", "copy", "-movflags", "+faststart", str(target)
        ], check=True)
        target.replace(NEW / "comparison.mp4")


def traverse_camera_sheet(reference):
    """Pair shots by their role in the edit, with original playback times."""
    folder = FIRST / "traverse"
    movie = folder / "traverse.mp4"
    rows = [
        ("低位跟拍穿障", (19.5, 21.0), (3.35, 5.05)),
        ("从近处切到全景，交代空间尺度", (26.1, 28.2), (8.45, 10.30)),
        ("沿巨构掠过，让构件从前景穿过", (37.2, 39.55), (21.4, 26.3)),
        ("用一次大字击破收住动作，再回到飞行", (46.7, 57.5), (32.40, 39.70)),
    ]
    w, h, margin = 400, 225, 28
    columns_x = [margin, margin + w + 6, margin + 2*w + 30, margin + 3*w + 36]
    row_h = h + 68
    sheet = Image.new("RGB", (columns_x[-1] + w + margin, 119 + len(rows)*row_h + 12), "#f1eadb")
    draw = ImageDraw.Draw(sheet)
    draw.text((margin, 13), "高速穿越 · 镜头对照", font=font(32, True), fill="#22282b")
    draw.text((margin, 65), "参考片   /   60 秒", font=font(22, True), fill="#8c4c39")
    draw.text((columns_x[2], 65), "赤锈矿海   /   40 秒", font=font(22, True), fill="#236967")
    for i, (label, refs, ours) in enumerate(rows):
        y = 109 + i * row_h
        draw.line((margin, y, sheet.width-margin, y), fill="#b9b0a0", width=1)
        draw.text((margin, y + 7), label, font=font(19, True), fill="#262b2c")
        for j, (path, time) in enumerate(zip((reference, reference, movie, movie), (*refs, *ours))):
            x, top = columns_x[j], y + 39
            sheet.paste(still(path, time).resize((w, h), Image.Resampling.LANCZOS), (x, top))
            draw.text((x, top + h + 2), f"{time:.2f} s", font=font(14), fill="#504d45")
    sheet.save(folder / "camera-study.jpg", quality=93)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("reference", type=Path)
    parser.add_argument("--movie", action="store_true")
    parser.add_argument("--traverse", action="store_true", help="compare the reference and the 40-second scenic cut")
    opts = parser.parse_args()
    if opts.traverse:
        traverse_camera_sheet(opts.reference)
    else:
        movies = [opts.reference, FIRST / "vane-pass.mp4", NEW / "vane-pass.mp4"]
        contact_sheet(movies)
        if opts.movie:
            comparison_movie(movies)
