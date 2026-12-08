"""Exercise the normal player via keyboard, then compare repeated replay frames."""
from playwright.sync_api import sync_playwright

from build import PLAYER


def check_showcase(page):
    page.goto(PLAYER.as_uri()+"#showcase")
    page.reload()
    observed = page.evaluate("""() => {
        const draw=(t)=>sunspanFilm.draw(Math.round(showcaseEdit.filmTime(t)*60),60);
        const k=screenCanvas.width/1280;
        function lit(x,y,w,h){
            const pixels=screenContext.getImageData(x*k,y*k,w*k,h*k).data;
            let count=0;
            for(let i=0;i<pixels.length;i+=4){
                if(pixels[i+1]-pixels[i]>32 && pixels[i+2]-pixels[i]>28)count++;
            }
            return count;
        }
        draw(.8);
        const idleSpace=lit(152,656,45,17),idleW=lit(213,682,25,21);
        draw(1.95);
        const space=state.controls.space && state.controls.right && !state.controls.up;
        const spaceLight=lit(152,656,45,17)-idleSpace;
        draw(2.4);
        const left=!state.grounded && state.controls.left && state.vx<0;
        draw(3.14);
        const w=state.controls.up && !state.controls.space && state.controls.left;
        const wLight=lit(213,682,25,21)-idleW;
        draw(3.65);
        const right=!state.grounded && state.controls.right && state.vx>0;
        draw(23.44);
        const wet=state.splashAt>0 && state.y>waterLevel && state.falls===0;
        draw(24.5);
        const saved=state.falls===1 && state.x===lens.wheel && state.aligned && state.stairs===1;
        sunspanFilm.draw((sunspanFilm.duration-1)*60,60);
        const events=state.events.filter(e=>e.kind!=='step').map(e=>e.kind);
        let drift=0;
        for(const event of state.events){
            drift=Math.max(drift,Math.abs(showcaseEdit.gameTime(showcaseEdit.filmTime(event.t))-event.t));
        }
        return {space,w,left,right,wet,saved,events,spaceLight,wLight,drift,
            assets:Object.values(bongoImages).every(im=>im.complete && im.naturalWidth>0)};
    }""")
    assert all(observed[k] for k in ("space","w","left","right","wet","saved","assets")), observed
    assert min(observed["spaceLight"],observed["wLight"]) > 30 and observed["drift"] < 1e-7, observed
    assert observed["events"].count("splash")==1 and observed["events"][-1]=="home", observed
    print("Keyboard, airborne reversals, water, checkpoint and retimed events passed", observed)


def check_daylight(page):
    result = page.evaluate("""() => {
        const s=freshLevel(), k=screenCanvas.width/1280;
        function sample(x,y) {
            return Array.from(screenContext.getImageData(Math.round(k*x),Math.round(k*y),1,1).data).slice(0,3);
        }
        // Sample an empty patch above the clouds at three points on the route.
        const sky=[0,820,1900].map(cam=>{
            s.camera=cam;render(s);return sample(550,22);
        });
        s.camera=0;
        function stoneAt(t){
            s.time=t;render(s);return sample(483,511);
        }
        // One ground-shadow period later this patch has the same local shade,
        // while the high cloud has cleared the solar disk.
        const shaded=stoneAt(5.8),sunlit=stoneAt(5.8+1150/16);
        const standing=courierPose(s).hipY;
        s.motion.grip=1;
        return {sky,shaded,sunlit,workingDrop:courierPose(s).hipY-standing};
    }""")
    cool, clear, late = result["sky"]
    assert clear[1] > cool[1]+16 and late[0] > clear[0]+35, result
    assert result["sunlit"][0] > result["shaded"][0]+5, result
    assert 8 < result["workingDrop"] < 13, result
    print("Daylight samples and standing-to-cranking hip travel", result)


def check_estuary(page):
    measured = page.evaluate("""() => {
        const s=freshLevel(), k=screenCanvas.width/1280;
        const area=(x,y,w,h)=>screenContext.getImageData(x*k,y*k,w*k,h*k).data;
        function changed(a,b) {
            let count=0;
            for(let i=0;i<a.length;i+=4){
                if(Math.max(Math.abs(a[i]-b[i]),Math.abs(a[i+1]-b[i+1]),Math.abs(a[i+2]-b[i+2]))>6) count++;
            }
            return count/(a.length/4);
        }
        s.time=1;render(s);
        const sky=area(0,38,1280,179),water=area(55,585,1170,105);
        s.time=2;render(s);
        const skyChange=changed(sky,area(0,38,1280,179));
        const waterChange=changed(water,area(55,585,1170,105));
        const mirroredBoots=area(119,591,74,42);
        s.x+=100;s.motion=freshMotion(s.x);render(s);
        return [skyChange,waterChange,changed(mirroredBoots,area(119,591,74,42))];
    }""")
    assert measured[0] > .001 and measured[1] > .04 and measured[2] > .01, measured
    print("Fixed-camera sky, water and reflected courier change:", measured)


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

        page.keyboard.down("s")
        wait("state.controls.down && state.grounded && state.vx===0")
        page.keyboard.up("s")
        page.keyboard.down("w")
        wait("state.controls.up && !state.controls.space && !state.grounded")
        page.keyboard.up("w")
        page.keyboard.press("r")
        page.locator("#sound").click()
        wait("soundOn && liveContext.state==='running'")
        assert page.evaluate("""!referenceAudio ||
            ([32,36].some(seconds=>Math.abs(liveBuffers.bed.duration-seconds)<.002) &&
             ['sole1','sole2','ratchet','lock','land','home'].every(k=>liveBuffers[k].duration>.07))""")
        page.locator("#sound").click()
        wait("!soundOn && liveContext.state==='suspended'")
        page.keyboard.press("e")
        page.keyboard.down("ArrowRight")
        wait("state.falls===1")
        page.keyboard.up("ArrowRight")
        assert page.evaluate("!state.gateOn && state.x<230 && state.splashAt>0 && state.splashX>gate.left")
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
                    if(!window.firstDraw){window.firstDraw=pixels;return [0,0];}
                    let largest=0,changed=0;
                    for(let k=0;k<pixels.length;k++){
                        const diff=Math.abs(pixels[k]-window.firstDraw[k]);
                        largest=Math.max(largest,diff);
                        if(diff)changed++;
                    }
                    return [largest,changed/pixels.length];
                }""")
        assert poses[0] == poses[1]
        # Check both the size and the extent of 8-bit readback rounding.
        assert difference[0] <= 2 and difference[1] < .0001, difference
        result = page.evaluate("sunspanFilm.state()")
        assert result["falls"] == 0 and result["finish"] > 0
        actions = [event["kind"] for event in result["events"] if event["kind"] != "step"]
        assert actions == ["ratchet", "lock", "turn", "turn", "align", "jump", "land", "jump", "land", "home"]
        check_motion(page)
        check_estuary(page)
        check_daylight(page)
        check_showcase(page)
        assert not errors and not external, (errors, external)
        browser.close()
        print(f"Offline route and audio passed. Replay max delta {difference[0]}/255, "
              f"changed channels {difference[1]:.6%}.")


if __name__ == "__main__":
    verify()
