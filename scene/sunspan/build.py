"""Bundle the illustrated Sunspan level into a local, self-contained HTML."""
from pathlib import Path
import argparse

SOURCE = Path(__file__).resolve().parent
OUTPUT = SOURCE.parents[1] / "output" / "sunspan"
PLAYER = OUTPUT / "sunspan.html"
AUDIO_PACK = SOURCE.parents[1] / ".local" / "sunspan-audio" / "reference.json"


def build(use_reference=False):
    OUTPUT.mkdir(parents=True, exist_ok=True)
    scripts = ("level", "motion", "atlas", "stonework", "machines", "courier", "estuary", "daylight", "lighting", "showcase", "view", "score", "sound", "play")
    source = "\n".join((SOURCE / f"{name}.js").read_text(encoding="utf-8") for name in scripts)
    audio = AUDIO_PACK.read_text(encoding="ascii") if use_reference else "null"
    source = f"const referenceAudio = {audio};\n" + source
    template = (SOURCE / "page.html").read_text(encoding="utf-8")
    PLAYER.write_text(template.replace("/* SUNSPAN_SCRIPTS */", source), encoding="utf-8")
    return PLAYER


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--reference", type=Path, help="Use the local bridge film for music and interaction sounds")
    cli.add_argument("--music", type=Path, help="Local 1440p desert-travel reference")
    cli.add_argument("--foley", type=Path, help="Local 1080p bridge reference")
    cli.add_argument("--reference-audio", action="store_true", help="Reuse the saved local reference soundtrack and foley")
    args = cli.parse_args()
    if args.reference and (args.music or args.foley):
        cli.error("Choose one bridge reference or the older pair of sources")
    if bool(args.music) != bool(args.foley):
        cli.error("Pass both local references together")
    if args.reference or args.music:
        from reference_audio import prepare
        prepare(args.reference or args.music, args.reference or args.foley, AUDIO_PACK,
                single_reference=bool(args.reference))
    print(build(use_reference=bool(args.reference or args.music or args.reference_audio)))
