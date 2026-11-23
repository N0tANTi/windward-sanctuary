"""An original miniature in 6/8 for the cloud village flight."""

import math
import wave
from pathlib import Path

import numpy as np


RATE = 48_000
DURATION = 19
EIGHTH = 0.374


def _note(pitch, duration, instrument):
    time = np.arange(round(RATE * duration)) / RATE
    frequency = 440 * 2 ** ((pitch - 69) / 12)
    phase = 2 * np.pi * frequency * time
    if instrument == "harp":
        # The upper partials of a newly plucked string decay first.
        tone = sum(level * np.exp(-time * decay) * np.sin(phase * harmonic)
                   for harmonic, level, decay in [(1, .86, 2.2), (2, .34, 4.1),
                                                   (3, .16, 5.7), (5, .09, 9.5)])
        tone *= 1 - np.exp(-time * 230)
    elif instrument == "bell":
        tone = sum(level * np.exp(-time * decay) * np.sin(phase * ratio)
                   for ratio, level, decay in [(1, .82, 1.9), (2.01, .28, 3.0),
                                                (2.72, .17, 4.7), (5.41, .075, 6.2)])
        tone *= 1 - np.exp(-time * 185)
    else:
        # A little breath pressure variation as each wooden flute note opens.
        vibrato = .14 * np.sin(2 * np.pi * 4.6 * time) * (1 - np.exp(-time * 4))
        p = phase + vibrato - .51 * (1 - np.exp(-time * 19))
        tone = np.sin(p) + .17 * np.sin(2*p) + .085 * np.sin(3*p)
        tone *= (1 - np.exp(-time*17)) * (.90 + .10*np.cos(time*4.2))
        tone *= 1 - np.exp(-np.maximum(0, duration-time)*7.0)
    fade = min(len(time), round(.045*RATE))
    tone[-fade:] *= np.linspace(1, 0, fade)
    return tone


def _pan(mix, onset, sample, level, pan):
    start = round(onset * RATE)
    size = min(len(sample), len(mix)-start)
    if size <= 0:
        return
    angle = (pan + 1) * math.pi / 4
    signal = sample[:size] * level
    mix[start:start+size, 0] += signal * math.cos(angle)
    mix[start:start+size, 1] += signal * math.sin(angle)


def write_score(output_path):
    """Write exactly 19 seconds of original stereo PCM; return the output path."""
    frames = DURATION * RATE
    rng = np.random.default_rng(395)
    mix = np.zeros((frames, 2))
    # D, Bm7, Gadd9 and Asus4. The second phrase resolves to D in its final bar.
    bars = [(50, 57, 62, 66, 69), (47, 54, 59, 62, 69),
            (43, 55, 59, 62, 69), (45, 52, 57, 62, 64),
            (50, 57, 61, 66, 69), (47, 54, 62, 66, 69),
            (43, 55, 59, 62, 69), (50, 57, 62, 66, 74)]
    for bar, chord in enumerate(bars):
        for beat, degree in ((0, 0), (1, 2), (2, 3), (3, 1), (4, 4)):
            onset = .13 + (6*bar + beat)*EIGHTH + rng.uniform(-.012, .012)
            level = (.27 if beat == 0 else .15) * rng.uniform(.89, 1.05)
            _pan(mix, onset, _note(chord[degree], 2.3, "harp"), level, -.29 + degree*.10)

    # Eighth-note offsets, MIDI pitches and phrase lengths of the flute line.
    phrase = [(3, 69, 1.5), (5, 73, .75), (6, 74, 2.5), (9, 71, 1.5),
              (13, 69, 1), (14.5, 66, 2), (18.5, 64, 1.6), (21, 69, 2.2),
              (25, 73, .85), (26, 74, 1.6), (29, 78, .8), (30, 76, 2.8),
              (34, 74, 1.2), (37, 71, 1.4), (39, 69, 1.8), (42.5, 74, 3.9)]
    for beat, pitch, length in phrase:
        _pan(mix, .13 + beat*EIGHTH, _note(pitch, length*EIGHTH, "flute"), .12, .16)
    for beat, pitch in [(0, 78), (11, 81), (23, 76), (35, 78), (42, 81), (45, 86)]:
        _pan(mix, .15 + beat*EIGHTH, _note(pitch, 2.55, "bell"), .080, -.33)

    # Short staggered reflections keep the melody present above the wind.
    dry = mix.copy()
    for delay, gain in ((.076, .115), (.133, .088), (.214, .061), (.327, .039), (.474, .024)):
        offset = round(delay*RATE)
        mix[offset:] += gain * dry[:-offset, ::-1]
    seconds = np.arange(frames) / RATE
    for channel in range(2):
        wind = rng.normal(0, 1, frames)
        freq = np.fft.rfftfreq(frames, 1/RATE)
        response = (1-np.exp(-(freq/125)**2)) * np.exp(-(freq/1090)**2)
        breeze = np.fft.irfft(np.fft.rfft(wind)*response, n=frames)
        mix[:, channel] += breeze * (.021 + .011*np.sin(seconds*.46 + channel*.38))
    fade_in = np.minimum(1, seconds / .40)
    fade_out = np.minimum(1, (DURATION-1/RATE-seconds) / 1.12)
    mix *= (fade_in * np.maximum(0, fade_out))[:, None]
    mix *= .76 / max(.001, np.max(np.abs(mix)))
    pcm = np.round(mix * 32767).astype("<i2")
    path = Path(output_path)
    path.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(path), "wb") as output:
        output.setnchannels(2)
        output.setsampwidth(2)
        output.setframerate(RATE)
        output.writeframes(pcm.tobytes())
    return path
