"""Original plucked strings, glass keys, bass and stereo surf Foley."""
from pathlib import Path
import json
import wave
import numpy as np

RATE = 48000
LENGTH = 15.25
rng = np.random.default_rng(3604)
mix = np.zeros((round(RATE * LENGTH), 2))
beat = 0.375


def time_for(seconds):
    return np.arange(round(seconds * RATE)) / RATE


def place(waveform, start, level, pan=0.0):
    offset = round(start * RATE)
    begin = max(0, -offset)
    stop = min(len(waveform), len(mix) - offset)
    if stop <= begin:
        return
    gains = np.sqrt([(1 - pan) * .5, (1 + pan) * .5]) * level
    mix[max(0, offset):offset + stop] += waveform[begin:stop, None] * gains


def tone(note, length, voice):
    t = time_for(length)
    hz = 440 * 2 ** ((note - 69) / 12)
    ph = 2 * np.pi * hz * t
    if voice == "glass":
        source = np.sin(ph + .46 * np.sin(ph * 2.01) * np.exp(-4*t))
        source += .24*np.sin(ph*2.997)*np.exp(-5*t) + .12*np.sin(ph*4.98)*np.exp(-8*t)
        envelope = (1-np.exp(-68*t))*np.exp(-3.7*t)
    elif voice == "bass":
        source = np.sin(ph) + .33*np.sin(2*ph) + .14*np.sin(3*ph)
        envelope = (1-np.exp(-44*t))*np.exp(-4*t)
    else:
        source = np.sin(ph + 1.26*np.sin(ph)*np.exp(-10*t)) + .32*np.sin(ph*2.003)*np.exp(-4*t)
        envelope = (1-np.exp(-160*t))*np.exp(-6*t)
    return source*envelope*np.clip((length-t)/.10,0,1)


def wash(length, grain=9):
    t = time_for(length)
    white = rng.normal(0, 1, len(t))
    smooth = np.convolve(white, np.ones(grain)/grain, 'same')
    return smooth - np.convolve(smooth, np.ones(180)/180, 'same')


def splash(start, length, level, pan):
    t = time_for(length)
    place(wash(length, 7)*(1-np.exp(-44*t))*np.exp(-4*t/length), start, level, pan)


chords = [(50, 57, 62, 64, 69), (46, 53, 57, 60, 65), (53, 60, 64, 67, 69), (48, 55, 60, 62, 67),
          (50, 57, 62, 65, 69), (46, 53, 57, 60, 65), (48, 55, 60, 64, 67), (50, 57, 62, 65, 69)]
for i in range(40):
    start = i*beat
    group = min(7, i//5)
    chord = chords[group]
    for j in range(2):
        note = chord[[1, 3, 2, 4, 1, 2, 3][(2*i+j)%7]] + (12 if j else 0)
        s = tone(note,.78,"pluck")
        place(s, start+j*.5*beat, .115 if j else .155, .42 if j else -.39)
        place(s, start+j*.5*beat+.171, .035, -.5 if j else .52)
    if i%5 in (0,3):
        place(tone(chord[0]-12, .72, "bass"), start, .26)
        t = time_for(.32)
        place(np.sin(2*np.pi*(50*t+2.8*(1-np.exp(-24*t))))*np.exp(-14*t),start,.26)
    if i%5 in (2,4):
        t = time_for(.14)
        place(wash(.14, 4)*np.exp(-47*t),start,.22,-.2)
for k, note in enumerate([74, 76, 81, 79, 77, 74, 72, 69, 72, 77, 81, 84, 79, 76, 74, 69]):
    start=.34+k*.88
    line=tone(note,1.30,"glass")
    place(line,start,.19,.14*np.sin(k)); place(line,start+.243,.060,-.42); place(line,start+.486,.021,.48)
timeline=time_for(LENGTH)
jumps=json.loads(Path(__file__).with_name('jumps.json').read_text(encoding='utf-8'))
for pan in (-.8,.8):
    air=wash(LENGTH,17)
    breeze=.13+.055*np.sin(timeline*1.06+pan)+.039*np.sin(timeline*2.1-pan)
    for jump in jumps:
        a,b=jump['takeoff'],jump['landing']
        breeze*=1-.81*np.clip((timeline-a)*12,0,1)*np.clip((b-timeline)*16,0,1)
    place(air*breeze,0,1,pan)
for jump,leap,hit in zip(jumps,[(.35,.25,-.22),(.42,.38,-.15)],[(.73,.60,.25),(.88,.73,.26)]):
    splash(jump['takeoff'],*leap)
    splash(jump['landing']+.010,*hit)
for event in [(7.71,.56,.33,.78),(8.68,.62,.34,-.65),(11.54,.63,.35,-.73),(13.98,.77,.41,.73)]:
    splash(*event)
mix *= (np.clip(timeline/.028,0,1)*np.clip((LENGTH-timeline)/.30,0,1))[:,None]
mix = .83*np.tanh(mix*1.29)
out = Path(__file__).resolve().parents[2]/'output'/'tideway'/'railflow'
out.mkdir(parents=True, exist_ok=True)
with wave.open(str(out/'tideway.wav'), 'wb') as wav:
    wav.setparams((2,2,RATE,0,'NONE','not compressed'))
    wav.writeframes((mix*32767).astype('<i2').tobytes())
