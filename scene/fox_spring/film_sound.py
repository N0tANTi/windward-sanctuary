"""An original stereo score and synchronized foley for the film cut."""
import math
import wave

import numpy as np

RATE = 48000
TAU = 2 * math.pi


class Mix:
    def __init__(self, seconds):
        self.bus = np.zeros((round(seconds*RATE), 2), dtype=np.float64)
        self.random = np.random.default_rng(41273)

    def place(self, start, samples, gain, pan=0):
        i = round(start * RATE)
        n = min(len(samples), len(self.bus) - i)
        if n <= 0:
            return
        angle = (pan + 1)*math.pi/4
        self.bus[i:i+n] += samples[:n, None]*gain*np.array([math.cos(angle),math.sin(angle)])

    @staticmethod
    def clock(seconds):
        return np.arange(round(RATE*seconds)) / RATE

    def noise(self, length, low, high):
        # A band-limited bed avoids brittle white noise on small speakers.
        freq = np.fft.rfftfreq(length, 1/RATE)
        shape = (1-np.exp(-(freq/low)**2))*np.exp(-(freq/high)**2)
        signal = np.fft.irfft(np.fft.rfft(self.random.normal(size=length))*shape,n=length)
        return signal / max(.001, np.std(signal))

    def strings(self, at, midi, gain=.2, pan=0, sustain=1.8):
        t = self.clock(3.8)
        hz = 440*2**((midi-69)/12)
        y = np.zeros_like(t)
        for partial, level in enumerate([1,.48,.2,.15,.07,.065,.035], start=1):
            decay = np.exp(-t*(1 + .5*partial)/sustain)
            phase = TAU*hz*partial*math.sqrt(1+.000035*partial**2)*t
            y += level*decay*np.sin(phase + .16*np.sin(TAU*4.9*t)*np.exp(-t))
        y *= (1-np.exp(-t/.006))*np.minimum(1,(3.8-t)/.12)
        self.place(at,y,gain,pan)
        self.place(at+.143,y,gain*.14,-pan-.05 if pan>0 else .24)
        self.place(at+.318,y,gain*.064,pan*.5)

    def flute(self, at, midi, length, gain, pan=.12):
        t = self.clock(length)
        hz = 440*2**((midi-69)/12)
        vibrato = .0026*np.sin(TAU*4.8*t)*np.minimum(t*2.5,1)
        phase = TAU*hz*np.cumsum(1+vibrato-.012*np.exp(-t/.042))/RATE
        air = self.noise(len(t), 1300, 4700)
        env = (1-np.exp(-t/.11))*np.minimum(1,(length-t)/.23)**1.5
        y = env*(np.sin(phase)+.15*np.sin(phase*2)+.10*np.sin(phase*3)+.026*air)
        self.place(at,y,gain,pan)
        self.place(at+.21,y,gain*.11,-pan)

    def drop(self, at, pitch, gain, pan, length=.26):
        t = self.clock(length)
        phase = TAU*pitch*(t+.13*.06*(1-np.exp(-t/.06)))
        y = (1-np.exp(-t/.003))*np.exp(-t*6/length)*(np.sin(phase)+.22*np.sin(2.3*phase))
        self.place(at,y,gain,pan)

    def breath(self, at, duration, low, high, gain, pan, attack):
        t = self.clock(duration)
        envelope=(1-np.exp(-t/attack))*np.exp(-t/(duration/4.7))*np.minimum(1,(duration-t)/.05)
        self.place(at, self.noise(len(t), low, high)*envelope, gain, pan)

    def paw(self, cue):
        at, pan, near = cue["at"], cue["pan"], cue["near"]
        fore = cue["leg"] < 2
        force = (.78+.25*fore+.42*cue["landing"])*(.72+.28*near)
        pitch = self.random.uniform(135,195)*(1.08 if fore else .87)
        t = self.clock(.15)
        impact = (np.sin(TAU*pitch*t)+.37*np.sin(TAU*pitch*2.57*t))*np.exp(-t/.024)
        impact *= (1-np.exp(-t/.0024))
        self.place(at,impact,.067*force,pan)
        self.breath(at+.002,.10,550,1500+1750*near,.068*force,pan,.0018)
        self.breath(at+.019,.14,1200,3800,.025*force,pan,.004)
        if cue["landing"]:
            self.breath(at+.025,.19,650,2700,.041*force,pan,.012)
        self.place(at+.048,impact,.012*force*(1.4-near),-.42*pan)

    def water_ring(self, cue, index):
        at, pan, near = cue["at"], cue["pan"], cue["near"]
        note = (523.25,659.26,783.99)[index]
        # Pull the water into the hoop, release a hollow bubble, then scatter smaller drops.
        t=self.clock(.31)
        swell=np.sin(.5*math.pi*t/.31)**2
        self.place(at-.31,self.noise(len(t),650,1950+900*near)*swell*.12,.40+.31*near,pan)
        self.breath(at,.37,430,2900+near*1700,.19*near,pan,.003)
        self.drop(at+.008,note,.155*near,pan,.51)
        self.drop(at+.047,note*.499,.084*near,pan,.30)
        for j in range(11):
            delay=.072+.026*j+self.random.uniform(0,.015)
            self.drop(at+delay,note*self.random.uniform(1.2,2.65),
                      .048*near*np.exp(-j*.15),np.clip(pan+.30*np.sin(j*2.4),-.92,.92),.135+.009*j)
        self.drop(at+.173,note,.029*(1.35-near),-.52*pan,.44)

    def splash(self, cue):
        at,pan=cue["at"],cue["pan"]
        t=self.clock(.45)
        hollow=np.sin(TAU*(70*t+4.5*(1-np.exp(-12*t))))*np.exp(-t/.087)*(1-np.exp(-t/.004))
        self.place(at,hollow,.32,pan)
        self.breath(at+.007,.56,96,1330,.43,pan,.008)
        for side in (-1,1):
            self.breath(at+.037+.009*side,.73,800,4700,.13,pan+.32*side,.032)
            self.breath(at+.32+.04*side,.95,480,2100,.095,pan+.42*side,.12)
        for j in range(35):
            delay=.23+1.06*(j/34)**1.26+self.random.uniform(0,.027)
            self.drop(at+delay,self.random.uniform(350,1180),.064*np.exp(-1.3*delay),
                      np.clip(pan+self.random.uniform(-.57,.57),-.94,.94),.20)

    def bird(self, at, pitch, pan):
        t=self.clock(.32)
        f=pitch*(1+.22*np.sin(math.pi*t/.32)-.16*t/.32+.016*np.sin(TAU*37*t))
        env=np.sin(math.pi*t/.32)**2.5
        sound=np.sin(TAU*np.cumsum(f)/RATE)*env
        self.place(at,sound,.022,pan)
        self.place(at+.106,sound,.004,-.35*pan)

