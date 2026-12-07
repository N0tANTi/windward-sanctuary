"""Two print heads reading a handmade glass-and-tape score."""
import wave

import numpy as np
from scipy.signal import butter,sosfilt
from cut import AFTERIMAGE,CUTS,DRIVE_OFF,FPS,FRAMES,SURGE,TAPS

RATE=48000


def record(path):
    rng=np.random.default_rng(607)
    bus=np.zeros((FRAMES*RATE//FPS,2),dtype="f")
    def clock(duration):
        return np.arange(round(duration*RATE),dtype="f")/RATE

    def place(at,signal,pan=0.):
        i=round(at*RATE)
        signal=signal[:len(bus)-i]
        gains=np.sqrt(np.array([1-pan,1+pan],dtype="f")*.5)
        bus[i:i+len(signal)]+=signal[:,None]*gains

    def band(x,low,high):
        return sosfilt(butter(2,(low,high),fs=RATE,btype="bandpass",output="sos"),x)

    def glass(hz,length):
        t=clock(length)
        x=np.zeros_like(t)
        for ratio,level,decay in [(1.,1.,1.31),(2.02,.32,.89),(2.77,.13,.62),(4.12,.06,.39)]:
            phase=2*np.pi*hz*ratio*t+.065*np.sin(t*4.9)
            x+=level*np.sin(phase)*np.exp(-t/decay)
        return x*(1.-np.exp(-t*99.))*np.minimum(1.,(length-t)/.26)

    def stripe(at,hz,level,pan,reverse=False):
        tone=glass(hz,2.35)
        if reverse:
            tone=tone[::-1]
        place(at,tone*level,pan)
        place(at+.235,tone*level*.19,-pan*.84)

    def print_chord(at,notes,duration,gain):
        t=clock(duration)
        env=np.sin(.5*np.pi*np.minimum(1.,t/.90))**2*np.minimum(1.,(duration-t)/1.33)**1.5
        for i,note in enumerate(notes):
            hz=440*2**((note-69)/12)
            for side in (-1,1):
                phase=2*np.pi*hz*(1.+.0019*side)*t+.12*np.sin(t*(2.27+i*.26)+side)
                x=np.sin(phase)+.18*np.sin(2.*phase+.22)+.10*np.sin(3*phase+.45)
                place(at,x*gain*env*(.92+.08*np.cos(t*1.06+i)),side*(.31+.095*i))

    def perforation(at,level,pan):
        t=clock(.16)
        hit=band(rng.normal(size=len(t)),680,3850)*np.exp(-t*102.)
        felt=np.sin(2*np.pi*(66*t+1.1*(1-np.exp(-22*t))))*np.exp(-27*t)
        place(at,level*(.68*hit+.55*felt),pan)

    stop=(AFTERIMAGE+DRIVE_OFF)/FPS
    t=clock(stop)
    for side in (-1,1):
        air=band(rng.normal(size=t.size),410,4100)
        place(0,air*.010*(.76+.24*np.sin(t*.44+side)),side*.93)
    room=.011*np.sin(2*np.pi*49.6*t+.17*np.sin(t*.66))
    place(0,room,-.22)
    for at,notes,length,gain in [
        (0,[37,56,63],5.3,.029),(3.9,[33,52,59,63],6.2,.034),
        (9.4,[40,54,59],5.6,.026),(14.,[37,56,66],5.3,.025),
        (18.3,[35,52,61],6.0,.031),(23.6,[33,52,59,64],5.2,.036),
        (28.5,[32,51,58,63],4.6,.029),(31.4,[37,56,63,68],4.3,.054),
        (34.6,[33,52,59,66],3.9,.055)
    ]:
        print_chord(at,notes,length,gain)
    # A remembered interval returns from the other side, sometimes in reverse.
    for at,hz,gain,pan,reverse in [
        (.12,311.13,.12,-.32,False),(.69,415.30,.074,.38,False),
        (2.83,311.13,.051,.29,True),(4.42,415.30,.097,-.35,False),
        (7.62,311.13,.083,.45,False),(10.31,277.18,.064,-.40,True),
        (13.86,311.13,.085,-.30,False),(16.27,415.30,.092,.33,False),
        (20.72,313.2,.055,.21,True),(23.08,311.13,.094,.39,False),
        (25.98,415.30,.070,-.42,True),(28.12,311.13,.072,-.30,False)
    ]:
        stripe(at,hz,gain,pan,reverse)
    for frame in (11,18,27,106,250,383,449,457,477,493,525,534):
        perforation(frame/FPS,.075 if frame<400 else .107,.18*np.sin(frame))
    for i,(frame,_,_,_,_) in enumerate(row for row in CUTS if SURGE<=row[0]<AFTERIMAGE):
        if i%2==0 or i>=21:
            perforation(frame/FPS,.12+.045*(i%3==0),.33*np.sin(i*1.42))
        if i%3==0:
            hz=[138.59,207.65,277.18,311.13][(i//3)%4]
            stripe(frame/FPS,hz,.094,.30*np.cos(i))
    for end,length in [(SURGE/FPS,1.45),(AFTERIMAGE/FPS,.92)]:
        s=clock(length)
        breath=band(rng.normal(size=len(s)),630,2360)*(s/length)**2.7
        place(end-length,breath*.091,-.28)
    # Remove the previous montage's tails. Three isolated excitations remain.
    i=round(AFTERIMAGE/FPS*RATE)
    bus[i-960:i]*=np.linspace(1,0,960)[:,None]
    bus[i:]=0.
    for offset in TAPS:
        at=(AFTERIMAGE+offset)/FPS
        s=clock(.295)
        struck=(np.sin(2*np.pi*311.13*s)+.28*np.sin(2*np.pi*623.3*s))*np.exp(-s*14.)
        env=(1-np.exp(-s*245))*np.minimum(1.,(.295-s)/.026)
        place(at,struck*env*.205)
    bus[round(stop*RATE):]=0.
    bus*=np.minimum(1.,clock(FRAMES/FPS)/.027)[:,None]
    bus=np.tanh(bus*1.5)
    bus*=.85/max(1.e-6,np.max(abs(bus)))
    with wave.open(str(path),"wb") as out:
        out.setparams((2,2,RATE,0,"NONE","not compressed"))
        out.writeframes(np.rint(bus*32767).astype("<i2").tobytes())
