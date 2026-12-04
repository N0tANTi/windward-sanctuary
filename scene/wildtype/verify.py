"""Validate the packaged player, the original score and the shared frame cues."""
import json
from pathlib import Path
import re
import subprocess
import sys
import wave

import numpy as np
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT))
from scene.change.build import FF
from scene.wildtype.build import check_redraw
from scene.wildtype.score import N, FPS, SR

OUT=ROOT/'output/wildtype'


def sound():
    cue=np.asarray(json.loads((OUT/'cues.json').read_text('utf-8')))
    assert cue.shape==(N,4)
    cuts = np.arange(0,N,160)
    assert np.all(cue[cuts,0]>.8)
    assert np.all(cue[cuts,2]>.7)
    with wave.open(str(OUT/'score.wav')) as w:
        assert (w.getnframes(),w.getnchannels(),w.getframerate())==(N*SR//FPS,2,SR)
        pcm=np.frombuffer(w.readframes(w.getnframes()),'<i2')
    assert np.max(np.abs(pcm.astype('i4')))<32767
    assert np.max(np.abs(pcm[-960:]))<=6 and not pcm[-96:].any()
    frames=pcm.reshape(N,SR//FPS,2)
    for hit in (160,640):
        assert not frames[hit-7:hit].any()
        assert np.abs(frames[hit]).max()>13500
    print('48 kHz stereo. Phrase cues, breaks, downbeats and fade verified.')
    audio = subprocess.check_output([FF, '-v', 'error', '-i', OUT/'score.m4a',
                                     '-map', '0:a:0', '-f', 's16le', '-'])
    encoded = np.frombuffer(audio, '<i2')
    for second in (0, 3, 13, 23, 27):
        win = slice(second*2*SR, (second+1)*2*SR)
        a, b = (q[win].reshape(-1,2).mean(1) for q in (pcm, encoded))
        assert np.corrcoef(a,b)[0,1] > .99
        cross = np.fft.irfft(np.fft.rfft(a)*np.fft.rfft(b).conj())
        assert np.argmax(cross)==0
    print('AAC score aligned with PCM in five windows.')


def browser():
    html=OUT/'wildtype.html'
    assert not re.search('[\u3400-\u9fff]',html.read_text('utf-8'))
    assert 'data:image' not in html.read_text('utf-8')
    with sync_playwright() as p:
        b=p.chromium.launch(channel='msedge',args=['--enable-gpu','--use-angle=d3d11'])
        page=b.new_page(offline=True,viewport={'width':1100,'height':740})
        errors=[]
        page.on('pageerror',lambda err:errors.append(str(err)))
        page.goto(html.as_uri())
        page.keyboard.press('m')
        assert page.evaluate('audio.muted')
        page.keyboard.press('m')
        page.keyboard.press('f')
        page.wait_for_function('!!document.fullscreenElement')
        page.keyboard.press('f')
        page.keyboard.press('Space')
        page.wait_for_function('audio.ended && f===1439',timeout=69000)
        print('Final frame and audio seconds',page.evaluate('[f,audio.currentTime]'))
        page.keyboard.press('Space')
        page.wait_for_function('f<60')
        page.keyboard.press('ArrowRight')
        page.keyboard.press('Home')
        page.keyboard.press('ArrowRight')
        assert page.evaluate('f===1 && audio.paused')
        speed=page.get_by_title('Speed')
        for rate in [.5,.25]:
            speed.click()
            assert page.evaluate('audio.playbackRate')==rate
        page.set_viewport_size({'width':816,'height':516})
        page.locator('#seek').evaluate('s=>{s.value=442;s.dispatchEvent(new Event("input"))}')
        assert page.evaluate('f===442 && audio.paused')
        page.screenshot(path=str(OUT/'player.png'))
        page.keyboard.press('Space')
        page.wait_for_function('f>=447',timeout=5000)
        assert page.evaluate('gl.getError()===0')
        page.keyboard.press('ArrowLeft')
        page.evaluate('film.size(640)')
        check_redraw(page,[94,178,215,477,735,902,999,1126,1359,480,530,617,1439])
        # Inspect only the 3D render, before the page adds its animated zoom.
        counts=page.evaluate("""()=>[480,597].map(frame=>{
            paint(frame)
            const tex=new Uint8Array(R*R*4)
            gl.bindFramebuffer(gl.FRAMEBUFFER,plate)
            gl.readPixels(0,0,R,R,gl.RGBA,gl.UNSIGNED_BYTE,tex)
            gl.bindFramebuffer(gl.FRAMEBUFFER,null)
            let area=0
            for(let i=3;i<tex.length;i+=4)if(tex[i])area++
            return area
        })""")
        assert counts[1]>counts[0]*2>0
        print('Corolla coverage, bud vs open',counts)
        if errors:
            raise RuntimeError(errors)
        b.close()
    print('Full playback, seek, replay, stepping, fullscreen, mute and slow playback passed.')


if __name__=='__main__':
    sound()
    browser()
