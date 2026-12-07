"""A 24 fps picture edit to the user's original, continuous reference soundtrack."""
from bisect import bisect_right

FPS=24
FRAMES=1329
STOP=1140
PRINT=1194
RAIN_MACRO_IN=36*FPS


def media_path(out, still_life=False, memories=False, *, traces=False):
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
    (808,"fringe",0),(816,"black",0),(841,"glass",0),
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


def shot(frame):
    start,name,version=CUTS[bisect_right(STARTS,frame)-1]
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
