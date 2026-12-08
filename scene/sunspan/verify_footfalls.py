"""Check the rendered boot, video frame and audible strike in both local MP4s."""
import base64
import json
from pathlib import Path
import shutil
import subprocess

import numpy as np
from playwright.sync_api import sync_playwright

from build import OUTPUT, PLAYER


def pcm(raw):
    return np.frombuffer(raw, "<i2").reshape(-1, 2).mean(axis=1).astype("float32") / 32768


def check_film(page, name, mode):
    page.goto(PLAYER.as_uri() + "#" + mode)
    page.reload()
    contacts = page.evaluate("""() => {
        const s=freshLevel(), records=[], seen=[false,false], visible=[-1,-1];
        const raised=[false,false], silentContacts=[];
        const patch=document.createElement('canvas');patch.width=60;patch.height=22;
        const ctx=patch.getContext('2d',{willReadFrequently:true});
        for(let n=1;n<sunspanFilm.duration*60;n++){
            const wasGrounded=s.grounded,falls=s.falls,oldX=s.x;
            tickLevel(s,showcaseFilm?showcaseInput(s):replayInput(s));
            const pose=courierPose(s),spans=surfaces(s);
            const walking=Math.abs(s.x-oldX)>=.1 && s.time>=s.motion.workEnd && s.finish<0;
            if(!walking && s.events.some(e=>e.kind==='step'))
                throw Error('Walking foley while stopped or using a wheel at '+s.time);
            for(const [i,foot] of s.motion.feet.entries()){
                let touches=false;
                for(const [a,b,h] of spans){
                    if(foot.x+12<a || foot.x-12>b || Math.abs(s.y+foot.y-h)>4)continue;
                    // Rasterize this leg at the export resolution. Read the
                    // last row above the tread, clipped at its actual ends.
                    ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,60,22);
                    ctx.setTransform(1.5*s.dir,0,0,1.5,30+(s.x-foot.x)*1.5,14+(s.y-h)*1.5);
                    ctx.lineJoin='round';ctx.lineCap='round';
                    const previous=g;g=ctx;drawLeg(s,pose,i);g=previous;
                    const row=ctx.getImageData(0,13,60,1).data;
                    for(let x=0;x<60;x++){
                        const world=foot.x+(x+.5-30)/1.5;
                        if(world>=a && world<=b && row[x*4+3]>=64){touches=true;break;}
                    }
                }
                if(!wasGrounded || !s.grounded || falls!==s.falls)raised[i]=false;
                if(s.grounded && foot.y < -2)raised[i]=true;
                if(touches && !seen[i]){
                    visible[i]=n;
                    if(raised[i] && walking && s.grounded && wasGrounded &&
                        !s.events.some(e=>e.kind==='step' && e.foot===i))silentContacts.push([n,i]);
                    raised[i]=false;
                }
                seen[i]=touches;
            }
            for(const e of s.events){
                if(e.kind!=='step' && e.kind!=='land')continue;
                const i=e.kind==='land'?s.motion.lead:e.foot;
                records.push({n,kind:e.kind,surface:e.surface,visual:visible[i],touch:seen[i],
                    x:Math.round(s.x-s.camera),y:Math.round(s.y),foot:i});
            }
            s.events.length=0;
        }
        if(silentContacts.length)throw Error('Unsounded boot contacts '+JSON.stringify(silentContacts));
        return records;
    }""")
    movie = OUTPUT / (name + ".mp4")
    page.evaluate("sunspanFilm.draw(sunspanFilm.duration*60-1,60)")
    full = pcm(base64.b64decode(page.evaluate("sunspanFilm.audio()")))
    background = pcm(base64.b64decode(page.evaluate(
        "filmSound(state.events.filter(e=>e.kind!=='step' && e.kind!=='land'),sunspanFilm.duration)")))
    # The two routes reach the first wheel at different times. Include the
    # old 5.13 / 5.37 s false strikes in the 25-second route. Allow the very
    # quiet reverb tail of the last travelling contact and PCM rounding.
    stop_start, stop_end = (3.40, 5.38) if mode == "showcase" else (5.00, 7.55)
    stationary = slice(round(stop_start*48000), round(stop_end*48000))
    assert np.max(np.abs(full[stationary] - background[stationary])) < .001
    ffmpeg = Path(shutil.which("ffmpeg")).resolve()
    ffprobe = ffmpeg.with_name("ffprobe" + ffmpeg.suffix)
    streams = json.loads(subprocess.check_output([str(ffprobe), "-v", "error", "-show_streams",
                         "-of", "json", str(movie)]))["streams"]
    assert streams[0]["r_frame_rate"] == "60/1" and streams[1]["sample_rate"] == "48000"
    assert all(float(s["start_time"]) == 0 for s in streams)
    decoded = pcm(subprocess.check_output(["ffmpeg", "-v", "error", "-i", str(movie), "-map",
                  "0:a:0", "-f", "s16le", "-ac", "2", "-ar", "48000", "pipe:1"]))[:len(full)]
    actual = decoded - background
    expected = full - background
    # Check the delivered AAC throughout the wheel hold, including frames
    # where the list of foot events is empty. Allow for the lossy encoder.
    residual = actual[stationary].reshape(-1, 480)
    stop_rms = float(np.sqrt(np.mean(residual**2, axis=1)).max())
    assert stop_rms < .006, (name, "unexpected sound while stationary", stop_rms)
    # Compare the character in the decoded contact frames to the same ticks
    # drawn by the offline player, including camera, occluders and shadows.
    selected = "+".join(f"eq(n,{r['n']})" for r in contacts)
    command = ["ffmpeg", "-v", "error", "-i", str(movie), "-an", "-vf",
               f"select='{selected}',scale=1280:720", "-fps_mode", "passthrough",
               "-pix_fmt", "rgb24", "-f", "rawvideo", "pipe:1"]
    lags, peaks, correlations, picture_errors = [], [], [], []
    with subprocess.Popen(command, stdout=subprocess.PIPE) as video:
        for r in contacts:
            n = r["n"]
            raw = video.stdout.read(1280*720*3)
            frame = np.frombuffer(raw, "uint8").reshape(720, 1280, 3)
            sprite = page.evaluate("""({n,x,y})=>{
                sunspanFilm.draw(n,60);
                const crop=document.createElement('canvas');crop.width=80;crop.height=94;
                const ctx=crop.getContext('2d');ctx.drawImage(screenCanvas,(x-40)*1.5,(y-87)*1.5,
                    120,141,0,0,80,94);
                return btoa(String.fromCharCode(...ctx.getImageData(0,0,80,94).data));
            }""", r)
            ref = np.frombuffer(base64.b64decode(sprite), "uint8").reshape(94, 80, 4)[:, :, :3]
            crop = frame[r["y"]-87:r["y"]+7, r["x"]-40:r["x"]+40]
            picture_errors.append(np.abs(ref.astype(float)-crop).mean())
            # Match the direct strike inside ±2 frames in decoded AAC. Use
            # the matched time, then locate the first 45 ms' impact maximum.
            at = n*800
            pulse = expected[at:at+1440]
            nearby = actual[at-1600:at+1440+1600]
            lag = int(np.argmax(np.correlate(nearby, pulse, "valid"))) - 1600
            segment = actual[at+lag:at+lag+1440]
            correlations.append(np.corrcoef(segment, pulse)[0, 1])
            lags.append(lag)
            peaks.append((at - r["visual"]*800 + lag +
                          np.argmax(np.abs(actual[at+lag:at+lag+2160]))) / 48)
    assert video.returncode == 0
    print(name, "contacts", len(contacts), "max picture MAE", round(max(picture_errors),2),
          "AAC max lag (samples)", max(map(abs,lags)), "minimum strike correlation",
          round(min(correlations),3), "peak from visual contact (ms)",
          np.round([min(peaks), max(peaks)],2))
    off = [r for r in contacts if not r["touch"] or r["n"]!=r["visual"]]
    assert not off, off
    assert max(picture_errors)<7 and max(map(abs,lags))<=24 and min(correlations)>.8
    assert min(peaks)>=0 and max(peaks)<1000/60


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel="msedge")
        page = browser.new_page(offline=True)
        for name, mode in [("sunspan-showcase","showcase"),("sunspan","capture")]:
            check_film(page, name, mode)
        browser.close()
