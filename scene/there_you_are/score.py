"""A stereo tape-synth score written against the picture edit. No sampled recordings."""
import wave

import numpy as np
from scipy.signal import butter, sosfilt

from edit import FPS, FRAMES, HORIZON, LIGHT, MONTAGE, OPEN, text_cues

SR=48000


def compose(path):
    rng=np.random.default_rng(1973)
    duration=FRAMES/FPS
    bus=np.zeros((round(duration*SR),2),dtype="f")
    def clock(seconds):
        return np.arange(round(seconds*SR),dtype="f")/SR

    def put(at,sound,pan=0):
        start=round(at*SR)
        if start>=len(bus):
            return
        cut=sound[:len(bus)-start]
        gains=np.sqrt(np.array([1-pan,1+pan],dtype="f")*.5)
        bus[start:start+len(cut)]+=cut[:,None]*gains

    def filtered(x,f,kind="low"):
        return sosfilt(butter(2,f,fs=SR,btype=kind,output="sos"),x).astype("f")

    def hz(note):
        return 440*2**((note-69)/12)

    def pad(at,notes,length,amount):
        t=clock(length)
        env=np.minimum(1,t/.94)**1.5*np.minimum(1,(length-t)/1.55)**1.7
        for i,n in enumerate(notes):
            freq=hz(n)
            phase=2*np.pi*freq*t+.10*np.sin(2*np.pi*.77*t+i)
            for side in (-1,1):
                p=phase*(1+side*.0018)+i*.47
                tone=(np.sin(p)+.24*np.sin(p*2+.35)+.15*np.sin(p*3+.3)+.075*np.sin(5*p))
                put(at,tone*env*amount*(.89+.11*np.cos(.8*t+i)),side*(.32+i*.08))

    def key(at,n,amount,pan,decay=1.4):
        t=clock(decay*3.5)
        f=hz(n)
        phase=2*np.pi*f*t+.11*np.sin(t*5.9)
        env=np.exp(-t/decay)*(1-np.exp(-t*72))
        tone=np.sin(phase+.95*np.exp(-t*4)*np.sin(2*phase))+.24*np.exp(-t*2)*np.sin(phase*3.008)
        note=tone*env*amount
        put(at,note,pan)
        put(at+.273,note*.18,-pan*.9)
        put(at+.551,note*.066,pan*.66)

    def contact(at,level):
        t=clock(.074)
        noise=filtered(rng.standard_normal(t.size),2700)
        click=(noise*.64+np.sin(2*np.pi*1100*t)*.25)*np.exp(-t*146)
        click+=.27*np.sin(t*2*np.pi*95)*np.exp(-t*62)
        put(at,click*level,rng.uniform(-.28,.28))

    def thump(at,amount):
        t=clock(.65)
        kick=np.sin(2*np.pi*(43*t+2.6*(1-np.exp(-t*15))))*np.exp(-t*9)
        put(at,kick*amount*(1-np.exp(-t*115)))

    t=clock(duration)
    for side in (-1,1):
        hiss=filtered(filtered(rng.standard_normal(t.size),4900),900,"high")
        put(0,hiss*.006*(.8+.2*np.sin(t*.23)),side*.95)
    hum=np.sin(2*np.pi*49.85*t+.2*np.sin(t*.8))+.17*np.sin(2*np.pi*99.7*t)
    put(0,hum*.011*(.63+.37*np.sin(t*.22)**2))

    for at,chord,length,volume in [
        (0,[38,57,64,65],8.4,.019),(6.8,[34,53,60,65],7.0,.022),
        (12.0,[31,50,57,62],7.2,.025),(17.6,[33,52,59,64],7.0,.022),
        (22.5,[38,53,57,64],7.2,.027),(28.0,[34,53,60,65],7.2,.026),
        (33.1,[33,52,59,64],4.5,.045),(35.25,[38,57,64,65,69],5.0,.048),
        (39.0,[34,53,60,65,69],4.7,.050),(42.5,[31,50,57,62,65],4.4,.051),
        (45.3,[33,52,57,62,64],3.1,.046),(47.25,[38,57,62,66,69],6.6,.029),
        (51.8,[50,57,64],3.52,.013)
    ]:
        pad(at,chord,length,volume)
    for at,n,a,p in [
        (.32,74,.11,-.2),(1.36,69,.083,.24),(2.64,76,.086,.1),(4.64,65,.094,-.2),
        (7.18,62,.082,.1),(9.84,74,.112,.25),(11.13,77,.076,-.29),(13.23,69,.077,.13),
        (15.25,67,.081,-.18),(16.47,74,.10,.23),(18.32,64,.087,-.25),
        (21.08,62,.079,-.19),(24.64,65,.085,.25),(27.55,69,.095,-.23),
        (28.76,72,.091,.13),(31.96,69,.081,-.1),(33.92,76,.102,.2),
        (47.5,78,.156,-.12),(49.16,74,.098,.27),(52.65,69,.097,-.12)
    ]:
        key(at,n,a,p)
    previous=[]
    for f in range(LIGHT):
        cues=text_cues(f)
        if cues and previous!=cues:
            contact(f/FPS,.12 if 506<=f<690 else .062)
        previous=cues
    for f,_ in OPEN:
        if 550<=f<=690:
            contact(f/FPS,.12)
    # The rising arpeggio hands over to an exposed D-major third at sunrise.
    beat=.464
    for i in range(51):
        at=LIGHT/FPS+i*beat/2
        if at>=HORIZON/FPS-.06:
            break
        chord=[50,57,62,65,69,76] if i<15 else [46,53,58,62,65,72] if i<29 else [43,50,55,62,65,69] if i<41 else [45,52,57,62,64,71]
        key(at,chord[(0,2,1,4,2,5,3,4)[i%8]],.10 if i%4==0 else .067,
            .37*np.sin(i*1.7),.25)
        if i%2==0:
            thump(at,.19 if i%8==0 else .125)
        if i%4==2:
            s=clock(.29)
            brush=filtered(filtered(rng.standard_normal(s.size),4300),700,"high")*np.exp(-s*23)
            put(at,brush*.099,.14)
    for f,_ in MONTAGE[::2]:
        contact(f/FPS,.089)
    for at,length,amp in [(26.8,1.88,.052),(33.5,2.29,.11),(45.74,1.76,.14)]:
        s=clock(length)
        wind=filtered(filtered(rng.standard_normal(s.size),3200),750,"high")
        put(at,wind*(s/length)**3*amp,-.20)
    thump(LIGHT/FPS,.30)
    thump(HORIZON/FPS,.19)
    bus*=np.minimum(1.,t/.055)[:,None]*np.minimum(1.,(duration-t)/1.22)[:,None]
    bus=np.tanh(bus*1.5)
    bus*=.87/max(1e-5,np.abs(bus).max())
    with wave.open(str(path),"wb") as w:
        w.setparams((2,2,SR,0,"NONE","not compressed"))
        w.writeframes(np.rint(bus*32767).astype("<i2").tobytes())
