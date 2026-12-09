"""Original cohesive acoustic light-music score for 《巡日桥》 (Sunspan).

Composed specifically to Sunspan's 24s showcase / 25s capture dramatic arc and exact
32.000s seamless loop (12 four-beat bars at 90 BPM, D Major):
  - Bar 0-1 ( 0.00 -  5.33s): Dawn estuary opening & expectant windlass lift (Dmaj9 -> Bm7 -> Gmaj7)
  - Bar 2-3 ( 5.33 - 10.67s): Sun-Fan opens & bridge theme blossoms (A6sus4 -> Dmaj9 -> F#m7 -> Bm9)
  - Bar 4-5 (10.67 - 16.00s): Mirror alignment & radiant stepping-stone bloom (Gmaj9 -> A9sus4 -> Dmaj9/F# -> Gmaj9)
  - Bar 6-7 (16.00 - 21.33s): Buoyant stepping-stone leaps & pre-climax lift (Bm9 -> Gmaj9 -> Em9 -> A11)
  - Bar 8   (21.33 - 24.00s): Grand Sun Tower beacon climax (Dmaj9)
  - Bar 9-11(24.00 - 32.00s): Warm sunset cadence & seamless turnaround to Bar 0 (Gmaj9/D -> Bm9 -> Gmaj9 -> Em9 -> A9sus4)

Ensemble: Felt Piano, Concert Harp, Breathy Wooden Flute, Bowed Cello & Chamber Strings,
and Sunlit Celesta Harmonics, processed through cyclic 3-band damped stereo hall reverb.
"""
from __future__ import annotations

import math
import numpy as np

SR = 48_000
DURATION = 32.0
FRAMES = int(round(DURATION * SR))  # 1,536,000 exact samples
BPM = 90.0
BEAT = 60.0 / BPM          # 0.666666... s
BAR = 4.0 * BEAT           # 2.666666... s (12 bars = 32.000000 s exact)


def midi_to_hz(midi: float) -> float:
    return 440.0 * (2.0 ** ((midi - 69.0) / 12.0))


def smoothstep(x: np.ndarray) -> np.ndarray:
    c = np.clip(x, 0.0, 1.0)
    return c * c * (3.0 - 2.0 * c)


def add_cyclic_stereo(bus: np.ndarray, start_s: float, stereo: np.ndarray, level: float = 1.0) -> None:
    """Mix a stereo clip into the 32.0s cyclic buffer with wrap-around for zero-seam looping."""
    n = len(stereo)
    if n == 0:
        return
    i0 = int(round(start_s * SR)) % FRAMES
    sig = stereo * level
    first = min(n, FRAMES - i0)
    bus[i0:i0 + first] += sig[:first]
    rem = n - first
    if rem > 0:
        # Handle tails wrapping into the start of the 32s loop
        pos = first
        while rem > 0:
            chunk = min(rem, FRAMES)
            bus[:chunk] += sig[pos:pos + chunk]
            pos += chunk
            rem -= chunk


def add_cyclic_panned(bus: np.ndarray, start_s: float, mono: np.ndarray, level: float, pan: float) -> None:
    angle = (float(np.clip(pan, -1.0, 1.0)) + 1.0) * math.pi * 0.25
    stereo = np.empty((len(mono), 2), dtype=np.float64)
    stereo[:, 0] = mono * (level * math.cos(angle))
    stereo[:, 1] = mono * (level * math.sin(angle))
    add_cyclic_stereo(bus, start_s, stereo, 1.0)


