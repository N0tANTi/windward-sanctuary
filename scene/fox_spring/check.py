"""Check an offline build on desktop Edge and optionally record the automatic sequence."""
import base64
import subprocess
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

out = Path(__file__).resolve().parents[2] / "output" / "fox_spring"
url = (out / "spring.html").as_uri()
with sync_playwright() as pw:
    browser = pw.chromium.launch(channel="msedge", args=["--enable-gpu"])
    page = browser.new_page(viewport={"width":1280,"height":720})
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto(url + "#capture")
    assert not errors, errors
    print(page.evaluate("""() => [fixed.len/3, mask.len/3,active.len/3,
      gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)]"""), flush=True)
    # The toe can intersect the next riser while the centre of its pad looks planted.
    penetration = page.evaluate("""() => {
      let deepest=0
      for(let frame=0;frame<=252;frame++){
        const t=frame/60,cycle=sampleRoute(t),act=acting(t-storyOffset)
        for(let leg=0;leg<4;leg++){
          const p=scriptedPaw(t,leg,act,cycle)
          for(const side of [-.045,.045])for(const along of [-.052,.102]){
            const toe=add(p,rot([side,0,along],p.heading))
            deepest=max(deepest,floorY(toe[0],toe[2])-(p[1]-.043))
          }
        }
      }
      return deepest
    }""")
    assert penetration is not None and penetration < .015, f"Paw crosses stair: {penetration}"
    page.evaluate("window.shot=document.createElement('canvas'); shot.width=1280;shot.height=720")

    def frame(t):
        return base64.b64decode(page.evaluate("""t=>{
          seek(t);const b=shot.getContext('2d')
          b.drawImage(canvas,0,0);b.drawImage(overlay,0,0)
          return shot.toDataURL('image/jpeg',.97).split(',')[1]
        }""", t))

    for i in (0,4,9,13,17,20,22,27,31,33,35):
        (out/f"frame-{i}.jpg").write_bytes(frame(i))
    # Side view of the pool with the fixed camera hook, for the silhouette check.
    page.evaluate("window.FIX={angle:2.3,tilt:.52,span:12.6,focus:[0,1.4,0]}")
    (out/"orbit.jpg").write_bytes(frame(3))
    page.evaluate("window.FIX=null;reset()")
    if "--movie" in sys.argv:
        with subprocess.Popen(["ffmpeg","-v","error","-y","-f","image2pipe","-framerate","30",
            "-i","pipe:0","-vf","scale=out_color_matrix=bt709,format=yuv420p",
            "-c:v","libx264","-crf","15","-colorspace","bt709","-preset","fast",
            "-movflags","+faststart",str(out/"spring.mp4")],stdin=subprocess.PIPE) as proc:
            for i in range(1095):
                proc.stdin.write(frame(i/30))
            proc.stdin.close()
            assert proc.wait() == 0
    assert page.evaluate("gl.getError()")==0
    page.goto("about:blank")
    page.goto(url)
    page.keyboard.press("Space")
    assert page.evaluate("paused")
    page.evaluate("seek(3.8)")
    page.keyboard.down("a")
    page.wait_for_function("free && state.x<1.30")
    page.keyboard.up("a")
    page.keyboard.press("e")
    assert page.evaluate("started")
    page.mouse.move(400,220)
    page.mouse.down()
    page.mouse.move(620,250)
    page.mouse.up()
    page.mouse.wheel(0,-300)
    page.wait_for_function("zoom<1 && yaw<-1")
    page.keyboard.press("r")
    assert page.evaluate("!free && !paused && zoom===1 && yaw===0 && gl.getError()===0")
    assert not errors, errors
    print("Controls OK")
    browser.close()
