"""Exercise the standalone player in offline desktop Edge and capture the model."""
from pathlib import Path

from playwright.sync_api import sync_playwright


def verify():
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
        page.wait_for_function("px > .12 && phase > .5 && stride > .7")
        page.keyboard.up("d")
        page.wait_for_function("stride < .05")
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
        assert not errors and not network, (errors, network)
        print("Offline controls, poses and resize verified:", page.evaluate("shapes.size"), "sampled parts")
        browser.close()


if __name__ == "__main__":
    verify()