def felt_piano_note(pitch: float, duration: float, velocity: float, rng: np.random.Generator) -> np.ndarray:
    """Warm acoustic felt piano with unison string detuning, gentle stiffness, and soft hammer."""
    n = max(1, int(round(duration * SR)))
    t = np.arange(n, dtype=np.float64) / SR
    f0 = midi_to_hz(pitch)
    reg = float(np.clip((pitch - 36.0) / 48.0, 0.0, 1.0))
    B = 0.000045 + 0.00018 * (reg ** 1.6)
    base_decay = 0.44 + 0.92 * (reg ** 1.15)
    bright = 0.50 + 0.45 * velocity
    detune_hz = 0.22 + 0.38 * reg

    tone = np.zeros(n, dtype=np.float64)
    max_h = min(9, int((SR * 0.34) / max(f0, 20.0)))
    for k in range(1, max_h + 1):
        fk = k * f0 * math.sqrt(1.0 + B * k * k)
        if fk > 5600.0:
            break
        amp = (1.0 / (k ** (1.82 - 0.32 * bright))) * math.exp(-0.24 * (k - 1) * (1.2 - bright))
        if k == 2:
            amp *= 1.10
        elif k == 3:
            amp *= 0.85
        dec = base_decay * (k ** 1.16)
        env = 0.70 * np.exp(-t * dec) + 0.30 * np.exp(-t * dec * 0.32)
        p1 = 2.0 * np.pi * fk * t + rng.uniform(0.0, 2.0 * np.pi)
        p2 = 2.0 * np.pi * (fk + detune_hz * (0.55 + 0.14 * k)) * t + rng.uniform(0.0, 2.0 * np.pi)
        tone += amp * env * (0.58 * np.sin(p1) + 0.42 * np.sin(p2))

    # Very subtle felt hammer body warmth (kept quiet so it never mimics footsteps)
    thump_n = min(n, int(0.036 * SR))
    if thump_n > 32:
        noise = rng.standard_normal(thump_n)
        nf = np.fft.rfftfreq(thump_n, 1.0 / SR)
        resp = np.exp(-0.5 * ((nf - (280.0 + 340.0 * reg)) / 220.0) ** 2)
        thump = np.fft.irfft(np.fft.rfft(noise) * resp, n=thump_n)
        thump /= max(1e-6, np.std(thump))
        tt = np.arange(thump_n) / SR
        thump *= np.exp(-tt * 82.0) * (1.0 - np.exp(-tt * 360.0))
        tone[:thump_n] += thump * (0.024 * velocity)

    tone *= 1.0 - np.exp(-t * (105.0 + 65.0 * velocity))
    rel = min(n, int(0.18 * SR))
    tone[-rel:] *= np.cos(np.linspace(0.0, np.pi * 0.5, rel)) ** 2
    return tone * velocity


def harp_note(pitch: float, duration: float, velocity: float, rng: np.random.Generator) -> np.ndarray:
    """Translucent sunlit concert harp with gentle finger-pluck attack and shimmering sustain."""
    n = max(1, int(round(duration * SR)))
    t = np.arange(n, dtype=np.float64) / SR
    f0 = midi_to_hz(pitch)
    reg = float(np.clip((pitch - 48.0) / 36.0, 0.0, 1.0))

    tone = np.zeros(n, dtype=np.float64)
    harmonics = [
        (1, 1.00, 0.88 + 0.52 * reg),
        (2, 0.42, 1.75 + 0.90 * reg),
        (3, 0.19, 2.95 + 1.35 * reg),
        (4, 0.08, 4.70 + 1.75 * reg),
        (5, 0.035, 7.00 + 2.10 * reg),
    ]
    for k, amp, dec in harmonics:
        fk = k * f0 * (1.0 + 0.00011 * k * k)
        if fk > 6800.0:
            break
        ph = 2.0 * np.pi * fk * t + rng.uniform(0.0, 2.0 * np.pi)
        sym = 1.0 + 0.022 * np.sin(2.0 * np.pi * (3.0 + 0.35 * k) * t)
        tone += amp * np.exp(-t * dec) * sym * np.sin(ph)

    pluck_n = min(n, int(0.018 * SR))
    if pluck_n > 24:
        pnoise = rng.standard_normal(pluck_n)
        pf = np.fft.rfftfreq(pluck_n, 1.0 / SR)
        presp = np.exp(-0.5 * ((pf - min(2200.0, 2.1 * f0)) / 460.0) ** 2)
        pluck = np.fft.irfft(np.fft.rfft(pnoise) * presp, n=pluck_n)
        pluck /= max(1e-6, np.std(pluck))
        pt = np.arange(pluck_n) / SR
        pluck *= np.exp(-pt * 155.0) * (1.0 - np.exp(-pt * 650.0))
        tone[:pluck_n] += pluck * (0.026 * velocity)

    tone *= 1.0 - np.exp(-t * 250.0)
    fade_n = min(n, int(0.14 * SR))
    tone[-fade_n:] *= np.cos(np.linspace(0.0, np.pi * 0.5, fade_n)) ** 2
    return tone * velocity


