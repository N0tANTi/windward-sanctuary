"""Exercise the standalone player in offline desktop Edge and capture the model."""
import argparse
import base64
import subprocess
from pathlib import Path

from playwright.sync_api import sync_playwright


def verify_gait(page):
    # Repeat normal inputs with a fixed simulation tick. A planted foot has
    # the same position and facing in world space for the entire stance.
    result = page.evaluate("""() => {
      reset();
      let supports=0, swings=[0,0], maxDrift=0, maxLift=0, minHeight=Infinity;
      let stopped=false, boundary=false;
      function advance(frames){
        for(let i=0;i<frames;i++){
          const prev=gait.feet.map(f=>({...f}));
          tick(1/60);
          for(const [j,f] of gait.feet.entries()){
            if(f.lift===0 && prev[j].lift===0){
              supports++;
              maxDrift=Math.max(maxDrift, Math.hypot(f.x-prev[j].x,f.z-prev[j].z),
                Math.abs(angleBetween(f.yaw,prev[j].yaw)));
            }
            if(f.lift>0 && prev[j].lift===0)swings[j]++;
            minHeight=Math.min(minHeight,f.lift);
            maxLift=Math.max(maxLift,f.lift);
          }
          if(gait.feet.every(f=>f.lift>.00001))throw Error('Both feet lifted');
        }
      }
      keys.add('d');advance(120);keys.clear();keys.add('w');advance(100);
      keys.clear();keys.add('s');advance(90);keys.clear();advance(150);
      stopped=speed===0&&gait.idleAge>.5&&gait.feet.every(f=>{
        const q=footPlacement(f.side,px,pz,heading);
        return Math.hypot(q.x-f.x,q.z-f.z)<.023 && f.lift===0;
      });
      yaw=0;keys.add('d');advance(650);boundary=px===5&&stride<.01&&!gait.step;
      reset();
      return {supports,swings,maxDrift,minHeight,maxLift,stopped,boundary};
    }""")
    assert result["supports"] > 600 and min(result["swings"]) >= 4, result
    assert result["maxDrift"] < 1e-5 and result["minHeight"] >= 0, result
    assert result["maxLift"] > .11 and result["stopped"] and result["boundary"], result
    print("Gait verified", result, flush=True)


def export_motion(browser, output):
    page = browser.new_page(viewport={"width": 768, "height": 768}, offline=True)
    page.add_init_script("window.requestAnimationFrame=()=>0")
    page.goto((output / "ati.html").as_uri() + "#capture")
    page.evaluate("""() => {
      reset();window.preview=document.createElement('canvas');
      preview.width=preview.height=768;
      window.nextFrame=()=>{
        tick(1/60);tick(1/60);render();
        const ctx=preview.getContext('2d');ctx.drawImage(land,0,0);ctx.drawImage(canvas,0,0);
        return preview.toDataURL('image/jpeg',.94).split(',')[1];
      }
    }""")
    temp = output / "motion.partial.mp4"
    command = ["ffmpeg", "-v", "error", "-y", "-f", "image2pipe", "-framerate", "30",
               "-c:v", "mjpeg", "-i", "pipe:0", "-an", "-c:v", "libx264", "-crf", "18",
               "-pix_fmt", "yuv420p", "-movflags", "+faststart", str(temp)]
    with subprocess.Popen(command, stdin=subprocess.PIPE) as enc:
        try:
            for i in range(300):
                if i == 18:
                    page.keyboard.press("Space")
                if i == 72:
                    page.keyboard.down("w")
                if i == 165:
                    page.keyboard.up("w")
                    page.keyboard.down("d")
                if i == 188:
                    page.keyboard.down("s")
                if i == 238:
                    page.keyboard.up("d")
                    page.keyboard.up("s")
                if i == 248:
                    page.mouse.move(480, 400)
                    page.mouse.down()
                if 248 <= i < 287:
                    t = (i - 247) / 39
                    page.mouse.move(480 - 87 * t*t*(3-2*t), 400)
                if i == 287:
                    page.mouse.up()
                data = base64.b64decode(page.evaluate("nextFrame()"))
                enc.stdin.write(data)
                if i == 149:
                    page.screenshot(path=output / "back-walk.png")
        finally:
            enc.stdin.close()
        if enc.wait() != 0:
            raise RuntimeError("FFmpeg failed to encode motion preview")
    subprocess.run(["ffmpeg", "-v", "error", "-xerror", "-i", str(temp), "-f", "null", "-"], check=True)
    temp.replace(output / "motion.mp4")
    page.close()


def verify(movie=False):
    output = Path(__file__).resolve().parents[3] / "output" / "ati" / "ink"
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel="msedge", args=["--enable-gpu"])
        page = browser.new_page(viewport={"width": 900, "height": 900}, offline=True)
        errors, network = [], []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("request", lambda req: network.append(req.url) if req.url.startswith(("http:", "https:")) else None)
        page.goto((output / "ati.html").as_uri())
        page.wait_for_function("typeof allocated !== 'undefined' && allocated")
        page.wait_for_function("time > .12")
        assert page.locator("#help").is_visible()
        page.keyboard.down("d")
        page.wait_for_function("px > .12 && gait.step && stride > .7")
        page.keyboard.up("d")
        page.wait_for_function("stride < .05 && !gait.step && gait.idleAge > .12")
        page.keyboard.press("Space")
        assert page.evaluate("time-waveAt < .7")
        wave = page.evaluate("waveAt")
        page.mouse.move(450, 480)
        page.mouse.down()
        page.mouse.move(560, 490, steps=5)
        page.mouse.up()
        assert page.evaluate("Math.abs(yaw)>.55 && waveAt===" + str(wave))
        page.mouse.wheel(0, -240)
        page.wait_for_function("zoom>1.08")
        page.keyboard.press("r")
        assert page.evaluate("px===0 && pz===0 && heading===0 && zoom===1 && yaw===.035")
        page.mouse.click(440, 460)
        assert page.evaluate("time-waveAt < .7")
        page.evaluate("document.body.classList.add('clean'); reset(); render()")
        page.screenshot(path=output / "ati.png")
        page.evaluate("yaw=.87; render()")
        page.screenshot(path=output / "side.png")
        page.evaluate("yaw=2.76; render()")
        page.screenshot(path=output / "back.png")
        page.set_viewport_size({"width": 420, "height": 720})
        page.wait_for_function("canvas.width===420 && land.height===720")
        assert page.evaluate("gl.getError()===gl.NO_ERROR")
        verify_gait(page)
        assert not errors and not network, (errors, network)
        print("Offline controls, poses and resize verified:", page.evaluate("shapes.size"), "sampled parts")
        if movie:
            export_motion(browser, output)
        browser.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--movie", action="store_true")
    verify(parser.parse_args().movie)
