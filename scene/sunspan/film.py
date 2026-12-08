"""Record the solved keyboard replay in Edge, mix its events, and check the MP4."""
import argparse
import base64
import json
import shutil
import subprocess
import tempfile
from pathlib import Path

from playwright.sync_api import sync_playwright

from build import OUTPUT, build

CAT_CREDIT = "Six-key adaptation of the BongoCat standard model, https://github.com/ayangweb/BongoCat"

def keyboard_preview(ffmpeg, movie, dest):
    # Clip the corner of the encoded film, retaining the two different jump keys.
    filters = ("fps=18,crop=450:266:0:814,split[pixels][colors];"
               "[colors]palettegen=stats_mode=diff[palette];"
               "[pixels][palette]paletteuse=dither=bayer")
    subprocess.run([ffmpeg, "-v", "error", "-y", "-ss", "1.35", "-t", "4",
                    "-i", str(movie), "-vf", filters, "-loop", "0", str(dest)], check=True)


def export(showcase=False):
    url = build().as_uri() + ("#showcase" if showcase else "#capture")
    name = "sunspan-showcase.mp4" if showcase else "sunspan.mp4"
    preview = "showcase-preview.jpg" if showcase else "preview.jpg"
    ffmpeg = shutil.which("ffmpeg")
    if not ffmpeg:
        raise RuntimeError("FFmpeg must be on PATH")
    probe = Path(ffmpeg).resolve().with_name("ffprobe" + Path(ffmpeg).suffix)
    with tempfile.TemporaryDirectory(dir=OUTPUT) as tmp, sync_playwright() as pw:
        temp = Path(tmp)
        browser = pw.chromium.launch(channel="msedge")
        page = browser.new_page(offline=True, viewport={"width": 1280, "height": 720})
        errors = []
        page.on("pageerror", lambda err: errors.append(str(err)))
        page.goto(url)
        fps = 60
        duration = page.evaluate("sunspanFilm.duration")
        count = fps * duration
        page.evaluate("([i,fps]) => sunspanFilm.draw(i,fps)", [count - 1, fps])
        result = page.evaluate("sunspanFilm.state()")
        assert result["falls"] == int(showcase) and 0 < result["finish"] < duration - 1, result
        if showcase:
            actions = [e["kind"] for e in result["events"] if e["kind"] != "step"]
            assert actions == ["jump","land","jump","land","ratchet","lock","turn","turn","align",
                               "jump","splash","return","jump","land","jump","land","home"], actions
        audio = temp / "mix.pcm"
        audio.write_bytes(base64.b64decode(page.evaluate("sunspanFilm.audio()")))
        assert audio.stat().st_size == duration * 48000 * 4
        movie = temp / name
        command = [ffmpeg, "-v", "error", "-y", "-f", "image2pipe", "-framerate", str(fps),
                   "-i", "pipe:0", "-f", "s16le", "-ar", "48000", "-ac", "2", "-i", str(audio),
                   "-vf", "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p",
                   "-c:v", "libx264", "-preset", "fast", "-crf", "17", "-threads", "8",
                   "-colorspace", "bt709", "-color_trc", "bt709", "-color_primaries", "bt709",
                   "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart"]
        if showcase:
            command += ["-metadata", "comment="+CAT_CREDIT]
        command.append(str(movie))
        with subprocess.Popen(command, stdin=subprocess.PIPE) as encoder:
            for i in range(count):
                jpg = page.evaluate("""([i,fps]) => {
                    sunspanFilm.draw(i,fps);
                    return screenCanvas.toDataURL('image/jpeg', .96).split(',')[1];
                }""", [i, fps])
                encoder.stdin.write(base64.b64decode(jpg))
                if i % 150 == 0:
                    print(f"{i}/{count}", flush=True)
        if encoder.returncode or errors:
            raise RuntimeError((encoder.returncode, errors))
        browser.close()
        metadata = json.loads(subprocess.check_output([
            str(probe), "-v", "error", "-count_frames", "-show_streams", "-of", "json", str(movie)
        ]))["streams"]
        video, sound = metadata
        assert (video["width"], video["height"], video["r_frame_rate"]) == (1920, 1080, f"{fps}/1")
        assert int(video["nb_read_frames"]) == count and video["codec_name"] == "h264"
        assert sound["codec_name"] == "aac" and (sound["sample_rate"], sound["channels"]) == ("48000", 2)
        assert all(abs(float(stream["duration"]) - duration) < .001 for stream in metadata)
        subprocess.run([ffmpeg, "-v", "error", "-xerror", "-i", str(movie), "-f", "null", "-"], check=True)
        subprocess.run([ffmpeg, "-v", "error", "-y", "-ss", "2.55" if showcase else "9.35", "-i", str(movie),
                        "-frames:v", "1", "-vf", "scale=1280:720", "-q:v", "2", str(temp / preview)], check=True)
        if showcase:
            keyboard_preview(ffmpeg, movie, temp / "keyboard-preview.gif")
            (temp / "keyboard-preview.gif").replace(OUTPUT / "keyboard-preview.gif")
        movie.replace(OUTPUT / movie.name)
        (temp / preview).replace(OUTPUT / preview)
        print(f"{count} frames, {duration}s, reached the tower at game time {result['finish']:.2f}s, stereo 48 kHz", flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--showcase", action="store_true", help="Export the annotated input and recovery demonstration")
    export(parser.parse_args().showcase)