def wooden_flute_note(
    pitch: float,
    duration: float,
    velocity: float,
    rng: np.random.Generator,
    prev_pitch: float | None = None,
) -> np.ndarray:
    """Warm, expressive breathy wooden flute / mellow alto recorder lead voice."""
    n = max(1, int(round(duration * SR)))
    t = np.arange(n, dtype=np.float64) / SR
    f_target = midi_to_hz(pitch)

    # Gentle legato pitch glide from previous note or soft 25-cent upward scoop on phrase starts
    if prev_pitch is not None and abs(pitch - prev_pitch) <= 9:
        f_start = midi_to_hz(prev_pitch)
        glide = np.exp(-t / 0.042)
        f_inst = f_target + (f_start - f_target) * glide
    else:
        f_start = f_target * (2.0 ** (-22.0 / 1200.0))
        glide = np.exp(-t / 0.055)
        f_inst = f_target + (f_start - f_target) * glide

    # Delayed natural singing vibrato (~4.8 Hz, blooms smoothly after 0.16s)
    vib_rate = float(rng.uniform(4.65, 5.05))
    vib_env = smoothstep((t - 0.12) / 0.24)
    vib_depth = 0.0052 * vib_env
    f_inst = f_inst * (1.0 + vib_depth * np.sin(2.0 * np.pi * vib_rate * t))
    phase = 2.0 * np.pi * np.cumsum(f_inst) / SR + rng.uniform(0.0, 2.0 * np.pi)

    # Delicate acoustic concert flute harmonic profile (pure airy fundamental + soft woody 2nd)
    tone = (
        1.00 * np.sin(phase)
        + 0.17 * np.sin(2.0 * phase + 0.25)
        + 0.042 * np.sin(3.0 * phase + 0.6)
        + 0.010 * np.sin(4.0 * phase)
    )

    # Delicate airy breath chiff around the fundamental & 1.8-3.6 kHz
    breath = rng.standard_normal(n)
    bf = np.fft.rfftfreq(n, 1.0 / SR)
    bresp = (
        0.48 * np.exp(-0.5 * ((bf - f_target) / max(220.0, f_target * 0.55)) ** 2)
        + 0.52 * np.exp(-0.5 * ((bf - 2550.0) / 1050.0) ** 2)
    )
    breath = np.fft.irfft(np.fft.rfft(breath) * bresp, n=n)
    breath /= max(1e-6, np.std(breath))
    chiff_env = 0.68 * np.exp(-t * 15.0) + 0.32
    tone += breath * chiff_env * 0.072

    # Expressive breath envelope (soft swell in, gentle lyrical taper out)
    att = min(0.14, duration * 0.32)
    rel = min(0.26, duration * 0.38)
    env = np.ones(n, dtype=np.float64)
    a_n = max(1, int(round(att * SR)))
    r_n = max(1, int(round(rel * SR)))
    env[:a_n] *= np.sin(np.linspace(0.0, np.pi * 0.5, a_n)) ** 1.8
    env[-r_n:] *= np.cos(np.linspace(0.0, np.pi * 0.5, r_n)) ** 2.0
    # Subtle phrasing arc across sustained notes (gentle diminuendo on long peaks)
    if duration > 0.45:
        env *= 0.84 + 0.16 * np.sin(np.linspace(0.18, np.pi * 0.82, n))

    return tone * env * velocity


def celesta_note(pitch: float, duration: float, velocity: float, rng: np.random.Generator) -> np.ndarray:
    """Delicate crystalline sunlit celesta / glass-harp harmonic sparkle."""
    n = max(1, int(round(duration * SR)))
    t = np.arange(n, dtype=np.float64) / SR
    f0 = midi_to_hz(pitch)
    tone = np.zeros(n, dtype=np.float64)
    for ratio, amp, dec in [(1.000, 1.00, 0.85), (2.001, 0.22, 1.80), (2.998, 0.065, 3.20), (4.015, 0.025, 5.00)]:
        fk = f0 * ratio
        if fk > 8800.0:
            break
        ph = 2.0 * np.pi * fk * t + rng.uniform(0.0, 2.0 * np.pi)
        shimmer = 1.0 + 0.035 * np.sin(2.0 * np.pi * 2.2 * t)
        tone += amp * np.exp(-t * dec) * shimmer * np.sin(ph)
    tone *= 1.0 - np.exp(-t * 160.0)
    fade_n = min(n, int(0.18 * SR))
    tone[-fade_n:] *= np.cos(np.linspace(0.0, np.pi * 0.5, fade_n)) ** 2
    return tone * velocity


