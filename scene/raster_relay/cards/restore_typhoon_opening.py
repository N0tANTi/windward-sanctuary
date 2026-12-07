"""Join the original short's opening to the Eyeline card relay without re-encoding."""

import tempfile
from fractions import Fraction
from pathlib import Path

import av

ROOT = Path(__file__).resolve().parents[3] / "output/raster_relay/flip-side/typhoon"
# First delivered frame of the card relay (zero-based), a closed GOP in both masters.
VIDEO_JOIN = Fraction(373, 60)


def audio_overlap(path):
    """Index the last few complete AAC packets before the first relay picture."""
    overlap = {}
    with av.open(path) as source:
        for packet in source.demux(audio=0):
            if packet.pts is None:
                continue
            start = packet.pts * packet.time_base
            end = start + packet.duration * packet.time_base
            if end > VIDEO_JOIN:
                break
            if start >= VIDEO_JOIN - Fraction(1, 4):
                overlap[end] = bytes(packet)
    return overlap


def join_masters(opening, body, output):
    # The second decoder window inherits the first window's overlap. Change to
    # the body immediately after a common packet, while only the song is playing.
    old, new = audio_overlap(opening), audio_overlap(body)
    common = [end for end in old.keys() & new.keys() if old[end] == new[end]]
    if not common:
        raise ValueError("No common AAC window at the card relay in these masters.")
    joins = {"video": VIDEO_JOIN, "audio": max(common)}
    with av.open(opening) as first, av.open(body) as second, av.open(
        output, "w", options={"movflags": "+faststart"}
    ) as target:
        tracks = {}
        for kind in joins:
            head = first.streams.get(**{kind: 0})[0]
            tail = second.streams.get(**{kind: 0})[0]
            if head.codec_context.extradata != tail.codec_context.extradata:
                raise ValueError(f"Incompatible {kind} streams in the two masters.")
            tracks[kind] = target.add_stream_from_template(head)
        for source, is_opening in ((first, True), (second, False)):
            has_keyframe = False
            for packet in source.demux(source.streams.video[0], source.streams.audio[0]):
                if packet.pts is None:
                    continue
                kind = packet.stream.type
                time = packet.pts * packet.time_base
                if kind == "video" and time == VIDEO_JOIN:
                    has_keyframe = packet.is_keyframe
                if (time < joins[kind]) == is_opening:
                    packet.stream = tracks[kind]
                    target.mux(packet)
            if not has_keyframe:
                raise ValueError("Expected a video keyframe at the card relay.")


def main():
    dest = ROOT / "original-opening"
    dest.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=dest) as tmp:
        outputs = []
        for suffix in ("", " - Music Only"):
            movie = Path(tmp) / f"Flip Side - Original Opening{suffix}.mp4"
            join_masters(
                ROOT / "short" / f"Flip Side - Typhoon Short{suffix}.mp4",
                ROOT / "eyeline" / f"Flip Side - Eyeline{suffix}.mp4",
                movie,
            )
            outputs.append(movie)
        for movie in outputs:
            movie.replace(dest / movie.name)
            print(dest / movie.name)


if __name__ == "__main__":
    main()
