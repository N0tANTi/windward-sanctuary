"""An original 174 BPM break with synthesized drums, bass and tape cues."""
import math
import wave

import numpy as np
from scipy import signal

from timeline import BPM, DURATION


RATE=48000
BEAT=60/BPM
TAU=math.tau


def band(sound, lo, hi):
    filt=signal.butter(3,[lo,hi],btype="bandpass",fs=RATE,output="sos")
    return signal.sosfilt(filt,sound)


def drumkit(rng):
    t=np.arange(int(RATE*.52))/RATE
    noise=rng.normal(0,1,len(t))
    kick=np.sin(TAU*(46*t+4.75*(1-np.exp(-t/.025))))*np.exp(-t/.096)
    kick+=.2*band(noise,1100,7800)*np.exp(-t/.006)
    skin=np.sin(TAU*(182*t+1.4*(1-np.exp(-t/.009))))+.38*np.sin(TAU*327*t)
    snare=.52*skin*np.exp(-t/.043)+1.4*band(noise,660,9600)*np.exp(-t/.080)
    snare+=.6*band(np.roll(noise,731),1300,8100)*np.exp(-np.maximum(0,t-.013)/.053)*(t>=.013)
    metal=sum(np.sign(np.sin(TAU*f*t)) for f in (2291,2731,3359,4177,5231))/5
    hats=band(.70*noise+.30*metal,5800,15700)
    rim=np.sin(TAU*973*t+.7*np.sin(TAU*393*t))*np.exp(-t/.019)
    return kick,snare,hats,rim


def compose(path):
    rng=np.random.default_rng(3109)
    mix=np.zeros((round(RATE*DURATION),2),dtype=np.float64)
    kick,snare,hats,rim=drumkit(rng)
    def hit(when,sound,level,pan=0,limit=None):
        i=round(when*RATE)
        if i<0 or i>=len(mix):return
        n=min(len(sound),len(mix)-i,round(RATE*limit) if limit else len(sound))
        lr=np.sqrt([1-pan,1+pan])
        mix[i:i+n]+=sound[:n,None]*level*lr

    kick_patterns=((0,7,10),(0,3,9,14),(0,6,10,15),(0,7,11))
    roots=(35,35,32,37,35,39,32,34)
    ht=np.arange(len(hats))/RATE
    for bar in range(math.ceil(DURATION/(4*BEAT))):
        start=bar*4*BEAT
        pitch=roots[bar%8]
        kicks=kick_patterns[bar%4]
        for step in range(16):
            at=start+step*BEAT/4
            if step in kicks:hit(at,kick,.76 if step in (0,10) else .54)
            if step in (4,12):
                hit(at,snare,.65)
                hit(at+.030,snare,.089,-.65)
                hit(at+.048,snare,.066,.71)
            if step in ((3,9,14) if bar%2 else (6,11,15)):
                hit(at+.004,snare,.10+.06*(step%3),-.25 if step%2 else .32, .1)
            if step%2==0 or (step+bar)%5==0:
                decay=.057 if step in (2,10,14) else .019
                hit(at+.0015*(step%3),hats*np.exp(-ht/decay),.24 if step%2==0 else .13,
                    -.42 if step%4 else .47)
            if (step+2*bar)%7==5:
                hit(at,rim,.14,.60 if bar%2 else -.50)
            if step in (0,3,7,10,14):
                note=pitch+({3:12,7:0,10:-5,14:7}[step] if step else 0)
                dur=(2.6 if step in (0,7,10) else 1.45)*BEAT/4
                t=np.arange(round(RATE*dur))/RATE
                f=440*2**((note-69)/12)
                gate=np.minimum(t/.005,1)*np.minimum((dur-t)/.028,1)
                osc=np.sin(TAU*f*t)+.34*np.sin(TAU*f*2.013*t+.8*np.sin(TAU*1.8*t))
                osc+=.23*np.sin(3*TAU*f*t)*np.exp(-t/.090)
                hit(at,np.tanh(osc*1.42)*gate,.34 if step in (0,7) else .27)
        # Short, pitched chord samples answer the break across the stereo field.
        for step in ((2,11) if bar%2==0 else (6,14)):
            dur=.25
            t=np.arange(int(dur*RATE))/RATE
            chord=np.zeros_like(t)
            for semitone in (12,19,22,26):
                f=440*2**((pitch+semitone-69)/12)
                chord+=np.sin(TAU*f*t+1.5*np.sin(TAU*f*2*t)*np.exp(-t/.055))
            chord*=.25*(1-np.exp(-t/.003))*np.exp(-t/.057)*np.minimum((dur-t)/.02,1)
            at=start+step*BEAT/4
            hit(at,chord,.21,-.25)
            hit(at+BEAT*.75,chord,.083,.7)
            hit(at+BEAT*1.5,chord,.035,-.7)
        if bar%4==3:
            for j in range(5):
                hit(start+(3.5+j*.10)*BEAT,snare,.105+.045*j,(-1)**j*.31,.052)
        if bar%4==0:
            t=np.arange(round(.37*RATE))/RATE
            sweep=band(rng.normal(size=len(t)),800,9800)*np.exp(-t/.065)
            hit(start,sweep,.30,.16)
    # The final shutter closes on a short descending electronic hit.
    t=np.arange(round(.52*RATE))/RATE
    end=np.sin(TAU*(41*t+8*(1-np.exp(-t/.058))))*np.exp(-t/.10)
    hit(DURATION-.42,end,.49)
    mix[-round(RATE*.09):]*=np.linspace(1,0,round(RATE*.09))[:,None]
    mix[:160]*=np.linspace(0,1,160)[:,None]
    mix=np.tanh(mix*1.32)
    mix*=.77/max(.001,np.max(np.abs(mix)))
    with wave.open(str(path),"wb") as f:
        f.setparams((2,2,RATE,0,"NONE",""))
        f.writeframes((mix*32767).astype("<i2").tobytes())
