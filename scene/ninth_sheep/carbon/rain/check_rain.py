"""Check the local picture print and compare the complete embedded sound with its source."""
import argparse
import json
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

import numpy as np
from PIL import Image
from edit_rain import FLOWER_STARTS, FPS, FRAMES, INTERCUT_STARTS, RAIN_MACRO_IN, STOP, TraceEdit, add_trace_options, media_path
from memories import GLIMPSES

HERE = Path(__file__).resolve().parent
sys.path.append(str(HERE.parents[1]))
from verify import decode, still

OUT = HERE.parents[3] / "output/ninth_sheep/carbon/rain"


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


def memory_excerpt(film, first):
    target = film.parent / f"{first / FPS:g}秒起·回忆片段.mp4"
    with tempfile.TemporaryDirectory(dir=film.parent) as temp:
        cut = Path(temp) / "excerpt.mp4"
        decode("-ss", first / FPS, "-i", film, "-map", "0:v:0", "-map", "0:a:0",
               "-vf", "scale=960:720:flags=lanczos", "-c:v", "libx264", "-crf", "18",
               "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", cut)
        v, a = probe(cut, "-count_frames", "-show_streams")["streams"]
        assert int(v["nb_read_frames"]) == FRAMES - first and a["channels"] == 2
        decode("-i", cut, "-f", "null", "-")
        cut.replace(target)


def memory_stills(film):
    card = Image.new("RGB", (1088, 270), (18, 20, 21))
    for i, frame in enumerate((884, 1067, 1132)):
        thumb = still(film, frame / FPS).resize((360, 270), Image.Resampling.LANCZOS)
        card.paste(thumb, (i * 364, 0))
    card.save(film.parent / "回忆.jpg", quality=93)


def check_intercut(film, starts=INTERCUT_STARTS):
    data = decode("-ss", RAIN_MACRO_IN / FPS, "-i", film, "-map", "0:v:0",
                  "-frames:v", STOP - RAIN_MACRO_IN, "-vf", "scale=128:96:flags=area",
                  "-pix_fmt", "gray", "-f", "rawvideo", "-")
    frames = np.frombuffer(data, dtype=np.uint8).reshape(-1, 96, 128).astype(np.int16)
    jumps = np.abs(np.diff(frames, axis=0)).mean(axis=(1, 2))
    expected = starts[1:]
    strongest = np.sort(np.argsort(jumps)[-len(expected):])
    observed = (RAIN_MACRO_IN + 1 + strongest).tolist()
    assert observed == expected, f"Picture cuts {observed} differ from the edit {expected}"
    assert jumps[strongest].min() > 3 * np.median(jumps), "Picture changes blend into the shot motion"
    print(f"{len(observed)} interior cuts verified in the encoded 36–47.5s passage.")


def check_rain_transition(film):
    first = RAIN_MACRO_IN - FPS
    data = decode("-ss", first / FPS, "-i", film, "-map", "0:v:0", "-frames:v", FPS + FPS // 2,
                  "-vf", "scale=192:144:flags=area", "-pix_fmt", "rgb24", "-f", "rawvideo", "-")
    frames = np.frombuffer(data, dtype=np.uint8).reshape(-1, 144, 192, 3).astype(np.int16)
    r, g, b = frames.transpose(3, 0, 1, 2)
    # A few warm window lights belong to the next shot. The old one-frame
    # ember insert covered more than 40% of the image with bright red-orange.
    hot_area = ((r > 130) & (r > g + 36) & (r > b + 44)).mean(axis=(1, 2))
    assert hot_area.max() < .12, f"Unexpected red flash at frame {first + hot_area.argmax()}"
    glass = frames[1:FPS]  # from the first glass frame through the last one before the drops
    steps = np.abs(np.diff(glass, axis=0)).mean(axis=(1, 2, 3))
    assert steps[-1] < max(4., 3 * np.median(steps)), "One-frame cut at the end of the rain window"
    print(f"Glass to drops: frame {RAIN_MACRO_IN-1} agrees with the lead-in; max warm area {hot_area.max():.1%}.")


def check(reference, still_life=False, memories=False, *, traces=False):
    film = media_path(OUT, still_life, memories, traces=traces)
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
    print(f"{FRAMES} picture frames, {len(packets)} identical AAC packets, PCM identical.")
    if traces:
        if traces == TraceEdit.INTERCUT:
            check_intercut(film)
        elif traces == TraceEdit.FLOWER_PRINT:
            check_rain_transition(film)
            check_intercut(film, FLOWER_STARTS)
            still(film, 45.25).save(film.parent / "花印.jpg", quality=94)
        first = RAIN_MACRO_IN - 2 * FPS if traces == TraceEdit.FLOWER_PRINT else RAIN_MACRO_IN
        memory_excerpt(film, first)
        if traces == TraceEdit.LONG_TAKE:
            still(film, 41.).save(film.parent / "雨痕.jpg", quality=94)
        return
    if memories:
        memory_excerpt(film, GLIMPSES[0][0])
        memory_stills(film)
        return
    card = Image.new("RGB", (1208, 604), (20, 18, 21))
    for i, frame in enumerate((160, 297, 348, 441, 648, 1282)):
        image = still(film, frame / FPS)
        if still_life and frame == 160:
            image.save(film.parent / "静物.jpg", quality=94)
        thumb = image.resize((400, 300), Image.Resampling.LANCZOS)
        card.paste(thumb, ((i % 3) * 404, (i // 3) * 304))
    card.save(film.parent / "preview.jpg", quality=93)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("reference", type=Path)
    parser.add_argument("--still-life", action="store_true")
    parser.add_argument("--memories", action="store_true")
    add_trace_options(parser)
    args = parser.parse_args()
    check(args.reference, args.still_life, args.memories, traces=args.traces)
