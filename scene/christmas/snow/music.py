"""Circular winter break in compound subdivisions. Nine film frames to a pulse."""
import wave

import numpy as np
from score import RATE, piano_bank

FRAMES = 576
PULSE = 9 * 1001 / 24000
TAU = 2 * np.pi


def compose(ff, source, dest):
    bank = piano_bank(ff, source)
    rng = np.random.default_rng(241225)
    length = round(PULSE * 64 * RATE)
    music = np.zeros((length, 2))
    rhythm = np.zeros_like(music)
    room = np.zeros_like(music)

    def seconds(t):
        return np.arange(round(t * RATE)) / RATE

    def add(b, wavelet, gain, pan=0., wet=.19, drum=False):
        start = round(b * PULSE * RATE) % length
        stereo = wavelet[:, None] * gain * np.sqrt([1-pan, 1+pan])
        first = min(len(stereo), length-start)
        for track, level in ((rhythm if drum else music, 1.), (room, wet)):
            track[start:start+first] += stereo[:first]*level
            if first < len(stereo):
                track[:len(stereo)-first] += stereo[first:]*level

    def piano(b, note, hold, gain, pan):
        root = min(bank, key=lambda k: abs(k-note))
        t = seconds(hold*PULSE+.36)
        y = np.interp(t*RATE*2**((note-root)/12), np.arange(len(bank[root])), bank[root], right=0)
        add(b, y*np.exp(-np.maximum(0, t-hold*PULSE)*16), gain, pan, .33)

    def filtered_noise(t, low, high):
        hz = np.fft.rfftfreq(len(t), 1/RATE)
        shape = np.exp(-(hz/high)**2) * (1-np.exp(-(hz/low)**2))
        return np.fft.irfft(np.fft.rfft(rng.normal(size=len(t)))*shape, n=len(t))

    def bass(b, note, hold, gain):
        t = seconds(hold*PULSE+.1)
        hz = 440*2**((note-69)/12)
        phase = TAU*hz*(t+.0014*(1-np.exp(-37*t)))
        y = np.sin(phase)+.30*np.sin(phase*2+.22)*np.exp(-2*t)+.11*np.sin(phase*3)*np.exp(-5*t)
        env = np.minimum(1, t/.014)*np.exp(-.91*t-27*np.maximum(0, t-hold*PULSE))
        add(b, y*env, gain, -.02, .055)

    def chime(b, note, gain, pan):
        t = seconds(1.45)
        hz = 440*2**((note-69)/12)
        y = sum(amp*np.sin(TAU*hz*ratio*t)*np.exp(-decay*t)
                for ratio,amp,decay in ((1,1,3.4),(2.01,.25,5.2),(3.98,.10,10),(2.66,.09,12)))
        add(b, y*np.minimum(1,t/.008),gain,pan,.44)

    # The same falling three-note signature changes register across all three exposures.
    changes = [(38,(53,57,60,64)),(43,(53,57,59,64)),(36,(52,55,59,62)),(41,(52,55,57,60)),
               (38,(53,57,60,64)),(34,(53,57,60,62)),(41,(52,55,57,60)),(45,(55,59,62,64))]
    for i,(root,chord) in enumerate(changes):
        b = i*8
        for offset,hold,gain in ((0,2.3,.068),(3.55,.65,.061),(5.57,1.15,.055)):
            for j,note in enumerate(chord):
                piano(b+offset+j*.029,note,hold,gain,(j-1.5)*.19)
        for offset,step,hold,gain in ((0,0,1.72,.19),(2.65,7,.45,.10),(4.05,0,.97,.15),(6.50,12,.64,.115)):
            bass(b+offset,root+step,hold,gain)
        t=seconds(8.9*PULSE)
        env=np.minimum(1,t/.42)*np.minimum(1,(t[-1]-t)/.44)
        for j,note in enumerate(chord[1:]):
            hz=440*2**((note-69)/12)
            y=(np.sin(TAU*hz*t*1.001)+np.sin(TAU*hz*t*.9984+.53))*.45
            add(b-.24,y*env,.026,(j-1)*.49,.32)
        motif=[(0.57,76,.69),(1.54,74,.41),(2.14,69,.95),(4.58,72,.53),(5.56,74,.87)]
        if i in (2,3,6):motif=[(.03,79,1.3),(1.61,76,.38),(2.20,72,1.03),(5.10,74,.75),(6.55,69,.55)]
        if i==7:motif=[(.03,76,1.15),(2.04,74,.76),(3.56,69,1.80),(7.46,72,.34)]
        for k,(off,note,hold) in enumerate(motif):
            piano(b+off,note,hold,.146 if k==0 else .111,-.09+.1*(k%3))
            if k in (0,3):chime(b+off+.022,note+12,.031,.43 if k else -.42)

    kicks=[]
    for bar in range(16):
        b=4*bar
        hits=[0,2.64] if bar%2==0 else [0,1.58,3.54]
        if bar in (0,7,8,14,15):hits=[0] if bar!=8 else [0,3.50]
        for offset in hits:
            when=b+offset;kicks.append(when)
            t=seconds(.30)
            y=np.sin(TAU*(46*t+1.58*(1-np.exp(-48*t))))*np.exp(-14*t)
            add(when,y*np.minimum(1,t/.002),.38 if offset==0 else .23,0,.035,True)
        for offset,gain in [(2,.21)]+([(3.77,.075)] if bar in (3,5,9,11,13) else []):
            t=seconds(.22)
            n=filtered_noise(t,600,4500)
            y=n*(np.exp(-36*t)+.36*np.maximum(0,1-np.exp(-300*np.maximum(0,t-.018)))*np.exp(-32*np.maximum(0,t-.018)))
            y+=.25*np.sin(TAU*183*t)*np.exp(-40*t)
            add(b+offset,y*np.minimum(1,t/.002),gain,.09,.20,True)
        for j in range(8):
            if (j+bar)%5==0 or (bar in (7,8,15) and j%2):continue
            t=seconds(.095)
            y=filtered_noise(t,1900,6800)*np.exp(-41*t)*np.minimum(1,t/.004)
            add(b+j*.5+(.067 if j%2 else 0),y,.072 if j%2 else .043,(-1)**j*.36,.12,True)
    for beat,note in [(4,81),(14,84),(21,79),(30,86),(40,81),(46,84),(56,81),(60,76)]:
        t=seconds(.78 if beat in (21,40) else .46)
        bow=filtered_noise(t,620,4600)*np.sin(np.pi*t/t[-1])**2
        add(beat-t[-1]/PULSE,bow,.117,-.35,.27)
        chime(beat,note,.051,.32)
    duck=np.ones(length)
    for beat in kicks:
        n=round(.19*RATE);indices=(round(beat*PULSE*RATE)+np.arange(n))%length
        duck[indices]=np.minimum(duck[indices],1-.23*np.exp(-np.arange(n)/(.069*RATE)))
    mix=music*duck[:,None]+rhythm
    for delay,gain,flip in [(.051,.56,True),(.093,.41,False),(.167,.38,True),(.287,.27,False),(.425,.16,True),(.659,.12,False)]:
        mix+=np.roll(room[:,::-1] if flip else room,round(delay*RATE),axis=0)*gain
    mastered=np.tanh(1.2*mix)
    mastered*=.88/np.max(np.abs(mastered))
    with wave.open(str(dest),'wb') as wav:
        wav.setparams((2,2,RATE,length,'NONE','PCM'))
        wav.writeframes((mastered*32767).astype('<i2').tobytes())
