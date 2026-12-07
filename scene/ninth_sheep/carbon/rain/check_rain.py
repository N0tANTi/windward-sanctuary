"""Check the local picture print and compare the complete embedded sound with its source."""
import argparse
import json
from pathlib import Path
import shutil
import subprocess
import sys

from PIL import Image
from edit_rain import FPS, FRAMES

HERE = Path(__file__).resolve().parent
sys.path.append(str(HERE.parents[1]))
from verify import decode, still

OUT = HERE.parents[3] / "output/ninth_sheep/carbon/rain"
FILM = OUT / "复写·雨声.mp4"


def probe(path, *options):
    binary = Path(shutil.which("ffmpeg")).with_stem("ffprobe")
    return json.loads(subprocess.check_output([
        str(binary), "-v", "error", *options, "-of", "json", str(path)
    ]))


def audio_packets(path):
    return probe(path, "-select_streams", "a:0", "-show_packets", "-show_data_hash", "sha256",
                 "-show_entries", "packet=pts,dts,size,data_hash")["packets"]


def pcm_hash(path):
    return decode("-i", path, "-map", "0:a:0", "-c:a", "pcm_f32le", "-f", "hash",
                  "-hash", "sha256", "-").strip()


def check(reference, still_life=False):
    film = OUT / "still-life/复写·雨声（静物版）.mp4" if still_life else FILM
    video, audio = probe(film, "-count_frames", "-show_streams")["streams"]
    assert (video["codec_name"], video["width"], video["height"], video["avg_frame_rate"],
            int(video["nb_read_frames"])) == ("h264", 1440, 1080, "24/1", FRAMES)
    original, = probe(reference, "-select_streams", "a:0", "-show_streams")["streams"]
    assert (audio["codec_name"], audio["sample_rate"], audio["channels"]) == ("aac", "44100", 2)
    assert all(audio[key] == original[key] for key in ("time_base", "start_pts", "duration_ts"))
    packets = audio_packets(reference)
    assert packets and packets == audio_packets(film), "Encoded audio packets or timing changed"
    assert pcm_hash(reference) == pcm_hash(film), "Decoded samples differ"
    decode("-i", film, "-f", "null", "-")
    card = Image.new("RGB", (1208, 604), (20, 18, 21))
    for i, frame in enumerate((160, 297, 348, 441, 648, 1282)):
        image = still(film, frame / FPS)
        if still_life and frame == 160:
            image.save(film.parent / "静物.jpg", quality=94)
        thumb = image.resize((400, 300), Image.Resampling.LANCZOS)
        card.paste(thumb, ((i % 3) * 404, (i // 3) * 304))
    card.save(film.parent / "preview.jpg", quality=93)
    print(f"{FRAMES} picture frames, {len(packets)} identical AAC packets, PCM identical.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("reference", type=Path)
    parser.add_argument("--still-life", action="store_true")
    args = parser.parse_args()
    check(args.reference, args.still_life)
