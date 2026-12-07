"""Edit the local song on its beat grid and print two matched mixes."""

from bisect import bisect_right

import numpy as np
from build_typhoon import BEAT, FIRST_HIT
from scipy import signal
from scipy.io import wavfile

RATE = 48000
# Output beat at each splice, number of source beats skipped up to that point.
SPLICES = ((16, 32), (32, 48), (60, 80))


def beat_time(beat):
    return FIRST_HIT + beat * BEAT


class ShortMusic:
    def __init__(self, original):
        self.original = original
        self.joins = [beat_time(beat) for beat, _ in SPLICES]
        self.skips = [0] + [skip * BEAT for _, skip in SPLICES]
        self.duration = original.duration - self.skips[-1]

    def pulse(self, t):
        return self.original.pulse(t + self.skips[bisect_right(self.joins, t)])

    def edit(self):
        rate, pcm = wavfile.read(self.original.path)
        if rate != RATE:
            raise ValueError("Expected stereo PCM at 48 kHz")
        source = pcm.astype(np.float32) / 32768
        ends = [round(t * RATE) for t in [0.0, *self.joins, self.duration]]
        song = np.empty((ends[-1], 2), dtype=np.float32)
        # Crossfade into the incoming pre-roll. Its downbeat stays at the
        # original sample and the overlaps never shorten the edit.
        overlap = round(0.024 * RATE)
        x = (0.5 - 0.5 * np.cos(np.linspace(0, np.pi, overlap)))[:, None]
        for start, end, skip in zip(ends[:-1], ends[1:], self.skips, strict=True):
            offset = round(skip * RATE)
            song[start:end] = source[start + offset : end + offset]
            if start:
                before = slice(start - overlap, start)
                incoming = source[start + offset - overlap : start + offset]
                song[before] = song[before] * (1 - x) + incoming * x
        return song


# Beat, object, seconds relative to the beat, peak amplitude, stereo pan,
# and the short music dip in dB. Dry card taps leave space between the leads.
FOLEY = (
    (3, "latch", 0.08, 0.28, 0.54, 1.3),
    (7, "paper", 0.09, 0.24, -0.45, 0.7),
    (16, "card", 0.04, 0.18, -0.50, 0.5),
    (18, "card", 0.04, 0.14, 0.48, 0),
    (22, "card", 0.04, 0.15, 0.38, 0),
    (26, "paper", 0.06, 0.25, -0.28, 0.8),
    (38, "ring", 0, 0.35, -0.18, 2.2),
    (47, "paper", -0.199, 0.30, -0.50, 0),
    (47, "motor", 0, 0.48, -0.11, 2.6),
    (60, "card", 0.04, 0.16, 0.18, 0.5),
    (62, "break", 0, 0.47, 0.10, 2.5),
    (62, "debris", 0.085, 0.23, 0.70, 0),
    (62, "debris", 0.140, 0.15, -0.63, 0),
    (76, "paper", 0.08, 0.19, 0.25, 0.75),
)


