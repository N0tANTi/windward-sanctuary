"""Verify the encoded film and optionally create a local, time-aligned study."""
import argparse
import json
import os
from pathlib import Path
import shutil
import subprocess
import tempfile

import numpy as np
from PIL import Image, ImageDraw, ImageFont


OUT = Path(__file__).resolve().parents[2] / "output" / "tideway" / "railflow"
MOVIE = OUT / "tideway.mp4"


def binary(name):
    override = os.environ.get(name.upper() + "_PATH")
    if override:
        return override
    if os.name == "nt":
        paths = subprocess.check_output(["where.exe", name], text=True).splitlines()
        for item in paths:
            file = Path(item)
            if file.is_file() and file.stat().st_size > 0:
                return str(file)
    return shutil.which(name) or name


def run(*args):
    return subprocess.check_output(list(map(str, args)))


def verify():
    ffmpeg = binary("ffmpeg")
    probe = binary("ffprobe")
    streams = json.loads(run(probe, "-v", "error", "-show_streams", "-of", "json", MOVIE))["streams"]
    video, sound = streams
    assert (video["codec_name"], video["width"], video["height"], video["r_frame_rate"]) == ("h264", 720, 1280, "60/1")
    assert (sound["codec_name"], sound["sample_rate"], sound["channels"]) == ("aac", "48000", 2)
    assert all(abs(float(s["duration"]) - 15.25) < .001 for s in streams)
    fields = json.loads(run(probe, "-v", "error", "-select_streams", "v", "-show_frames", "-show_entries",
                            "frame=best_effort_timestamp_time", "-of", "json", MOVIE))["frames"]
    pts = np.array([float(f["best_effort_timestamp_time"]) for f in fields])
    assert len(pts) == 915 and np.max(np.abs(pts-np.arange(915)/60)) < .000002
    raw = run(ffmpeg, "-v", "error", "-xerror", "-i", MOVIE, "-an", "-vf", "scale=54:96", "-pix_fmt", "rgb24", "-f", "rawvideo", "-")
    frames = np.frombuffer(raw, dtype=np.uint8).reshape(-1,96,54,3)
    assert len(frames) == 915
    delta = np.abs(np.diff(frames.astype(np.int16), axis=0)).mean(axis=(1,2,3))
    assert delta.min() > .10
    pcm = run(ffmpeg, "-v", "error", "-xerror", "-i", MOVIE, "-vn", "-f", "f32le", "-")
    audio = np.frombuffer(pcm, dtype="<f4").reshape(-1,2)
    assert np.all(np.isfinite(audio)) and np.all(audio.std(axis=0) > .01)
    peak = 20*np.log10(np.max(np.abs(audio)))
    assert -25 < peak < -.1 and np.max(np.abs(audio[:,0]-audio[:,1])) > .005
    print(f"915 frames, 15.25 s, minimum adjacent-frame difference {delta.min():.3f}/255, decoded peak {peak:.2f} dBFS")
    # Sample the final encoded file, including the jump, surfacing pod and arch.
    times = [2.99,6.30,6.53,8.48]
    strip = Image.new("RGB", (216*len(times)+3*(len(times)-1),384), "#153136")
    for i,t in enumerate(times):
        raw = run(ffmpeg,"-v","error","-ss",t,"-i",MOVIE,"-vf","scale=216:384","-frames:v","1","-f","rawvideo","-pix_fmt","rgb24","-")
        strip.paste(Image.frombytes("RGB",(216,384),raw),(219*i,0))
    strip.save(OUT/"preview.jpg", quality=93,subsampling=0)


def comparison(reference, previous):
    paths = [reference, previous, MOVIE] if previous else [reference, MOVIE]
    for source in paths:
        if not source.is_file():
            raise FileNotFoundError(source)
    dest = OUT/"comparison.mp4"
    tmp = dest.with_name(f"comparison.{os.getpid()}.partial.mp4")
    try:
        with tempfile.TemporaryDirectory() as work:
            width, height = (342, 608) if previous else (396, 704)
            labels = ["Reference", "Sideslip", "Railflow"] if previous else ["Reference", "Railflow"]
            header = Image.new("RGB", (width*len(paths),34), "#16282f")
            draw = ImageDraw.Draw(header)
            font = ImageFont.load_default(size=18)
            for i, label in enumerate(labels):
                draw.text((width*i+12,6),label,font=font,fill="#f0f4ee")
            header_path = Path(work)/"labels.png"
            header.save(header_path)
            inputs = [arg for source in paths for arg in ["-i", source]]
            filters = [f"[{i}:v]fps=60,scale={width}:{height},setsar=1,tpad=stop_mode=clone:stop_duration=0.10[p{i}]" for i in range(len(paths))]
            frames = "".join(f"[p{i}]" for i in range(len(paths)))
            filters += [f"{frames}hstack=inputs={len(paths)}:shortest=1[strip]",
                        f"[{len(paths)}:v][strip]vstack=inputs=2:shortest=1[v]"]
            run(binary("ffmpeg"),"-hide_banner","-v","error","-y",*inputs,"-loop","1","-framerate","60","-i",header_path,
                "-filter_complex",";".join(filters),"-map","[v]","-map",f"{len(paths)-1}:a:0","-t","15.25","-c:v","libx264",
                "-preset","fast","-crf","19","-pix_fmt","yuv420p","-c:a","copy","-movflags","+faststart",tmp)
        run(binary("ffmpeg"),"-v","error","-xerror","-i",tmp,"-f","null","-")
        tmp.replace(dest)
    finally:
        tmp.unlink(missing_ok=True)


