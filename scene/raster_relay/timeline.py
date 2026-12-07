"""Four design frames per column, six columns per second. A dot extends a cut."""
from bisect import bisect_right
from dataclasses import dataclass
from math import ceil


DESIGN_FPS = 24
DELIVERY_FPS = 60
DELIVERY_FRAMES = 1854
DURATION = DELIVERY_FRAMES / DELIVERY_FPS
DESIGN_FRAMES = ceil(DURATION * DESIGN_FPS)
BPM = 174

# Each entry names a layout, an ink and optionally a Blender camera (0–11).
# An exclamation mark switches to black stock. The visible accents are independent
# of the duotone used to print the photographs.
EDIT = """
sweep/wine     drag/ice      blocks/sky/2    readout/mint    drag/lime       drag/green
drag/pink      arrows/pink/0 glass/teal/9    sweep/green     .               tiles/ice/8
arrows/blue/3  iris/ice/5    frame/blue/8    fold/mint/9     drag/orange     burst/gold
frame/green/0  iris/green/0  tiles/rose/10   ring/lime/1     iris/pink/11    readout/!mint
tiles/mint/10  fold/blue/1   frame/sky/6     burst/!wine     sweep/rose      drag/blue
drag/gold      drag/mint     frame/mint/4    drag/sky        sweep/blue      burst/blue
readout/!teal  tiles/mint/1  iris/gold/5     arrows/mint/10  glass/teal/8    fold/rose/6
burst/!pink    frame/!ice/3  ring/blue/0     blocks/lime/2   tiles/sky/7     frame/wine/10
frame/rose/9   blocks/wine/5 tiles/lime/3    tiles/pink/1    sweep/pink      ring/gold/2
.              blocks/rose/3 .              burst/sky       .               drag/blue
drag/ice       drag/green    frame/ice/8     blocks/orange/4 drag/wine       burst/!teal
burst/!mint    .             ring/teal/10    .               sweep/pink      fold/lime/6
.              drag/black    burst/lime      blocks/ice/1    frame/green/7   blocks/wine/9
drag/mint      drag/rose     burst/!pink     drag/!blue      glass/ice/9     burst/wine
ring/pink/7    .             tiles/teal/8    sweep/blue      blocks/wine/1   .
blocks/rose/6  iris/mint/11  sweep/blue      drag/blue       burst/!pink     frame/wine/4
arrows/lime/0  tiles/gold/10 fold/sky/8      .               tiles/green/11  arrows/teal/2
.              burst/!blue   sweep/teal      readout/orange  drag/mint       tiles/green/9
drag/black     burst/pink    frame/lime/8    blocks/teal/5   iris/gold/6     tiles/teal/0
frame/pink/5   burst/blue    glass/rose/9    readout/wine    drag/sky        sweep/rose
sweep/sky      arrows/green/8 readout/rose   readout/!blue   glass/mint/6    fold/gold/7
.              ring/wine/2   frame/pink/1    arrows/wine/4   .               blocks/blue/0
fold/blue/10   glass/!lime/9 sweep/mint     drag/gold       blocks/gold/6   tiles/wine/5
drag/rose      tiles/rose/7  blocks/!teal/8  iris/mint/6     .               burst/gold
burst/rose     fold/mint/6   .               frame/teal/2    readout/wine    drag/sky
blocks/sky/8   drag/lime     sweep/pink      burst/green     .               glass/orange/5
frame/pink/4   tiles/blue/1  sweep/mint      blocks/mint/10  burst/!rose     glass/pink/7
tiles/blue/8   drag/wine     tiles/rose/4    burst/wine      ring/lime/1     glass/blue/8
.              fold/wine/10  iris/sky/5      burst/!wine     frame/mint/0    tiles/teal/11
drag/green     arrows/mint/0 .               sweep/blue      drag/pink       blocks/pink/1
glass/!gold/7  burst/!mint   feedback/!teal/8 feedback/!sky/1 feedback/!pink/0 feedback/!rose/5
""".strip()

LAYOUTS = ("drag", "sweep", "blocks", "readout", "arrows", "glass", "frame", "fold",
           "burst", "iris", "tiles", "ring", "feedback")

# Four print colours: ink, shadow, second spot colour and occasional mark.
INKS = {
    "wine":   ("ab033a","280a1b","111313","ff89ba"),
    "rose":   ("ed85b0","482536","122051","f6de36"),
    "pink":   ("e9349e","3a0b35","172bbf","a4ffae"),
    "orange": ("ef4b14","3e190e","1734be","ffdca2"),
    "gold":   ("ebd822","352d0a","131417","f14ca2"),
    "lime":   ("c4ff28","344423","6719cc","ff73ae"),
    "green":  ("24f955","173a26","6b19d0","172215"),
    "mint":   ("52e7ae","073f36","131619","ef80b7"),
    "teal":   ("209f94","073e39","121417","7affa8"),
    "sky":    ("42bce5","174c60","273ac7","eb72aa"),
    "ice":    ("b8c8da","283245","2343cb","58dfb2"),
    "blue":   ("2337cb","16184a","111319","ef50a1"),
    "black":  ("222423","080a0a","512374","ef5f9d"),
}


@dataclass(frozen=True)
class Cut:
    frame: int
    layout: str
    ink: str
    plate: int
    dark: bool


def edit():
    cuts = []
    for second, row in enumerate(EDIT.splitlines()):
        slots = row.split()
        assert len(slots) == 6, (second, slots)
        for col, slot in enumerate(slots):
            if slot == ".":
                continue
            layout, ink, *camera = slot.split("/")
            name = ink.lstrip("!")
            assert layout in LAYOUTS and name in INKS
            # Keep the observed edit close to its mark, then lock it to the
            # nearest eighth or sixteenth on the synthesized drum clock.
            mark=second*DESIGN_FPS + col*4
            eighth=DESIGN_FPS*60/BPM/2
            beat_mark=round(mark/eighth)*eighth
            if abs(beat_mark-mark)>1.35:
                beat_mark=round(2*mark/eighth)*eighth/2
            cuts.append(Cut(round(beat_mark), layout, name,
                            int(camera[0]) if camera else (second*3+col)%12, ink.startswith("!")))
    assert all(a.frame < b.frame for a,b in zip(cuts,cuts[1:]))
    return cuts


CUTS = edit()
STARTS = [cut.frame for cut in CUTS]


def exposure(frame):
    i = bisect_right(STARTS, frame) - 1
    end = STARTS[i+1] if i+1 < len(STARTS) else DESIGN_FRAMES
    return i, (frame - STARTS[i]) / (end - STARTS[i])
