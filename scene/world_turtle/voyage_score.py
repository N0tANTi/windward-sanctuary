"""Original score and location sound for the belly-world voyage."""
from pathlib import Path
import sys
import wave

import numpy as np


def compose(destination, duration):
    sr = 48000
    clock = np.arange(round(sr * duration)) / sr
    mix = np.zeros((len(clock), 2), dtype=np.float64)
    rng = np.random.default_rng(21417)

    def place(start, samples, pan, gain):
        i = int(start * sr)
        n = min(len(samples), len(clock) - i)
        mix[i:i+n, 0] += gain * (1-pan)**.5 * samples[:n]
        mix[i:i+n, 1] += gain * (1+pan)**.5 * samples[:n]

    def note(at, pitch, length, voice, gain, pan):
        t = np.arange(int(length * sr)) / sr
        hz = 440 * 2**((pitch - 69) / 12)
        phase = 2*np.pi*hz*t
        if voice == 'pluck':
            env = (1-np.exp(-t*75))*np.exp(-t*2.1/length)
            tone = (np.sin(phase)+.42*np.sin(2.003*phase)*np.exp(-t*2.4)
                    +.18*np.sin(3.008*phase+.21)*np.exp(-t*3.8))
        elif voice == 'glass':
            env = (1-np.exp(-t*16))*np.exp(-t*2.9/length)
            tone = np.sin(phase)+.23*np.sin(phase*2.71)*np.exp(-t*2.6)+.12*np.sin(phase*4.17)*np.exp(-t*3)
        else:
            env = np.sin(np.pi*t/length)**1.2
            bowed = phase+.19*np.sin(2*np.pi*4.5*t+.7)
            tone = np.sin(bowed)+.27*np.sin(2*bowed+.2)+.12*np.sin(3.001*bowed+.4)
        samples = env * tone * np.clip((length-t)/.12, 0, 1)
        place(at, samples, pan, gain)
        for delay, echo in [(.13, .12), (.29, .073), (.49, .044)]:
            place(at+delay, samples, -pan*.83, gain*echo)

    # A rising fifth heard above the opening river returns, lower and slower, at the end.
    melody = [(0.15,62),(.80,69),(1.48,71),(2.57,66),(3.30,64),(4.45,69),
              (5.28,57),(6.63,64),(7.38,69),(8.74,66),(9.53,62),
              (10.75,67),(11.42,71),(12.12,74),(13.15,69),(14.26,67),
              (15.50,74),(17.04,76),(18.38,81),(19.54,76),
              (20.82,59),(21.81,62),(23.13,66),(24.43,69),(25.35,71),(26.73,66),
              (28.07,74),(28.98,78),(30.19,74),(31.63,69),(32.88,67),(34.0,62)]
    for i, (at, pitch) in enumerate(melody):
        high = 15 < at < 20 or 27.5 < at < 31
        note(at, pitch, 2.6 if high else 1.92, 'glass' if high else 'pluck',
             .095 if high else .12, -.26 if i%2 else .3)
    for at, chord, span in [(0,[38,50,57],6.0),(4.9,[45,52,59],6.2),(9.9,[43,55,62],6.5),
                            (14.5,[40,52,59],6.7),(19.2,[35,47,54],6.1),(23.6,[38,50,57],5.4),
                            (27.8,[43,55,62],5.7),(31.5,[38,50,57,66],4.45)]:
        for i, n in enumerate(chord):
            note(at+i*.085, n, span-i*.10, 'bow', .079 if i==0 else .046, (i-1)*.24)
    # Let water and gale overlap on the ascent and bring back surf below the far rim.
    def window(start, end, fade):
        return np.clip((clock-start)/fade,0,1)*np.clip((end-clock)/fade,0,1)
    for side in [-.72,.70]:
        white=rng.normal(0,1,len(clock))
        def band(k):
            return np.convolve(white,np.ones(k)/k,'same')
        breeze=band(28)
        wind=band(108)
        wash=(.16*window(-.1,9.1,1.4)+.22*window(6.8,17.6,2.4)+.28*window(21.4,28.1,2.1))
        ice=.30*window(12.9,21.7,2.4)*(.83+.17*np.sin(clock*2.2+side))
        place(0,(breeze+wind*.76)*wash+(wind*1.24+breeze*.32)*ice+wind*.12*window(4.5,11,1.1),side,1)
    for at in [.32,.83,1.04,2.19,3.33,4.51,25.27,26.08]:
        t=np.arange(int(.24*sr))/sr
        phase=2*np.pi*(rng.uniform(1450,2080)*t+880*t*t)+2.3*np.sin(t*48)
        place(at,np.sin(phase)*np.sin(np.pi*t/.24)**2*np.exp(-6*t),rng.uniform(-.75,.75),.049)
    for at in np.arange(16.6,22.9,.36):
        t=np.arange(int(.76*sr))/sr
        env=(1-np.exp(-t*42))*np.exp(-t*5.3)
        rumble=np.sin(2*np.pi*(49*t+2.1*(1-np.exp(-9*t))))+.37*np.sin(2*np.pi*78*t)
        distance=np.clip((at-16.6)/2.8,0,1)*np.clip((22.9-at)/2.1,0,1)
        place(at+rng.uniform(0,.12),rumble*env,rng.uniform(-.36,.36),rng.uniform(.045,.095)*distance)
    mix *= (np.minimum(1,clock/.25)*np.clip((duration-clock)/1.55,0,1))[:,None]
    mix /= max(.001,np.max(abs(mix)))
    with wave.open(str(destination/'score.wav'),'wb') as out:
        out.setparams((2,2,sr,0,'NONE','not compressed'))
        out.writeframes(np.int16(.83*32767*mix).astype('<i2').tobytes())


if __name__ == '__main__':
    compose(Path(sys.argv[1]),float(sys.argv[2]))
