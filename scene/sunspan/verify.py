"""Exercise the normal player via keyboard, then compare repeated replay frames."""
from playwright.sync_api import sync_playwright

from build import PLAYER


def check_showcase(page):
    page.goto(PLAYER.as_uri()+"#showcase")
    page.reload()
    observed = page.evaluate("""() => {
        const k=screenCanvas.width/1280;
        const frames=[0,23,24,172,173,187,200,682,925,936,979,1000,1103,1150,1324];
        const keys={24:'right',172:'right',187:'use',682:'left',925:'right space',
            936:'right',1103:'right space',1150:'right space',1324:'right'};
        let timing=true,highlights=true,wet=false,saved=false,cameraDiff=0,credits=true;
        function readCaps(){
            return inputCaps.filter(([, ,x,y])=>{
                const rgb=screenContext.getImageData((27+x+5)*k,(622+y+8)*k,1,1).data;
                return rgb[0]>195 && rgb[1]>180;
            }).map(([id])=>id).sort().join(' ');
        }
        for(const n of frames){
            sunspanFilm.draw(n,60);
            timing &&= state.tick===n && Math.abs(state.time-n/60)<1e-8;
            highlights &&= readCaps()===(keys[n]||'');
            if(n===979)wet=state.splashAt===state.time && state.y>waterLevel;
            if(n===1000)saved=state.falls===1 && state.x===lens.wheel && state.stairs===1;
            if(![23,925,979,1000,1150].includes(n))continue;
            const width=screenCanvas.width,height=screenCanvas.height;
            const pixels=()=>screenContext.getImageData(0,0,width,height).data;
            const film=pixels();render(state);const play=pixels();
            if(n===23 || n===979){
                field(state);rect(0,0,1280,720,grain);
                const bare=pixels(),changed=(y0,y1)=>{
                    let count=0;
                    for(let y=Math.ceil(y0*k);y<y1*k;y++)for(let x=Math.ceil(25*k);x<218*k;x++){
                        const i=(y*width+x)*4;if(Math.abs(film[i]-bare[i])>20)count++;
                    }
                    return count;
                };
                credits &&= changed(18,44)>50 && (n===23?changed(48,119)>200:changed(48,119)===0);
            }
            for(let y=0;y<height;y++)for(let x=0;x<width;x++){
                if(x>=25*k && x<=126*k && y>=620*k && y<=699*k)continue;
                const i=(y*width+x)*4;
                for(let ch=0;ch<3;ch++)cameraDiff=Math.max(cameraDiff,Math.abs(film[i+ch]-play[i+ch]));
            }
        }
        sunspanFilm.draw(sunspanFilm.duration*60-1,60);
        const finish=state.finish,falls=state.falls;
        const idle=freshLevel();
        for(const [id] of inputCaps){
            idle.controls[id]=true;render(idle,true);highlights &&= readCaps()===id;
            idle.controls[id]=false;render(idle,true);highlights &&= readCaps()==='';
        }
        return {timing,highlights,wet,saved,cameraDiff,credits,finish,falls};
    }""")
    assert all(observed[k] for k in ("timing","highlights","wet","saved","credits")), observed
    assert observed["cameraDiff"] <= 2 and observed["finish"] > 0 and observed["falls"] == 1, observed
    print("Real-time playthrough, normal camera and six input caps passed", observed)


def check_clean_audio(page):
    if page.evaluate("Boolean(referenceAudio)"):
        return
    result = page.evaluate("""async () => {
        const sr=48000,ctx=new OfflineAudioContext(2,3*sr,sr);
        const {bed}=await loadAudio(ctx),stage=soundstage(ctx,{bed});
        stage.effect('step',.5);stage.effect('splash',1.5);
        const dry=await ctx.startRendering();
        function peak(a,b){
            let max=0;
            for(let ch=0;ch<2;ch++)for(const v of dry.getChannelData(ch).subarray(a*sr,b*sr)){
                max=Math.max(max,Math.abs(v));
            }
            return max;
        }
        let seam=0;
        for(let ch=0;ch<2;ch++){
            const samples=bed.getChannelData(ch);
            seam=Math.max(seam,Math.abs(samples[0]-samples[samples.length-1]));
        }
        return {idle:Math.max(peak(0,.5),peak(.75,1.5),peak(2.1,3)),
                foot:peak(.5,.61),water:peak(1.5,1.8),seam};
    }""")
    assert result["idle"] < 1e-5 and .02 < result["foot"] < result["water"] < .96, result
    assert result["seam"] < .01, result
    print("Dry event silence, footfall, water and music loop boundary passed", result)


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


