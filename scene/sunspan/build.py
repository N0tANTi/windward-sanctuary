"""Bundle the illustrated Sunspan level into a local, self-contained HTML."""
from pathlib import Path

SOURCE = Path(__file__).resolve().parent
OUTPUT = SOURCE.parents[1] / "output" / "sunspan"
PLAYER = OUTPUT / "sunspan.html"


def build():
    OUTPUT.mkdir(parents=True, exist_ok=True)
    scripts = ("level", "atlas", "stonework", "machines", "courier", "view", "sound", "play")
    source = "\n".join((SOURCE / f"{name}.js").read_text(encoding="utf-8") for name in scripts)
    template = (SOURCE / "page.html").read_text(encoding="utf-8")
    PLAYER.write_text(template.replace("/* SUNSPAN_SCRIPTS */", source), encoding="utf-8")
    return PLAYER


if __name__ == "__main__":
    print(build())
