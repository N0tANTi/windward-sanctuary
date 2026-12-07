"""The count is an edit decision shared by the movement, counter and soundtrack."""
from bisect import bisect_right

FPS = 24
FRAMES = 1104
COUNT_IN = 276
STRIDE = 21
LANDINGS = [COUNT_IN + i*STRIDE + 17 for i in range(8)]
PORTRAIT = 684
REVERSE = 852

# A different exposure for each source: photographed pasture, electronic trace,
# optical instrument and black intertitle.
CUTS = [
    (0,"pupil"), (12,"contact"), (18,"relay"), (24,"raster"), (31,"black"),
    (88,"black"), (147,"walk"), (218,"black"), (COUNT_IN,"count"),
    (444,"tape"), (459,"black"), (505,"gate"), (578,"contact"), (590,"pupil"),
    (602,"relay"), (612,"raster"), (621,"tape"), (628,"pupil"), (636,"black"),
    (PORTRAIT,"portrait"), (REVERSE,"reverse"), (960,"black"),
]
STARTS = [f for f,name in CUTS]


def shot(frame):
    i=bisect_right(STARTS,frame)-1
    return CUTS[i][1],frame-STARTS[i]


def caption(frame):
    # Coordinates are in the character generator's 384 × 288 address space.
    # No subtitles over the seven-second animal gaze.
    if 35<=frame<83:
        return [("第九只羊",145,128,22,1.),("受《仿生人会梦见电子羊吗？》启发",90,171,12,.68)]
    if 93<=frame<147:
        return [("昨晚，梦见什么了？",38,102,16,1.)]
    if 159<=frame<211:
        return [("一群羊。",44,199,16,.93)]
    if 220<=frame<276:
        lines=[("有几只？",40,87,16,.80)]
        if frame>=241:
            lines.append(("我数到八。",40,141,16,1.))
        return lines
    if 466<=frame<505:
        return [("仪器记下了九只。",41,120,16,1.)]
    if 518<=frame<574:
        return [("最后那只，没有跳。",40,204,16,1.)]
    if 646<=frame<684:
        return [("它在做什么？",40,128,16,1.)]
    if 904<=frame<951:
        return [("后来，我醒了。",37,203,16,.91)]
    if 983<=frame<1080:
        return [("它呢？",167,140,16,min(1.,(frame-983)/9.,(1080-frame)/15.))]
    return []
