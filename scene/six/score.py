"""Original frame-timed stereo cue. No recordings or sample libraries."""
import math
import numpy as np
from scipy import signal
from scipy.io import wavfile
from motion import CUTS,N,FPS

SR=48000
TAU=math.tau


def clock(duration):
    return np.arange(int(SR*duration))/SR


def freq(key):
    return 440*2**((key-69)/12)


def ramp(x):
    t=x.clip(0,1)
    return t*t*(3-2*t)


def compose(path,cuts=CUTS):
    rng=np.random.default_rng(85)
    frames=SR*N//FPS
    dry=np.zeros((2,frames))
    wet=np.zeros_like(dry)

    def add(at,s,level,pan=0,send=.23):
        start=round(at*SR/FPS)
        n=min(len(s),frames-start)
        if n<=0:return
        a=(pan+1)*math.pi/4
        sound=s[:n]*level*np.array([[math.cos(a)],[math.sin(a)]])
        dry[:,start:start+n]+=sound
        wet[:,start:start+n]+=sound*send

    def noise(t,low,high):
        sos=signal.butter(2,[low,high],fs=SR,btype='bandpass',output='sos')
        a=signal.sosfilt(sos,rng.standard_normal(len(t)))
        return a/a.std()

    def key(at,m,level,decay=.45,glass=False,pan=0,back=False):
        t=clock(decay*5)
        ph=TAU*t*freq(m)
        over=([1,2.011,3.97,5.437,6.812,8.21] if glass else
              [1,2.0009,3.0034,4.0081,5.017,6.032])
        y=0
        for i,r in enumerate(over):
            amp=[1,.43,.29,.097,.06,.037][i]
            y+=amp*np.sin(ph*r)*np.cos(.00134*ph*r)*np.exp(-t*(1+i*.48)/decay)
        y+=.074*noise(t,430,2650)*np.exp(-t*85)
        y*=ramp(t/.005)*ramp((t[-1]-t)/.041)
        if back:
            add(at-len(t)*FPS/SR,y[::-1],level,pan,.52)
        else:add(at,y,level,pan,.53 if glass else .35)

    def hit(at,m,level):
        t=clock(2.8)
        ph=TAU*(freq(m)*t+5*(1-np.exp(-21*t)))
        s=(np.sin(ph)+.34*np.sin(2*ph)+.09*np.sin(3.02*ph))*np.exp(-t*3.1)
        s+=noise(t,84,476)*.4*np.exp(-t*15)
        add(at,ramp(t/.008)*s,level,0,.14)

    def brush(start,end,peak,level,flap=0):
        t=clock((end-start)/FPS)
        x=t/t[-1]
        env=ramp(x/peak)**2*ramp((1-x)/(1-peak))**2
        for pan in [-.78,.78]:
            y=noise(t,270,1750)+.47*noise(t,1760,9400)
            y*=env*(.74+.36*x*pan)
            if flap:y*=.21+.79*np.cos(t*math.pi*flap+pan*.27)**6
            add(start,y,level,pan,.21)

    def strings(start,end,notes,level,attack,release):
        t=clock((end-start)/FPS)
        env=ramp(t/attack)*ramp((t[-1]-t)/release)
        for j,m in enumerate(notes):
            for side in [-1,1]:
                s=0.
                for detune in [-.003,.002]:
                    r=rng.uniform(0,TAU)
                    bend=.00008*np.sin(t*31+r)+.00018*np.sin(t*8+r)
                    phase=TAU*freq(m)*(t*(1+detune*side+rng.uniform(-.001,.001))+bend)
                    for h in range(1,12):
                        s+=np.sin(h*phase+r)*(.45+.4*env)**(h-1)/h**.88
                add(start,env*s,level,side*.76,.32)

    # A six-note figure is first heard out of order, like loose pages.
    brush(0,32,.13,.028,9)
    for i,n in enumerate([57,62,69,76]):
        key(i*.52,n,.086,.39,i==3,(i-1.5)*.31)
    for at,m in [(36,86),(62,81),(84,78)]:
        key(at,m,.088,.23,True,math.cos(at)*.35)
    brush(69,108,.82,.031)
    key(102,69,.108,.37,True,.28,True)
    # Each cut has a short page scrape, creak and plucked attack.
    for i,at in enumerate(cuts[1:]):
        if at>=304:break
        t=clock(.178)
        z=noise(t,1500,10700)*np.exp(-t*62)+.54*noise(t,550,2770)*np.exp(-t*32)
        z+=.72*np.sin(TAU*t*(1220+270*math.sin(i)))*np.exp(-t*98)
        quick=cuts[i+1]-cuts[i]<=3
        volume=(.019 if i%2 else .028) if quick else .047 if i<9 else .031
        add(at,z*ramp(t/.0009),volume,.45*math.sin(i*2.7),.11)
        if at<134:brush(at-2.4,at+6,.25,.019)
    for at,n,vol in [(102,35,.49),(166,31,.36),(214,38,.37),(256,33,.38),
                     (304,35,.56),(384,38,.62),(444,33,.31)]:
        hit(at,n,vol)
    for a,b,ch in [(95,180,[47,54,62,64,69]),(160,229,[43,55,62,66,71]),
                    (206,268,[50,57,62,66,73]),(245,308,[45,57,62,64,69,76])]:
        strings(a,b,ch,.019 if a<200 else .023,.8,.22 if a==245 else .78)
    tune=[59,66,69,74,76,78,83,78, 67,71,74,78,81,78,76,
          74,66,69,73,76,78,81, 76,69,74,76,81,85,88,85,81,88]
    # Retain the melodic rhythm at the faster page rate. The extra cuts
    # get quiet scrapes between notes instead of doubling the melody.
    for i,beat in enumerate(f for f in CUTS if 102<=f<304):
        at=min(cuts,key=lambda f:abs(f-beat))
        note=tune[i%len(tune)]
        key(at,note,.094 if i%3 else .14,.27,i%4==1,.44*math.sin(i*1.2))
        key(at+.48,note-12,.066,.29,False,-.36*math.sin(i*1.2))
    brush(239,307,.927,.034)
    key(304,81,.155,.45,False,-.37,True)
    # Drop the rhythm. Let the sound of the wings approach and pass.
    for j,n in enumerate([47,54,62,66,74,78]):
        key(304+.31*j,n,.097,.59,False,(j-3)*.14)
    key(330,81,.096,.44,True,.38)
    key(351,83,.052,.33,True,-.5)
    brush(345,389,.72,.063,10)
    brush(371,395,.55,.069)
    brush(387,416,.23,.029,8)
    strings(357,421,[57,62,64,69],.009,1.09,.95)
    for j,n in enumerate([50,57,62,66,69,74]):
        key(384+.45*j,n,.12,.62,False,(j-3)*.17)
    for i,n in enumerate([66,69,74,76,81,86]):
        key([431,434,437,439,441,444][i],n,.093,.34,True,(i-2)*.23)
    for n in (50,62,66,74):key(444,n,.072,.49)
    brush(479,492,.79,.027,9)

    # Stereo early reflections followed by two decorrelated diffuse tails.
    t=clock(2.3)
    for i in range(2):
        ir=noise(t,150,5700)*np.exp(-t*3.3)*ramp((t-.035)/.055)
        ir*=.57/np.linalg.norm(ir)
        for j in range(1,7):
            ir[int((j*.032+rng.uniform(.002,.022))*SR)]+=.5/j
        dry[i]+=signal.fftconvolve(wet[i]+.36*wet[1-i],ir)[:frames]
    dry=signal.sosfilt(signal.butter(2,34,fs=SR,btype='highpass',output='sos'),dry)
    dry=np.tanh(1.96*dry)
    dry*=.863/abs(dry).max()
    dry[:,-4800:]*=ramp(np.linspace(1,0,4800))
    wavfile.write(path,SR,(dry.T*32767).astype('int16'))
