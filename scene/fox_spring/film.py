"""Render the cinematic cut locally with desktop Edge, WebGL 2 and FFmpeg."""
import argparse
import base64
import subprocess
import sys
import tempfile
from pathlib import Path

from playwright.sync_api import sync_playwright

src = Path(__file__).resolve().parent
out = src.parents[1] / "output" / "fox_spring"
film = out / "film_refined"
film.mkdir(parents=True, exist_ok=True)
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--stills", action="store_true", help="Only render the review frames")
args = parser.parse_args()
subprocess.run([sys.executable, str(src / "build.py")], check=True)

with tempfile.TemporaryDirectory(dir=film) as scratch, sync_playwright() as pw:
    work = Path(scratch)
    browser = pw.chromium.launch(channel="msedge", args=["--enable-gpu"])
    page = browser.new_page(viewport={"width":1920, "height":1080})
    errors = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.goto((out / "spring.html").as_uri() + "#capture")
    page.add_script_tag(content=(src / "film.js").read_text(encoding="utf-8"))
    duration = page.evaluate("filmDuration")
    beats = page.evaluate("Object.fromEntries(Object.entries(STORY).filter(([key]) => key!=='rings' && key!=='lap').map(([key,v])=>[key,Array.isArray(v)?v.map(x=>x+awakening):v+awakening]))")

    def frame(t):
        return base64.b64decode(page.evaluate("t=>filmFrame(t)", t))

    for t in (.7,4.6,8.5,10,13,15.3,17.65,19.66,21.3,23.1,26.4,28,31.9,32.95,36.2):
        (film / f"still-{t:05.2f}.jpg").write_bytes(frame(t))
    if not args.stills:
        from film_sound import soundtrack
        wav = work / "mix.wav"
        soundtrack(duration, beats, page.evaluate("filmFoley()"), wav)
        movie = work / "film.mp4"
        fps = 60
        command = ["ffmpeg","-hide_banner","-loglevel","error","-y","-f","image2pipe",
                   "-framerate",str(fps),"-i","pipe:0","-i",str(wav),"-map","0:v:0","-map","1:a:0",
                   "-vf","scale=out_color_matrix=bt709,format=yuv420p","-c:v","libx264",
                   "-preset","fast","-crf","18","-colorspace","bt709","-color_trc","bt709",
                   "-color_primaries","bt709","-c:a","aac","-b:a","256k","-movflags","+faststart",str(movie)]
        with subprocess.Popen(command, stdin=subprocess.PIPE) as encoder:
            for i in range(round(duration*fps)):
                encoder.stdin.write(frame(i/fps))
                if i%(5*fps)==0: print(f"{i//fps}s rendered", flush=True)
            encoder.stdin.close()
            if encoder.wait():
                raise RuntimeError("Encoding failed")
        subprocess.run(["ffmpeg","-v","error","-xerror","-i",str(movie),"-f","null","-"],check=True)
    assert not errors, errors
    assert page.evaluate("gl.getError()")==0
    if not args.stills:
        movie.replace(film / "fox-spring-m4.mp4")
    browser.close()