def grade_comparison():
    before, after = (Image.open(OUT/name).convert("RGB") for name in ("ungraded.jpg", "graded.jpg"))
    if before.size != after.size:
        raise ValueError("The grade stills have different dimensions")
    delta = np.abs(np.asarray(before, dtype=np.int16)-np.asarray(after, dtype=np.int16)).mean()
    if delta < 2:
        raise ValueError("Grade switch produced no visible change")
    width, height = before.size
    sheet = Image.new("RGB", (width*2+2,height+40), "#16282f")
    sheet.paste(before, (0,40))
    sheet.paste(after, (width+2,40))
    draw = ImageDraw.Draw(sheet)
    chinese = Path(os.environ.get("WINDIR", "C:/Windows"))/"Fonts"/"msyh.ttc"
    labels = ("调色关", "调色开") if chinese.exists() else ("Grade off", "Grade on")
    font = ImageFont.truetype(str(chinese), 19) if chinese.exists() else ImageFont.load_default(size=19)
    for x, label in zip((12, width+14), labels):
        draw.text((x,7), label+"   ·   5.41 s", fill="#f2f3ea", font=font)
    sheet.save(OUT/"grade-comparison.jpg", quality=96, subsampling=0)
    print(f"Matched grade stills at 5.41 s: mean absolute channel difference {delta:.2f}/255")


def action_study(previous):
    """Original-speed close-ups of two landings and a change of rail."""
    focus = np.asarray(json.loads((OUT/"focus.json").read_text()), dtype=float)
    assert focus.shape == (915,2)
    crop = (278,224)
    segments = [(144,220),(358,441),(449,590)]
    def follow(start, end, axis):
        # Linear tracking at 1/6-second intervals avoids a jittery close-up.
        keys = [*range(start,end-1,10),end-1]
        centers = focus[keys,axis]*(720,1280)[axis]-crop[axis]/2
        expr = f"{centers[0]:.3f}"
        for a,b,v,w in zip(keys,keys[1:],centers,centers[1:]):
            slope = (w-v)*60/(b-a)
            expr += f"+({slope:.3f})*clip(t-{(a-start)/60:.6f},0,{(b-a)/60:.6f})"
        return expr
    n = len(segments)
    filters = [f"[{i}:v]split={n}"+''.join(f"[v{i}_{j}]" for j in range(n)) for i in range(2)]
    filters.append(f"[1:a]asplit={n}"+''.join(f"[a{j}]" for j in range(n)))
    for j,(start,end) in enumerate(segments):
        for i in range(2):
            filters.append(f"[v{i}_{j}]trim=start_frame={start}:end_frame={end},setpts=PTS-STARTPTS,"
                           f"crop={crop[0]}:{crop[1]}:x='{follow(start,end,0)}':y='{follow(start,end,1)}',"
                           f"scale=500:402:flags=lanczos,setsar=1[c{i}_{j}]")
        filters.append(f"[c0_{j}][c1_{j}]hstack[s{j}]")
        length = (end-start)/60
        filters.append(f"[a{j}]atrim=start_sample={start*800}:end_sample={end*800},asetpts=PTS-STARTPTS,"
                       f"afade=t=in:d=0.012,afade=t=out:st={length-.012:.6f}:d=0.012[b{j}]")
    filters.append("".join(f"[s{j}]" for j in range(n))+f"concat=n={n}:v=1:a=0,fps=60[strip]")
    filters.append("".join(f"[b{j}]" for j in range(n))+f"concat=n={n}:v=0:a=1[audio]")
    filters.append("[2:v][strip]vstack=shortest=1[video]")
    header = Image.new("RGB",(1000,42),"#16282f")
    font_path = Path(os.environ.get("WINDIR","C:/Windows"))/"Fonts"/"msyh.ttc"
    font = ImageFont.truetype(str(font_path),20) if font_path.exists() else ImageFont.load_default(size=20)
    titles = ("上一版 · 掠浪", "新版 · 切浪") if font_path.exists() else ("Previous / Sideslip","New / Railflow")
    draw = ImageDraw.Draw(header)
    for x,title in enumerate(titles):
        draw.text((500*x+14,7),title,font=font,fill="#f2f3ea")
    dest = OUT/"action-study.mp4"
    tmp = dest.with_name(f"action-study.{os.getpid()}.partial.mp4")
    try:
        with tempfile.TemporaryDirectory() as work:
            name = Path(work)/"label.png"
            header.save(name)
            run(binary("ffmpeg"),"-v","error","-y","-i",previous,"-i",MOVIE,"-loop","1","-framerate","60","-i",name,
                "-filter_complex",";".join(filters),"-map","[video]","-map","[audio]","-c:v","libx264","-crf","16",
                "-pix_fmt","yuv420p","-c:a","aac","-b:a","192k","-movflags","+faststart",tmp)
        run(binary("ffmpeg"),"-v","error","-xerror","-i",tmp,"-f","null","-")
        frames = run(binary("ffprobe"),"-v","error","-select_streams","v:0","-show_entries","stream=nb_frames",
                     "-of","default=nw=1:nk=1",tmp)
        assert int(frames) == sum(b-a for a,b in segments), f"Unexpected action study frame count {frames!r}"
        tmp.replace(dest)
    finally:
        tmp.unlink(missing_ok=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--reference", type=Path)
    parser.add_argument("--previous", type=Path)
    args = parser.parse_args()
    verify()
    if (OUT/"ungraded.jpg").exists() or (OUT/"graded.jpg").exists():
        grade_comparison()
    if args.reference:
        comparison(args.reference, args.previous)
    if args.previous and (OUT/"focus.json").exists():
        action_study(args.previous)
