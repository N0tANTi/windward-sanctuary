"""Exercise the normal player via keyboard, then compare repeated replay frames."""
from playwright.sync_api import sync_playwright

from build import PLAYER


def check_motion(page):
    measurements = page.evaluate("""() => {
        const s=freshLevel();
        let slip=0, supports=0, handError=0, grips=0, maxToeTravel=0;
        const flight=[];
        for(let i=0;i<1500;i++){
            const feet=s.motion.feet.map(f=>({...f}));
            tickLevel(s,replayInput(s));
            s.motion.feet.forEach((f,j)=>{
                const prev=feet[j];
                maxToeTravel=Math.max(maxToeTravel,Math.hypot(f.x-prev.x,f.y-prev.y));
                if(f.mode==='support' && prev.mode==='support'){
                    supports++;slip=Math.max(slip,Math.abs(f.x-prev.x));
                }
            });
            if(s.motion.grip>.995){
                const mech=s.motion.work==='gate'?gate:lens, scale=mech===gate?1.01:1;
                const angle=wheelRotation(s,mech),hand=armPose(s,courierPose(s),false).hand;
                handError=Math.max(handError,Math.hypot(
                    s.x+s.dir*hand[0]-mech.wheel-12.8*scale*Math.cos(angle),
                    s.y+hand[1]-498+38*scale-12.8*scale*Math.sin(angle)));
                grips++;
            }
            if(!s.grounded && s.time<18.75) flight.push(s.motion.feet[s.motion.lead].y);
        }
        return {slip,supports,handError,grips,maxToeTravel,tuck:Math.max(...flight)-Math.min(...flight)};
    }""")
    assert measurements["supports"] > 400 and measurements["slip"] < .01, measurements
    assert measurements["grips"] > 160 and measurements["handError"] < .3, measurements
    assert measurements["maxToeTravel"] < 13 and measurements["tuck"] > 18, measurements
    print("Motion measurements", measurements)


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
        assert page.evaluate("""!referenceAudio ||
            (Math.abs(liveBuffers.bed.duration-36)<.002 &&
             ['sole1','sole2','ratchet','lock','land','home'].every(k=>liveBuffers[k].duration>.07))""")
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
        check_motion(page)
        assert not errors and not external, (errors, external)
        browser.close()
        print(f"Offline keyboard route, checkpoints, reset, demo and audio passed. Replay pixel delta {difference}/255.")


if __name__ == "__main__":
    verify()
