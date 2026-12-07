"""Synthesize a three-second stereo effects bed at 48 kHz."""

import wave

import numpy as np

from effects import HITS


def write_sound(path):
    rate = 48000
    t = np.arange(rate * 3) / rate
    rng = np.random.default_rng(403)
    stereo = np.zeros((len(t), 2))

    def mix(signal, pan):
        stereo[:, 0] += signal * np.sqrt((1 - pan) / 2)
        stereo[:, 1] += signal * np.sqrt((1 + pan) / 2)

    for channel in range(2):
        noise = rng.normal(size=len(t))
        air = np.interp(t, np.arange(0, 3.01, 0.006), rng.normal(size=len(np.arange(0, 3.01, 0.006))))
        stereo[:, channel] += 0.014 * air + 0.003 * noise + 0.013 * np.sin(2 * np.pi * (53 + channel) * t)
    for j, (frame, center) in enumerate(HITS):
        at = (frame - 1) / 24
        dt = t - at
        age = np.maximum(0, dt)
        pan = np.clip(center[0] * 0.50, -0.8, 0.8)
        n = rng.normal(size=len(t))
        hiss = n - np.roll(n, 1)
        whoosh = np.exp(-(((dt + 0.060) / 0.062) ** 2))
        mix(0.057 * hiss * whoosh + 0.082 * np.sin(2 * np.pi * (475 * dt + 1150 * dt * dt)) * whoosh, pan)
        hit = (dt >= 0) * (1 - np.exp(-age * 1600))
        chord = sum(
            np.sin(2 * np.pi * freq * age) * np.exp(-age / tail) * gain
            for freq, tail, gain in [
                (810 + j * 47, 0.18, 0.151),
                (2081 + j * 49, 0.104, 0.11),
                (3265 - j * 60, 0.072, 0.09),
                (4693 + j * 63, 0.040, 0.047),
            ]
        )
        impulse = 0.31 * n * np.exp(-age * 95) + 0.30 * np.sin(
            2 * np.pi * (56 * age + 0.76 * (1 - np.exp(-age * 35)))
        ) * np.exp(-age * 17)
        mix((chord + impulse) * hit, pan)
    stereo *= np.minimum(1, t / 0.025)[:, None] * np.minimum(1, (3 - t) / 0.075)[:, None]
    stereo = np.tanh(stereo * 1.5)
    with wave.open(str(path), "wb") as wav:
        wav.setparams((2, 2, rate, 0, "NONE", "not compressed"))
        wav.writeframes((stereo * 29000).astype("<i2").tobytes())
