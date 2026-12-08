"""Exercise the normal player via keyboard, then compare repeated replay frames."""
from playwright.sync_api import sync_playwright

from build import PLAYER


def verify():
    url = PLAYER.as_uri()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel="msedge")
        page = browser.new_page(offline=True, viewport={"width": 1280, "height": 720})
        errors, external = [], []
        page.on("pageerror", lambda err: errors.append(str(err)))
        page.on("request", lambda req: external.append(req.url) if req.url.startswith("http") else None)
        page.goto(url)
        page.set_default_timeout(12000)

        def wait(expression):
            page.wait_for_function(expression)

        def move_to(x):
            page.keyboard.down("d")
            wait(f"state.x >= {x}")
            page.keyboard.up("d")
            wait("state.vx===0")

        page.locator("#sound").click()
        wait("soundOn && liveContext.state==='running'")
        page.locator("#sound").click()
        wait("!soundOn && liveContext.state==='suspended'")
        page.keyboard.press("e")
        page.keyboard.down("ArrowRight")
        wait("state.falls===1")
        page.keyboard.up("ArrowRight")
        assert page.evaluate("!state.gateOn && state.x<230")
        page.locator("#reset").click()
        move_to(602)
        page.keyboard.press("e")
        wait("state.lift===1")
        move_to(1642)
        page.keyboard.press("e")
        wait("state.detent===1 && state.time-state.lastUse>.42")
        assert page.evaluate("!state.aligned && state.stairs===0")
        page.keyboard.press("e")
        wait("state.aligned && state.stairs===1")
        # Walk off the first elevated platform, then recover at the lens wheel.
        page.keyboard.down("d")
        wait("state.falls===1")
        page.keyboard.up("d")
        assert page.evaluate("Math.abs(state.x-lens.wheel)<40 && state.lift===1 && state.aligned")
        page.keyboard.down("d")
        wait("state.x>=1887")
        page.keyboard.press("Space")
        wait("state.x>=2032 && state.grounded")
        page.keyboard.press("Space")
        wait("state.finish>=0")
        page.keyboard.up("d")
        assert page.evaluate("state.falls===1 && state.y===435")
        page.keyboard.press("r")
        assert page.evaluate("!state.aligned && !state.gateOn && state.falls===0 && state.finish<0")
        page.locator("#demo").click()
        wait("automatic && state.time>.2")
        page.locator("#demo").click()
        wait("!automatic && state.time<1")
        page.goto(url + "#capture")
        # A hash change alone keeps a document alive. Reload to start film mode.
        page.reload()
        poses = []
        for i in (420, 23, 420, 749):
            page.evaluate("i=>sunspanFilm.draw(i)", i)
            if i == 420:
                poses.append(page.evaluate("JSON.stringify(state)"))
                difference = page.evaluate("""() => {
                    const pixels=screenContext.getImageData(0,0,screenCanvas.width,screenCanvas.height).data;
                    if(!window.firstDraw){window.firstDraw=pixels;return 0;}
                    let largest=0;
                    for(let k=0;k<pixels.length;k++)
                        largest=Math.max(largest,Math.abs(pixels[k]-window.firstDraw[k]));
                    return largest;
                }""")
        assert poses[0] == poses[1]
        # Canvas anti-aliasing can round a channel one level differently on readback.
        assert difference <= 1, difference
        result = page.evaluate("sunspanFilm.state()")
        assert result["falls"] == 0 and result["finish"] > 0
        actions = [event["kind"] for event in result["events"] if event["kind"] != "step"]
        assert actions == ["ratchet", "lock", "turn", "turn", "align", "jump", "land", "jump", "land", "home"]
        assert not errors and not external, (errors, external)
        browser.close()
        print(f"Offline keyboard route, checkpoints, reset, demo and audio passed. Replay pixel delta {difference}/255.")


if __name__ == "__main__":
    verify()
