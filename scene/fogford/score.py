"""Add the user's local music to the long version, never to source files."""
import argparse
import base64
from pathlib import Path
import subprocess
import wave

from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser()
parser.add_argument("mp3", type=Path)
parser.add_argument("--player-only", action="store_true")
args=parser.parse_args()
out=Path(__file__).resolve().parents[2]/"output"/"fogford-bones"
src=(out/"stage.html").read_text(encoding="utf8")
assert "const quiet=true;" in src
track=base64.b64encode(args.mp3.read_bytes()).decode("ascii")
src=src.replace("<title>雾谷渡口", "<title>雾谷渡口 · 独行")
src=src.replace("<script>",f'<audio id="score" preload="auto" src="data:audio/mpeg;base64,{track}"></audio><script>',1)
src=src.replace("</style>","@media(max-width:540px){footer{gap:0;padding:4px}button{font-size:12px;padding:7px 4px}}</style>")
tmp=out/"testing.html"
tmp.write_text(src,encoding="utf8")
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel="msedge",args=["--enable-gpu"])
    page=browser.new_page()
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.goto(tmp.as_uri())
    page.wait_for_function("music.readyState>=2 && Number.isFinite(music.duration)")
    assert page.evaluate("Math.abs(music.duration-duration)<.13 && !playing")
    page.locator("#pause").click()
    page.wait_for_function("music.currentTime>.36 && time>.31 && soundtrack.ctx.state==='running'")
    page.locator("#pause").click()
    assert page.evaluate("music.paused && !playing && Math.abs(music.currentTime-time)<.13")
    page.keyboard.press("h")
    assert not page.evaluate("hudVisible")
    page.keyboard.press("h")
    page.locator("#audio").click()
    page.wait_for_function("music.muted && !enabled && soundtrack.ctx.state==='suspended'")
    page.keyboard.press("r")
    page.wait_for_function("music.currentTime>.1 && time<1 && playing && hudVisible")
    page.locator("#audio").click()
    page.wait_for_function("!music.muted && soundtrack.ctx.state==='running'")
    page.evaluate("music.currentTime=99.9")
    page.wait_for_function("time>99 && edge(x,z)<-.9")
    page.evaluate("music.currentTime=175.75")
    page.wait_for_function("!playing && time===176")
    page.keyboard.press('r')
    pos=page.evaluate("[x,z]")
    page.keyboard.down("w")
    page.wait_for_function("([a,b])=>music.loop && free && Math.hypot(x-a,z-b)>.14",arg=pos)
    page.keyboard.up("w")
    page.mouse.move(508,335)
    angle=page.evaluate("heading")
    page.mouse.down()
    page.mouse.move(575,340)
    page.mouse.up()
    assert abs(page.evaluate("heading")-angle)>.1
    page.mouse.wheel(0,-630)
    page.wait_for_function("zoom>.87")
    page.keyboard.press("r")
    page.wait_for_function("!music.loop && !free && time<1 && music.currentTime<1 && !orbit")
    assert not errors,errors
    print("Music and player controls OK",flush=True)
    page.goto((out/"stage.html").as_uri()+"#capture")
    if not args.player_only:
        pcm=base64.b64decode(page.evaluate("filmSound()"))
        assert len(pcm)==176*48000*4
        with wave.open(str(out/"valley.wav"),"wb") as wav:
            wav.setparams((2,2,48000,0,"NONE","not compressed"))
            wav.writeframes(pcm)
    browser.close()
tmp.replace(out/"solitude.html")
if not args.player_only:
    movie=out/"mixing.mp4"
    subprocess.run(["ffmpeg","-v","error","-xerror","-y",
        "-i",str(out/"picture.mp4"),"-i",str(args.mp3),"-i",str(out/"valley.wav"),
        "-filter_complex",
        "[1:a]aresample=48000,asetpts=N/SR/TB,volume=0.67,afade=t=in:d=1.3,"
        "afade=t=out:st=171.8:d=4.2[m];[2:a][m]amix=inputs=2:duration=first:normalize=0[a]",
        "-map","0:v:0","-map","[a]","-c:v","copy","-c:a","aac","-b:a","320k","-movflags",
        "+faststart",str(movie)],check=True)
    check=subprocess.run(["ffmpeg","-nostats","-v","error","-xerror","-progress","pipe:1",
         "-i",str(movie),"-f","null","-"],capture_output=True,text=True,check=True)
    assert "frame=10560" in check.stdout and "progress=end" in check.stdout
    movie.replace(out/"solitude.mp4")
