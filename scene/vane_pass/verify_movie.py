"""Make the low-bitrate viewing copy and verify decoded pacing and audio."""
import hashlib
import json
import os
from pathlib import Path
import shutil
import subprocess

DIR = Path(__file__).resolve().parents[2] / "output/vane_pass/overdrive"
FFMPEG = os.environ.get("FFMPEG_PATH", "ffmpeg")
encoder = Path(shutil.which(FFMPEG) or FFMPEG).resolve()
sibling = encoder.with_name("ffprobe" + encoder.suffix)
FFPROBE = os.environ.get("FFPROBE_PATH") or (str(sibling) if sibling.is_file() else "ffprobe")


def verify(path):
    args = [FFPROBE, "-v", "error", "-show_streams", "-show_format", "-of", "json", str(path)]
    media = json.loads(subprocess.check_output(args))
    video, sound = media["streams"]
    assert video["avg_frame_rate"] == "60/1" and int(video["nb_frames"]) == 2400
    assert float(video["duration"]) == float(sound["duration"]) == 40
    stamps = subprocess.check_output([FFPROBE, "-v", "error", "-select_streams", "v:0", "-show_frames",
                                     "-show_entries", "frame=best_effort_timestamp_time", "-of", "csv=p=0", str(path)], text=True)
    times = [float(row.split(",")[0]) for row in stamps.splitlines() if row and row[0].isdigit()]
    assert len(times) == 2400
    assert max(abs(value - i / 60) for i, value in enumerate(times)) < .000002
    digests = subprocess.check_output([FFMPEG, "-v", "error", "-xerror", "-i", str(path), "-map", "0:v",
                                      "-vf", "scale=160:90", "-f", "framemd5", "-"], text=True)
    frames = [row.rsplit(",", 1)[1].strip() for row in digests.splitlines() if row and not row.startswith("#")]
    assert len(frames) == 2400 and all(a != b for a, b in zip(frames, frames[1:]))
    subprocess.run([FFMPEG, "-v", "error", "-xerror", "-i", str(path), "-map", "0:a", "-f", "null", "-"], check=True)
    packets = subprocess.check_output([FFMPEG, "-v", "error", "-i", str(path), "-map", "0:a", "-c", "copy",
                                       "-f", "adts", "-"])
    print(path.name, video["width"], video["height"], video["bit_rate"], len(frames), "distinct adjacent frames")
    return hashlib.sha256(packets).hexdigest()


if __name__ == "__main__":
    full = DIR / "overdrive.mp4"
    light = DIR / "overdrive-720p.mp4"
    partial = DIR / f"light.{os.getpid()}.mp4"
    try:
        subprocess.run([FFMPEG, "-v", "error", "-y", "-i", str(full), "-vf", "scale=1280:720:flags=lanczos",
                        "-c:v", "libx264", "-preset", "fast", "-crf", "20", "-maxrate", "6M", "-bufsize", "9M",
                        "-g", "120", "-pix_fmt", "yuv420p", "-c:a", "copy", "-movflags", "+faststart", str(partial)], check=True)
        master_audio = verify(full)
        assert verify(partial) == master_audio
        partial.replace(light)
        print("Matching AAC", master_audio)
    finally:
        partial.unlink(missing_ok=True)
