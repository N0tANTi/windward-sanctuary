"""Drive the real level by input, verify the puzzles and record its original score."""
import argparse
import base64
import json
from pathlib import Path
import shutil
import subprocess
import tempfile

from playwright.sync_api import sync_playwright


OUT = Path(__file__).resolve().parents[2] / "output" / "sunpost"
URI = (OUT / "sunpost.html").as_uri()
FPS = 30

# The director only reads game state and presses the same controls as a player.
DRIVER = """
window.director=(()=>{
  let stage=0,since=0,nextTap=0,jumped=new Set(),seenFerry=false;
  const game=window.sunpost;
  function go(n){stage=n;since=game.state().time}
  function tap(k){game.key(k,true);game.key(k,false)}
  function tick(){
    const s=game.state(),age=s.time-since;
    let right=false;
    switch(stage){
      case 0: if(age>2.7)go(1);break;
      case 1: if(s.x<7.8)right=true;else go(2);break;
      case 2: if(age>1.35)go(3);break;
      case 3: if(s.x<13.38)right=true;else go(4);break;
      case 4:
        if(s.lock[0]&&s.bridge>.98){if(age>3.1)go(5)}
        else if(age>.82&&s.time>nextTap&&!s.lock[0]){tap("e");nextTap=s.time+1.1}
        break;
      case 5: if(s.x<19.25)right=true;else go(12);break;
      case 12: if(age>1.65)go(13);break;
      case 13: if(s.x<29.12)right=true;else go(6);break;
      case 6: if(age>1.08&&!s.lock[1]&&s.time>nextTap){tap("e");nextTap=s.time+.85}
        if(s.lock[1])go(7);break;
      case 7: if(s.x<s.ferry-.05)right=true;else go(8);break;
      case 8: if(s.support===7)seenFerry=true;if(s.ferry>39.0)go(9);break;
      case 9: if(s.x<43.02)right=true;else go(10);break;
      case 10: if(age>1.55&&!s.done)tap("e");if(s.done)go(11);break;
    }
    game.key("d",right);
    for(const edge of [4.8,10.2,26.5]){
      if(right&&s.support>=0&&!jumped.has(edge)&&s.x>edge-.59&&s.x<edge){
        tap(" ");jumped.add(edge);
      }
    }
    game.physics(1/60);
  }
  return {tick,stage:()=>stage,ferry:()=>seenFerry};
})();"""


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--check", action="store_true", help="verify controls and simulation without encoding")
    args = parser.parse_args()
    ffmpeg = shutil.which("ffmpeg")
    errors = []
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel="msedge", headless=True)
        ctx = browser.new_context(viewport={"width": 1280, "height": 720}, offline=True)
        page = ctx.new_page()
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.goto(URI)
        page.wait_for_function("window.sunpost")
        page.keyboard.down("d")
        page.wait_for_function("sunpost.state().x>2.15")
        page.keyboard.up("d")
        page.keyboard.press("Space")
        page.wait_for_function("sunpost.state().y>.28")
        page.keyboard.press("r")
        page.wait_for_function("Math.abs(sunpost.state().x-1.65)<.02")
        # Run from the same spawn with deterministic fixed ticks for the recording.
        page.goto(URI + "#capture")
        page.reload()
        page.wait_for_function("window.sunpost")
        page.add_script_tag(content=DRIVER)
        result = page.evaluate("""()=>{
          let wrong=false,raised=false;
          for(let i=0;i<60*43;i++){
            director.tick();const s=sunpost.state();
            if(s.dial[0]===1&&!s.lock[0]&&s.bridge===0)wrong=true;
            if(s.support===6&&s.bridge>.96)raised=true;
            if(s.done&&s.time-s.doneAt>2.8)break;
          }
          return {s:sunpost.state(),wrong,raised,ferry:director.ferry(),stage:director.stage(),
            jumps:sunpost.events().filter(e=>e.type==='jump').length}
        }""")
        print(json.dumps(result, ensure_ascii=False), flush=True)
        state = result["s"]
        assert state["done"] and state["falls"] == 0 and result["ferry"], result
        assert result["wrong"] and result["raised"] and result["jumps"] == 3, result
        duration = max(32, int(state["doneAt"] + 3.5))
        assert 30 <= duration <= 40
        # Walk over the first drop with no jump and verify checkpoint recovery.
        respawn = page.evaluate("""()=>{sunpost.reset();sunpost.key("d",true);
          for(let i=0;i<220&&!sunpost.state().falls;i++)sunpost.physics(1/60);
          return sunpost.state()}""")
        assert respawn["falls"] == 1 and abs(respawn["x"] - 1.65) < .01
        page.evaluate("sunpost.reset()")
        page.add_script_tag(content=DRIVER)
        checkpoint = page.evaluate("""()=>{
            while(!sunpost.state().lock[0]&&sunpost.state().time<20)director.tick();
            sunpost.key('d',true);
            for(let i=0;i<900&&!sunpost.state().falls;i++)sunpost.physics(1/60);
            return sunpost.state()
        }""")
        assert checkpoint["falls"] == 1 and checkpoint["lock"] == [True, False]
        assert abs(checkpoint["x"] - 14.48) < .01
        mobile = browser.new_context(viewport={"width": 390, "height": 844}, has_touch=True,
                                     is_mobile=True, offline=True)
        phone = mobile.new_page()
        phone.on("pageerror", lambda error: errors.append(str(error)))
        phone.goto(URI)
        phone.wait_for_function("window.sunpost")
        button = phone.locator('button[data-key="d"]')
        assert button.is_visible()
        bounds = button.bounding_box()
        phone.mouse.move(bounds["x"] + bounds["width"] / 2, bounds["y"] + bounds["height"] / 2)
        phone.mouse.down()
        phone.wait_for_function("sunpost.state().x>2.0")
        phone.mouse.up()
        phone.locator('button[aria-label="跳跃"]').tap()
        phone.wait_for_function("sunpost.state().y>.2")
        mobile.close()
        page.evaluate("sunpost.reset()")
        page.add_script_tag(content=DRIVER)
        if args.check:
            assert not errors, errors
            return
        if not ffmpeg:
            raise RuntimeError("FFmpeg must be on PATH")
        render(page, ffmpeg, duration)
        assert not errors, errors
        browser.close()


