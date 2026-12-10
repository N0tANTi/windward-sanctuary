"""Verify the encoded film and optionally create a local, time-aligned study."""
import argparse
import json
import os
from pathlib import Path
import shutil
import subprocess

import numpy as np
from PIL import Image


OUT = Path(__file__).resolve().parents[2] / "output" / "tideway"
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
    times = [.85,5.41,7.92,13.05]
    strip = Image.new("RGB", (216*len(times)+3*(len(times)-1),384), "#153136")
    for i,t in enumerate(times):
        raw = run(ffmpeg,"-v","error","-ss",t,"-i",MOVIE,"-vf","scale=216:384","-frames:v","1","-f","rawvideo","-pix_fmt","rgb24","-")
        strip.paste(Image.frombytes("RGB",(216,384),raw),(219*i,0))
    strip.save(OUT/"preview.jpg", quality=93,subsampling=0)


def comparison(reference):
    if not reference.is_file():
        raise FileNotFoundError(reference)
    dest = OUT/"comparison.mp4"
    tmp = dest.with_name(f"comparison.{os.getpid()}.partial.mp4")
    try:
        run(binary("ffmpeg"),"-hide_banner","-v","error","-y","-i",reference,"-i",MOVIE,
            "-filter_complex","[0:v]fps=60,scale=396:704,setsar=1,tpad=stop_mode=clone:stop_duration=0.10[l];[1:v]scale=396:704,setsar=1[r];[l][r]hstack=shortest=1[v]",
            "-map","[v]","-map","1:a:0","-t","15.25","-c:v","libx264","-preset","fast","-crf","19","-pix_fmt","yuv420p","-c:a","copy","-movflags","+faststart",tmp)
        run(binary("ffmpeg"),"-v","error","-xerror","-i",tmp,"-f","null","-")
        tmp.replace(dest)
    finally:
        tmp.unlink(missing_ok=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--reference", type=Path)
    args = parser.parse_args()
    verify()
    if args.reference:
        comparison(args.reference)