def sound(kind, rng):
    seconds = {
        "latch": 0.17,
        "card": 0.082,
        "paper": 0.24,
        "ring": 0.53,
        "motor": 0.62,
        "break": 0.50,
        "debris": 0.29,
        "tear": 0.19,
    }[kind]
    t = np.arange(round(RATE * seconds)) / RATE
    noise = rng.normal(size=t.size)

    def band(low, high):
        sos = signal.butter(3, [low, high], btype="bandpass", fs=RATE, output="sos")
        return signal.sosfilt(sos, noise)

    def tap(at, decay):
        age = np.maximum(0.0, t - at)
        return (t >= at) * (-np.expm1(-age / 0.00065)) * np.exp(-age / decay)

    if kind == "latch":
        body = np.sin(2 * np.pi * 610 * t) + 0.45 * np.sin(2 * np.pi * 1483 * t)
        s = (tap(0, 0.011) + 0.78 * tap(0.041, 0.018)) * (body + band(950, 4700))
    elif kind == "card":
        s = tap(0, 0.012) * (2.1 * band(850, 3500) + 0.26 * np.sin(2 * np.pi * rng.uniform(250, 410) * t))
        s += 0.65 * tap(0.019, 0.007) * band(2200, 7500)
    elif kind == "paper":
        # A sheet flexes as one object, with little fibres releasing in sequence.
        envelope = np.sin(np.pi * t / seconds) ** 1.45
        folds = sum(tap(at, rng.uniform(0.003, 0.013)) for at in rng.uniform(0.025, 0.20, 18))
        s = envelope * (band(620, 5800) * (0.22 + folds) + 0.19 * band(170, 800))
    elif kind == "tear":
        fibres = sum(tap(at, 0.005) for at in np.linspace(0.002, 0.074, 12) + rng.uniform(0, 0.003, 12))
        s = band(1450, 5600) * (fibres + 0.8 * tap(0, 0.045)) + 0.3 * tap(0.065, 0.032) * band(500, 1700)
    elif kind == "ring":
        modes = ((1875, 1.0, 0.105), (3097, 0.57, 0.19), (4721, 0.26, 0.105), (851, 0.28, 0.039))
        s = sum(amp * tap(0.009, decay) * np.sin(2 * np.pi * freq * t) for freq, amp, decay in modes)
        s += 1.2 * tap(0, 0.013) * band(1450, 7100)
    elif kind == "motor":
        # A short rising, uneven buzz attached to the forward movement of the drawing.
        pitch = (
            62 + 108 * (1 - np.exp(-t / 0.095)) - 72 * (t / seconds) ** 1.7 + 3 * np.sin(2 * np.pi * 39 * t)
        )
        phase = 2 * np.pi * np.cumsum(pitch) / RATE
        teeth = sum(np.sin(n * phase + 0.3 * n) / n**0.82 for n in range(1, 16))
        rev = np.maximum(0, 1 - t / seconds) ** 0.88 * (-np.expm1(-t / 0.023))
        s = rev * (0.87 * teeth + 0.53 * band(800, 4300) * (0.62 + 0.38 * np.cos(phase)))
        s += 1.25 * tap(0, 0.049) * np.sin(2 * np.pi * (53 * t + 3 * (-np.expm1(-t / 0.023))))
    elif kind == "break":
        split = band(240, 3400) * (tap(0, 0.036) + 0.59 * tap(0.020, 0.049) + 0.30 * tap(0.070, 0.06))
        body = tap(0, 0.12) * np.sin(2 * np.pi * (48 * t + 1.90 * (-np.expm1(-t / 0.024))))
        s = 1.6 * split + 0.95 * body
    else:
        s = sum(
            tap(at, 0.022) * np.sin(2 * np.pi * rng.uniform(1300, 3900) * t)
            for at in sorted(rng.uniform(0.005, 0.19, 5))
        ) + 0.8 * tap(0, 0.07) * band(1350, 6900)
    s *= np.minimum(1, (seconds - t) / 0.012)
    return s / max(1e-9, np.max(abs(s)))


def print_mixes(music, folder, foley=FOLEY, music_dips=()):
    clean = music.edit()
    effects = np.zeros_like(clean)
    duck_db = np.zeros(len(clean), dtype=np.float32)
    rng = np.random.default_rng(163)
    for points in music_dips:
        times, depths = zip(*points, strict=True)
        start, end = round(times[0] * RATE), round(times[-1] * RATE)
        duck_db[start:end] = np.interp(np.arange(start, end) / RATE, times, depths)
    for beat, kind, offset, peak, pan, dip in foley:
        start = round((beat_time(beat) + offset) * RATE)
        mono = sound(kind, rng)
        angle = (pan + 1) * np.pi / 4
        effects[start : start + len(mono)] += peak * mono[:, None] * [np.cos(angle), np.sin(angle)]
        if dip:
            lead = round(0.018 * RATE)
            dt = np.arange(-lead, len(mono) + round(0.10 * RATE)) / RATE
            env = np.interp(dt, [-0.018, 0, 0.036, len(mono) / RATE + 0.10], [0, 1, 1, 0])
            region = duck_db[start - lead : start - lead + len(dt)]
            np.maximum(region, dip * env, out=region)
    mix = clean * 10 ** (-duck_db[:, None] / 20) + effects
    # Use identical playback gain for A/B and leave headroom for AAC reconstruction.
    peak = max(np.max(abs(signal.resample_poly(x, 4, 1, axis=0))) for x in (clean, mix))
    gain = min(1.0, 10 ** (-1.65 / 20) / peak)
    for name, samples in (("music", clean), ("mix", mix)):
        wavfile.write(folder / f"{name}.wav", RATE, (gain * samples).astype(np.float32))
