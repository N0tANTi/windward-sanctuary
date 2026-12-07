"""Original 120 BPM score, including the gate pass-bys and four water contacts."""
import wave
import numpy as np

SR=48000
BEAT=.5
SECONDS=20


def compose(path):
    rng=np.random.default_rng(19821)
    mix=np.zeros((SR*SECONDS,2),dtype='f8')
    tones=np.zeros_like(mix)
    time=np.arange(len(mix))/SR
    tau=2*np.pi
    def clock(seconds):
        return np.arange(round(seconds*SR))/SR
    def hz(note):
        return 440*2**((note-69)/12)
    def add(beat,signal,pan=0.,bus=None):
        start=round(beat*BEAT*SR)
        i=max(0,start);j=min(len(mix),start+len(signal))
        if j<=i:return
        dest=mix if bus is None else bus
        p=(pan+1)*np.pi/4
        dest[i:j]+=signal[i-start:j-start,None]*np.array([np.cos(p),np.sin(p)])
    # Short break patterns with isolated syncopated kicks and a side-chained bass.
    kicks=[0,1.5,2.75,4,5.75,7.25,8,9.5,10.75,12,13.5,15,16,17.75,18.5,20,
           22,24,26,28,29.5,30.75,32,33.5,34.75,36,37.75,39]
    duck=np.ones(len(mix))
    for b in kicks:
        u=clock(.41)
        phase=tau*(46*u+3.9*(1-np.exp(-u*36))+.69*(1-np.exp(-u*156)))
        tone=np.sin(phase)*np.exp(-u*11.8)*(1-np.exp(-u*430))
        add(b,.84*tone,0.)
        i=round(b*BEAT*SR);j=min(len(mix),i+len(u))
        duck[i:j]*=1-.63*np.exp(-u[:j-i]*17)
    for b in [1,3,5,7,9,11,13,15,17,19,21,25,27,29,31,33,35,37]:
        u=clock(.21);air=rng.normal(size=len(u))
        filtered=np.convolve(air,[.2,.33,.08,-.21,-.29,-.11],'same')
        env=sum(np.where(u>v,np.exp(-np.maximum(0,u-v)*r),0) for v,r in [(0,95),(.011,97),(.022,26)])
        body=np.sin(tau*(188*u+.71*(1-np.exp(-u*75))))*np.exp(-u*28)
        add(b,.27*filtered*env+.19*body,-.12)
    for k in range(152):
        b=k*.25
        if 20<=b<27.9 or k%4==0 or (k%2 and (k//4)%4 not in (2,3)):continue
        u=clock(.12 if k%8==6 else .062)
        ring=sum(np.sin(tau*f*u+.48*np.sin(tau*f*1.69*u)) for f in [3211,4417,5873])/3
        hiss=rng.normal(size=len(u))
        hat=(.54*ring+.25*(hiss-np.roll(hiss,1)))*np.exp(-u*(37 if k%8==6 else 79))
        add(b+(.035 if k%2 else 0),.096*hat,.47*np.sin(k*2.1))
    roots=[38,38,34,36,36,38,41,34,36,38]
    for bar,root in enumerate(roots):
        for offset,length,interval in [(0,.77,0),(.93,.32,12),(1.48,.47,7),(2.28,.65,0),(3.43,.42,10)]:
            b=bar*4+offset
            if 20<b<26 and offset>0:continue
            u=clock(length*BEAT)
            f=hz(root+interval)
            phase=tau*f*u+.37*(1-np.exp(-u*35))
            env=(1-np.exp(-u*140))*np.minimum(1,(len(u)/SR-u)/.032)*np.exp(-u*3.1)
            filtered=sum(np.sin(phase*j)*np.exp(-u*(j-1)*7.4)/j for j in range(1,8))
            add(b,.32*env*filtered,.04,tones)
        for j,key in enumerate([root+24,root+31,root+34,root+38]):
            u=clock(2.25)
            p=tau*hz(key)*u
            sound=(np.sin(p+.21*np.sin(2*p))+.47*np.sin(p*1.0026+.4))
            env=(1-np.exp(-u*2.9))*np.exp(-u*.95)*np.minimum(1,(2.25-u)/.24)
            add(bar*4,sound*env*.052,(j-1.5)*.44,tones)
    def ping(b,note,pan,strength):
        u=clock(.71);phase=tau*hz(note)*u
        tone=np.sin(phase+1.55*np.exp(-u*17)*np.sin(phase*2.37))
        tone+=.21*np.sin(phase*3.01)*np.exp(-u*10)
        tone*=.235*strength*(1-np.exp(-u*260))*np.exp(-u*8.5)
        add(b,tone,pan);add(b+.375,tone*.20,-pan)
    for b,key in [(0,74),(1.75,69),(3.5,76),(4,77),(4.75,81),(5.5,72),(6.25,77),
                  (7,81),(8.5,74),(10,79),(11.5,81),(20,74),(22,77),(24,72),(26,69),
                  (28,65),(29.5,70),(30.25,74),(31,77),(32,72),(33,79),(34.5,83),
                  (36,81),(37,74),(38,69),(39,62)]:
        ping(b,key,.53*np.sin(b*.63),.9 if b%1==0 else .58)
    for i in range(8):
        b=12.16+i*.89
        u=clock(.47)
        f=hz(74+(0,3,7,10)[i%4])
        p=tau*(f*.66*u+f*.45*(1-np.exp(-6*u))/6)
        doppler=np.sin(p+.34*np.sin(p*2.003))*np.exp(-u*7.8)
        brush=np.convolve(rng.normal(size=len(u)),np.ones(9)/9,'same')*np.exp(-u*18)
        add(b,.24*doppler+.17*brush,.70*np.cos(i*1.91))
    for i,b in enumerate([22,24,26,28]):
        u=clock(.62)
        white=rng.normal(size=len(u))
        wash=np.convolve(white,np.ones(6)/6,'same')*(1-np.exp(-u*79))*np.exp(-u*7.2)
        drop=np.sin(tau*(85*u+6.5*(1-np.exp(-u*15))))*np.exp(-u*10.3)
        add(b,(wash*.48+drop*.41)*(1-i*.08),-.55+i*.34)
    # Rising, filtered spray connects the drop to the rebounding wheel.
    for b in [3.45,11.25,19.1,35.3]:
        u=clock((np.ceil(b)-b)*BEAT)
        phase=u/(len(u)/SR)
        sweep=np.sin(tau*(90*u+440*u*phase**2))*.19
        sweep+=np.convolve(rng.normal(size=len(u)),np.ones(8)/8,'same')*.25
        add(b,sweep*phase**3*np.minimum(1,(1-phase)*50),.22)
    mix+=tones*duck[:,None]
    mix*=np.minimum(1,time/.009)[:,None]*np.minimum(1,(SECONDS-time)/.40)[:,None]
    master=np.tanh(mix*1.24)
    master*=.91/max(.01,np.max(np.abs(master)))
    with wave.open(str(path),'wb') as out:
        out.setparams((2,2,SR,len(master),'NONE','PCM'))
        out.writeframes((master*32767).astype('<i2').tobytes())
