"""Original stereo score and Foley. Event times are frame numbers."""
import wave
import numpy as np

SR = 48000
SPF = 2002  # 48000 Hz at 24000/1001 fps
TAU = 2*np.pi


def hz(midi):
    return 440 * 2**((midi-69)/12)


def time(seconds):
    return np.arange(round(seconds*SR))/SR


def envelope(t, attack=.01, release=.16):
    return np.minimum(1,t/attack) * np.minimum(1,(t[-1]-t)/release)


def compose(path, frames):
    rng = np.random.default_rng(107)
    dry = np.zeros((frames*SPF,2))
    send = np.zeros_like(dry)

    def play(f,sig,gain,pan=0,wet=.22):
        start = round(f*SPF)
        size = min(len(sig),len(dry)-start)
        seg = slice(start,start+size)
        gains = gain*np.sqrt([(1-pan)/2,(1+pan)/2])
        block = sig[:size,None]*gains
        dry[seg] += block
        send[seg] += block*wet

    def noise(t,lo,hi):
        freq=np.fft.rfftfreq(len(t),1/SR)
        band=np.exp(-(freq/hi)**2)*(1-np.exp(-(freq/lo)**2))
        signal=np.fft.irfft(np.fft.rfft(rng.normal(size=len(t)))*band,n=len(t))
        return signal/(signal.std()+1e-8)

    def key(f,m,gain,pan=0,kind='felt',decay=1.3):
        t=time(min(3.4,decay*4))
        ang=TAU*hz(m)*t
        if kind=='bell':
            sig=np.sin(ang+1.15*np.exp(-7*t)*np.sin(ang*2.01))
            sig+=.32*np.sin(ang*3.998)*np.exp(-3*t)+.13*np.sin(ang*6.82)*np.exp(-7*t)
        else:
            sig=np.sin(ang+.72*np.exp(-6*t)*np.sin(2.001*ang))
            for n,vol in enumerate([.37,.26,.115,.077,.04],2):
                sig+=vol*np.sin(ang*(n+.00065*n*n))*np.exp(-.43*n*t)
            sig+=.19*np.sin(ang*1.0057)*np.exp(-1.6*t)
        sig*=np.exp(-t/decay)*envelope(t,.005,.21)
        play(f,sig,gain,pan,.78 if kind=='bell' else .53)

    def chord(f,end,notes,gain):
        t=time((end-f)*SPF/SR)
        env=envelope(t,.51,.66)**.83
        for i,m in enumerate(notes):
            a=TAU*hz(m)*t+.23*np.sin(TAU*(2.91+i*.28)*t)
            for sign in [-1,1]:
                ph=a*(1+sign*.0022)+rng.random()*TAU
                strings=np.sin(ph)+.3*np.sin(ph*2)+.16*np.sin(ph*3)+.1*np.sin(ph*4)
                play(f,strings*env,gain,sign*.74,.38)

    def tick(f,freq,gain,pan,tail=.045):
        t=time(.3)
        s=np.sin(TAU*freq*t)*np.exp(-t/tail)+.53*noise(t,1060,7200)*np.exp(-t/.01)
        play(f,s*envelope(t,.0008,.03),gain,pan,.3)

    def thud(f,gain):
        t=time(.42)
        sig=np.sin(TAU*(55*t+2.5*(1-np.exp(-58*t))))*np.exp(-t*10)
        sig+=noise(t,230,2300)*.23*np.exp(-t*165)
        play(f,sig*envelope(t,.001,.04),gain,0,.08)

    def air(f,duration,gain,pan,lo=1400,hi=7400):
        t=time(duration)
        sig=noise(t,lo,hi)*np.sin(np.pi*t/duration)**2
        play(f,sig,gain,pan,.11)

    # Pencil, footsteps, night air. Each repeat of the bell phrase moves closer.
    for f,d,v,p in [(0,.19,.048,-.25),(6,.11,.032,.1),(13,.22,.055,.3),
                    (22,.1,.017,-.2),(28,.46,.018,-.1),(39,.33,.028,.32)]:
        air(f,d,v,p)
    for i,f in enumerate([6,15,24,34,44,56,68,82]):
        pan=(-1)**i*.43
        tick(f,128+i*7,.11,pan,.031)
        air(f,.067,.032,pan,320,2130)
        tick(f+1.3,297,.027,pan,.015)
    air(28,3.3,.018,-.41,54,720)
    air(64,2.1,.008,.65,460,1670)
    key(6,45,.09,-.2)
    key(21,57,.07,.25)
    chord(29,106,[50,57,61,66],.020)
    chord(93,161,[47,54,57,62],.028)
    # F-sharp, A, E. The E hangs over D until the very end.
    for start,pan,vol in [(48,-.39,.077),(96,-.19,.09),(410,.29,.096)]:
        for d,m in [(0,78),(7,81),(17,76)]:
            key(start+d,m,vol,pan,'bell',.72)
            key(start+d,m-12,vol*.71,-.1,'felt',1.13)
    for f,m,v in [(48,38,.16),(93,35,.15),(119,54,.055),(129,62,.06),(139,66,.05)]:
        key(f,m,v)
    # Swells peak a little before the hard cut.
    for f in [48,93,152,198,230,263,285,396,410,463,520]:
        t=time(6*SPF/SR)
        play(f-6,noise(t,220,4500)*(t/t[-1])**2*envelope(t,.06,.026),.049,.08,.14)

    # Nine familiar objects in a spinning ring. A broken rhythm of tuned taps.
    chords=[(152,204,[43,50,59,66]),(198,238,[42,50,57,62]),
            (230,272,[40,52,55,62]),(263,293,[45,52,62,64])]
    for f,e,notes in chords:
        chord(f-3,e,notes,.019)
        key(f,notes[0],.175,0,'felt',.57)
    for i,(f,m) in enumerate(zip(
            [152,157,163,171,176,181,189,194,198,208,214,219,224,230,241,247,251,257,263,273,280],
            [59,62,69,66,71,74,78,76,69,66,62,66,69,67,71,67,64,67,74,73,69])):
        key(f,m,.09 if i%3 else .13,np.sin(i*2.4)*.53,'felt',.29)
    for f in [48,93,152,176,198,214,230,246,263,279]:
        thud(f,.25 if f>=152 else .16)
    for f in [164,188,207,222,238,254,271]:
        tick(f,387,.1,.12)
        air(f,.11,.034,-.32,1500,8900)
    for i in range(31):
        f=154+i*4.12
        air(f,.08 if i%4==1 else .041,.022 if i%2 else .012,(-1)**i*.58,4820,10200)
    # Porcelain ring, a latch and a glint of glass.
    for n,v in [(1064,.083),(2203,.051),(3170,.026)]:
        tick(198,n,v,-.47,.18)
    tick(230,443,.09,-.4)
    tick(236,245,.13,-.3)
    key(263,81,.088,-.3,'bell',.62)

    # The beat falls away. Two short bursts against a phone casing.
    key(287,47,.083,.2,'felt',.92)
    key(291,78,.094,-.43,'bell',.47)
    key(294,71,.084,-.38,'bell',.47)
    for start in [291,308]:
        t=time(.22)
        phase=TAU*(153*t+.3*np.exp(-17*t))
        s=(np.sin(phase)+.5*np.sin(phase*3)+.24*np.sin(phase*5)+.14*noise(t,220,780))
        play(start,s*envelope(t,.039,.057),.065,-.39,.1)
    chord(298,358,[47,54,61,66],.013)
    air(335,1.32,.013,.28,220,2320)
    # Close mechanical click. Everything before it is deliberately quiet.
    tick(374.9,1361,.195,-.17,.012)
    tick(375.42,527,.236,-.15,.018)
    tick(375.79,221,.104,-.15,.032)
    thud(376,.13)
    key(376,43,.135)
    chord(375,423,[43,55,59,66],.028)
    for d,m in [(1,55),(2,62),(4,66),(6,71)]:
        key(375+d,m,.072,.12)
    tick(396,1292,.034,.15)
    tick(403,1510,.035,.46)
    chord(409,466,[45,57,62,66],.027)
    key(410,45,.11)
    key(447,57,.05,-.16)
    # Four brush marks converge, then the tonic and seal.
    chord(453,541,[38,57,62,66],.018)
    key(463,50,.1,0,'felt',2.1)
    for f,m,p in [(463,78,-.47),(478,81,.52),(494,76,.18),(520,74,0)]:
        key(f,m,.082,p,'bell',.85)
        air(f,.14,.014,p,1240,6510)
    key(520,62,.101,0,'felt',.85)
    for i in range(3):
        air(515+i*1.7,.12,.04,(i-1)*.32)
    tick(525,182,.084,.3,.024)

    # Stereo early reflections and a diffuse, band-limited late tail.
    for i in range(2):
        tail=time(1.55)
        ir=noise(tail,110,5700)*np.exp(-tail*4.2)*.0055
        ir[:800]=0
        for delay,volume in [(.035,.24),(.089,.16),(.162,.12),(.329,.072)]:
            ir[round((delay+i*.009)*SR)] += volume
        length=1 << int(np.ceil(np.log2(len(dry)+len(ir))))
        source=.67*send[:,i]+.33*send[:,1-i]
        dry[:,i]+=np.fft.irfft(np.fft.rfft(source,length)*np.fft.rfft(ir,length))[:len(dry)]
    dry*=envelope(time(len(dry)/SR),.006,.54)[:,None]
    dry=.83*np.tanh(dry*2.26)
    with wave.open(str(path),'wb') as file:
        file.setparams((2,2,SR,len(dry),'NONE','not compressed'))
        file.writeframes((dry*32767).astype('<i2').tobytes())
