"""Prepare a loop and short foley samples from the two local reference mixes."""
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


def short_effect(recording, start, seconds, peak):
    # Estimate the local sustained music on either side, and attenuate it in
    # each time-frequency bin. Transients remain from the supplied recording.
    size, hop = 1024, 256
    window = np.hanning(size)
    begin = round(start * SR)
    length = round(seconds * SR)
    clip = recording[begin:begin+length]
    floor_clips = [recording[begin-SR//3:begin-1000],
                   recording[begin+length+1000:begin+length+SR//3]]
    floor_frames = np.concatenate([np.lib.stride_tricks.sliding_window_view(s, size)[::hop]
                                   for s in floor_clips])
    floor = np.median(np.abs(np.fft.rfft(floor_frames*window)), axis=0)
    padded = np.pad(clip, (size, size))
    out = np.zeros_like(padded)
    weights = np.zeros_like(padded)
    for i in range(0, len(padded)-size+1, hop):
        spectrum = np.fft.rfft(padded[i:i+size]*window)
        ratio = 1 - 1.28*floor/np.maximum(np.abs(spectrum), 1e-7)
        part = np.fft.irfft(spectrum*np.clip(ratio, .055, 1))
        out[i:i+size] += part*window
        weights[i:i+size] += window**2
    cut = out[size:size+length]/weights[size:size+length]
    t = np.arange(length)/SR
    cut *= np.minimum(1, t/.004)*np.minimum(1, (seconds-t)/min(.065, seconds*.24))
    cut *= peak/max(1e-6, np.max(np.abs(cut)))
    sink = io.BytesIO()
    with wave.open(sink, "wb") as wav:
        wav.setparams((1, 2, SR, 0, "NONE", "not compressed"))
        wav.writeframes(np.rint(cut*32767).astype("<i2").tobytes())
    return encode_bytes(sink.getvalue())


def soften_baked_impacts(bed):
    """Lower isolated impacts in the stereo mix before scheduling the live foley."""
    size, hop = 2048, 512
    window = np.hanning(size)
    padded = np.pad(bed, ((size, size), (0, 0)))
    frames = np.lib.stride_tricks.sliding_window_view(padded, size, axis=0)[::hop]
    out = np.zeros_like(padded)
    weights = np.zeros(len(padded))
    for start in range(0, len(frames), 96):
        stop = min(start+96, len(frames))
        # Use one gain for both channels to retain the original stereo image.
        indices = np.clip(np.arange(start-7, stop+7), 0, len(frames)-1)
        bins = np.fft.rfft(frames[indices]*window, axis=-1)
        level = np.abs(bins).mean(axis=1)
        sustained = np.median(np.lib.stride_tricks.sliding_window_view(level, 15, axis=0), axis=-1)
        gain = np.clip(1.6*sustained/np.maximum(level[7:-7], 1e-6), .31, 1)
        clean = np.fft.irfft(bins[7:-7]*gain[:, None, :])*window
        for i, frame in enumerate(clean, start):
            at = i*hop
            out[at:at+size] += frame.T
            weights[at:at+size] += window**2
    return out[size:size+len(bed)]/weights[size:size+len(bed), None]


def prepare(music: Path, foley: Path, destination: Path, *, single_reference=False):
    # The original wheel starts at 9.06 s. A 4.15 s offset places it alongside
    # the replay's first crank. The last second crossfades into the loop head.
    if single_reference:
        bed = soften_baked_impacts(decode(music, 4.15, 32))
    else:
        bed = decode(music, 22, 36).copy()
    ramp = np.linspace(0, np.pi/2, SR)[:, None]
    bed[-SR:] = bed[-SR:]*np.cos(ramp) + bed[:SR]*np.sin(ramp)
    bed *= min(.073/np.sqrt(np.mean(bed**2)), .78/np.max(np.abs(bed)))
    music_loop = subprocess.check_output(["ffmpeg", "-v", "error", "-f", "f32le", "-ar", str(SR),
        "-ac", "2", "-i", "pipe:0", "-f", "ogg", "-c:a", "libopus", "-b:a", "160k", "pipe:1"],
        input=bed.astype("<f4").tobytes())
    recording = decode(foley, 0, 37).mean(axis=1)
    cuts = {
        "sole1": (13.123, .115, .094), "sole2": (13.459, .129, .098),
        "jump": (13.892, .148, .082), "land": (24.551, .235, .164),
        "ratchet": (9.061, 2.54, .196), "turn": (10.346, .34, .146),
        "lock": (12.107, .33, .18), "align": (30.225, .68, .155),
        "home": (32.666, 1.05, .162), "return": (23.84, .22, .12)
    }
    pack = {name: short_effect(recording, *params) for name, params in cuts.items()}
    pack["bed"] = encode_bytes(music_loop)
    destination.parent.mkdir(parents=True, exist_ok=True)
    temp = destination.with_suffix(".tmp")
    temp.write_text(json.dumps(pack, separators=(",", ":")), encoding="ascii")
    temp.replace(destination)