def check_piers_and_drift(page):
    observed = page.evaluate("""() => {
        const s=freshLevel();s.stairs=1;s.aligned=true;s.alignedAt=0;s.time=10;
        const layer=makePlate(437,590,()=>{
            g.translate(-lens.left,0);optical(s);
        },1);
        const ctx=layer.c.getContext('2d');
        const stems=steps.map(([a,b,y])=>{
            const cx=Math.floor((a+b)/2)-lens.left;
            for(let yy=y+20;yy<=waterLevel+5;yy++){
                if(ctx.getImageData(cx,yy,1,1).data[3]<220)return false;
            }
            return true;
        });
        const arch=makePlate(120,95,()=>arcade(10,65,2,1,'#eeccaa','#886655',14),1);
        const masonry=arch.c.getContext('2d');
        const solid=(x,y)=>masonry.getImageData(x,y,1,1).data[3]===255;
        const founded=solid(48,62) && solid(48,70) && solid(48,78) && !solid(29,52);
        const piece=reedLitter[16];s.camera=1200;
        const poses=[0,.5,1,1.5,2,3,4].map(t=>{s.time=t;return driftPose(piece,s)});
        const extent=(arr,key)=>Math.max(...arr.map(p=>p[key]))-Math.min(...arr.map(p=>p[key]));
        s.time=16.7;
        const quiet=driftPose(piece,s);s.camera+=120;
        const parallax=Math.abs(quiet.x-driftPose(piece,s).x);
        s.splashX=quiet.x;s.splashAt=s.time-.49;
        const wave=driftPose(piece,s);
        return {stems,founded,travel:extent(poses,'x'),heave:extent(poses,'y'),
            roll:extent(poses,'angle'),parallax,splash:Math.abs(quiet.y-wave.y)};
    }""")
    assert all(observed["stems"]) and observed["founded"], observed
    assert observed["travel"]>16 and observed["heave"]>1 and observed["roll"]>.055, observed
    assert observed["parallax"]<1e-7 and observed["splash"]>.25, observed
    print("Arcade footings, three submerged pistons and reed motion passed", observed)


def check_shared_light(page):
    result=page.evaluate("""() => {
        const s=freshLevel();s.time=7;s.gateOn=true;s.lift=1;s.camera=350;
        const l=daylight(s),[shear,depth]=sunlightProjection(l);
        const crossing=727+(500-489)*shear/depth;
        function figureAt(x){
            s.x=x;s.motion=freshMotion(x);
            makePlate(140,112,()=>{g.translate(70-x,-397);litCourier(s,courierPose(s),l);},1);
            const rgba=figureContext.getImageData(0,0,figureCanvas.width,figureCanvas.height).data;
            let sum=0,count=0;
            for(let i=0;i<rgba.length;i+=4)if(rgba[i+3]>250){
                sum+=rgba[i]*.21+rgba[i+1]*.72+rgba[i+2]*.07;count++;
            }
            return sum/count;
        }
        const shade=figureAt(crossing),sun=figureAt(625);
        const floor=makePlate(300,35,()=>{g.translate(-600,-478);castSunShadows(s,l,'floor');},1);
        const alpha=(plate,x,y)=>plate.c.getContext('2d').getImageData(x,y,1,1).data[3];
        const curb=makePlate(90,55,()=>{g.translate(-280,-460);nearParapet(280);},1);
        return {sun,shade,groundShadow:alpha(floor,Math.round(crossing)-600,22),
            groundSun:alpha(floor,25,22),frontStone:alpha(curb,25,37),headroom:alpha(curb,25,4)};
    }""")
    assert result["sun"]>result["shade"]+12 and result["groundShadow"]>35, result
    assert result["groundSun"]==0 and result["frontStone"]==255 and result["headroom"]==0, result
    print("Courier, ground projection and foreground occlusion passed",result)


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
        assert page.evaluate("""referenceAudio
            ? ([32,36].some(seconds=>Math.abs(liveBuffers.bed.duration-seconds)<.002) &&
               ['sole1','sole2','ratchet','lock','land','home'].every(k=>liveBuffers[k].duration>.07))
            : (Object.keys(liveBuffers).length===1 && liveBuffers.bed.duration===scoreSeconds &&
               liveBuffers.bed.numberOfChannels===2)""")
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
        check_piers_and_drift(page)
        check_shared_light(page)
        check_daylight(page)
        check_showcase(page)
        check_clean_audio(page)
        assert not errors and not external, (errors, external)
        browser.close()
        print(f"Offline route and audio passed. Replay max delta {difference[0]}/255, "
              f"changed channels {difference[1]:.6%}.")


if __name__ == "__main__":
    verify()
