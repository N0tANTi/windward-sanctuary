"""Picture negative for 复写. Exposure is independent of screen time on reprints."""
from bisect import bisect_right

FPS=24
FRAMES=1104
SURGE=738
AFTERIMAGE=900
TAPS=(12,32,52)
DRIVE_OFF=60
KINDS=("black","bank","veil","salt","wire","fringe","dust","slit","ember")

# (screen frame, plate, starting exposure in seconds, playback rate, printing pass)
CUTS=[
    (0,"bank",0,1,0),(11,"wire",.8,1,0),(18,"veil",2.15,.76,0),
    (27,"salt",.6,1,0),(34,"black",0,1,0),
    (106,"veil",.24,.92,0),(203,"black",0,1,0),
    (250,"fringe",.20,.74,0),(302,"salt",1.1,.55,0),(328,"black",0,1,0),
    (383,"wire",1.1,.88,0),(421,"black",0,1,0),
    (457,"bank",0,1,0),(465,"black",0,1,0),
    (493,"veil",2.15,-.75,1),(501,"black",0,1,0),
    (525,"salt",.60,-.7,1),(531,"black",0,1,0),
    (554,"dust",0,.86,0),(611,"fringe",2.95,-.58,1),
    (655,"black",0,1,0),(708,"slit",1.2,.57,1),
]
BURST=[
    ("ember",12),("bank",9),("wire",8),("slit",8),("dust",7),("fringe",7),
    ("salt",7),("veil",6),("bank",6),("wire",6),("salt",6),("dust",5),
    ("slit",5),("ember",5),("fringe",5),("wire",5),("veil",5),("bank",5),
    ("salt",4),("dust",4),("fringe",4),("slit",4),("wire",4),("veil",4),
    ("ember",4),("bank",4),("dust",4),("wire",4),("salt",4),
]
pos=SURGE
for i,(name,length) in enumerate(BURST):
    CUTS.append((pos,name,.37+(i%7)*.71,1. if i%4 else -.6,1+i%3))
    pos+=length
assert pos<=AFTERIMAGE
if pos<AFTERIMAGE:
    CUTS.append((pos,"veil",2.15,.8,0))
CUTS.extend([(AFTERIMAGE,"slit",0,1,0),(1061,"black",0,1,0)])
STARTS=[row[0] for row in CUTS]


def exposure(frame):
    start,name,offset,speed,version=CUTS[bisect_right(STARTS,frame)-1]
    age=(frame-start)/FPS
    return name,offset+speed*age,version,age


def words(frame):
    # Type returns to positions already occupied by a voice. Blanks are time.
    if 44<=frame<100 or 665<=frame<702:
        comma_at=64 if frame<100 else 690
        return [("昨晚" if frame<comma_at else "昨晚，",38,106,16,1.)]
    if 174<=frame<240:
        return [("你也记得。",39,182,16,.96)]
    if 338<=frame<379:
        return [("可我还没说。",40,109,16,.96)]
    if 424<=frame<548 and exposure(frame)[0]=="black":
        onset=(424,449,477,508,534)
        copy=("再来一次。","再来一次。","　来一次。","　　一次。","　　　次。")
        return [(s,42,54+i*28,16,[.99,.88,.74,.62,.53][i])
                for i,(s,at) in enumerate(zip(copy,onset)) if frame>=at]
    return []