def chamber_string_voice(
    pitch: float,
    duration: float,
    attack_s: float,
    release_s: float,
    level: float,
    rng: np.random.Generator,
    cello: bool = False,
) -> np.ndarray:
    """Lush stereo chamber-string / warm bowed cello voice."""
    n = max(1, int(round(duration * SR)))
    t = np.arange(n, dtype=np.float64) / SR
    f0 = midi_to_hz(pitch)

    detunes = (-6.0, -1.8, 2.0, 6.2) if not cello else (-3.5, 0.0, 3.6)
    pans = (-0.52, -0.16, 0.16, 0.52) if not cello else (-0.18, 0.0, 0.18)
    harmonics = (
        [(1, 1.00), (2, 0.34), (3, 0.11), (4, 0.035)]
        if not cello
        else [(1, 1.00), (2, 0.44), (3, 0.17), (4, 0.065), (5, 0.022)]
    )

    stereo = np.zeros((n, 2), dtype=np.float64)
    for cents, pan in zip(detunes, pans):
        fv = f0 * (2.0 ** (cents / 1200.0))
        vib_rate = float(rng.uniform(0.22, 0.36) if not cello else rng.uniform(4.2, 4.7))
        vib_depth = (0.0020 if not cello else 0.0032) * (1.0 - np.exp(-t * 1.1))
        vib_ph = (vib_depth / (2.0 * np.pi * vib_rate)) * (1.0 - np.cos(2.0 * np.pi * vib_rate * t))
        base = 2.0 * np.pi * fv * (t + vib_ph) + rng.uniform(0.0, 2.0 * np.pi)
        v = np.zeros(n, dtype=np.float64)
        for k, ha in harmonics:
            if k * fv > 3000.0:
                break
            v += ha * np.sin(k * base)
        v *= 0.91 + 0.09 * np.sin(2.0 * np.pi * rng.uniform(0.16, 0.26) * t + rng.uniform(0.0, 6.28))
        ang = (pan + 1.0) * math.pi * 0.25
        stereo[:, 0] += v * math.cos(ang)
        stereo[:, 1] += v * math.sin(ang)

    stereo /= len(detunes)
    env = np.ones(n, dtype=np.float64)
    a_n = min(n, max(1, int(round(attack_s * SR))))
    r_n = min(n, max(1, int(round(release_s * SR))))
    env[:a_n] *= np.sin(np.linspace(0.0, np.pi * 0.5, a_n)) ** 2
    env[-r_n:] *= np.cos(np.linspace(0.0, np.pi * 0.5, r_n)) ** 2
    return stereo * (env[:, None] * level)


def build_hall_ir(seconds: float = 2.8, seed: int = 20260) -> np.ndarray:
    """Warm, frequency-damped 3-band stereo hall impulse response."""
    rng = np.random.default_rng(seed)
    n = int(round(seconds * SR))
    t = np.arange(n, dtype=np.float64) / SR
    freq = np.fft.rfftfreq(n, 1.0 / SR)

    ir = np.zeros((n, 2), dtype=np.float64)
    bands = [
        (75.0, 580.0, 1.85, 0.50),
        (520.0, 2000.0, 2.75, 0.36),
        (1850.0, 4800.0, 4.60, 0.14),
    ]
    pre_delay = smoothstep((t - 0.016) / 0.040)
    for ch in range(2):
        tail = np.zeros(n, dtype=np.float64)
        for flo, fhi, dec, w in bands:
            noise = rng.standard_normal(n)
            hp = 1.0 - np.exp(-((freq / flo) ** 2))
            lp = 1.0 / np.sqrt(1.0 + (freq / fhi) ** 4)
            sig = np.fft.irfft(np.fft.rfft(noise) * hp * lp, n=n)
            sig /= max(1e-6, np.std(sig))
            tail += w * sig * np.exp(-t * dec)
        ir[:, ch] = tail * pre_delay

    for delay_s, gl, gr in [
        (0.017, 0.22, 0.08),
        (0.026, 0.09, 0.20),
        (0.039, 0.15, 0.10),
        (0.054, 0.08, 0.14),
        (0.071, 0.10, 0.08),
    ]:
        idx = int(round(delay_s * SR))
        if idx < n:
            ir[idx, 0] += gl
            ir[idx, 1] += gr

    fade_n = int(0.32 * SR)
    ir[-fade_n:] *= np.linspace(1.0, 0.0, fade_n)[:, None]
    energy = math.sqrt(float(np.sum(ir ** 2)) * 0.5)
    ir /= max(1e-6, energy) * 1.12
    return ir


