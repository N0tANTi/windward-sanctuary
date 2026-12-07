"""Wind, enamel bell, relay and bowed strings: a score for the eight counted jumps."""
import wave

import numpy as np
from scipy.signal import butter,sosfilt
from edit import FPS,FRAMES,LANDINGS,PORTRAIT,REVERSE

SR=48000


def compose(file):
    rng=np.random.default_rng(892)
    end=FRAMES/FPS
    bus=np.zeros((round(end*SR),2),dtype="f")
    def clock(s):
        return np.arange(round(s*SR),dtype="f")/SR

    def band(x,low,high):
        return sosfilt(butter(2,(low,high),fs=SR,btype="bandpass",output="sos"),x)

    def place(at,x,pan):
        i=round(at*SR)
        if i>=len(bus):
            return
        snd=x[:len(bus)-i]
        bus[i:i+len(snd)]+=snd[:,None]*np.sqrt(np.array([1-pan,1+pan])*.5)

    def bell(at,hz,level,pan):
        t=clock(3.2)
        note=np.zeros_like(t)
        for ratio,amp,decay in [(1,1,1.32),(2.39,.40,.81),(3.84,.165,.45),(5.21,.075,.25)]:
            note+=amp*np.sin(2*np.pi*hz*ratio*t+.05*np.sin(t*5))*np.exp(-t/decay)
        note*=level*(1-np.exp(-t*146))*np.minimum(1,(3.2-t)/.26)
        place(at,note,pan)
        place(at+.158,note*.13,-pan)
        place(at+.367,note*.075,.25-pan*.4)

    def relay(at,level,pan):
        t=clock(.18)
        click=band(rng.normal(size=len(t)),700,5100)*np.exp(-t*165)
        returnSpring=np.sin(2*np.pi*(86*t+.8*(1-np.exp(-t*40))))*np.exp(-t*36)
        place(at,level*(.67*click+.56*returnSpring),pan)
        place(at+.041,click*.13*level,-pan*.5)

    def strings(at,notes,seconds,level,attack=1.4):
        t=clock(seconds)
        env=np.sin(np.pi/2*np.minimum(1.,t/attack))**2*np.minimum(1.,(seconds-t)/1.78)**1.7
        for k,n in enumerate(notes):
            hz=440*2**((n-69)/12)
            for side in (-1,1):
                phase=2*np.pi*hz*t*(1+side*.00115)+.14*np.sin(t*(1.8+.1*k)+k)
                tone=np.sin(phase)+.22*np.sin(phase*2+.3)+.080*np.sin(phase*3)+.040*np.sin(phase*5)
                place(at,tone*env*level*(.9+.1*np.cos(t*.7+k)),side*(.31+.08*k))

    for start,chord,seconds,volume in [
        (0,[40,59,66],6.7,.035),(5.5,[36,55,62,66],6.2,.037),
        (10.6,[40,55,59],9.0,.027),(18.3,[38,57,64],5.7,.036),
        (22.7,[35,54,62,65],4.4,.038),(27.7,[40,59,66,67],7.1,.025),
        (34.5,[36,55,62,64],6.4,.032),(39.3,[40,59,66],5.9,.024)
    ]:
        strings(start,chord,seconds,volume)
    # Wide, slowly changing exterior room tone bridges the animal and its reverse.
    t=clock(end)
    fields=np.interp(t,[0,5.9,6.4,8.8,9.3,20.9,21.5,24.,26.5,28.3,31,37,40,46],
                     [.13,.15,.9,1,.20,.2,.85,.95,.18,.70,.77,1.,.65,.09])
    for side in (-1,1):
        white=rng.normal(size=len(t))
        air=band(white,100,960)*.054+band(white,1600,5300)*.012
        swell=.65+.22*np.sin(t*.49+side*.65)+.12*np.sin(t*1.07+side)
        place(0,air*swell*fields,side*.91)
    motor=np.sin(2*np.pi*49.7*t+.1*np.sin(t*.8))+.25*np.sin(2*np.pi*99.4*t)
    machine=np.interp(t,[0,11.2,11.7,18.5,19,24,24.5,26.45,26.52,46],
                     [.32,.24,1,1,.24,.24,.85,1,0,0])
    place(0,motor*.023*machine,-.11)
    for at,hz,gain,pan in [(.21,494,.070,-.38),(2.13,370,.058,.21),(6.8,329.6,.082,-.51),
                           (8.41,246.9,.065,.41),(21.8,293.7,.077,.36),(24.6,370,.055,-.40),
                           (35.83,329.6,.075,.49),(41.30,246.9,.057,-.25)]:
        bell(at,hz,gain,pan)
    for i,frame in enumerate(LANDINGS):
        at=frame/FPS
        relay(at,.26,-.29+i*.079)
        bell(at+.009,[246.94,246.94,247.8,246.2][i%4],.052,.18-i*.032)
    for frame in [12,18,24,93,221,241,444,466,578,590,602,612,621,628,635]:
        relay(frame/FPS,.145 if frame>=578 else .089,.12)
    # A dry splice ends the motor. The answering shot retains only wind and a
    # quiet upper harmonic; no ninth relay is sounded over the sheep's gaze.
    t=clock(.53)
    place(635/FPS,band(rng.normal(size=t.size),290,3100)*.098*np.exp(-t*23),-.22)
    for frame in [PORTRAIT+62,REVERSE+42,REVERSE+72]:
        t=clock(.32)
        drop=np.sin(2*np.pi*(780*t+16*(1-np.exp(-t*15))))*np.exp(-t*24)
        place(frame/FPS,drop*.016,rng.uniform(-.62,.62))
    t=clock(end)
    bus*=np.minimum(1.,t/.04)[:,None]*np.minimum(1.,(end-t)/1.68)[:,None]
    bus=np.tanh(bus*1.6)
    bus*=.85/np.max(np.abs(bus))
    with wave.open(str(file),"wb") as w:
        w.setparams((2,2,SR,0,"NONE","not compressed"))
        w.writeframes(np.rint(bus*32767).astype("<i2").tobytes())
