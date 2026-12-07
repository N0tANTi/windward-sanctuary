"""A 24 fps picture edit to the user's original, continuous reference soundtrack."""
from bisect import bisect_right
from enum import IntEnum

FPS=24
FRAMES=1329
STOP=1140
PRINT=1194
RAIN_MACRO_IN=36*FPS
GLASS_LEAD_IN=841


class TraceEdit(IntEnum):
    NONE=0
    LONG_TAKE=1
    INTERCUT=2
    FLOWER_PRINT=3


def add_trace_options(parser):
    parser.add_argument("--traces", dest="traces", action="store_const", const=TraceEdit.LONG_TAKE,
                        default=TraceEdit.NONE, help="Use the continuous rain-glass exposure from 36 seconds.")
    parser.add_argument("--intercut", dest="traces", action="store_const", const=TraceEdit.INTERCUT,
                        help="Intercut the drops with the still life, the window and an optical afterimage.")
    parser.add_argument("--flower-print", dest="traces", action="store_const", const=TraceEdit.FLOWER_PRINT,
                        help="Intercut the drops with a flat photographic study of a pressed cosmos and its stain.")


def media_path(out, still_life=False, memories=False, *, traces=False):
    if traces==TraceEdit.FLOWER_PRINT:
        return out/"flower-print"/"flat"/"复写·雨声（花印修订版）.mp4"
    if traces==TraceEdit.INTERCUT:
        return out/"intercut"/"复写·雨声（交错版）.mp4"
    if traces:
        return out/"traces"/"复写·雨声（雨痕版）.mp4"
    if memories:
        return out/"memories"/"复写·雨声（回忆版）.mp4"
    if still_life:
        return out/"still-life"/"复写·雨声（静物版）.mp4"
    return out/"复写·雨声.mp4"

# Repeated shots sample the same objects at different distances.
CUTS=[
    (0,"bank",0),(10,"hub",0),(20,"wire",1),(33,"black",0),
    (56,"rain",1),(69,"black",0),(120,"deck",0),(233,"hub",0),
    (273,"rain",0),(324,"black",0),(398,"veil",0),(476,"rain",1),
    (515,"black",0),(633,"hub",1),(677,"dust",0),(692,"rain",0),
    (736,"black",0),(763,"black",0),(776,"hub",0),(784,"black",0),
    (808,"fringe",0),(816,"black",0),(GLASS_LEAD_IN,"glass",0),
    (863,"ember",0),(876,"deck",1),(892,"wire",0),(906,"rain",1),
    (913,"salt",1),(925,"hub",0),(932,"veil",1),(940,"rain",0),
    (949,"bank",2),(957,"hub",1),(967,"dust",0),(973,"glass",1),
    (980,"salt",0),(984,"wire",2),(993,"deck",1),(996,"veil",0),
    (1005,"rain",1),(1016,"fringe",2),(1023,"hub",1),(1031,"salt",0),
    (1040,"glass",1),(1047,"wire",0),(1056,"ember",1),(1065,"deck",1),
    (1073,"bank",2),(1084,"rain",1),(1092,"slit",1),(1103,"glass",0),
    (1110,"hub",0),(1118,"dust",2),(1128,"veil",0),
    (STOP,"deck",0),(PRINT,"touch",0),(1310,"black",0),
]
STARTS=[s for s,_,_ in CUTS]

# The close approach and contact play across the bass accent at frame 992.
# The brighter attack at 1040 cuts away only after the joined drop has settled.
INTERCUT=[
    (RAIN_MACRO_IN,"drops",0),
    (897,"hub",1),
    (927,"rain",0),
    (949,"drops",0),
    (969,"veil",0),
    (980,"drops",1),
    (1040,"hub",0),
    (1052,"veil",0),
    (1068,"rain",1),
    (1085,"drops",0),
]
INTERCUT_STARTS=[s for s,_,_ in INTERCUT]

FLOWER_CUTS=[
    (RAIN_MACRO_IN,"drops",0),
    (897,"letter",0),
    (936,"drops",0),
    (960,"letter",1),
    (980,"drops",1),
    (1040,"letter",2),
    (1093,"drops",0),
]
FLOWER_STARTS=[s for s,_,_ in FLOWER_CUTS]


def shot(frame, traces=TraceEdit.NONE):
    cuts,starts=CUTS,STARTS
    # The revised flower edit cuts from the moving glass straight to the drops.
    if traces==TraceEdit.FLOWER_PRINT and GLASS_LEAD_IN<=frame<RAIN_MACRO_IN:
        return "glass",0,(frame-GLASS_LEAD_IN)/FPS
    if traces and RAIN_MACRO_IN<=frame<STOP:
        if traces==TraceEdit.FLOWER_PRINT:
            cuts,starts=FLOWER_CUTS,FLOWER_STARTS
        elif traces==TraceEdit.INTERCUT:
            cuts,starts=INTERCUT,INTERCUT_STARTS
        else:
            return "drops",0,(frame-RAIN_MACRO_IN)/FPS
    start,name,version=cuts[bisect_right(starts,frame)-1]
    return name,version,(frame-start)/FPS


def words(frame):
    if 36<=frame<120 and shot(frame)[0]=="black":
        lines=[("昨晚，",39,101,16,.88)]
        if frame>=69:
            lines.append(("我给你听了一场雨。",39,138,16,1.))
        return lines
    if 311<=frame<388:
        lines=[("你说，",37,101,16,.85)]
        if frame>=333:
            lines.append(("玻璃很凉。",37,138,16,1.))
        return lines
    if 526<=frame<619:
        return [("可我只录了声音。",40,132,16,1.)]
    if 740<=frame<839 and shot(frame)[0]=="black":
        return [(s,42,78+i*28,16,1.-.15*i) for i,(s,k) in enumerate(
            [("再听一次。",740),("再听一次。",763),("　听一次。",790),("　　一次。",816)]) if frame>=k]
    return []
