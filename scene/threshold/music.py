"""THRESHOLD. 150 BPM, sixteen 4/4 bars. All onsets are in video frames."""
import wave
import numpy as np

SR, FPS, N = 48000, 30, 768
SPF = SR//FPS
TAU = 2*np.pi
KICKS = [0,18,36,48,66,84,96,114,126,144,162,174,186,
         192,210,225,240,258,273,282,288,300,312,324,336,348,
         390,402,426,432,450,462,474,480,498,516,528,540,546,561,
         576,594,606,621,624,642,654,666,672,690,708,720]
SNARES = [78,120,168,216,264,312,408,456,504,552,600,648]
ROLL = [330,336,342,345,348,351,354,356,358,360,361.5,363,364.5]


def sec(s):
    return np.arange(round(s*SR))/SR


def note(m):
    return 440*2**((m-69)/12)


def fade(t,a=.004,r=.07):
    return np.minimum(1,t/a)*np.minimum(1,(t[-1]-t)/r)


def compose(dest):
    rng = np.random.default_rng(623)
    L = N*SPF
    music = np.zeros((L,2))
    drums,send = np.zeros_like(music),np.zeros_like(music)
    duck = np.ones(L)
    trigger = np.zeros((N,4))  # kick, snare, metallic lead, ticks
    def cue(frame,ch,amount=1):
        trigger[round(frame),ch]=max(trigger[round(frame),ch],amount)

    def put(buf,f,x,v,pan=0,wet=.1):
        start = round(f*SPF)
        count = min(len(x), L-start)
        sl = slice(start,start+count)
        y = x[:count,None]*np.sqrt([1-pan,1+pan])*v
        buf[sl] += y
        send[sl] += y*wet

    def hiss(t,lo,hi):
        spec=np.fft.rfft(rng.normal(size=len(t)))
        freq=np.fft.rfftfreq(len(t),1/SR)
        band=np.exp(-(freq/hi)**2)*(1.-np.exp(-(freq/lo)**2))
        x=np.fft.irfft(spec*band,len(t))
        return x/(1e-8+x.std())

    for f in KICKS:
        t=sec(.39)
        phi=TAU*(46.25*t+2.9*(1-np.exp(-61*t))+.46*(1-np.exp(-470*t)))
        body=np.tanh(1.7*np.sin(phi))*np.exp(-12.1*t)
        attack=hiss(t,1200,4800)*np.exp(-280*t)
        weight=.69 if f in (126,174,225,273,402,474,540,621,666) else 1
        put(drums,f,(body+.11*attack)*fade(t,.001),.59*weight,wet=.025)
        duck[f*SPF:f*SPF+len(t)] *= 1-.86*weight*np.exp(-t*17)
        cue(f,0,weight)

    for f in SNARES+ROLL:
        roll=f in ROLL
        t=sec(.49)
        tone=TAU*((182+max(f-330,0)*3*roll)*t+1.8*(1-np.exp(-49*t)))
        body=np.sin(tone)+.36*np.sin(1.74*tone)
        weight=.44 if roll else 1
        hit=body*np.exp(-t*21)+.53*hiss(t,500,8300)*np.exp(-t*20)
        put(drums,f,hit*fade(t,.0008),.26*weight,wet=.31)
        if not roll:
            for s in [-1,1]:
                # Doubled handclap with a small flam.
                packet=np.exp(-np.where(t<.028,np.mod(t,.014)*111,(t-.028)*14))
                put(drums,f+.28+s*.08,hiss(t,940,4400)*packet*fade(t),.083,s*.7,.23)
        cue(f,1,weight)

    for i,f in enumerate(range(0,713,3)):
        if 351<f<390 or (f<96 and f%6) or f%48 in (0,24):
            continue
        t=sec(.25)
        open_hat = f%24==6 and f>=96
        hat = hiss(t,5700,11900)+.28*np.sin(48320*t)*np.sin(8300*t)
        decay=13 if open_hat else 45+22*(i%2)
        volume=.033 if open_hat else .024 if i%2==0 else rng.uniform(.008,.019)
        put(drums,f+(i%2)*.24,hat*np.exp(-t*decay)*fade(t,.0014,.03),
            volume,(-1)**i*.44,.11)
        cue(f,3,volume/.035)

    def bass(f,d,m,grit):
        t=sec(d/FPS+.024)
        phi=TAU*(note(m)*t+.119*(1-np.exp(-61*t)))
        env=fade(t,.007,.048)
        put(music,f,np.sin(phi)*env,.222,wet=0)
        mod=.36+1.65*np.exp(-t*12)+.22*np.cos(t*TAU*5)
        for side in [-1,1]:
            p=2*phi+side*.43*t
            sig=np.sin(p+grit*mod*np.sin(2.5*p+.29))
            sig=.65*np.tanh(sig*2.1)+.36*np.sin(p*.5*3)
            put(music,f,sig*env,.089,side*.55,.085)

    sections=[
        (0,30,[0,18,36]),(48,30,[0,18,36]),(96,30,[0,18,30,39]),
        (144,33,[0,18,30,42]),(192,26,[0,18,33]),(240,28,[0,18,33,42]),
        (288,30,[0,12,24,36]),(336,37,[0,12]),
        (384,30,[6,18,27,42]),(432,30,[0,18,30,42]),
        (480,26,[0,18,36]),(528,26,[0,12,18,33,42]),
        (576,33,[0,18,30,39]),(624,28,[0,18,30,42]),(672,30,[0,18,36])]
    for start,m,offsets in sections:
        for j,(a,b) in enumerate(zip(offsets,offsets[1:]+[48])):
            pitch=m+(12 if a in (39,42) else 0)
            bass(start+a,min(b-a,10) if start<96 else b-a,pitch,
                 .35 if start<96 else 1.28 if start>=384 else .88)
    bass(720,28,30,.32)

    def glass(f,m,v,pan):
        t=sec(1.33)
        p=TAU*note(m)*t
        x=np.sin(p+3.7*np.exp(-t*18)*np.sin(2.004*p))
        x+=.23*np.sin(p*4.011)+.25*np.sin(p*7.133)*np.exp(-12*t)
        x*=np.exp(-4.3*t)*fade(t,.0017)
        put(drums,f,x,v,pan,.51)
        if f+9<N:
            put(music,f+9,x,v*.23,-pan,.53)
        cue(f,2,min(1,v/.123))

    # Three attacks in groups of 3+3+2 eighth notes. Rising minor-second
    # tension in the last two notes widens by an octave after the break.
    phrase=[(0,66),(18,73),(36,74),(48,66),(66,73),(84,74),
            (96,78),(114,73),(132,74),(141,69),(144,76),(162,73),(180,69),
            (192,66),(210,73),(228,74),(240,68),(258,71),(276,76),
            (288,78),(306,73),(324,74),(336,85),
            (390,78),(402,85),(420,86),(426,85),(432,78),(450,73),(468,76),
            (480,78),(498,85),(516,86),(528,81),(546,85),(564,81),(570,78),
            (576,76),(594,73),(612,69),(624,71),(642,76),(660,80),
            (672,78),(690,73),(708,74),(720,66)]
    for j,(f,m) in enumerate(phrase):
        glass(f,m,.114 if f%48<7 else .08,[-.42,.43,0][j%3])

    def chord(f,d,notes,v,gated=False):
        t=sec(d/FPS)
        amp=fade(t,.017 if gated else .22,.17)
        if gated:
            amp*=.59+.41*np.cos(TAU*5*t+.68)
        for j,m in enumerate(notes):
            freq=note(m)
            # Band-limited detuned unison plus a singing fifth harmonic.
            for side in (-1,1):
                p=TAU*freq*t*(1+side*(.0043+j*.0003))+.16*np.sin(22*t)+j
                sig=sum(np.sin(n*p)/n**1.21 for n in range(1,13 if gated else 6))
                put(music,f,sig*amp,v,side*.84,.48)
    chord(36,77,[54,61,68],.019)
    chord(96,89,[54,57,61,66],.021,True)
    chord(192,49,[50,57,61,66],.026,True)
    chord(240,50,[52,59,62,68],.026,True)
    chord(288,78,[49,56,62,66,73],.023)
    for f,d,notes in [(390,90,[54,57,61,68]),(480,96,[50,57,61,66]),
                      (576,48,[52,57,61,68]),(624,48,[52,56,59,64]),
                      (672,75,[49,54,57,61,68])]:
        chord(f,d,notes,.042,f<672)
    for f in (96,192,288,390,480,576,672):
        t=sec(1.48)
        for s in [-1,1]:
            x=hiss(t,2320,10800)*fade(t)*np.exp(-3.3*t)
            put(drums,f,x,.053 if f in (390,672) else .029,s*.71,.39)
    for f,d in [(48,6),(96,10),(144,5),(192,11),(216,4),(240,6),(288,12),
                (366,55),(390,5),(432,6),(480,14),(528,5),(576,12),(624,9),(672,19)]:
        t=sec(d/FPS)
        bend=(t/t[-1])**2.5
        sweep=np.sin(TAU*np.cumsum(181+563*bend)/SR)
        air=hiss(t,480,5300)
        put(drums,f-d,(sweep+.9*air)*bend*fade(t,.009,.025),
            .084 if f==366 else .057,0,.28)

    # Band-limited stereo reverb, including asymmetric early reflections.
    dry = drums + music*duck[:,None]
    for j in range(2):
        t=sec(1.6)
        ir=hiss(t,185,4660)*np.exp(-3.9*t)*.0053
        ir[:680]=0
        for delta,v in [(.033,.27),(.077,.21),(.147,.16),(.201,.125)]:
            ir[round((delta+j*.008)*SR)] += v
        n=1 << int(np.ceil(np.log2(L+len(ir))))
        x=send[:,j]*.78+send[:,1-j]*.22
        dry[:,j]+=np.fft.irfft(np.fft.rfft(x,n)*np.fft.rfft(ir,n),n)[:L]
    # Pull the entire room out for the suspended beat. Keep a very short
    # wire snap, then silence until the reverse pickup on frame 385.
    clock=np.arange(L)/SPF
    dry*=np.interp(clock,[0,365.8,366.4,385,389,390,747,N],[1,1,0,0,.57,1,.8,0])[:,None]
    t=sec(.24)
    tick=(np.sin(17760*t)*.09+.04*hiss(t,3300,9800))*fade(t,.0006)*np.exp(-26*t)
    dry[366*SPF:366*SPF+len(t)] += tick[:,None]*[1,.78]
    dry=.875*np.tanh(dry*1.68)
    with wave.open(str(dest),'wb') as out:
        out.setparams((2,2,SR,L,'NONE','not compressed'))
        out.writeframes((dry*32767).astype('<i2').tobytes())
    for i in range(1,N):
        trigger[i]=np.maximum(trigger[i],trigger[i-1]*[.75,.64,.81,.5])
    trigger[366:390]=0
    return trigger.round(4).tolist()
