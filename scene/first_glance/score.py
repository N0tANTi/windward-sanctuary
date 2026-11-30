"""Shape the local reference soundtrack around the new paper-flight shot."""

import argparse
import subprocess
import wave
from pathlib import Path

import numpy as np


SAMPLE_RATE = 48_000
# A 24000/1001 video frame is exactly 2,002 samples at 48 kHz.
FRAME_SAMPLES = SAMPLE_RATE * 1001 // 24_000


def _time(duration):
    return np.arange(round(duration * SAMPLE_RATE)) / SAMPLE_RATE


def _fades(t, attack, release):
    rise = np.sin(0.5 * np.pi * np.minimum(t / attack, 1)) ** 2
    fall = np.sin(0.5 * np.pi * np.clip((t[-1] - t) / release, 0, 1)) ** 2
    return rise * fall


def _place(mix, seconds, sound, pan):
    start = round(seconds * SAMPLE_RATE)
    end = min(len(mix), start + len(sound))
    if end <= start:
        return
    angle = (pan + 1.0) * np.pi / 4.0
    mix[start:end, 0] += sound[:end - start] * np.cos(angle)
    mix[start:end, 1] += sound[:end - start] * np.sin(angle)


def _bell(mix, seconds, frequency, level, pan, duration=1.35):
    t = _time(duration)
    phase = 2 * np.pi * frequency * t
    # A soft struck fundamental, a pair of slightly stretched partials, and
    # one quiet reflection across the stereo field.
    note = (np.sin(phase) * np.exp(-2.7 * t)
            + 0.25 * np.sin(2.008 * phase) * np.exp(-5.3 * t)
            + 0.13 * np.sin(3.96 * phase) * np.exp(-8.5 * t))
    note *= level * _fades(t, 0.018, 0.13)
    _place(mix, seconds, note, pan)
    _place(mix, seconds + 0.071, 0.17 * note, -pan)


def _paper(mix, seconds, duration, level, pan, rng, crease=False):
    t = _time(duration)
    frequencies = np.fft.rfftfreq(len(t), 1 / SAMPLE_RATE)
    center, spread = (3300, 1850) if crease else (2050, 1150)
    band = np.exp(-0.5 * ((frequencies - center) / spread) ** 2)
    band *= 1 - np.exp(-(frequencies / 650) ** 2)
    grain = np.fft.irfft(np.fft.rfft(rng.normal(size=len(t))) * band, n=len(t))
    grain /= np.sqrt(np.mean(grain ** 2))
    if crease:
        envelope = np.exp(-t * 38)
        for delay, weight in ((0.024, 0.6), (0.051, 0.28), (0.083, 0.16)):
            envelope += weight * np.exp(-((t - delay) / 0.004) ** 2)
    else:
        envelope = np.sin(np.pi * t / duration) ** 2
        envelope *= 0.72 + 0.28 * np.sin(2 * np.pi * (19 * t + 32 * t ** 2))
    _place(mix, seconds, level * grain * envelope * _fades(t, 0.004, 0.024), pan)


