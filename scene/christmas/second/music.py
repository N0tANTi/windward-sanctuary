"""A cut-time break with a one-beat hole at the pinched second hand."""
import wave
import numpy as np
from score import RATE, piano_bank

FRAMES = 640
BEAT = 10 * 1001 / 24000
TAU = np.pi * 2
KICKS = [0, 2.75, 4, 5.75, 6.5, 8, 9.5, 10.75, 12, 13.5, 14, 15.67, 16, 17.75, 18.5,
         19.5, 20, 21.67, 22.5, 24, 26.75, 28, 30.5, 31.75, 32, 33.5, 34.5, 36, 38.5,
         40, 41.75, 43.5, 44, 46.5, 47.75, 48, 49.75, 50.5, 52, 53.5, 55, 56, 60]
SNARES = [3.5, 6, 7.75, 10, 11.67, 14.67, 15.75, 18, 19.75, 21, 22.75, 26, 30, 33.75,
          34, 38, 39.67, 42, 46, 47.67, 50, 51.75, 54, 55.75, 58]
ACCENTS = [4, 8.5, 12, 14, 16, 20, 23, 24, 28, 34, 40, 48, 53.6, 56, 60]


def compose(ff, source, dest):
    bank = piano_bank(ff, source)
    rng = np.random.default_rng(235960)
    count = round(64*BEAT*RATE)
    instruments = np.zeros((count,2))
    drums = np.zeros_like(instruments)
    room = np.zeros_like(instruments)

    def send(beat, samples, level, pan=0., wet=.13, percussion=False):
        start=round(beat*BEAT*RATE)
        lead=max(0,-start)
        length=min(len(samples)-lead,count-max(start,0))
        if length<=0:return
        area=slice(max(0,start),max(0,start)+length)
        stereo=samples[lead:lead+length,None]*level*np.sqrt([1-pan,1+pan])
        (drums if percussion else instruments)[area]+=stereo
        room[area]+=stereo*wet

    def seconds(sec):return np.arange(round(sec*RATE))/RATE

    def piano(b,note,beats,gain,pan_bias=0.):
        root=min(bank,key=lambda k:abs(k-note))
        t=seconds(beats*BEAT+.45)
        y=np.interp(t*RATE*2**((note-root)/12),np.arange(len(bank[root])),bank[root],right=0)
        y*=np.exp(-np.maximum(0,t-beats*BEAT)*14)
        send(b,y,gain,np.clip((note-63)*.011+pan_bias,-.78,.78),.25)

    def noise(t,lo,hi):
        hz=np.fft.rfftfreq(len(t),1/RATE)
        band=np.exp(-(hz/hi)**2)*(1-np.exp(-(hz/lo)**2))
        return np.fft.irfft(np.fft.rfft(rng.normal(size=len(t)))*band,n=len(t))

    def bass(b,note,beats,gain):
        t=seconds(beats*BEAT+.11)
        hz=440*2**((note-69)/12)
        phase=TAU*hz*(t+.00076*(1-np.exp(-41*t)))
        y=np.sin(phase)+.38*np.sin(phase*2+.26)*np.exp(-4*t)+.17*np.sin(phase*3+.4)*np.exp(-6*t)
        y*=np.minimum(1,t/.011)*np.exp(-1.8*t-23*np.maximum(0,t-beats*BEAT))
        send(b,y,gain,-.045,.065)

    chords=[(38,[53,57,60,64]),(34,[53,57,62,65]),(41,[52,57,60,67]),(36,[52,58,62,67]),
            (38,[53,57,60,64]),(33,[55,61,64,69]),(34,[53,57,60,65]),(36,[52,55,62,67]),
            (41,[52,57,60,67]),(38,[53,57,60,64]),(34,[53,57,62,65]),(36,[52,57,62,67]),
            (38,[53,57,60,64]),(34,[53,57,60,65]),(36,[52,55,62,69]),(41,[53,57,60,67])]
    for bar,(root,voicing) in enumerate(chords):
        b=bar*4
        if bar<2 or bar>=14:
            comp=[(.08,1.9,.075)]
        elif 6<=bar<=10:
            comp=[(.03,1.6,.082),(2.64,.83,.065)]
        else:
            comp=[(.04,.54,.082),(1.63,.33,.072),(3.13,.44,.056)]
        for onset,held,gain in comp:
            if b+onset>=22.8 and b+onset<24:continue
            for j,pitch in enumerate(voicing):
                piano(b+onset+.018*j,pitch,held,gain,(-1)**j*.13)
        bass(b,root,1.08,.19)
        if bar not in (0,5,14,15):
            bass(b+1.73,root+12,.34,.091);bass(b+2.52,root+7,.66,.13)
            if bar%2:bass(b+3.72,chords[bar+1][0]-1,.23,.10)
        if 6<=bar<14:
            t=seconds(4.25*BEAT)
            env=np.minimum(1,t/.21)*np.minimum(1,(t[-1]-t)/.30)*(.81+.19*np.cos(TAU*t/BEAT))
            for j,note in enumerate(voicing[1:]):
                hz=440*2**((note-69)/12)
                y=sum(np.sin(TAU*hz*t*det+.24*j) for det in (.9986,1.0017))*.32
                send(b,y*env,.018,(-1)**j*.36,.29)

    phrase=[(.66,76,.36),(1.44,72,.31),(2.02,69,.72),(4.05,74,.50),(5.62,72,.37),(6.36,69,.64),
            (8.04,76,.34),(8.74,72,.32),(9.53,69,.58),(11.15,67,.43),(12.02,74,.45),
            (13.61,77,.40),(14.35,76,.46),(15.63,72,.34),(16.04,76,.38),(16.72,72,.28),(17.5,69,.52),
            (18.70,67,.46),(20.02,73,.48),(21.03,76,.34),(21.69,81,.41),(22.52,79,.22),
            (24.0,77,1.39),(26.62,74,.62),(28.04,76,1.04),(29.69,72,.53),(31.07,67,.64),
            (32.03,69,.61),(33.60,72,.37),(34.02,79,1.24),(36.0,77,.93),(37.64,76,.55),(38.69,72,.75),
            (40.02,74,1.14),(41.66,77,.67),(43.09,76,.66),(44.04,72,1.20),(46.62,69,.59),
            (48.02,76,.35),(48.7,72,.3),(49.50,69,.69),(52.02,74,.62),(53.63,77,.84),
            (56.07,76,1.6),(59.04,74,.62),(60.01,72,2.9)]
    for b,n,h in phrase:piano(b,n,h,.173)
    for b in KICKS:
        t=seconds(.26)
        phase=TAU*(43*t+1.62*(1-np.exp(-49*t)))
        sound=(np.sin(phase)*np.exp(-t*15)+.15*noise(t,550,3500)*np.exp(-95*t))*np.minimum(1,t/.0015)
        send(b,sound,.34 if b%2==0 else .25,0,.034,True)
    for i,b in enumerate(SNARES):
        t=seconds(.145);flam=np.exp(-t*44)+.36*np.exp(-np.maximum(0,t-.014)*64)*(t>.014)
        s=(.84*noise(t,700,5800)+.21*np.sin(TAU*194*t)*np.exp(-18*t))*flam
        send(b,s*np.minimum(1,t/.0013),.25 if b%1==0 else .13,(-1)**i*.12,.17,True)
    for j in range(8,112):
        b=j/2+(.079 if j%2 else 0)
        if 22.7<b<24 or 23.9<b<26 or j%9==4:continue
        t=seconds(.08 if j%4 else .13)
        y=noise(t,2200,8100)*np.exp(-t*(59 if j%4 else 32))*np.minimum(1,t/.002)
        send(b,y,.052 if j%2 else .074,(-1)**j*.4,.08,True)
    for b in ACCENTS:
        if b==23:continue
        t=seconds(.25 if b<24 else .39)
        dest_hz=3900 if b in (4,20,34,40) else 2700
        sweep=noise(t,540,dest_hz)*np.sin(t/t[-1]*np.pi)**1.9
        send(b-t[-1]/BEAT,sweep,.113,-.28 if b%3 else .3,.16)
    for b in [4,8,12,14,16,20,24,28,34,40,53.6,56,60]:
        t=seconds(1.10)
        hz=440*2**(((81 if b<24 else 77 if b<56 else 84)-69)/12)
        y=(np.sin(TAU*hz*t)+.23*np.sin(TAU*hz*2.72*t)*np.exp(-7*t))*np.exp(-5.7*t)*np.minimum(1,t/.006)
        send(b,y,.024 if b<24 else .038,.32,.37)
    duck=np.ones(count)
    for b in KICKS:
        start=round(b*BEAT*RATE);length=min(round(.19*RATE),count-start)
        duck[start:start+length]=np.minimum(duck[start:start+length],1-.25*np.exp(-np.arange(length)/(RATE*.057)))
    mixed=instruments*duck[:,None]+drums
    for delay,wet,flip in [(.042,.66,True),(.073,.50,False),(.124,.36,True),(.192,.26,False),(.283,.16,True),(.41,.11,False)]:
        n=round(delay*RATE);mixed[n:]+=room[:-n,::-1 if flip else 1]*wet
    # A complete beat of silence, including the room return. Cut and resume at video boundaries.
    start,end=[round(b*BEAT*RATE) for b in (23,24)]
    fade=round(.028*RATE)
    mixed[start-fade:start]*=np.linspace(1,0,fade)[:,None];mixed[start:end]=0.
    mixed[end:end+100]*=np.linspace(0,1,100)[:,None]
    mixed*=np.minimum(1,np.arange(count)[::-1]/(RATE*.99))[:,None]
    mastered=np.tanh(mixed*1.25);mastered*=.86/max(.01,abs(mastered).max())
    with wave.open(str(dest),'wb') as wav:
        wav.setparams((2,2,RATE,count,'NONE','PCM'));wav.writeframes((mastered*32767).astype('<i2').tobytes())