def soundtrack(duration, beat, cues, path):
    m=Mix(duration)
    t=m.clock(duration)
    # Moving creek and leaf canopy, with a quiet pocket as the guardian rises.
    hush=1-.48*np.exp(-((t-6.1)/1.05)**2)
    for pan in (-.8,.76):
        air=m.noise(len(t),110,1500)
        water=m.noise(len(t),850,4300)
        swell=.82+.12*np.sin(t*.62+pan)+.08*np.sin(t*1.71)
        m.place(0,(.012*air+.009*water)*swell*hush,1,pan)
    for moment in m.random.uniform(.7,duration-2,95):
        m.drop(moment,m.random.uniform(480,990),.010,m.random.uniform(-.85,.8),.12)
    # Dry leaves close to the opening camera, with space for the first few steps.
    for at,pan in [(1.12,-.68),(3.78,.74),(11.92,.34),(14.04,-.46)]:
        m.breath(at,.58,1100,3400,.038,pan,.030)
    for at,pitch,pan in [(25.83,1740,-.67),(26.20,1965,-.63),(29.94,1480,.52),
                         (35.73,1650,-.49),(36.15,1870,-.52)]:
        m.bird(at,pitch,pan)
    ambience=m.bus.copy()
    m.bus.fill(0)
    # A five-note plucked phrase returns in a brighter register after the trial.
    phrases=[
        (.34,50),(1.05,57),(1.93,62),(3.27,65),(4.12,62),
        (5.49,43),(6.08,50),(7.31,57),(8.35,60),(10.31,57),
        (12.02,50),(12.64,57),(13.01,62),(14.35,65),(15.17,69),
        (16.12,55),(17.01,62),(17.54,67),(18.21,57),
        (18.84,62),(19.24,65),(20.13,55),(20.59,62),
        (21.09,67),(21.98,57),(22.44,64),(22.86,69),
        (24.07,50),(24.63,57),(25.01,62),(25.68,66),(26.25,69),
        (27.49,67),(28.12,62),(29.45,55),(30.11,62),(31.18,57),
        (33.73,50),(34.36,57),(34.92,62),(35.65,66),(36.59,69)]
    for i,(at,midi) in enumerate(phrases):
        m.strings(at,midi,.133 if midi<60 else .108,.39*np.sin(i*1.17))
    for at,note,length,loud in [(4.5,50,2.55,.045),(7.45,57,1.67,.064),
            (9.30,55,1.67,.051),(12.60,62,1.25,.065),(14.03,65,1.1,.052),
            (15.29,64,1.66,.058),(23.70,69,.95,.067),(24.67,71,.79,.062),
            (25.57,74,1.51,.075),(27.36,69,1.37,.062),(29.13,67,1.54,.045),
            (34.17,66,1.55,.060),(35.92,62,2.36,.065)]:
        m.flute(at,note,length,loud)
    # Leave headroom at the transients while preserving the melody between them.
    music=m.bus.copy()
    duck=np.ones_like(t)
    for cue in [*cues["rings"],cues["entry"]]:
        offset=t-cue["at"]
        duck*=1-.26*np.exp(-np.abs(offset)/np.where(offset<0,.063,.32))
    m.bus=ambience+music*duck[:,None]
    for cue in cues["feet"]:
        m.paw(cue)
    m.breath(5.28,2.48,100,1850,.123,-.22,.36)
    for i,cue in enumerate(cues["rings"]):
        m.water_ring(cue,i)
    for i in range(8):
        m.drop(beat["offer"]+i*.15,530+i*74,.035,-.4+i*.1,.31)
    m.strings(beat["gift"],81,.09,.32,.99)
    m.breath(beat["vanish"],1.6,650,5400,.056,-.30,.18)
    m.breath(beat["jump"]-.03,.45,110,1300,.11,.48,.014)
    m.breath(beat["waterTouch"],.19,1000,4800,.12,cues["entry"]["pan"],.002)
    m.drop(beat["waterTouch"]+.012,930,.047,cues["entry"]["pan"],.13)
    m.splash(cues["entry"])
    # Gentle room reflections, with a smooth fade into the last picture.
    signal=m.bus.copy()
    for ms,gain in [(39,.051),(73,.042),(114,.027),(181,.018),(273,.013)]:
        delay=round(ms*RATE/1000)
        signal[delay:]+=m.bus[:-delay,::-1]*gain
    signal*=np.minimum(1,t/.12)[:,None]*np.clip((duration-t)/1.03,0,1)[:,None]
    signal=np.tanh(signal*1.12)
    signal*=.82/max(.001,np.max(np.abs(signal)))
    # Keep the quiet phrases near the previous cut's listening level. Round only the short loud crests.
    magnitude=np.abs(signal)*1.41
    above=np.maximum(magnitude-.53,0)
    signal=np.sign(signal)*(np.minimum(magnitude,.53)+.29*np.tanh(above/.29))
    with wave.open(str(path),"wb") as wav:
        wav.setparams((2,2,RATE,0,"NONE",""))
        wav.writeframes(np.round(signal*32767).astype("<i2").tobytes())
