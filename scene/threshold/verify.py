"""Validate the packaged player, the break in the score and the shared frame cues."""
import json
from pathlib import Path
import re
import wave

import numpy as np
from playwright.sync_api import sync_playwright

from music import N, SR, SPF, KICKS, SNARES

OUT=Path(__file__).resolve().parents[2]/'output/threshold'


def sound():
    cue=np.asarray(json.loads((OUT/'cues.json').read_text('utf-8')))
    assert cue.shape==(N,4)
    assert np.all(cue[KICKS,0]>.65)
    assert np.all(cue[SNARES,1]==1)
    assert not np.any(cue[366:390])
    with wave.open(str(OUT/'score.wav')) as w:
        assert (w.getnframes(),w.getnchannels(),w.getframerate())==(SPF*N,2,SR)
        pcm=np.frombuffer(w.readframes(SPF*N),'<i2').reshape(N,SPF,2)
    assert not np.any(pcm[374:385])
    assert np.abs(pcm[390]).max()>20000
    print('48 kHz, stereo. Break and downbeat verified.')


def browser():
    html=OUT/'threshold.html'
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
        page.wait_for_function('audio.ended && f===767',timeout=38000)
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
        if errors:
            raise RuntimeError(errors)
        b.close()
    print('Full playback, seek, replay, stepping, fullscreen, mute and slow playback passed.')


if __name__=='__main__':
    sound()
    browser()
