"""WILDTYPE. Tines, bowed harmonics, sub, ink-press percussion and a broken beat."""
import wave
import numpy as np

N, FPS, SR = 1440, 48, 48000
SPF, STEP = 1000, 5
TAU = 2*np.pi
def time(d):
    return np.arange(round(SR*d))/SR

def hz(m):
    return 440*2**((m-69)/12)

def env(t,a=.002,r=.022):
    return np.minimum(t/a,1)*np.minimum((t[-1]-t)/r,1)

def compose(wav):
    rng=np.random.default_rng(42)
    L=N*SPF
    drum,song,room=[np.zeros((L,2)) for _ in range(3)]
    duck=np.ones(L)
    cues=np.zeros((N,4))

    def add(dst,f,x,g,pan=0,wet=0):
        a=round(f*SPF)
        y=x[:L-a,None]*g*np.sqrt([1-pan,1+pan])
        dst[a:a+len(y)] += y
        room[a:a+len(y)] += y*wet

    def noise(t,lo,hi):
        freq=np.fft.rfftfreq(len(t),1/SR)
        flt=(1-np.exp(-(freq/lo)**2))*np.exp(-(freq/hi)**2)
        s=np.fft.irfft(np.fft.rfft(rng.normal(size=len(t)))*flt,len(t))
        return s/(s.std()+1e-5)

    def kick(f,g):
        t=time(.42)
        phase=TAU*(51*t+2.1*(1-np.exp(-46*t))+.87*(1-np.exp(-240*t)))
        v=np.tanh(1.86*np.sin(phase))*np.exp(-10.3*t)
        v+=.21*noise(t,720,3500)*np.exp(-t*190)
        add(drum,f,v*env(t,.0007),g*.60,wet=.015)
        duck[SPF*f:SPF*f+len(t)]*=1-.88*g*np.exp(-16*t)
        cues[f,0]=g

    def snare(f,g):
        t=time(.35)
        a=TAU*(183*t+1.86*(1-np.exp(-64*t)))
        v=(np.sin(a)+.36*np.sin(1.76*a))*np.exp(-23*t)
        v+=.48*noise(t,560,7800)*np.exp(-21*t)
        add(drum,f,v*env(t,.001),.26*g,wet=.37)
        for p in [-1,1]:
            x=noise(t,1220,4300)*np.exp(-np.where(t<.03,(t%.01)*161,(t-.03)*17))
            add(drum,f+.38+p*.14,x*env(t),.071*g,p*.83,.29)
        cues[f,1]=g

    def typebar(f,g):
        t=time(.125)
        p=TAU*t*rng.uniform(834,1272)
        y=(np.sin(p)+.5*np.sin(2.32*p)+noise(t,1106,6600)*.7)*env(t,.001)
        y*=np.exp(-t*113)+.54*np.exp(-abs(t-.032)*260)
        add(drum,f,y,.095*g,rng.uniform(-.7,.7),.14)
        cues[f,3]=g

    def lead(f,m,g,d=.79):
        t=time(d)
        p=TAU*(hz(m)*(t+.000092*np.sin(37*t))+.059*(1-np.exp(-49*t)))
        x=np.sin(p+.84*np.exp(-14*t)*np.sin(3.003*p))+.19*np.sin(2.006*p)+.04*np.sin(5*p)
        x*=env(t,.0024,.16)*np.exp(-4.05*t)
        add(song,f,x,g*.165,(m-70)*.031,.76)
        cues[f,2]=max(cues[f,2],g)

    def bass(f,m,d):
        t=time(d/FPS+.012)
        a=TAU*hz(m)*t
        v=np.sin(a)+.43*np.tanh(1.7*np.sin(2*a+.37*np.sin(3*a)*np.exp(-t*11)))
        add(song,f,v*env(t,.008,.05),.214)

    # D minor, B flat major 7, G minor 9, A suspended / dominant.
    chords=[(38,57,62,64,65),(34,57,60,62,65),(31,53,57,58,62),(33,55,61,64,69)]
    grid=[0,0,0,1,2,3,1,3,0,1,2,3,1,2,0,3,0,0]
    hook=[[74,69,77,76,74,69],[72,69,77,74,69,65],[67,74,77,81,79,74],[73,69,76,79,76,73]]
    for bar,ch in enumerate(grid[:-1]):
        start=bar*80
        root,*notes=chords[ch]
        active=bar in [2,3,4,5,8,9,10,11,12,13,14,15]
        # Detuned bowed layer with slow pressure and vibrato variations.
        t=time(2.19 if bar!=16 else 3.22)
        for j,m in enumerate(notes):
            a=TAU*hz(m)*(t+.00013*np.sin(33*t+j)+.00042*np.sin(t*3.3+bar))
            for side in [-1,1]:
                v=a*(1+side*.003)
                tone=sum(np.sin(h*v+.16*h*j)/h**1.64 for h in range(1,9))
                add(song,start,tone*env(t,.19,.57),.019 if active else .027,side*.76,.35)
        if active:
            pat=[[0,6,10],[0,7,10,14],[0,3,9,10],[0,6,11]][bar%4]
            if bar==15:pat=[0,4,8]
            for j in pat:
                kick(start+j*5,.55 if j in [3,9,14] else .98)
            for j in ([4,12] if bar<15 else [4,10,12,13,14]):
                snare(start+j*5,1 if j%8==4 else .46)
            if bar in (3,8,11,13):
                snare(start+35,.22)
            line=[0,3,6,10,13,16] if bar<15 else [0,4,8,12]
            for i,k in enumerate(line[:-1]):
                bass(start+k*5,root+[0,12,0,7,0][i],5*(line[i+1]-k)-1)
        elif bar in [0,6,16]:
            kick(start,.82)
            bass(start,root,54)
        if active:
            for j in range(2,16):
                if j%4==0 or (j%2 and rng.random()<.38):continue
                t=time(.23)
                x=noise(t,5700,12100)*np.exp(-t*(16 if j%4==2 else 53))*env(t,.0013)
                add(drum,start+j*5+j%2,x,.029 if j%2==0 else .013,(-1)**(j//2)*.47,.11)
        positions=[0,3,6,8,11,14] if bar%2==0 else [0,2,5,9,12,13]
        if not active:positions=[0,6,8] if bar!=16 else [0]
        for j,k in enumerate(positions):
            m=hook[ch][j]
            v=[1,.54,.84,.68,.71,.48][j]
            lead(start+k*5,m,v)
            if bar>=8 and j%2==0:lead(start+k*5,m+12,.33)
        if bar==16:
            for j,m in enumerate([62,65,69,76,81]):
                lead(start+j*2,m,.48,1.43)
        taps=[3,7,11,15] if active else [2,3,5,9,10,11,14]
        if bar in [1,7,15]:taps=[2,5,7,8,9,10,11,12,13]
        for j in ([] if bar==16 else taps):
            typebar(start+j*5,(.42 if active else .85)*rng.uniform(.52,1))
    for f in [160,480,640,960,1280]:
        t=time(.625)
        add(song,f-30,noise(t,440,6237)*(t/.625)**2*env(t,.02,.009),.054,.23,.36)
        t=time(1.4)
        add(drum,f,noise(t,2900,9712)*np.exp(-t*3)*env(t),.051,-.14,.38)
    # Asymmetric early reflections and alternating dotted echoes.
    for lag,g in [(1653,.18),(2641,.14),(3819,.1),(6943,.11),(15000,.36),(30000,.18),(45000,.102),(60000,.06)]:
        song[lag:]+=room[:-lag,::-1]*g
    for i in range(2):
        t=time(1.28)
        ir=noise(t,200,4300)*np.exp(-t*4.3)*env(t,.049)
        ir*=.21/np.linalg.norm(ir)
        song[:,i]+=np.fft.irfft(np.fft.rfft(room[:,i],2**21)*np.fft.rfft(ir,2**21))[:L]
    y=drum+song*duck[:,None]
    # Two brief breaks before the main hits.
    for f in (160,640):
        y[(f-9)*SPF:f*SPF]*=np.clip(np.linspace(1,-4,9*SPF),0,1)[:,None]
    y*=env(time(N/FPS),.001,.89)[:,None]
    y=np.tanh(y*1.49)
    y*=.855/abs(y).max()
    with wave.open(str(wav),'wb') as w:
        w.setparams((2,2,SR,L,'NONE',''))
        w.writeframes(np.round(y*32767).astype('<i2').tobytes())
    for i in range(1,N):
        cues[i]=np.maximum(cues[i],cues[i-1]*[.81,.73,.87,.69])
    return cues.round(4).tolist()