def render(page, ffmpeg, duration):
    with tempfile.TemporaryDirectory(dir=OUT) as staging:
        tmp = Path(staging)
        movie = tmp / "picture.mp4"
        proc = subprocess.Popen([
            ffmpeg, "-v", "error", "-y", "-f", "image2pipe", "-framerate", str(FPS),
            "-i", "pipe:0", "-an", "-c:v", "libx264", "-preset", "veryfast", "-crf", "16",
            "-pix_fmt", "yuv420p", str(movie)
        ], stdin=subprocess.PIPE)
        try:
            for i in range(duration * FPS):
                frame = page.evaluate("""()=>{director.tick();director.tick();sunpost.draw();
                    return document.querySelector('#scene').toDataURL('image/jpeg',.93).split(',')[1]}""")
                proc.stdin.write(base64.b64decode(frame))
                if i in (35, 10*FPS, 18*FPS):
                    page.screenshot(path=str(OUT / f"frame-{i:04d}.png"))
        finally:
            proc.stdin.close()
            proc.wait()
        if proc.returncode:
            raise RuntimeError("FFmpeg picture encoding failed")
        assert page.evaluate("sunpost.state().done && director.ferry()")
        raw = tmp / "score.pcm"
        raw.write_bytes(base64.b64decode(page.evaluate("(t)=>sunpost.pcm(t)", duration)))
        final = tmp / "sunpost.mp4"
        subprocess.run([ffmpeg, "-v", "error", "-y", "-i", str(movie), "-f", "s16le",
                        "-ar", "44100", "-ac", "1", "-i", str(raw), "-map", "0:v", "-map", "1:a",
                        "-c:v", "copy", "-c:a", "aac", "-b:a", "144k", "-movflags", "+faststart",
                        str(final)], check=True)
        final.replace(OUT / "sunpost.mp4")
        print(f"Verified and recorded {duration}s at {FPS} fps.", flush=True)


if __name__ == "__main__":
    main()
