"""Elsewhere. Sixteen bars of electric piano, strings, brushes and passing wheels."""
import wave
import numpy as np
from scene.wildtype.score import time, env, hz, TAU, SR

N, FPS, SPB = 960, 24, 30000


def compose(wav):
    rng=np.random.default_rng(190)
    L=64*SPB
    dry,wet=np.zeros((2,L,2))
    cue=np.zeros((N,4))

    def play(beat, signal, gain, pan=0, send=.18, lane=None, mark=1):
        i=round(beat*SPB)
        audio=signal[:L-i,None]*gain*np.sqrt([1-pan,1+pan])
        dry[i:i+len(audio)]+=audio
        wet[i:i+len(audio)]+=audio*send
        if lane is not None:
            f=round(beat*15)
            cue[f,lane]=max(cue[f,lane],mark)

    def noise(t,lo,hi):
        f=np.fft.rfftfreq(len(t),1/SR)
        w=(1.-np.exp(-(f/lo)**2))*np.exp(-(f/hi)**2)
        x=np.fft.irfft(np.fft.rfft(rng.normal(size=len(t)))*w,len(t))
        return x/(x.std()+1e-8)

    def key(b,m,vol,top=False):
        t=time(2.7)
        p=hz(m)*TAU*(t+.00021*np.sin(9*t+2*b))
        note=np.sin(p+.57*np.exp(-5*t)*np.sin(3.015*p))
        note+=.39*np.sin(2.0056*p)*np.exp(-2.2*t)+.19*np.sin(p*1.0017)
        note+=.073*np.sin(p*7.028)*np.exp(-9*t)
        note+=.11*np.sin(370*t)*np.exp(-40*t)
        x=note*np.exp(-(1.45 if top else 1.94)*t)*env(t,.005,.2)
        play(b,x,vol,(m-63)*.018,.83 if top else .48,2 if top else None,min(1,vol/.108))

    def bow(b,m,pan,vol,d):
        t=time(d)
        phase=TAU*hz(m)*(t*(1+pan*.0033)+.00032*np.sin(t*9.7+pan)
                         +.00012*np.sin(t*31+pan*4)-.0022*(1-np.exp(-t*4)))
        x=sum(np.sin(k*phase+.18*k)*k**-1.56 for k in range(1,11))
        play(b,x*env(t,.48,1.0),vol,pan,.64)

    chords=[(32,48,55,58,63),(36,51,55,58,62),(31,50,55,58,65),
            (34,50,53,60,63),(39,50,55,58,65),(29,48,56,63,67)]
    sequence=[0,1,2,0,1,3,0,4,5,1,0,3,1,0,4,4]
    tune=[
        [72,67,70],[74,70,67,63],[65,67,74,70],[72,67,63],
        [79,77,74,70],[75,74,70,65],[72,67,70,75],[77,75,70],
        [68,67,63],[67,70],[72,67,70],[74,77,74],
        [79,77,74,70],[72,67,70,75],[75,70,67],[65,63]]
    for j,k in enumerate(sequence):
        b=4*j
        root,*h=chords[k]
        live=j in (2,3,4,5,6,7,10,11,12,13)
        for i,m in enumerate(h):
            key(b+i*.054,m,.046-.002*i)
            if live and i in (0,2):
                key(b+1.56+i*.5,m+12,.035)
        t=time(2.56)
        a=TAU*hz(root)*t
        play(b,(np.sin(a)+.3*np.sin(2.*a)+.147*np.sin(3*a))*env(t,.055,.35),
             .132 if live else .087,send=.013)
        for i in (0,1,3):
            for side in (-.74,.72):
                bow(b,h[i]+(12 if i==1 else 0),side,.012 if live else .017,3.5)
        if 6<=j<=10:
            for pan in (-.24,.26):
                bow(b,[58,62,60,55,58][j-6],pan,.032,3.2)
        when=([0,1.53,2.27,3.57] if j%2==0 else [0,1,2.54,3.28])
        for i,m in enumerate(tune[j]):
            key(b+when[i],m,[.11,.071,.085,.059][i],True)
        if live:
            for i,z in enumerate([0.,1.58 if j%2 else 2.47]):
                t=time(.46)
                a=TAU*(53*t+2.24*(1-np.exp(-37*t)))
                x=np.tanh(np.sin(a)*1.6)*np.exp(-t*10)*env(t,.002)
                play(b+z,x,.295-i*.112,send=.02,lane=0,mark=1-i*.38)
            for z in [1,3]:
                t=time(.42)
                x=(np.sin(t*1214)*.52*np.exp(-t*19)+.56*noise(t,600,4300)*np.exp(-t*17))
                play(b+z,x*env(t,.002),.116,pan=-.14,send=.68,lane=1)
            for z in np.arange(.55,4,1):
                t=time(.26)
                x=noise(t,4600,8830)*np.exp(-28*t)*env(t)
                play(b+z,x,.013,pan=.34,lane=3,mark=.55)

    # Pairs of clacks pan past, thinning out into surf.
    for k in range(43):
        b=14+k*.44
        level=max(0,1-abs(23-b)/10)**.63
        for d in (0,.134):
            t=time(.185)
            p=TAU*(413-4*k)*t
            hit=(.64*np.sin(p)+.32*np.sin(3.38*p)+.33*noise(t,270,2800))*np.exp(-t*49)
            play(b+d,hit*env(t),.058*level,(23-b)*.081,.49,3,level)
    for pan in [-.78,.78]:
        t=time(12.5)
        play(14,noise(t,85,645)*np.sin(np.pi*t/12.5)**2,.016,pan,.08)
        t=time(13)
        waves=(.63+.36*np.sin(1.77*t+.3*pan))*env(t,2,2.2)
        play(30,noise(t,363,4430)*waves,.016,pan,.34)
    for b in (7.26,8.16,9.19,11.32,32.3,36.2,54.25,55.37):
        t=time(.23)
        call=np.sin(TAU*(1895*t+27*np.sin(25*t)+.73*np.sin(t*142)))
        play(b,call*env(t,.056,.108),.016,rng.uniform(-.78,.78),1.1)

    for d,g in [(1537,.18),(4171,.103),(11250,.225),(22500,.195),(45000,.109)]:
        dry[d:]+=wet[:-d,::-1]*g
    for j in range(2):
        t=time(2.31)
        ir=noise(t,155,4420)*np.exp(-2.86*t)*env(t,.034)
        ir*=.193/np.linalg.norm(ir)
        dry[:,j]+=np.fft.irfft(np.fft.rfft(wet[:,j],2**21)*np.fft.rfft(ir,2**21))[:L]
    mix=np.tanh(1.38*dry)*env(time(40),.018,1.72)[:,None]
    mix*=.82/abs(mix).max()
    with wave.open(str(wav),'wb') as out:
        out.setparams((2,2,SR,L,'NONE',''))
        out.writeframes(np.round(mix*32767).astype('<i2').tobytes())
    for i in range(1,N):
        cue[i]=np.maximum(cue[i],cue[i-1]*[.85,.78,.9,.73])
    return cue.round(4).tolist()
