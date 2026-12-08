"""Prepare a crystal-clear musical loop and surgical foley samples from the local reference."""
import base64
import io
import json
from pathlib import Path
import subprocess
import wave

import numpy as np

SR = 48000


def decode(path, start, duration):
    args = ["ffmpeg", "-v", "error", "-ss", str(start), "-i", str(path), "-t", str(duration),
            "-vn", "-ar", str(SR), "-ac", "2", "-f", "f32le", "pipe:1"]
    raw = subprocess.check_output(args)
    samples = np.frombuffer(raw, "<f4").reshape(-1, 2)
    if len(samples) < round(duration * SR) - 48:
        raise ValueError(f"{path.name} is too short at {start}s")
    return samples


def encode_bytes(data):
    return base64.b64encode(data).decode("ascii")


def silky_polish(stereo: np.ndarray, *, high_cut=7200.0, low_cut=38.0, gentle_declick=False) -> np.ndarray:
    """Zero-phase mastering polish that removes sub-rumble and AAC fizz while keeping
    piano/harp harmonics crystal clear and free of watery HPSS artifacts.
    """
    n = len(stereo)
    n_fft = 1 << (n - 1).bit_length()
    spec = np.fft.rfft(stereo, n=n_fft, axis=0)
    freqs = np.fft.rfftfreq(n_fft, 1.0 / SR)

    hp = 1.0 / np.sqrt(1.0 + (low_cut / np.maximum(freqs, 1.0)) ** 6)
    lp = 1.0 / np.sqrt(1.0 + (freqs / high_cut) ** 6)
    # Softly tame 3-5 kHz compression grit while keeping warmth and upper shimmer clean.
    grit_dip = 1.0 - 0.16 * np.exp(-0.5 * ((freqs - 3800.0) / 1400.0) ** 2)
    out = np.fft.irfft(spec * (hp * lp * grit_dip)[:, None], n=n_fft, axis=0)[:n].astype(np.float32)

    if gentle_declick:
        size, hop = 2048, 512
        win = np.hanning(size).astype(np.float32)
        padded = np.pad(out, ((size, size), (0, 0)))
        frames = np.lib.stride_tricks.sliding_window_view(padded, size, axis=0)[::hop]
        stft = np.fft.rfft(frames * win[None, None, :], axis=-1)
        mag = np.abs(stft).mean(axis=1)
        f_bins = np.fft.rfftfreq(size, 1.0 / SR)
        pad_t = 3
        mag_t = np.pad(mag, ((pad_t, pad_t), (0, 0)), mode="edge")
        med = np.median(np.lib.stride_tricks.sliding_window_view(mag_t, 7, axis=0), axis=-1)
        ratio = np.clip((1.60 * med) / np.maximum(mag, 1e-7), 0.35, 1.0)
        hi_w = np.clip((f_bins - 1100.0) / 1100.0, 0.0, 1.0)[None, :]
        mask = 1.0 - hi_w * (1.0 - ratio)
        mask = 0.25 * np.roll(mask, -1, axis=1) + 0.50 * mask + 0.25 * np.roll(mask, 1, axis=1)
        cleaned = np.fft.irfft(stft * mask[:, None, :], axis=-1) * win[None, None, :]
        res = np.zeros_like(padded)
        wsum = np.zeros(len(padded), dtype=np.float32)
        for i in range(len(frames)):
            at = i * hop
            res[at:at + size] += cleaned[i].T
            wsum[at:at + size] += win ** 2
        out = (res / np.maximum(wsum[:, None], 1e-8))[size:size + n]
    return out


def crossfade_join(parts, xfades):
    """Join stereo segments with smooth equal-power Hann crossfades (seconds)."""
    out = parts[0].copy()
    for part, xf in zip(parts[1:], xfades):
        n = round(xf * SR)
        u = np.linspace(0, 1, n, dtype=np.float32)[:, None]
        s = 0.5 - 0.5 * np.cos(np.pi * u)
        tail = out[-n:] * np.sqrt(1.0 - s) + part[:n] * np.sqrt(s)
        out = np.concatenate([out[:-n], tail, part[n:]], axis=0)
    return out


def rms_match(arr, target):
    r = float(np.sqrt(np.mean(arr ** 2) + 1e-12))
    return arr * (target / r)


