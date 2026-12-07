"""A 32-bar breakbeat arrangement on the extended cut's 174 BPM edit clock."""
import wave

import numpy as np
from scipy import signal

from score import BEAT, RATE, TAU, band, drumkit
from timeline import DELIVERY_FPS

TOTAL_BEATS=128
FRAMES=round(TOTAL_BEATS*BEAT*DELIVERY_FPS)
DURATION=FRAMES/DELIVERY_FPS
DROPS=(72,104)


def soundtrack(folder):
    rng=np.random.default_rng(74012)
    n=round(DURATION*RATE)
    mix=np.zeros((n,2))
    kick,snare,hats,rim=drumkit(rng)
    ht=np.arange(len(hats))/RATE

    def add(beat,snd,level,pan=0.):
        i=round(beat*BEAT*RATE)
        count=min(n-i,len(snd))
        if count>0:
            mix[i:i+count]+=snd[:count,None]*level*np.sqrt([1-pan,1+pan])

    def clock(seconds):
        return np.arange(round(seconds*RATE))/RATE

    def key(note):return 440*2**((note-69)/12)

    def pluck(note,length):
        t=clock(length)
        f=key(note)
        env=(1-np.exp(-t/.003))*np.exp(-t/(length*.26))
        return env*np.sin(TAU*f*t+1.8*np.exp(-t/.07)*np.sin(TAU*2.005*f*t))

    def whoosh(beat,length,level,up=True):
        t=clock(length*BEAT)
        u=t/(length*BEAT)
        noise=band(rng.normal(size=len(t)),550,8400)
        phase=TAU*(90*t+280*t*t/(length*BEAT))
        snd=(.62*noise+.28*np.sin(phase+1.7*np.sin(3.02*phase)))*u**2.4
        snd*=np.minimum((length*BEAT-t)/.008,1.)
        if not up:snd=snd[::-1]
        add(beat,snd,level,-.40)
        add(beat+.034,snd,level*.7,.61)

    for bar in range(32):
        start=4*bar
        root=(38,38,34,36,38,41,36,37)[bar%8]
        drive=1. if 72<=start<120 else (.69 if 16<=start<60 else .40)
        if start>=120:drive=.12
        lead=60<=start<72
        for step in range(16):
            beat=start+step/4
            if 70.95<=beat<72 or 103.5<=beat<104:continue
            if start>=120:
                if step in (0,10):add(beat,rim,.048,-.22)
                continue
            if not lead or start<68:
                pattern=(0,6,10,15) if bar%2 else (0,7,10)
                if step in pattern:add(beat,kick,drive*(.78 if step==0 else .57))
                if step in (4,12):
                    add(beat,snare,.65*drive)
                    add(beat+.092,snare,.071*drive,.65)
            if step%2==0 or (drive>.7 and (bar+step)%3==0):
                hat=hats*np.exp(-ht/(.058 if step%4==2 else .020))
                add(beat,hat,.21*drive,(-1)**(step//2)*.43)
            if drive>.6 and step in (3,9,14):
                add(beat+.012,snare[:3800],.102*drive,(-1)**step*.29)
            if not lead and step in (0,3,7,10,14):
                t=clock(BEAT*(.41 if step in (3,14) else .68))
                f=key(root+{0:0,3:12,7:0,10:-5,14:7}[step])
                gate=np.minimum(t/.006,1)*np.minimum((len(t)/RATE-t)/.034,1)
                sub=np.sin(TAU*f*t)
                reed=np.sin(2*TAU*f*t+.94*np.sin(3*TAU*f*t)*np.exp(-t/.073))
                add(beat,np.tanh(1.33*(sub+.35*reed))*gate,.32*drive)
            if drive>.9 and step in (2,8,13):
                t=clock(BEAT*.44)
                f=key(root+12)
                ph=TAU*f*t
                grit=np.sin(ph+2.7*np.sin(2*ph+.64*np.sin(TAU*6*t)))+.30*np.sin(3.012*ph)
                grit*=np.minimum(t/.005,1)*np.exp(-t/.064)*np.minimum((len(t)/RATE-t)/.014,1)
                add(beat,grit,.145,(-1)**(step+bar)*.32)
        # A four-note answer migrates from a quiet bell into a stereo octave lead.
        notes=(12,19,15,22) if bar%2==0 else (19,17,14,12)
        for j,sub in enumerate((.5,1.25,2.25,3.5)):
            beat=start+sub
            if 69<=beat<72 or 103.45<=beat<104:continue
            f=root+24+notes[j]
            if start>=120:
                f=(69,72,67,62)[j]
            length=.70 if start>=120 else .32
            s=pluck(f,length)
            vol=.103 if drive>.7 else .078
            add(beat,s,vol,-.26)
            add(beat+.73,s,vol*.37,.72)
            add(beat+1.5,s,vol*.13,-.65)

    for start in (14,34,46,50,54,58,64,68,86,94,102,111):
        duration=2 if start!=68 else 3
        whoosh(start,duration,.41 if start in (68,102) else .23)
    for beat in (16,20,24,28,32,36,48,54,58,80,88,96,112):
        add(beat,rim,.21,-.62)
        add(beat+.06,rim,.095,.68)
    # Snare accelerando and a narrow electronic whine terminate before the first drop.
    for i in range(24):
        b=64+i*.25
        add(b,snare[:3200],.08+.15*(i/23)**2,(-1)**i*.30)
    for i in range(8):
        add(70+i*.125,snare[:1900],.18+.011*i,(-1)**i*.39)
    for down in DROPS:
        t=clock(1.13)
        phase=TAU*(36*t+6.4*(1-np.exp(-t/.073)))
        boom=np.sin(phase)*np.exp(-t/.29)+.37*np.sin(phase*1.51)*np.exp(-t/.085)
        add(down,boom,.90)
        whoosh(down,1.55,.40,False)
        for j in range(9):
            t=clock(.16)
            ping=np.sin(TAU*(1020+162*j)*t)*np.exp(-t/(.018+.003*j))
            add(down+.12+.105*j,ping,.087*(1-j/12),(-1)**j*.78)

    beat_grid=np.arange(n)/(RATE*BEAT)
    # Duck all tails together at the two page breaks, including stereo delays.
    gain=np.interp(beat_grid,[0,.1,70.90,71.02,71.98,72,103.44,103.58,103.98,104,119.8,120.2,127,128],
                   [0,1,1,.026,.026,1,1,.11,.11,1,1,.82,.73,0])
    mix=np.tanh(mix*1.18)*gain[:,None]
    mix*=.78/max(.001,np.max(np.abs(mix)))
    path=folder/"overdrive.wav"
    with wave.open(str(path),"wb") as f:
        f.setparams((2,2,RATE,0,"NONE",""))
        f.writeframes((mix*32767).astype("<i2").tobytes())
    return path
