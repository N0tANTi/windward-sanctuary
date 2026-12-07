"""Replace the last human duet's ring and the closing title with a café reaction."""

import argparse
import heapq
import subprocess
import tempfile
from fractions import Fraction
from pathlib import Path

import av
import moderngl
from build_cards import DESIGN_FPS, FULLSCREEN, HERE
from build_typhoon import BEAT, DEST, Music
from build_typhoon_eyeline import EyelineCut
from typhoon_short_audio import ShortMusic

FPS = 60
FIRST = 1723  # first delivered picture of the human duet, at beat 76
TOTAL = 1960


class CafeCut(EyelineCut):
    def __init__(self, archive, width, music):
        super().__init__(archive, width, music)
        self.cafe_program = self.gl.program(
            vertex_shader=FULLSCREEN, fragment_shader=(HERE / "cafe_end.frag").read_text()
        )
        self.cafe_program["drawing"] = 11
        self.cafe_quad = self.gl.vertex_array(self.cafe_program, [])

    def put(self, key, *args, **kwargs):
        if key == "pull" and self.starts[self.which] == 76:
            return
        super().put(key, *args, **kwargs)

    def ring_out(self, a, b, local, u):
        self.art["cafe"].use(11)
        self.cafe_program["elapsed"] = local * BEAT
        self.cafe_quad.render(moderngl.TRIANGLES, vertices=3)
        self.words("eye of the typhoon", 0.043, 0.932, 42, "#f6e9dc", "georgiai.ttf")
        self.words("KENSUKE USHIO", 0.829, 0.940, 31, "#e9cfca", "consolab.ttf")


def render_coda(movie, archive, song, work):
    cut = CafeCut(archive, 1920, ShortMusic(Music(song, work)))
    cmd = [
        "ffmpeg",
        "-v",
        "error",
        "-f",
        "rawvideo",
        "-pix_fmt",
        "rgb24",
        "-s",
        "1920x1080",
        "-r",
        str(FPS),
        "-i",
        "pipe:0",
        "-vf",
        "scale=out_color_matrix=bt709,format=yuv420p",
        "-c:v",
        "libx264",
        "-crf",
        "17",
        "-preset",
        "veryfast",
        "-threads",
        "8",
        "-colorspace",
        "bt709",
        "-color_primaries",
        "bt709",
        "-color_trc",
        "bt709",
        str(movie),
    ]
    with subprocess.Popen(cmd, stdin=subprocess.PIPE) as proc:
        previous = -1
        pixels = b""
        try:
            for frame in range(FIRST, TOTAL):
                design_frame = frame * DESIGN_FPS // FPS
                if design_frame != previous:
                    pixels = cut.frame(design_frame)
                    previous = design_frame
                proc.stdin.write(pixels)
        finally:
            proc.stdin.close()
        if proc.wait():
            raise RuntimeError("Café coda encoding failed.")


def video_packets(approved, coda):
    # This edit point ends on a complete set of B-frame dependencies. Keep the
    # prefix in decode order; reject variants that reference pictures past it.
    boundary = Fraction(FIRST, FPS)
    count = 0
    for packet in approved.demux(video=0):
        if packet.pts is None:
            continue
        if (packet.pts * packet.time_base < boundary) != (count < FIRST):
            raise ValueError("The approved master has a different GOP at the duet.")
        if count < FIRST:
            yield packet
        count += 1
    if count != TOTAL:
        raise ValueError("Expected the 32.67-second original-opening master.")
    for packet in coda.demux(video=0):
        if packet.pts is not None:
            offset = boundary / packet.time_base
            if offset.denominator != 1:
                raise ValueError("Ending timestamp cannot be represented exactly.")
            packet.pts += offset.numerator
            packet.dts += offset.numerator
            yield packet


def assemble(approved, coda, output):
    with (
        av.open(approved) as head,
        av.open(approved) as soundtrack,
        av.open(coda) as tail,
        av.open(output, "w", options={"movflags": "+faststart"}) as target,
    ):
        source = head.streams.video[0]
        if source.codec_context.extradata != tail.streams.video[0].codec_context.extradata:
            raise ValueError("The ending and original video have different H.264 configurations.")
        tracks = {
            "video": target.add_stream_from_template(source),
            "audio": target.add_stream_from_template(soundtrack.streams.audio[0]),
        }
        audio = (p for p in soundtrack.demux(audio=0) if p.dts is not None)
        for packet in heapq.merge(video_packets(head, tail), audio, key=lambda p: p.dts * p.time_base):
            packet.stream = tracks[packet.stream.type]
            target.mux(packet)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path)
    parser.add_argument("song", type=Path)
    args = parser.parse_args()
    dest = DEST / "cafe"
    dest.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=dest) as tmp:
        work = Path(tmp)
        coda = work / "coda.mp4"
        render_coda(coda, args.archive, args.song, work)
        outputs = []
        for suffix in ("", " - Music Only"):
            approved = DEST / "original-opening" / f"Flip Side - Original Opening{suffix}.mp4"
            movie = work / f"Flip Side - Cafe{suffix}.mp4"
            assemble(approved, coda, movie)
            outputs.append(movie)
        for movie in outputs:
            movie.replace(dest / movie.name)
            print(dest / movie.name)


if __name__ == "__main__":
    main()