def convolve_cyclic_hall(stereo: np.ndarray, ir: np.ndarray, wet: float = 0.28) -> np.ndarray:
    """Exact circular stereo convolution on the 32.000s loop so reverb wraps seamlessly."""
    n = len(stereo)
    ir_pad = np.zeros((n, 2), dtype=np.float64)
    ir_pad[:len(ir)] = ir
    sig_f = np.fft.rfft(stereo, axis=0)
    ir_f = np.fft.rfft(ir_pad, axis=0)
    rev = np.fft.irfft(sig_f * ir_f, n=n, axis=0)
    return (1.0 - wet) * stereo + wet * rev


def compose_sunspan_bed() -> np.ndarray:
    """Render the exact 32.000s cohesive stereo acoustic BGM for 《巡日桥》 (Sunspan)."""
    rng = np.random.default_rng(709)

    dry_bus = np.zeros((FRAMES, 2), dtype=np.float64)
    wet_bus = np.zeros((FRAMES, 2), dtype=np.float64)

    # 12 bars (4 beats/bar @ 90 BPM = 2.6667s/bar, 32.000s total)
    # Each entry: (start_beat, dur_beats, bass_midi, pad_midis, harp_arp_midis, piano_chord, intensity)
    harmony = [
        # Bar 0 (0.00 - 2.67s): Dmaj9 - sunrise opening, gentle walk
        (0.0,  4.0, 38, [57, 62, 66, 64], [50, 57, 62, 66, 69, 66, 62, 57], [50, 57, 64, 66], 0.72),
        # Bar 1 (2.67 - 5.33s): Bm7 -> Gmaj7 - arriving & cranking first windlass (open mid-range)
        (4.0,  2.0, 35, [54, 59, 62, 69], [47, 54, 59, 62],                 [47, 54, 62],     0.64),
        (6.0,  2.0, 43, [55, 59, 62, 66], [43, 50, 55, 59],                 [43, 55, 62],     0.68),
        # Bar 2 (5.33 - 8.00s): A6sus4 -> Dmaj9 - Sun-Fan locks open & Courier runs onto Sunspan bridge!
        (8.0,  1.0, 45, [57, 62, 64],     [45, 52],                         [45, 57, 62],     0.78),
        (9.0,  3.0, 38, [57, 62, 66, 69], [50, 57, 62, 66, 69, 73],         [50, 57, 64, 66], 0.88),
        # Bar 3 (8.00 - 10.67s): F#m7 -> Bm9 - gliding across the sandstone plaza
        (12.0, 2.0, 42, [57, 61, 64, 69], [54, 57, 61, 64],                 [54, 61, 64],     0.85),
        (14.0, 2.0, 47, [57, 61, 62, 66], [47, 54, 59, 61],                 [47, 57, 62],     0.84),
        # Bar 4 (10.67 - 13.33s): Gmaj9 -> A9sus4 - turning the golden armillary mirror (rising anticipation)
        (16.0, 2.0, 43, [55, 59, 62, 66], [43, 50, 57, 59],                 [43, 55, 62, 66], 0.84),
        (18.0, 2.0, 45, [57, 62, 64, 67], [45, 52, 57, 62],                 [45, 55, 62, 64], 0.90),
        # Bar 5 (13.33 - 16.00s): Dmaj9/F# -> Gmaj9 - MIRROR LOCKS & 3 STEPPING STONES RISE!
        (20.0, 2.0, 42, [57, 62, 64, 66], [50, 57, 62, 66],                 [50, 57, 64, 66], 0.96),
        (22.0, 2.0, 43, [59, 62, 66, 69], [43, 55, 59, 66],                 [43, 55, 62, 66], 0.92),
        # Bar 6 (16.00 - 18.67s): Bm9 -> Gmaj9 - buoyant stepping-stone leaps across the estuary
        (24.0, 2.0, 47, [54, 57, 61, 62], [47, 54, 61, 62],                 [47, 57, 62],     0.86),
        (26.0, 2.0, 43, [55, 59, 62, 66], [43, 50, 59, 62],                 [43, 55, 62],     0.88),
        # Bar 7 (18.67 - 21.33s): Em9 -> A11 - pre-climax harmonic lift toward Sun Tower!
        (28.0, 2.0, 40, [55, 59, 62, 66], [40, 47, 55, 62],                 [40, 55, 62, 66], 0.92),
        (30.0, 2.0, 45, [57, 62, 64, 69], [45, 52, 57, 64],                 [45, 55, 62, 64], 1.00),
        # Bar 8 (21.33 - 24.00s): Dmaj9 - GRAND SUN TOWER CLIMAX & BEACON IGNITION!
        (32.0, 4.0, 38, [57, 62, 64, 66, 69], [50, 57, 62, 66, 69, 73, 74, 78], [50, 57, 62, 66, 69], 1.12),
        # Bar 9 (24.00 - 26.67s): Gmaj9/D -> Dmaj9 - luminous sunset resolution (24s-25s hold)
        (36.0, 2.0, 38, [55, 59, 62, 66], [50, 55, 59, 66],                 [50, 55, 62, 66], 0.90),
        (38.0, 2.0, 38, [57, 62, 64, 66], [50, 57, 62, 66],                 [50, 57, 62, 66], 0.82),
        # Bar 10 (26.67 - 29.33s): Bm9 -> Gmaj9 - peaceful sunset epilogue
        (40.0, 2.0, 35, [54, 57, 61, 62], [47, 54, 59, 62],                 [47, 54, 62],     0.74),
        (42.0, 2.0, 43, [55, 59, 62, 66], [43, 50, 55, 62],                 [43, 55, 62],     0.72),
        # Bar 11 (29.33 - 32.00s): Em9 -> A9sus4 - warm seamless turnaround back to Bar 0
        (44.0, 2.0, 40, [55, 59, 62, 66], [40, 47, 55, 59],                 [40, 55, 62],     0.72),
        (46.0, 2.0, 45, [57, 62, 64, 67], [45, 52, 57, 62],                 [45, 55, 62, 64], 0.74),
    ]

    # 1. Bowed Cello Bass & Warm Chamber Strings (intimate dawn -> lush bridge/mirror -> soaring finale!)
    for start_b, dur_b, bass, pads, _, _, inten in harmony:
        t0 = start_b * BEAT
        dur_s = dur_b * BEAT + 0.55
        # Keep Bars 0-1 intimate (piano & harp lead), let strings bloom at Bar 2 (5.33s) & soar at Bar 8 (21.33s)
        pad_arc = 0.52 if start_b < 8.0 else (0.78 if start_b < 20.0 else (0.94 if start_b < 32.0 else (1.08 if start_b < 36.0 else 0.68)))
        cello_sig = chamber_string_voice(
            bass, dur_s, attack_s=0.34, release_s=0.54,
            level=0.130 * inten * (0.78 if start_b < 8.0 else 1.0), rng=rng, cello=True
        )
        add_cyclic_stereo(wet_bus, t0, cello_sig, 0.72)
        add_cyclic_stereo(dry_bus, t0, cello_sig, 0.28)

        for idx, p in enumerate(pads):
            pad_sig = chamber_string_voice(
                p, dur_s + 0.25, attack_s=0.62, release_s=0.72,
                level=(0.056 * inten * pad_arc) / math.sqrt(len(pads) / 3.0), rng=rng, cello=False
            )
            add_cyclic_stereo(wet_bus, t0 + 0.04 * idx, pad_sig, 0.86)
            add_cyclic_stereo(dry_bus, t0 + 0.04 * idx, pad_sig, 0.14)

    # 2. Continuous Flowing Concert Harp Arpeggios (sunlit water ripples connecting every bar)
    for start_b, dur_b, _, _, arp, _, inten in harmony:
        n_steps = int(round(dur_b * 2))  # flowing 8th-note ripples (every 0.333s)
        for s_idx in range(n_steps):
            pitch = arp[s_idx % len(arp)]
            if s_idx >= len(arp) and s_idx % 2 == 1:
                pitch += 12
            beat_pos = start_b + s_idx * 0.5
            jitter = float(rng.uniform(-0.005, 0.006))
            accent = 1.10 if (s_idx % 4 == 0) else (0.94 if (s_idx % 2 == 0) else 0.78)
            vel = float(np.clip(0.66 * inten * accent, 0.36, 0.96))
            note = harp_note(pitch, duration=1.95, velocity=vel, rng=rng)
            pan = -0.34 + 0.68 * ((pitch - 45.0) / 34.0)
            pan = float(np.clip(pan, -0.45, 0.45))
            add_cyclic_panned(dry_bus, beat_pos * BEAT + jitter, note, 0.142, pan)
            add_cyclic_panned(wet_bus, beat_pos * BEAT + jitter, note, 0.155, pan * 0.85)

    # 3. Warm Acoustic Felt Piano (warm chord swells + intimate opening & counter-melody)
    for start_b, dur_b, _, _, _, chord, inten in harmony:
        t0 = start_b * BEAT
        for i, p in enumerate(chord):
            roll = i * 0.026 + float(rng.uniform(0.0, 0.004))
            vel = float(np.clip(0.58 * inten * (0.92 + 0.05 * i), 0.34, 0.88))
            note = felt_piano_note(p, duration=dur_b * BEAT + 0.80, velocity=vel, rng=rng)
            pan = -0.22 + 0.14 * i
            add_cyclic_panned(dry_bus, t0 + roll, note, 0.145, pan)
            add_cyclic_panned(wet_bus, t0 + roll, note, 0.115, pan)

    # Singing Felt Piano melody notes (opening sunrise phrase + luminous echoes)
    piano_melody = [
        # Bar 0 (0.0 - 2.67s): warm singing sunrise motif
        (0.5,  66, 1.3, 0.78), (1.5,  69, 1.2, 0.82), (2.5,  71, 1.1, 0.80), (3.5,  69, 1.3, 0.74),
        # Bar 1 (2.67 - 5.33s): gentle breathing answer during windlass turn
        (4.5,  66, 1.6, 0.64), (6.5,  67, 1.4, 0.68), (7.5,  69, 1.0, 0.72),
        # Bar 2-3 (5.33 - 10.67s): soft supportive upper bell tones beneath flute
        (9.0,  74, 1.8, 0.70), (12.0, 73, 1.6, 0.64), (14.0, 74, 1.6, 0.66),
        # Bar 4-5 (10.67 - 16.00s): rising toward mirror lock & shining on Bar 5
        (16.0, 71, 1.4, 0.68), (18.0, 73, 1.6, 0.74), (20.0, 78, 2.2, 0.86), (22.0, 74, 1.8, 0.76),
        # Bar 6-7 (16.00 - 21.33s): lively stepping-stone counter-spark
        (24.0, 73, 1.4, 0.68), (26.0, 71, 1.5, 0.70), (28.0, 74, 1.5, 0.74), (30.0, 76, 1.8, 0.82),
        # Bar 8 (21.33 - 24.00s): Sun Tower radiant piano peak
        (32.0, 78, 2.6, 0.94), (33.5, 81, 2.4, 0.90), (35.0, 74, 2.2, 0.82),
        # Bar 9-11 (24.00 - 32.00s): gentle sunset epilogue resolving to dawn
        (36.0, 71, 2.0, 0.72), (38.0, 69, 2.2, 0.68),
        (40.5, 66, 1.8, 0.62), (42.5, 67, 1.8, 0.62),
        (44.5, 66, 1.6, 0.60), (46.5, 64, 1.8, 0.64),
    ]
    for beat_pos, pitch, dur_b, vel in piano_melody:
        note = felt_piano_note(pitch, duration=dur_b * BEAT + 0.50, velocity=vel, rng=rng)
        add_cyclic_panned(dry_bus, beat_pos * BEAT, note, 0.185, 0.08)
        add_cyclic_panned(wet_bus, beat_pos * BEAT, note, 0.145, 0.12)

    # 4. Expressive Breathy Wooden Flute Lead (delicate acoustic balance over piano & harp)
    # Format: (beat, pitch, dur_beats, vel, legato_from_prev)
    flute_phrases = [
        # Phrase A (Bar 2-3, 5.33-10.67s): Enters as Sun-Fan locks open & Courier glides over the bridge!
        (8.5,  69, 0.55, 0.62, False),
        (9.0,  74, 1.45, 0.78, True),
        (10.5, 76, 0.55, 0.74, True),
        (11.0, 78, 1.05, 0.82, True),
        (12.0, 76, 0.95, 0.76, True),
        (13.0, 73, 1.05, 0.70, True),
        (14.0, 74, 1.85, 0.74, True),
        # Phrase B (Bar 4-5, 10.67-16.00s): Mirror turn anticipation -> radiant lock-on lift!
        (16.5, 71, 0.95, 0.66, False),
        (17.5, 74, 0.55, 0.70, True),
        (18.0, 76, 1.45, 0.76, True),
        (19.5, 78, 0.55, 0.80, True),
        (20.0, 81, 1.95, 0.84, True),  # Soaring A5 right at 13.33s mirror lock!
        (22.0, 78, 0.95, 0.76, True),
        (23.0, 74, 1.05, 0.72, True),
        # Phrase C (Bar 6-7, 16.00-21.33s): Playful crossing across the stepping stones -> pre-climax climb!
        (24.5, 71, 0.95, 0.70, False),
        (25.5, 74, 0.55, 0.72, True),
        (26.0, 78, 1.45, 0.78, True),
        (27.5, 76, 0.55, 0.74, True),
        (28.0, 74, 1.00, 0.76, True),
        (29.0, 76, 1.00, 0.78, True),
        (30.0, 78, 1.00, 0.82, True),
        (31.0, 79, 1.05, 0.85, True),
        # Phrase D (Bar 8-9, 21.33-26.67s): GRAND SUN TOWER CLIMAX & warm golden sigh!
        (32.0, 81, 1.95, 0.88, True),  # Luminous A5 at 21.33s!
        (34.0, 78, 0.95, 0.80, True),
        (35.0, 74, 1.05, 0.76, True),
        (36.0, 76, 1.45, 0.70, True),
        (37.5, 74, 2.30, 0.66, True),
        # Phrase E (Bar 11, 29.33-32.00s): Soft breathy whisper leading home to dawn
        (45.5, 71, 0.95, 0.52, False),
        (46.5, 69, 1.45, 0.50, True),
    ]
    prev_p = None
    for beat_pos, pitch, dur_b, vel, leg in flute_phrases:
        note = wooden_flute_note(
            pitch, duration=dur_b * BEAT + 0.08, velocity=vel, rng=rng,
            prev_pitch=(prev_p if leg else None)
        )
        add_cyclic_panned(dry_bus, beat_pos * BEAT, note, 0.095, -0.10)
        add_cyclic_panned(wet_bus, beat_pos * BEAT, note, 0.125, -0.06)
        prev_p = pitch

    # 5. Sunlit Celesta Harmonics (magical sparkles at Mirror Lock Bar 5 & Sun Tower Finale Bar 8)
    celesta_events = [
        # Bar 0 gentle dawn glint
        (2.0,  86, 0.48,  0.30),
        # Bar 5 (13.33s) Mirror beam lock & rising stone pedestals!
        (20.0, 86, 0.76,  0.22), (20.5, 81, 0.68,  0.34),
        (21.0, 78, 0.64, -0.20), (21.5, 86, 0.72,  0.28),
        (22.5, 90, 0.66, -0.28), (23.25, 86, 0.60, 0.18),
        # Bar 8 (21.33s) Grand Sun Tower Beacon Climax!
        (32.0, 86, 0.90, -0.18), (32.5, 90, 0.86,  0.24),
        (33.0, 93, 0.82, -0.28), (33.5, 86, 0.74,  0.30),
        (34.5, 90, 0.68,  0.12), (36.0, 86, 0.60, -0.16),
        (38.0, 81, 0.52,  0.14),
    ]
    for beat_pos, pitch, vel, pan in celesta_events:
        note = celesta_note(pitch, duration=2.4, velocity=vel, rng=rng)
        add_cyclic_panned(dry_bus, beat_pos * BEAT, note, 0.088, pan)
        add_cyclic_panned(wet_bus, beat_pos * BEAT, note, 0.125, pan)

    # 6. Cyclic 3-band stereo hall convolution reverb (100% seamless loop!)
    ir = build_hall_ir(seconds=2.8, seed=20260)
    hall = convolve_cyclic_hall(wet_bus, ir, wet=0.68)
    mix = dry_bus + hall

    # 7. Gentle mastering EQ:
    #    - Clean sub-rumble (<36 Hz)
    #    - Warm acoustic chest (+1.4 dB around 130 Hz)
    #    - Subtle SFX pocket (-2.0 dB around 2.6 kHz so footsteps & brass clicks stay crystal-clear!)
    #    - Silky air roll-off above 8.2 kHz
    spec = np.fft.rfft(mix, axis=0)
    freqs = np.fft.rfftfreq(FRAMES, 1.0 / SR)
    hp = 1.0 / np.sqrt(1.0 + (36.0 / np.maximum(freqs, 1.0)) ** 6)
    lp = 1.0 / np.sqrt(1.0 + (freqs / 8200.0) ** 6)
    warmth = 1.0 + 0.16 * np.exp(-0.5 * ((freqs - 135.0) / 85.0) ** 2)
    sfx_pocket = 1.0 - 0.21 * np.exp(-0.5 * ((freqs - 2650.0) / 1100.0) ** 2)
    bed = np.fft.irfft(spec * (hp * lp * warmth * sfx_pocket)[:, None], n=FRAMES, axis=0)

    # Gentle warm soft-clip & exact RMS mastering (0.070 RMS -> lush, cohesive, balanced under SFX)
    bed = np.tanh(bed * 1.15) / 1.15
    rms = float(np.sqrt(np.mean(bed ** 2)) + 1e-12)
    peak = float(np.max(np.abs(bed)) + 1e-12)
    bed *= min(0.070 / rms, 0.78 / peak)
    return bed.astype(np.float32)
