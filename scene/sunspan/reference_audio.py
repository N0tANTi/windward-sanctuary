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


def add_lush_tail(stereo: np.ndarray, decay_s: float = 0.85, wet: float = 0.22) -> np.ndarray:
    """Convolve softly with a warm, smooth stereo shimmer IR so pure chord slices sustain
    fluidly without any rhythmic pulsing or splice dips."""
    ir_len = round(decay_s * SR)
    rng = np.random.default_rng(1042)
    t = np.linspace(0, 1, ir_len, dtype=np.float32)
    env = (np.power(1.0 - t, 2.8) * np.minimum(1.0, t / 0.03))[:, None]
    ir = rng.normal(0.0, 1.0, size=(ir_len, 2)).astype(np.float32) * env
    # Warm lowpass on IR (<2.6 kHz)
    n_fft = 1 << (len(stereo) + ir_len - 1).bit_length()
    freqs = np.fft.rfftfreq(n_fft, 1.0 / SR)
    lp = (1.0 / np.sqrt(1.0 + (freqs / 2600.0) ** 4))[:, None]
    ir_f = np.fft.rfft(ir, n=n_fft, axis=0) * lp
    ir_energy = float(np.sqrt(np.mean(np.abs(ir_f) ** 2)) + 1e-9)
    ir_f /= ir_energy
    sig_f = np.fft.rfft(stereo, n=n_fft, axis=0)
    rev = np.fft.irfft(sig_f * ir_f, n=n_fft, axis=0)[:len(stereo)].astype(np.float32)
    return (1.0 - wet) * stereo + wet * rev


def paulstretch_pad(stereo: np.ndarray, target_dur: float, seed: int = 42, win_size: int = 8192) -> np.ndarray:
    """Create a silky, beatless stereo ambient cloud from a clean tonal slice using
    stereo-coherent PaulStretch (shared random phase preserves original stereo width)."""
    out_len = round(target_dur * SR)
    in_len = len(stereo)
    out_hop = win_size // 4
    win = np.hanning(win_size).astype(np.float32)
    rng = np.random.default_rng(seed)
    n_frames = max(2, int(np.ceil((out_len + win_size) / out_hop)))
    max_in_start = max(1, in_len - win_size)
    out = np.zeros((n_frames * out_hop + win_size, 2), dtype=np.float32)
    wsum = np.zeros(len(out), dtype=np.float32)
    n_bins = win_size // 2 + 1
    for i in range(n_frames):
        # Smooth ping-pong traversal across the clean tonal slice so there is never an edge seam
        u = i / max(1, n_frames - 1)
        pos = 1.0 - abs(2.0 * ((u * 1.5) % 1.0) - 1.0)
        start = int(round(pos * (max_in_start - 1)))
        seg = stereo[start:start + win_size] * win[:, None]
        spec = np.fft.rfft(seg, axis=0)
        # Preserve magnitude & L/R phase difference while randomizing absolute phase
        rand_phi = np.exp(1j * rng.uniform(0.0, 2.0 * np.pi, size=n_bins)).astype(np.complex64)
        base_phase = np.exp(-1j * np.angle(spec[:, 0] + spec[:, 1] + 1e-12)).astype(np.complex64)
        rot = (base_phase * rand_phi)[:, None]
        stretched = np.fft.irfft(spec * rot, n=win_size, axis=0).astype(np.float32) * win[:, None]
        at = i * out_hop
        out[at:at + win_size] += stretched
        wsum[at:at + win_size] += win ** 2
    res = out[:out_len] / np.maximum(wsum[:out_len, None], 1e-8)
    return silky_polish(res, high_cut=5400.0, low_cut=46.0, gentle_declick=False)


