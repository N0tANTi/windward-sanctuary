"""Validate the packaged player, the music excerpt and the shared frame cues."""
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
from scene.echo.build import check_redraw
from scene.echo.music import N, FPS, SR

OUT=ROOT/'output/echo'


def sound():
    cue=np.asarray(json.loads((OUT/'cues.json').read_text('utf-8')))
    assert cue.shape==(N,4)
    assert np.all(np.diff(cue[:,3])>=0)
    assert np.max(cue[150:204,2])<.5
    # Check each note in the first post-break run of nine sixteenth notes.
    attacks=np.flatnonzero(np.diff(cue[:,3],prepend=0))
    for point in (8+.25*np.arange(9))*3*FPS/7:
        assert np.min(np.abs(attacks-point))<=1
    for beat in (8,16,20,24,32,36,40,48,56,64,68,72):
        cut = np.ceil(beat*3*FPS/7-.49)
        assert np.min(np.abs(attacks-cut)) <= 1
    assert np.max(cue[206:215,0])>.7
    with wave.open(str(OUT/'score.wav')) as w:
        assert (w.getnframes(),w.getnchannels(),w.getframerate())==(N*SR//FPS,2,SR)
        pcm=np.frombuffer(w.readframes(w.getnframes()),'<i2')
    assert np.max(np.abs(pcm.astype('i4')))<32767
    assert np.max(np.abs(pcm[-960:]))<5
    print('48 kHz, stereo. Break, nine onsets, twelve scene changes and fade verified.')
    audio = subprocess.check_output([FF, '-v', 'error', '-i', OUT/'score.m4a',
                                     '-map', '0:a:0', '-f', 's16le', '-'])
    encoded = np.frombuffer(audio, '<i2')
    for second in (0, 3, 17, 30, 33):
        win = slice(second*2*SR, (second+1)*2*SR)
        a, b = (q[win].reshape(-1,2).mean(1) for q in (pcm, encoded))
        assert np.corrcoef(a,b)[0,1] > .99
        cross = np.fft.irfft(np.fft.rfft(a)*np.fft.rfft(b).conj())
        assert np.argmax(cross)==0
    print('AAC excerpt aligned with PCM in five windows.')


def browser():
    html=OUT/'echo.html'
    assert not re.search('[\u3400-\u9fff]',html.read_text('utf-8'))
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
        page.wait_for_function('audio.ended && f===2159',timeout=69000)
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
        check_redraw(page,[94,178,215,477,735,902,999,1126,1359,1546,1699,1785,2159])
        if errors:
            raise RuntimeError(errors)
        b.close()
    print('Full playback, seek, replay, stepping, fullscreen, mute and slow playback passed.')


if __name__=='__main__':
    sound()
    browser()
