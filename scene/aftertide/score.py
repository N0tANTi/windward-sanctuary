"""An original six-bar cue. All sound sources are synthesized at 48 kHz."""
from pathlib import Path
import wave
import numpy as np

RATE=48000
BEAT=.75
LENGTH=18


def compose(path: Path):
    rng=np.random.default_rng(6094)
    length=LENGTH*RATE
    master=np.zeros((length,2))
    clock=np.arange(length)/RATE

    def frequency(key):
        return 440.*2**((key-69)/12)

    def add(start,tone,pan=0.):
        begin=round(start*RATE)
        count=min(len(tone),length-begin)
        if count>0:
            angle=(pan+1)*np.pi/4
            master[begin:begin+count]+=tone[:count,None]*np.array([np.cos(angle),np.sin(angle)])

    # The two coasts of the stereo field hear the surf a little apart.
    for side,offset in [(0,.4),(1,1.9)]:
        air=rng.normal(0,1,length)
        smooth=np.convolve(air,np.hanning(35)/17,'same')
        swell=(.5+.5*np.sin(.88*clock+offset+.32*np.sin(.43*clock)))**2
        master[:,side]+=.072*smooth*(.25+swell)+.005*air*(.3+swell)

    for i,chord in enumerate([(50,57,64,69),(50,57,65,69),(46,53,60,65),
                              (48,55,62,67),(43,50,57,62),(50,57,64,69)]):
        start=i*4*BEAT
        u=np.arange(round(4.2*RATE))/RATE
        env=(1-np.exp(-2.3*u))*np.exp(-.49*u)*np.minimum(1,(4.2-u)/.9)
        for j,key in enumerate(chord):
            f=frequency(key)
            phase=2*np.pi*f*u
            tone=np.sin(phase+.13*np.sin(2*phase+.32*u))+.22*np.sin(2*phase+.36)
            tone+=.44*np.sin(phase*1.0025+.7)
            add(start,tone*env*.039,(j-1.5)*.36)
    # Bowed bass pulses share the wave, extrusion and rain downbeats.
    for beat,key in [(0,38),(4,38),(8,34),(10.5,41),(12,36),(14.5,43),
                     (16,31),(18,38),(20,38)]:
        u=np.arange(2*RATE)/RATE
        hz=frequency(key)
        envelope=(1-np.exp(-u*37))*np.exp(-u*2.9)
        phase=2*np.pi*hz*u+.92*(1-np.exp(-u*19))
        add(beat*BEAT,.238*envelope*(np.sin(phase)+.28*np.sin(phase*2)),0.)
    # Glass pings ascend as the foam lifts, then an answer descends.
    for beat,key,gain,pan in [(1,69,.65,-.4),(3.5,76,.39,.1),(4,74,.75,-.23),
        (6,69,.51,-.09),(7.5,77,.42,.17),(8,81,.9,.32),(9.5,76,.41,-.2),
        (11,77,.52,.05),(12,79,.97,.34),(13.5,74,.36,.24),(15.5,71,.35,-.15),
        (16,74,.86,-.38),(17.5,69,.38,.25),(20,64,.85,-.1),(22,69,.30,.35)]:
        u=np.arange(round(2.8*RATE))/RATE
        p=2*np.pi*frequency(key)*u
        impact=np.sin(p+.75*np.exp(-u*5.1)*np.sin(p*2.68))
        impact+=.22*np.sin(2.012*p)*np.exp(-u*1.4)
        env=(1-np.exp(-u*127))*np.exp(-u*2.67)
        tone=.128*gain*env*impact
        add(beat*BEAT,tone,pan)
        add((beat+.38)*BEAT,tone*.225,-pan)
        add((beat+.73)*BEAT,tone*.094,pan)
    # Sparse brushed ticks, slightly late on the upbeat.
    for index in range(8,39):
        if index%4==2:continue
        u=np.arange(round(.13*RATE))/RATE
        air=rng.normal(size=len(u))
        brush=air-np.roll(air,1)
        add(index*BEAT/2+.009*(index%2),.013*brush*np.exp(-u*61),.44*np.sin(index*.84))
    master*=np.minimum(1,clock/.12)[:,None]*np.minimum(1,(LENGTH-clock)/1.3)[:,None]
    master=.86*master/max(.01,np.max(np.abs(master)))
    with wave.open(str(path),'wb') as out:
        out.setparams((2,2,RATE,length,'NONE','not compressed'))
        out.writeframes((master*32767).astype('<i2').tobytes())