def build_clean_bed(full: np.ndarray) -> np.ndarray:
    """Assemble an exact 32.000s, 100% footstep-free BGM loop strictly from the three
    stationary, zero-thump musical passages of the reference video:
      - 5.96 - 8.30s (2.34s): pure dreamy harp/piano sustain (character standing still!)
      - 30.88 - 32.50s (1.62s): pure shimmering mirror harmonic chord
      - 35.18 - 37.86s (2.68s): pure soaring Sun Tower climax chord
    Completely skips 0.0-5.90s where Figure 2's runner footsteps ("du-du-du") are baked in,
    and weaves natural original harp/chord phrases with silky stereo-coherent ambient clouds
    so the 32s score breathes effortlessly with zero rhythmic looping.
    """
    def cut(start, dur):
        a = round(start * SR)
        return full[a:a + round(dur * SR)].copy()

    def clean_slice(start, dur, target_rms, hi=7000):
        raw = silky_polish(cut(start, dur), high_cut=hi, low_cut=44.0, gentle_declick=False)
        return rms_match(raw, target_rms)

    # Original zero-footstep musical phrases from the reference track
    p_harp_a = clean_slice(5.96, 2.34, 0.068, hi=7000)   # pure harp/piano motif
    p_harp_b = clean_slice(6.14, 2.16, 0.064, hi=6600)   # softer harp answer
    p_mir    = clean_slice(30.88, 1.62, 0.072, hi=6800)  # mirror harmonic glow
    p_fin    = clean_slice(35.18, 2.68, 0.088, hi=7800)  # soaring Sun Tower finale chord!

    # Silky, beatless stereo ambient clouds derived strictly from the same 3 clean passages
    c_still_1 = rms_match(paulstretch_pad(p_harp_a[round(0.28 * SR):], 5.20, seed=11), 0.059)
    c_still_2 = rms_match(paulstretch_pad(p_harp_a[round(0.18 * SR):], 5.60, seed=23), 0.060)
    c_still_3 = rms_match(paulstretch_pad(p_harp_b[round(0.15 * SR):], 5.00, seed=37), 0.062)
    c_mir     = rms_match(paulstretch_pad(p_mir,                       4.00, seed=53), 0.070)
    c_fin     = rms_match(paulstretch_pad(p_fin[round(0.35 * SR):],    4.80, seed=71), 0.078)
    c_outro   = rms_match(paulstretch_pad(p_harp_a[round(0.22 * SR):], 6.80, seed=89), 0.060)

    # Organic 32.000s cinematic arc aligned to Sunspan's gameplay (sum ~34.4s before exact 32s wrap):
    #  0.00 -  6.4s : opening harp motif dissolving into warm sunrise cloud (quiet during wheel hold!)
    #  6.40 - 12.1s : gentle second harp motif as bridge lifts + serene float across the bridge
    # 11.20 - 15.9s : shimmering mirror harmonic bloom (mirror aligns ~13.0s)
    # 14.80 - 21.1s : unhurried harp motif + gliding cloud across stepping stones
    # 20.10 - 26.4s : soaring Sun Tower finale chord blooming on tower arrival (~21.65s / 22.07s)
    # 25.30 - 32.0s : warm receding cloud looping seamlessly into 0.0s
    parts = [
        p_harp_a,  c_still_1,
        p_harp_b,  c_still_2,
        p_mir,     c_mir,
        p_harp_a,  c_still_3,
        p_fin,     c_fin,
        p_harp_b,  c_outro,  p_harp_a,
    ]
    xfades = [
        1.10,
        1.05, 1.05,
        0.95, 0.90,
        1.05, 1.05,
        1.00, 1.15,
        1.15, 1.10, 1.10,
    ]
    joined = crossfade_join(parts, xfades)
    target_n = 32 * SR
    if len(joined) < target_n + SR:
        raise RuntimeError(f"clean bed too short: {len(joined) / SR:.3f}s")
    bed = add_lush_tail(joined[:target_n + SR].copy(), decay_s=0.95, wet=0.20)[:target_n]
    ramp = np.linspace(0, np.pi / 2, SR, dtype=np.float32)[:, None]
    bed[-SR:] = bed[-SR:] * np.cos(ramp) + bed[:SR] * np.sin(ramp)
    bed *= min(0.065 / float(np.sqrt(np.mean(bed ** 2))), 0.76 / float(np.max(np.abs(bed))))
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
        from sunspan_bgm import compose_sunspan_bed
        full = decode(music, 0, 38.05)
        bed = compose_sunspan_bed()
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