def retain_music(stereo):
    """Keep sustained tonal ridges in a mixed gameplay recording.

    A common stereo mask keeps the reference panorama. A short broadband
    hit has little energy at the same frequencies in neighbouring frames.
    """
    size, hop, radius = 2048, 384, 8
    win = np.hanning(size)
    padded = np.pad(stereo, ((size, size), (0, 0)), mode="reflect")
    frames = np.lib.stride_tricks.sliding_window_view(padded, size, axis=0)[::hop]
    spectrum = np.fft.rfft(frames * win, axis=-1).astype(np.complex64)
    mag = np.abs(spectrum).mean(axis=1)
    across_time = np.pad(mag, ((radius, radius), (0, 0)), mode="edge")
    result = np.zeros_like(padded)
    weights = np.zeros(len(padded))
    for i in range(0, len(frames), 64):
        chunk = mag[i:i+64]
        history = across_time[i:i+len(chunk)+2*radius]
        steady = np.median(np.lib.stride_tricks.sliding_window_view(history, 2*radius+1, axis=0), axis=-1)
        bands = np.pad(chunk, ((0, 0), (8, 8)), mode="edge")
        wide = np.median(np.lib.stride_tricks.sliding_window_view(bands, 17, axis=1), axis=-1)
        mask = steady**2 / (steady**2 + (2.5*wide)**2 + 1e-12)
        mask *= np.minimum(1, 1.5*steady / np.maximum(chunk, 1e-7))
        clean = np.fft.irfft(spectrum[i:i+len(chunk)] * mask[:, None, :], n=size, axis=-1)
        for j, frame in enumerate(clean):
            at = (i+j)*hop
            result[at:at+size] += (frame*win).T
            weights[at:at+size] += win**2
    return result[size:size+len(stereo)] / weights[size:size+len(stereo), None]


def build_clean_bed(full: np.ndarray) -> np.ndarray:
    """Assemble the 32-second reference arrangement and attenuate production foley."""
    def cut(start, dur):
        a = round(start * SR)
        return full[a:a + round(dur * SR)].copy()

    # These are mixed gameplay passages, including a run and a wheel.
    p_open   = rms_match(silky_polish(cut(5.35, 2.95), high_cut=7000, gentle_declick=False), 0.068)
    p_mel1   = rms_match(silky_polish(cut(4.18, 4.10), high_cut=7300, gentle_declick=True),  0.072)
    p_mel2   = rms_match(silky_polish(cut(4.18, 4.10), high_cut=7300, gentle_declick=True),  0.070)
    p_mel3   = rms_match(silky_polish(cut(4.30, 3.98), high_cut=7300, gentle_declick=True),  0.072)
    p_mir1   = rms_match(silky_polish(cut(30.68, 1.80), high_cut=6800, gentle_declick=False), 0.075)
    p_mir2   = rms_match(silky_polish(cut(30.78, 1.72), high_cut=6800, gentle_declick=False), 0.072)
    p_build1 = rms_match(silky_polish(cut(4.18, 4.10), high_cut=7500, gentle_declick=True),  0.074)
    p_build2 = rms_match(silky_polish(cut(4.35, 3.92), high_cut=7600, gentle_declick=True),  0.077)
    p_fin1   = rms_match(silky_polish(cut(35.18, 2.82), high_cut=8200, gentle_declick=False), 0.093)
    p_fin2   = rms_match(silky_polish(cut(35.48, 2.52), high_cut=7800, gentle_declick=False), 0.080)
    p_out1   = rms_match(silky_polish(cut(4.18, 4.10), high_cut=7200, gentle_declick=True),  0.070)
    p_out2   = rms_match(silky_polish(cut(4.18, 4.10), high_cut=7200, gentle_declick=True),  0.069)
    p_wrap   = rms_match(silky_polish(cut(5.35, 2.95), high_cut=7000, gentle_declick=False), 0.068)

    # Timeline check:
    # 0.00 -> 2.95 (p_open)
    # + p_mel1  (4.10, xf 0.85) -> 6.20
    # + p_mel2  (4.10, xf 0.90) -> 9.40
    # + p_mel3  (3.98, xf 0.90) -> 12.48
    # + p_mir1  (1.80, xf 0.78) -> starts 11.70, blooms 12.5-13.50! -> 13.50
    # + p_mir2  (1.72, xf 0.72) -> 14.50
    # + p_build1(4.10, xf 0.85) -> 17.75
    # + p_build2(3.92, xf 0.90) -> 20.77
    # + p_fin1  (2.82, xf 0.82) -> starts rising 19.95, FULL SOARING BLOOM 21.0-22.77 -> 22.77
    # + p_fin2  (2.52, xf 0.95) -> sustains warm bloom 22.77-24.34 -> 24.34
    # + p_out1  (4.10, xf 1.00) -> 27.44
    # + p_out2  (4.10, xf 1.00) -> 30.54
    # + p_wrap  (2.95, xf 0.95) -> 32.54 -> exact 32.00s + 1.0s seamless loop crossfade!
    bed = crossfade_join(
        [p_open, p_mel1, p_mel2, p_mel3, p_mir1, p_mir2, p_build1, p_build2, p_fin1, p_fin2, p_out1, p_out2, p_wrap],
        [0.85,   0.90,   0.90,   0.78,   0.72,   0.85,   0.90,     0.82,     0.95,   1.00,   1.00,   0.95]
    )
    bed = retain_music(bed[:32 * SR])
    ramp = np.linspace(0, np.pi / 2, SR, dtype=np.float32)[:, None]
    bed[-SR:] = bed[-SR:] * np.cos(ramp) + bed[:SR] * np.sin(ramp)
    bed *= min(0.082 / float(np.sqrt(np.mean(bed ** 2))), 0.80 / float(np.max(np.abs(bed))))
    return bed


