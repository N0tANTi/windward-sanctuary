"""Picture edit in 24 fps source frames. Every cue starts on the indicated frame."""
from bisect import bisect_right

FPS = 24
FRAMES = 1329
HORIZON = 1140
LIGHT = 859
PLATES = ("hall", "spools", "gallery", "cards", "capstan", "meters", "register", "switches")
SCOPES = ("fan", "saddle", "field", "atom", "tube", "wave")
SKIES = ("edge", "spiral", "deep")
SYNTH = ("black", "lamps", "registers", "counter", "nixie", "hole", "fire", "horizon", "punch", "target")
SCENES = SYNTH + PLATES + SCOPES + SKIES

OPEN = [
    (0,"target"), (7,"lamps"), (14,"fan"), (20,"registers"), (27,"counter"),
    (33,"black"), (61,"tube"), (66,"lamps"), (71,"saddle"), (76,"meters"),
    (82,"lamps"), (88,"punch"), (94,"registers"), (100,"fan"), (106,"spools"),
    (111,"black"), (236,"edge"), (305,"deep"), (317,"black"), (365,"hall"),
    (394,"hole"), (423,"black"), (554,"registers"), (562,"black"), (591,"cards"),
    (598,"hole"), (604,"black"), (630,"counter"), (635,"nixie"), (640,"black"),
    (661,"switches"), (666,"field"), (670,"black"), (682,"gallery"), (690,"black"),
    (LIGHT,"fire"), (877,"spiral"), (890,"edge")
]
MONTAGE = [
    (895,"fan"), (901,"target"), (907,"registers"), (914,"lamps"), (921,"tube"),
    (929,"hall"), (935,"switches"), (941,"wave"), (947,"target"), (952,"gallery"),
    (957,"capstan"), (962,"meters"), (967,"registers"), (973,"lamps"), (978,"spools"),
    (984,"field"), (989,"register"), (995,"cards"), (1000,"nixie"), (1006,"meters"),
    (1012,"wave"), (1017,"lamps"), (1022,"atom"), (1027,"deep"), (1031,"counter"),
    (1035,"registers"), (1039,"gallery"), (1043,"hole"), (1047,"spiral"),
    (1051,"fan"), (1055,"capstan"), (1059,"cards"), (1063,"fire"), (1067,"edge"),
    (1071,"target"), (1075,"lamps"), (1079,"saddle"), (1083,"punch"), (1087,"field"),
    (1091,"registers"), (1095,"hall"), (1099,"spiral"), (1103,"spools"),
    (1107,"atom"), (1111,"nixie"), (1115,"hole"), (1119,"meters"), (1123,"wave"),
    (1127,"edge"), (1131,"field"), (1135,"fan"),
]
CUTS = OPEN + MONTAGE + [(HORIZON,"horizon"), (1253,"black")]
STARTS = [f for f,_ in CUTS]


def shot(frame):
    i = bisect_right(STARTS,frame)-1
    start,name = CUTS[i]
    return name,start,frame-start


def text_cues(f):
    """Return (text, x, y, scale, exposure, centred) in 4:3 page coordinates."""
    def line(s, x=.101, y=.245, size=1., light=1., center=False):
        return (s,x,y,size,light,center)

    def middle(s, size=1.12):
        return line(s,.50,.50,size,1.,True)

    if f < 33:
        return [middle("我" if f<13 else "找到" if f<21 else "了！")]
    if f < 61:
        return [line("我找到了！",y=.174)]
    if f < 111:
        words = [(61,"我"),(66,"终于"),(71,"知道"),(76,"怎么"),(82,"让"),
                 (88,"这一切"),(94,"重新"),(100,"倒转"),(106,"了！")]
        return [middle(next(word for at,word in reversed(words) if f>=at))]
    if f < 170:
        return [line("我找到了！",y=.174,light=.83),line("我终于知道",y=.314),
                line("怎么让这一切倒转了！",y=.389)]
    if f < 236:
        return [line("可是，你不在。")]
    if f < 317:
        s = "我是说，你明明就在这里。"
        n = min(len(s),max(0,(f-238)//2+1))
        lines = [line(s[:n],y=.443)]
        if f >= 260:
            lines.append(line("可你又不在。"[:(f-260)//3+1],y=.523))
        return lines
    if f < 365:
        return [line("你懂吗？",y=.49)]
    if f < 423:
        return [middle("你" if f<370 else "你睡着了。")]
    if f < 495:
        lines=[line("可是，你不在。",y=.135,light=.65),
               line("你明明就在这里。",y=.268,light=.63),line("可你又不在。",y=.342,light=.63),
               line("你懂吗？",y=.416,light=.65),line("你睡着了。",y=.550,light=.73)]
        if f>433:
            lines.extend([line("你不在，我要怎么",y=.693),line("告诉你呢？",y=.770)])
        return lines
    if f < 690:
        if shot(f)[0]!="black" or f<506:
            return []
        rows=min(17,1+int(((f-506)/184)**1.48*17))
        return [line("我得告诉你。",x=.132,y=.061+i*.053,size=.81) for i in range(rows)]
    if f < 765:
        return [line("等等。" if f<729 else "等等，等等，等等。",y=.49)]
    if f < 813:
        return [line("如果没法告诉你……",y=.49)]
    if f < LIGHT:
        return [line("那我就让你看看。",y=.49)]
    if f < 895:
        return [middle("要有光。",1.27)]
    if 1260 <= f < 1312:
        level=min(1.,(f-1260)/6.,(1312-f)/12.)
        return [line("原来你在这儿。",.5,.5,.91,level,True)]
    return []
