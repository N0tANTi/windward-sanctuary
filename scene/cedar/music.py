"""Trim local stereo music and extract separate animation signals every frame."""
import wave

import numpy as np
from scene.change.build import run

N, FPS, SR = 1440, 30, 48000


def select_audio(track, wav):
    if not track or not track.is_file():
        raise ValueError("Supply the original 3:10 stereo recording with --music")
    # Seek after gapless decoding, and leave room for the first attack.
    run('-i', track, '-map', '0:a:0', '-map_metadata', '-1', '-af',
        'atrim=start=47.98:end=95.98,asetpts=PTS-STARTPTS,aresample=48000,'
        'volume=-1.2dB,afade=t=in:d=0.008,afade=t=out:st=46.4:d=1.6:curve=hsin',
        '-ac','2','-c:a','pcm_s16le', wav)
    with wave.open(str(wav)) as reader:
        assert reader.getnframes() == N * SR // FPS
        x = np.frombuffer(reader.readframes(reader.getnframes()),'<i2').reshape(-1,2).mean(1)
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
        count = np.searchsorted(hits,i+2,'right')
        attack = np.exp(-max(0,i-hits[count-1])/12) if count else 0
        cues.append([round(float(y),3) for y in (bass[i],high[i:i+6].max(),attack)]+[int(count)])
    print(len(hits),'transients')
    return cues
