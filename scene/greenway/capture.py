"""Capture the local WebGL scene through Edge and optionally encode a silent movie."""
import argparse
import base64
import subprocess
from pathlib import Path

from playwright.sync_api import sync_playwright

out = Path(__file__).resolve().parents[2] / "output" / "greenway"
parser = argparse.ArgumentParser()
parser.add_argument("--movie", action="store_true")
parser.add_argument("--fps", type=int, choices=(30, 60), default=30)
args = parser.parse_args()
url = (out / "greenway.html").as_uri()
errors = []
with sync_playwright() as pw:
    browser = pw.chromium.launch(channel="msedge", args=["--enable-gpu"])
    page = browser.new_page(viewport={"width":1920, "height":1080})
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto(url+"#capture")
    if errors:
        raise RuntimeError(errors)
    print(page.evaluate("""() => {
      const ext = gl.getExtension("WEBGL_debug_renderer_info");
      return [ext && gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),trees.count,traveler.count]
    }"""), flush=True)

    def frame(t, fmt="jpeg"):
        raw = page.evaluate("""([t,fmt])=>{
          seek(t);return screenCanvas.toDataURL('image/'+fmt,.97).split(',')[1]
        }""", [t,fmt])
        return base64.b64decode(raw)

    for t in (0,3,6,12,19,25):
        (out / f"hill-{t}.png").write_bytes(frame(t,"png"))
    if args.movie:
        temp = out / "encoding.mp4"
        with subprocess.Popen([
            "ffmpeg","-y","-v","error","-f","image2pipe","-framerate",str(args.fps),
            "-i","pipe:0","-vf","scale=out_color_matrix=bt709,format=yuv420p",
            "-c:v","libx264","-crf","16","-preset","fast","-colorspace","bt709",
            "-color_primaries","bt709","-color_trc","bt709","-movflags","+faststart",str(temp)
        ],stdin=subprocess.PIPE) as proc:
            for i in range(round(25.8*args.fps)):
                proc.stdin.write(frame(i/args.fps))
                if i%120==0:
                    print(i,flush=True)
            proc.stdin.close()
            if proc.wait():
                raise RuntimeError("encoding failed")
        temp.replace(out/"greenway.mp4")
    assert page.evaluate("gl.getError()")==0
    page.goto("about:blank")
    page.goto(url)
    page.locator("#pause").click()
    assert not page.evaluate("playing")
    px = page.evaluate("[x,z]")
    page.keyboard.down("w")
    page.wait_for_function("([a,b])=>free && Math.hypot(x-a,z-b)>.1",arg=px)
    page.keyboard.up("w")
    page.mouse.move(540,400)
    page.mouse.down()
    initial = page.evaluate("heading")
    page.mouse.move(640,400)
    page.mouse.up()
    assert abs(page.evaluate("heading")-initial)>.2
    page.mouse.wheel(0,-400)
    page.wait_for_function("zoom>1.2")
    page.keyboard.press("r")
    assert page.evaluate("playing && !free && !orbit && time<1")
    assert not errors, errors
    print("Controls OK")
    browser.close()
