"""The paper, the hooves and the postmark share the same score."""
import wave
import numpy as np
from score import piano_bank, RATE, BEAT

FRAMES = 672


def compose(ff, source, dest):
    rng = np.random.default_rng(122511)
    bank = piano_bank(ff, source)
    n = round(FRAMES / 12 * BEAT * RATE)
    mix = np.zeros((n, 2))
    tau = np.pi * 2

    def place(beat, signal, gain, pan):
        start = round(beat * BEAT * RATE)
        count = min(n-start,len(signal))
        if count > 0:
            stereo = signal[:count,None]*np.sqrt([1-pan,1+pan])*gain
            mix[start:start+count] += stereo
            for delay,wet in [(.038,.081),(.079,.057),(.133,.035),(.225,.018)]:
                echo = start + round(delay*RATE)
                length = min(count,n-echo)
                if length>0:
                    mix[echo:echo+length] += stereo[:length,::-1]*wet

    def keys(beat, note, held, gain):
        root = min(bank,key=lambda k:abs(k-note))
        rate = 2**((note-root)/12)
        t = np.arange(round((held*BEAT+.32)*RATE))/RATE
        tone = np.interp(t*RATE*rate,np.arange(len(bank[root])),bank[root],right=0)
        tone *= np.exp(-np.maximum(0,t-held*BEAT)*18.0)
        place(beat,tone,gain,(note-63)*.012)

    def pizz(beat,note,held,gain):
        t=np.arange(round((held*BEAT+.15)*RATE))/RATE
        hz=440*2**((note-69)/12)
        phase=tau*hz*(t+.00053*(1-np.exp(-t*47)))
        body=sum(np.sin(phase*k+.12*k)*np.sin(.31*np.pi*k)*np.exp(-t*(2.0+.9*k))/k**1.5 for k in range(1,13))
        body*=np.minimum(1,t/.005)*np.exp(-np.maximum(0,t-held*BEAT)*23)
        place(beat,body,gain,-.16)

    def paper(beat,dur,gain,pan):
        t=np.arange(round(dur*RATE))/RATE
        grain=rng.normal(size=len(t))
        spec=np.fft.rfft(grain)
        hz=np.fft.rfftfreq(len(t),1/RATE)
        brushed=np.fft.irfft(spec*(1-np.exp(-(hz/640)**2))*np.exp(-(hz/4100)**2),n=len(t))
        creases=.48+.52*np.sin(tau*(22*t+17*t*t)+.7)**4
        env=np.sin(np.pi*t/dur)**1.4
        place(beat,brushed*creases*env,gain,pan)

    def knock(beat,gain,pan):
        t=np.arange(round(.12*RATE))/RATE
        hit=(np.sin(tau*(147*t+.15*(1-np.exp(-40*t))))*.75*np.exp(-50*t)+
             np.sin(tau*976*t)*.30*np.exp(-110*t)+rng.normal(size=len(t))*.15*np.exp(-240*t))
        place(beat,hit*np.minimum(1,t/.0016),gain,pan)

    def glint(beat,note,gain):
        t=np.arange(RATE)/RATE
        hz=440*2**((note-69)/12)
        tone=np.sin(tau*hz*t)*np.exp(-4.3*t)+.24*np.sin(2.52*tau*hz*t)*np.exp(-7.6*t)
        place(beat,tone*np.minimum(1,t/.009),gain,.28)

    # Fourteenth bar gives the ink time to dry. Leave space for the blink.
    changes=[(38,[53,57,64]),(43,[53,59,62]),(36,[52,55,62]),(41,[52,57,60]),
             (38,[53,57,60]),(43,[53,59,62]),(36,[52,57,62]),(45,[55,60,64]),
             (38,[53,60,65]),(43,[53,59,64]),(36,[52,57,62]),(41,[53,57,64]),
             (43,[53,59,62]),(36,[52,57,60,67])]
    for bar,(root,chord) in enumerate(changes):
        b=bar*4
        if bar==5:
            continue
        pizz(b,root,.81,.26)
        if bar not in (0,12,13):
            pizz(b+2,root+7,.54,.17)
        if bar in (2,3,4,6,8,9):
            pizz(b+3.65,changes[bar+1][0]+1,.27,.13)
        offsets=([1.04,2.65] if bar%2 else [.64,3.05])
        if bar in (0,12,13):
            offsets=[.09]
        for shift in offsets:
            for i,p in enumerate(chord):
                keys(b+shift+.022*i,p,1.52 if bar==13 else .36,.074 if bar!=13 else .12)
    melody=[(1,69,.26),(1.63,72,.32),(2.36,76,.58),(4.05,74,.42),(5.61,71,.39),
            (6.03,67,.62),(8.03,64,.42),(8.66,67,.33),(9.35,72,.84),(11.05,71,.42),
            (12.03,69,.34),(12.66,72,.28),(13.35,76,.46),(14.64,74,.29),(15.05,72,.39),
            (16,69,.34),(16.63,72,.3),(17.36,77,.49),(18.65,74,.21),
            (20.02,71,.26),(22.0,74,.24),(23.60,79,.18),
            (24.0,76,.98),(25.66,72,.54),(27,69,.60),(28.65,67,.64),
            (30.01,69,.61),(31.68,72,.56),(32.37,77,.85),(34.60,74,.57),
            (36.01,71,.73),(37.61,74,.52),(38.30,79,.70),(40.10,76,.81),
            (42.04,69,.35),(42.67,72,.30),(43.35,76,.68),(45.64,77,.66),
            (47.0,74,.30),(47.64,71,.6),(49.1,67,.67),(50.16,72,1.42),(52.08,67,.55),(53.05,64,1.24)]
    for b,p,h in melody:keys(b,p,h,.21 if b<19 or b>23 else .15)
    # Paper swoops precede the printed crease or turned corner.
    for end,dur,gain,pan in [(3.52,.22,.16,-.40),(5.18,.33,.21,.4),(7.4,.19,.15,-.2),(9.7,.28,.19,.4),
                             (23.93,.25,.17,.2),(29.94,.25,.15,.37),(35.94,.24,.16,.40),(42,.32,.20,-.24),(46.3,.33,.14,.11)]:
        paper(end-dur/BEAT*.63,dur,gain,pan)
    for b in np.arange(12.85,18.95,2/1.26):
        knock(b,.21,-.25);knock(b+.23,.14,.28)
    for b in [5.15,12,19,24,30,36]:knock(b,.14,.02)
    knock(50.15,.38,-.03);knock(50.26,.10,.25)
    knock(52.28,.16,.23);knock(54.12,.15,-.19)
    paper(54.45,.36,.17,-.26)
    for beat,pitch in [(10.68,81),(24,79),(42,76),(50.15,79),(53.72,84)]:
        glint(beat,pitch,.038)
    mix*=np.minimum(1,np.arange(n)[::-1]/(RATE*.8))[:,None]
    mastered=np.tanh(mix*1.34)
    mastered*=.84/max(.001,np.abs(mastered).max())
    with wave.open(str(dest),'wb') as wav:
        wav.setparams((2,2,RATE,n,'NONE','PCM'))
        wav.writeframes((mastered*32767).astype('<i2').tobytes())
