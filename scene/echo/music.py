"""Edit two phrases of the local song on a 140 BPM sample clock."""
import subprocess
import wave

import numpy as np
from scene.change.build import FF

N, FPS, SR = 2160, 60, 48000


def select_audio(track, wav):
    if not track or not track.is_file():
        raise ValueError("Supply the original 3:10 stereo recording with --music")
    raw = subprocess.check_output([FF,'-v','error','-i',track,'-map','0:a:0',
                                   '-ar',str(SR),'-ac','2','-f','f32le','-'])
    src = np.frombuffer(raw,'<f4').reshape(-1,2)
    def bar(n):
        return round((n*12/7-.019)*SR)
    n = SR*N//FPS
    data = src[bar(34):bar(34)+n].copy()
    # Transition from the last sixteenth into the natural outro, ahead of its onset.
    cut = round(18*12*SR/7)
    overlap = 4320
    if len(src)<bar(100)+n-cut:
        raise ValueError("Audio too short. Check the recording.")
    end = src[bar(100)-overlap:bar(100)+n-cut]
    fade = np.sin(np.linspace(0,np.pi/2,overlap))[:,None]**2
    data[cut-overlap:cut] = data[cut-overlap:cut]*(1-fade)+end[:overlap]*fade
    data[cut:] = end[overlap:]
    data[:288] *= np.linspace(0,1,288)[:,None]
    data[-2*SR:] *= np.cos(np.linspace(0,np.pi/2,2*SR))[:,None]**2
    pcm = (data*(.86*32767/max(1,np.abs(data).max()))).round().astype('<i2')
    with wave.open(str(wav),'wb') as w:
        w.setparams((2,2,SR,n,'NONE',''))
        w.writeframes(pcm.tobytes())
    x = pcm.mean(1)
    x = (x[::2] + x[1::2]).astype('f4') / 65536
    # Hann frames centered on a five-millisecond clock.
    frames = np.lib.stride_tricks.sliding_window_view(np.pad(x,1024),2048)[::120]
    s = np.abs(np.fft.rfft(frames * np.hanning(2048).astype('f4')))
    bass = np.linalg.norm(s[:,1:10],axis=1)
    high = np.linalg.norm(s[:,320:],axis=1)
    flux = np.maximum(np.diff(np.log1p(s),axis=0,prepend=0),0).sum(1)
    bass,high = [np.clip(y/np.percentile(y,98),0,1) for y in (bass, high)]
    peak = np.lib.stride_tricks.sliding_window_view(np.pad(flux,6),13).max(1)
    hits = np.where((flux == peak) & (flux > np.percentile(flux,92)*.55))[0]
    cues = []
    for n in range(N):
        i = round(200*n/FPS)
        count = np.searchsorted(hits,i+3,'right')
        attack = np.exp(-max(0,i-hits[count-1])/12) if count else 0
        cues.append([round(float(y),3) for y in (bass[i],high[i:i+6].max(),attack)]+[int(count)])
    print(len(hits),'transients')
    return cues