def short_effect(recording, start, seconds, peak, subtract=1.22, floor_pad=0.33, fade_in=0.0025, fade_out_max=0.065, trim_lead=False):
    """Extract a clean transient/foley sample by subtracting surrounding sustained music.
    When trim_lead is True, tightly align the cut so the true impact onset lands within ~3ms
    for frame-accurate A/V sync.
    """
    size, hop = 1024, 256
    window = np.hanning(size)
    begin = round(start * SR)
    length = round(seconds * SR)
    clip = recording[begin:begin + length].copy()
    if subtract > 0:
        pad_n = round(floor_pad * SR)
        a0 = max(0, begin - pad_n)
        a1 = max(a0 + size, begin - 1000)
        b0 = min(len(recording) - size, begin + length + 1000)
        b1 = min(len(recording), begin + length + pad_n)
        floor_clips = [s for s in (recording[a0:a1], recording[b0:b1]) if len(s) >= size]
        floor_frames = np.concatenate([
            np.lib.stride_tricks.sliding_window_view(s, size)[::hop] for s in floor_clips
        ])
        floor = np.median(np.abs(np.fft.rfft(floor_frames * window)), axis=0)
        padded = np.pad(clip, (size, size))
        out = np.zeros_like(padded)
        weights = np.zeros_like(padded)
        for i in range(0, len(padded) - size + 1, hop):
            spectrum = np.fft.rfft(padded[i:i + size] * window)
            ratio = 1 - subtract * floor / np.maximum(np.abs(spectrum), 1e-7)
            part = np.fft.irfft(spectrum * np.clip(ratio, 0.05, 1.0))
            out[i:i + size] += part * window
            weights[i:i + size] += window ** 2
        cut = out[size:size + length] / np.maximum(weights[size:size + length], 1e-8)
    else:
        cut = clip
    if trim_lead:
        env = np.abs(cut)
        pk_val = float(np.max(env))
        # Find first sample crossing 30% of peak, keep 2.5ms pre-roll for crisp zero-latency attack
        onset = int(np.argmax(env > pk_val * 0.30))
        drop = max(0, onset - round(0.0025 * SR))
        if drop > 0 and len(cut) - drop > round(0.075 * SR):
            cut = cut[drop:]
    length = len(cut)
    dur = length / SR
    t = np.arange(length) / SR
    cut *= np.minimum(1.0, t / fade_in) * np.minimum(1.0, (dur - t) / min(fade_out_max, dur * 0.30))
    cut *= peak / max(1e-6, float(np.max(np.abs(cut))))
    sink = io.BytesIO()
    with wave.open(sink, "wb") as wav:
        wav.setparams((1, 2, SR, 0, "NONE", "not compressed"))
        wav.writeframes(np.rint(np.clip(cut, -0.99, 0.99) * 32767).astype("<i2").tobytes())
    return encode_bytes(sink.getvalue())


def prepare(music: Path, foley: Path, destination: Path, *, single_reference=False):
    if single_reference:
        full = decode(music, 0, 38.05)
        bed = build_clean_bed(full)
        recording = full.mean(axis=1)
    else:
        bed = decode(music, 22, 36).copy()
        ramp = np.linspace(0, np.pi / 2, SR)[:, None]
        bed[-SR:] = bed[-SR:] * np.cos(ramp) + bed[:SR] * np.sin(ramp)
        bed *= min(0.076 / float(np.sqrt(np.mean(bed ** 2))), 0.78 / float(np.max(np.abs(bed))))
        recording = decode(foley, 0, 37.5).mean(axis=1)

    music_loop = subprocess.check_output([
        "ffmpeg", "-v", "error", "-f", "f32le", "-ar", str(SR),
        "-ac", "2", "-i", "pipe:0", "-f", "ogg", "-c:a", "libopus", "-b:a", "192k", "pipe:1"
    ], input=bed.astype("<f4").tobytes())

    # Crisp, transient-aligned cuts (start_s, duration_s, peak, subtract, trim_lead)
    cuts = {
        "sole1":   (13.030, 0.105, 0.105, 1.32, True),
        "sole2":   (13.630, 0.105, 0.108, 1.32, True),
        "jump":    (13.928, 0.135, 0.095, 1.28, True),
        "land":    (24.566, 0.205, 0.170, 1.25, True),
        "ratchet": (8.840,  2.650, 0.230, 1.18, False),
        "turn":    (29.152, 0.360, 0.175, 1.22, True),
        "lock":    (12.048, 0.330, 0.215, 1.25, True),
        "align":   (30.180, 1.220, 0.225, 0.65, False),
        "home":    (34.620, 1.650, 0.240, 0.45, False),
        "return":  (31.020, 0.550, 0.140, 0.50, False),
    }
    pack = {
        name: short_effect(recording, start, dur, peak, subtract=sub, trim_lead=trim)
        for name, (start, dur, peak, sub, trim) in cuts.items()
    }
    pack["bed"] = encode_bytes(music_loop)
    destination.parent.mkdir(parents=True, exist_ok=True)
    temp = destination.with_suffix(".tmp")
    temp.write_text(json.dumps(pack, separators=(",", ":")), encoding="ascii")
    temp.replace(destination)
