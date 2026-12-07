"""An original swung trio cue. The visual beat is twelve 24000/1001 video frames."""
import subprocess
import wave
import numpy as np

RATE = 48000
BEAT = 12 * 1001 / 24000
FRAMES = 768
KEYS = {45:'A2', 48:'C3', 54:'Fs3', 57:'A3', 60:'C4', 63:'Ds4',
        66:'Fs4', 69:'A4', 72:'C5', 75:'Ds5', 78:'Fs5', 81:'A5'}


def piano_bank(ff, source):
    bank = {}
    for key, name in KEYS.items():
        raw = subprocess.check_output([ff, '-v','error','-i',str(source/(name+'.mp3')),
                                      '-t','3.5','-ac','1','-ar',str(RATE),'-f','f32le','-'])
        sound = np.frombuffer(raw, '<f4')
        onset = np.flatnonzero(abs(sound) > .004 * abs(sound).max())
        sound = sound[max(0, onset[0]-60):]
        bank[key] = sound / max(.025, np.sqrt((sound[:5500]**2).mean()) * 5)
    return bank


def compose(ff, source, dest):
    rng = np.random.default_rng(2512)
    n = round(64 * BEAT * RATE)
    dry = np.zeros((n, 2))
    room = np.zeros_like(dry)
    bank = piano_bank(ff, source)

    def put(beat, samples, gain, pan=0, reverb=.11):
        start = round(beat * BEAT * RATE)
        size = min(len(samples), n-start)
        if size <= 0:
            return
        audio = gain * samples[:size,None] * np.sqrt([1-pan,1+pan])
        dry[start:start+size] += audio
        room[start:start+size] += reverb * audio

    def piano(beat, note, length, gain):
        key = min(bank, key=lambda k:abs(k-note))
        rate = 2**((note-key)/12)
        source_sound = bank[key]
        t = np.arange(round((length*BEAT + .44)*RATE))/RATE
        x = np.interp(t*RATE*rate, np.arange(len(source_sound)), source_sound, right=0)
        x *= np.exp(-np.maximum(0,t-length*BEAT)*12)
        put(beat, x, gain, np.clip((note-62)/57,-.48,.48))

    def bass(beat, note, length, gain):
        t = np.arange(round((length*BEAT+.13)*RATE))/RATE
        frequency = 440 * 2**((note-69)/12)
        phase = 2*np.pi*frequency*(t+.00085*(1-np.exp(-32*t)))
        tone = sum(np.sin(phase*k+.09*k*k) * np.exp(-t*(2.3+k*1.45)) / k**1.26 for k in range(1,10))
        env = (1-np.exp(-180*t)) * np.exp(-np.maximum(0,t-length*BEAT)*27)
        put(beat, tone*env, gain, -.13,.12)

    def brush_sound(beat, length, gain, pan, low, high):
        t = np.arange(round(length*RATE))/RATE
        raw = rng.normal(size=len(t))
        hz = np.fft.rfftfreq(len(t),1/RATE)
        raw = np.fft.irfft(np.fft.rfft(raw)*(1-np.exp(-(hz/low)**2))*np.exp(-(hz/high)**2),n=len(t))
        env = np.minimum(1,t/.012) * np.exp(-4.3*t/length) * np.minimum(1,(length-t)/.025)
        put(beat,raw*env,gain,pan,.15)

    # Piano voicings and bass movement form one sixteen-bar phrase in F.
    bars = [
        (41,[57,60,64,67]), (38,[53,57,60,64]), (43,[53,58,62,65]), (36,[52,58,62,69]),
        (41,[57,60,64,67]), (45,[55,60,64,67]), (38,[53,57,60,64]), (36,[52,58,62,65]),
        (46,[57,62,65,69]), (43,[53,58,62,69]), (41,[57,60,64,67]), (38,[53,57,60,64]),
        (43,[53,58,62,65]), (36,[52,58,62,69]), (41,[53,57,60,64]), (41,[53,57,62,67])]
    for bar,(root,chord) in enumerate(bars):
        beat = 4*bar
        if bar == 15:
            bass(beat,root,2.0,.15)
            for j,pitch in enumerate(chord):
                piano(beat+.065*j,pitch,2.1,.084)
            continue
        for offset,length,gain in [(0,1.14,.09),(1.64,.47,.06),(3.12,.62,.065)]:
            if (bar in (0,6,13) and offset==1.64) or (bar==6 and offset==3.12):
                continue
            for j,pitch in enumerate(chord):
                piano(beat+offset+j*.018,pitch,length,gain*(.84+.22*rng.random()))
        bass(beat,root,1.26,.19)
        if bar not in (0,6,14):
            bass(beat+2,root+7,.91,.13)
            bass(beat+3.53,bars[bar+1][0]+(1 if bar%2 else -1),.40,.091)
        if 1 <= bar <= 13:
            for offset in [1.03,3.04]:
                brush_sound(beat+offset,.25,.076,-.28,650,4300)
            for offset in [0,1.66,2,3.66]:
                brush_sound(beat+offset,.12,.038,.43,2000,6200)
    # A short upward turn comes back lower over the contact prints.
    melody = [
        (1.63,69,.5),(2.47,72,.46),(3.0,74,.86),(4.68,72,.65),(5.64,69,.40),(6.04,67,1.15),
        (8,70,.66),(8.71,74,.86),(10.1,77,1.0),(11.67,76,.44),(12.2,74,.8),(13.67,67,1.07),
        (16.03,69,.66),(17.05,72,.45),(17.67,76,.93),(19.6,74,.46),(20.01,72,1.15),(22.02,67,.76),
        (24,65,.7),(25.68,69,.68),(27.15,67,.44),(28,72,1.42),(30.63,69,.54),
        (32.0,70,1.07),(33.59,74,.66),(34.63,77,.88),(36.06,74,1.15),(38.1,69,.85),
        (40.0,69,.68),(41.01,72,.54),(41.7,76,.9),(43.62,74,.43),(44.0,72,1.34),(46.68,69,.73),
        (48,70,.67),(49.0,74,.55),(49.68,77,.97),(52.05,76,.9),(53.66,74,.55),(54.68,67,.62),
        (56.05,69,.9),(57.63,72,.65),(58.52,67,.96),(60.21,65,2.45)]
    for onset,note,length in melody:
        piano(onset,note,length,.20)
    for beat in [8,16,28,36,44,56]:
        # Quiet, pitched bell overtone tucked behind each large gesture.
        t=np.arange(RATE)/RATE
        hz = 698.46 if beat in (8,28,56) else 523.25
        bells=(np.sin(2*np.pi*hz*t)*np.exp(-4.7*t)+.22*np.sin(2*np.pi*2.72*hz*t)*np.exp(-8*t))*(1-np.exp(-100*t))
        put(beat,bells,.028,.27,.35)
    for delay, gain, flip in [(.041,.56,True),(.075,.43,False),(.119,.34,True),(.173,.24,False),(.247,.18,True),(.361,.11,False)]:
        offset=round(delay*RATE)
        dry[offset:] += gain * (room[:-offset,::-1] if flip else room[:-offset])
    dry *= np.minimum(1, np.arange(n)[::-1]/(RATE*.78))[:,None]
    mastered=np.tanh(dry*1.35)
    mastered *= .85 / max(.001,abs(mastered).max())
    with wave.open(str(dest),'wb') as wav:
        wav.setparams((2,2,RATE,n,'NONE','PCM'))
        wav.writeframes((mastered*32767).astype('<i2').tobytes())