def _bridge(source, cut, count, rng):
    out = np.zeros((count, 2), dtype=np.float32)
    duration = count / SAMPLE_RATE
    # Actual neighbouring samples cross the two edit points. The short tails
    # on the inside of the insert dissolve into newly composed notes.
    after = min(round(0.215 * SAMPLE_RATE), count // 2, len(source) - cut)
    before = min(round(0.435 * SAMPLE_RATE), count // 2, cut, len(source) - cut)
    if after:
        fade = np.cos(np.linspace(0, np.pi / 2, after)) ** 2
        out[:after] += source[cut:cut + after] * fade[:, None]
    if before:
        fade = np.sin(np.linspace(0, np.pi / 2, before)) ** 2
        # The cut lands just after a chord attack. Swell backwards from its
        # sustain to avoid replaying the attack, then restore forward phase
        # with the source samples at the very end of the bridge.
        out[-before:] += source[cut:cut + before][::-1] * fade[:, None]

    t = np.arange(count) / SAMPLE_RATE
    body = _fades(t, 0.18, 0.40)
    # The source strike contains D3, C#4/5, E4 and F#4. Hold its Dmaj9
    # colour and let the last bell hand back the ninth, E.
    for freq, level, pan, phase in ((146.83, 0.023, -0.08, 0.4),
                                    (220.0, 0.011, 0.22, 1.1),
                                    (277.18, 0.006, 0.14, 0.8),
                                    (329.63, 0.012, -0.32, 0.0),
                                    (369.99, 0.009, 0.36, 1.7)):
        tone = np.sin(2 * np.pi * freq * t + 0.032 * np.sin(6.4 * t + phase))
        _place(out, 0, level * tone * body * (0.83 + 0.17 * np.cos(2 * t + phase)), pan)

    # Fold at the hand, two near wingbeats, then softer, wider strokes.
    for at, length, level, pan, crease in (
        (0.045, 0.17, 0.028, -0.17, True), (0.16, 0.16, 0.013, -0.12, True),
        (0.49, 0.21, 0.022, -0.12, False), (0.74, 0.15, 0.016, 0.05, False),
        (1.03, 0.20, 0.014, 0.21, False), (1.43, 0.23, 0.010, 0.37, False),
        (1.97, 0.26, 0.006, 0.48, False)):
        _paper(out, at * duration / 2.75275, length, level, pan, rng, crease)
    for at, hz, level, pan in ((0.27, 587.33, 0.057, -0.25),
                               (0.86, 739.99, 0.048, 0.06),
                               (1.56, 659.25, 0.043, 0.34)):
        _bell(out, at * duration / 2.75275, hz, level, pan)
    # Preserve the actual source endpoints even if a shorter insert is used.
    for length, edge in ((after, 'left'), (before, 'right')):
        n = min(length, round(0.022 * SAMPLE_RATE))
        if n:
            factor = np.sin(np.linspace(0, np.pi / 2, n))[:, None] ** 2
            if edge == 'left':
                out[:n] = source[cut:cut + n] * (1 - factor) + out[:n] * factor
            else:
                out[-n:] = out[-n:] * (1 - factor) + source[cut - n:cut] * factor
    return out


def build_audio(source: Path, output_wav: Path, insert_before: int = 602, insert_frames: int = 66):
    raw = subprocess.check_output([
        'ffmpeg', '-hide_banner', '-loglevel', 'error', '-nostdin', '-i', str(source),
        '-map', '0:a:0', '-ac', '2', '-ar', str(SAMPLE_RATE), '-f', 'f32le', '-',
    ])
    audio = np.frombuffer(raw, dtype='<f4').reshape(-1, 2)
    # Quantize the decoded audio to the nearest picture frame, removing the
    # short AAC tail after the final frame of the reference.
    source_count = round(len(audio) / FRAME_SAMPLES) * FRAME_SAMPLES
    cut = insert_before * FRAME_SAMPLES
    added = insert_frames * FRAME_SAMPLES
    if not (0 <= cut <= min(len(audio), source_count)) or added <= 0:
        raise ValueError('The insertion requires a valid frame and a positive duration.')
    mix = np.zeros((source_count + added, 2), dtype=np.float32)
    rng = np.random.default_rng(24731)
    mix[:cut] = audio[:cut]
    mix[cut:cut + added] = _bridge(audio, cut, added, rng)
    end = min(source_count, len(audio))
    mix[cut + added:end + added] = audio[cut:end]

    # These small anticipations and the final answer surround the flight.
    for at, hz, level, pan in ((5.10, 739.99, 0.023, -0.24),
                               (5.46, 987.77, 0.013, 0.12),
                               (24.72, 587.33, 0.021, -0.18),
                               (61.00, 659.25, 0.015, 0.12),
                               (61.47, 493.88, 0.010, -0.07)):
        offset = added / SAMPLE_RATE if at >= cut / SAMPLE_RATE else 0
        _bell(mix, at + offset, hz, level, pan)
    wave_cue = 24.65 + (added / SAMPLE_RATE if 24.65 >= cut / SAMPLE_RATE else 0)
    _paper(mix, wave_cue, 0.24, 0.004, -0.24, rng)
    tail = min(len(mix), round(0.015 * SAMPLE_RATE))
    mix[-tail:] *= np.cos(np.linspace(0, np.pi / 2, tail))[:, None] ** 2
    peak = np.max(np.abs(mix))
    if peak > 0.89:
        mix *= 0.89 / peak
    output_wav = Path(output_wav)
    output_wav.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(output_wav), 'wb') as wav:
        wav.setparams((2, 2, SAMPLE_RATE, 0, 'NONE', 'not compressed'))
        wav.writeframes(np.rint(mix * 32767).astype('<i2').tobytes())


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source', type=Path)
    parser.add_argument('output_wav', type=Path)
    args = parser.parse_args()
    build_audio(args.source, args.output_wav)
