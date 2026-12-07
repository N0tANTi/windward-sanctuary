"""Construct all laboratory instruments as triangles for the OpenGL renderer."""
import math
import random

CHALK, MINT, DARK, CHROME, TAPE, RUBBER, BRASS, RED, BULB, GLASS, BLUE, PANEL, WOOD = range(13)


def puck(g, x, y, z, r, thick, slot, sides=48):
    g.rod((x, y, z), (x, y-thick, z), r, slot, sides=sides)


def reel(g, x, y, z, phase, fill):
    puck(g, x, y, z, .34, .035, CHROME, 72)
    puck(g, x, y-.035, z, fill, .045, TAPE, 72)
    # Annular lip and spokes leave actual holes above the magnetic tape.
    verts = []
    for i in range(73):
        a = 2*math.pi*i/72
        for radius in (.319, .343):
            verts.append((x+radius*math.cos(a), y-.084, z+radius*math.sin(a)))
    g.surface(verts, [(2*i, 2*i+1, 2*i+3, 2*i+2) for i in range(72)], CHROME)
    g.pivot = (x, z, .72 + fill)
    for j in range(3):
        a = phase + j*math.tau/3
        def point(r, offset):
            return (x+r*math.cos(a)-offset*math.sin(a), y-.085, z+r*math.sin(a)+offset*math.cos(a))
        g.surface([point(.088,-.039), point(.328,-.067), point(.328,.055), point(.088,.046)],
                  [(0,1,2,3)], CHROME)
        px,py,pz=point(.283,0)
        puck(g,px,py-.001,pz,.011,.006,PANEL,16)
        g.rod(point(.12,-.021),point(.30,-.032),.0035,CHROME,sides=8)
    g.pivot = (0, 0, 0)
    puck(g,x,y-.078,z,.104,.024,DARK)
    puck(g,x,y-.102,z,.051,.013,CHROME)
    puck(g,x,y-.116,z,.016,.003,RUBBER,6)
    for k in range(6):
        a=k*math.tau/6+phase
        puck(g,x+.075*math.cos(a),y-.103,z+.075*math.sin(a),.008,.003,CHROME,12)


def drive(g, x, y, index):
    face = y-.46
    g.box((x,y,1.12),(1.62,.9,2.16),MINT)
    g.box((x,y,.075),(1.48,.82,.15),DARK)
    g.box((x,face,1.39),(1.51,.05,1.28),CHROME)
    g.box((x,face-.038,1.46),(1.43,.028,1.01),PANEL)
    g.box((x,face-.04,.49),(1.42,.036,.52),DARK)
    for k in range(12):
        g.box((x,face-.063,.27+.038*k),(1.31,.009,.009),CHROME)
    for dx in (-.726,.726):
        for z in (.79,1.99):
            puck(g,x+dx,face-.044,z,.013,.004,CHROME,12)
    for side in (-1,1):
        reel(g,x+side*.354,face-.063,1.59,index*.73+side,.269 if side==1 else .22)
    for dx in (-.36,-.215,0,.215,.36):
        puck(g,x+dx,face-.09,1.14+abs(dx)*.28,.045,.043,CHROME)
    path = [(-.59,1.51),(-.39,1.225),(-.212,1.16),(0,1.113),(.221,1.16),(.40,1.223),(.622,1.53)]
    for (a,b),(c,d) in zip(path,path[1:]):
        g.rod((x+a,face-.109,b),(x+c,face-.109,d),.008,TAPE,sides=6)
    g.box((x,face-.044,.884),(1.37,.031,.115),DARK)
    for i in range(8):
        g.box((x-.576+i*.085,face-.074,.884),(.061,.033,.045),
              [CHALK,CHALK,RED,BULB,BRASS,CHALK,DARK,BLUE][(i+index)%8])
    g.caption(f"磁带存储器   /   {index:02d}", (x-.65,face-.019,2.078), .058)
    g.caption("运行    读出    写入", (x+.16,face-.065,.86), .043, CHALK)


def cabinet(g, x, y):
    g.box((x,y,1.27),(1.46,.56,2.50),DARK)
    for dx in (-.69,.69):
        g.box((x+dx,y-.31,1.27),(.04,.07,2.48),CHROME)
    for row in range(4):
        z = .18 + row*.59
        for k in range(12):
            cx = x-.6+k*.108
            g.box((cx,y-.31,z+.22),(.09,.094,.47),CHALK if (k+row)%5 else MINT)
            g.box((cx+.008,y-.366,z+.21),(.014,.014,.32),CHROME)
            g.box((cx,y-.369,z+.395),(.063,.014,.032),[BRASS,BLUE,RUBBER][(k+row)%3])
        g.box((x,y-.368,z-.036),(1.28,.055,.031),CHROME)


def room(g):
    g.box((0,2,-.09),(18,19,.17),MINT)
    for i in range(-9,11):
        g.box((i,2,-.002),(.011,19,.006),DARK)
        g.box((0,i,-.002),(18,.011,.006),DARK)
    g.box((0,8,1.8),(18,.12,3.8),CHALK)
    g.box((-5,2,1.8),(.12,15,3.8),MINT)
    g.box((5,2,1.8),(.12,16,3.8),MINT)
    for j in range(6):
        y=-3.4+j*1.68
        g.box((4.92,y,1.91),(.11,1.60,1.34),CHROME)
        g.box((4.85,y,1.92),(.025,1.49,1.20),GLASS)
        for slat in range(13):
            g.box((4.83,y,1.38+slat*.089),(.028,1.48,.014),PANEL)
    g.box((0,2,3.75),(18,19,.1),CHALK)
    for y in range(-4,8,2):
        for x in (-3.6,0,3.6):
            g.box((x,y,3.63),(2.35,.28,.11),CHROME)
            g.box((x,y,3.563),(2.27,.22,.018),BULB)
    for index,(x,y) in enumerate([(-2.65,0),(-.93,0),(.79,0),(2.51,0),
                                   (-2.5,3.4),(-.78,3.4),(.94,3.4),(2.66,3.4)]):
        drive(g,x,y,index+1)
    for j in range(5):
        cabinet(g, -2.8+j*1.51,6.7)
    # An empty operator's chair faces the tape transports.
    cx,cy=-1.86,-1.65
    for j in range(5):
        a=j*math.tau/5
        end=(cx+.37*math.cos(a),cy+.37*math.sin(a),.09)
        g.rod((cx,cy,.20),end,.024,CHROME,sides=12)
        g.ellipsoid(end,(.062,.043,.071),RUBBER)
    g.rod((cx,cy,.15),(cx,cy,.54),.046,CHROME,sides=24)
    g.ellipsoid((cx,cy,.57),(.35,.31,.091),TAPE)
    for dx in (-.20,.20):
        g.rod((cx+dx,cy-.20,.54),(cx+dx,cy-.30,1.08),.019,CHROME,sides=12)
    g.ellipsoid((cx,cy-.31,1.03),(.34,.067,.215),TAPE)
    return [
        ("hall",(-3.95,-4.50,1.26),(.3,.45,1.48),30),
        ("spools",(-1.57,-2.02,1.32),(-.89,-.54,1.5),46),
        ("gallery",(3.82,-2.1,1.77),(-1.3,.05,1.16),29),
        ("cards",(-.44,5.04,1.00),(.39,6.42,1.20),47),
        ("capstan",(2.46,-1.55,1.04),(2.51,-.59,1.32),51),
    ]


def desk(g):
    g.box((0,0,.01),(4,2,.12),WOOD)
    g.box((0,0,.51),(2.68,.33,.94),MINT)
    g.box((-.55,-.177,.54),(1.24,.035,.68),DARK)
    for x in (-.89,-.36):
        g.box((x,-.199,.56),(.46,.04,.42),CHROME)
        g.box((x,-.228,.56),(.41,.025,.36),CHALK)
        for k in range(19):
            a = math.radians(39+k*5.6)
            g.rod((x+.16*math.cos(a),-.244,.50+.16*math.sin(a)),
                  (x+.146*math.cos(a),-.244,.50+.146*math.sin(a)),.0018,DARK,sides=4)
        g.pivot = (x,.50,-1)
        g.rod((x,-.249,.50),(x+.097,-.249,.626),.0035,RED,sides=6)
        g.pivot = (0,0,0)
        g.caption("0     µA     80",(x-.11,-.250,.462),.035)
    for row in range(6):
        z = .24+row*.108
        for i in range(8):
            x = .205+i*.127
            puck(g,x,-.178,z,.041,.018,CHROME,24)
            puck(g,x,-.198,z,.031,.012,[RED,BRASS,BULB,DARK][(row*3+i*7)%4],24)
    g.caption("同步控制   /   频率校准",(-1.17,-.18,.923),.056)
    g.box((0,-.48,.15),(2.70,.65,.20),CHALK)
    rng = random.Random(71)
    for i in range(14):
        x = -1.16+i*.177
        g.rod((x,-.43,.246),(x,-.43,.272),.046,CHROME,sides=24)
        g.rod((x,-.43,.27),(x+.019,-.43+rng.choice([-.06,.06]),.35),.013,CHROME,sides=12)
        for j in range(2):
            g.box((x,-.62-j*.077,.26),(.13,.052,.048),[DARK,RED,MINT][(i+2*j)%3])
    return [
        ("meters",(-1.48,-1.52,.86),(-.45,-.18,.54),49),
        ("register",(1.15,-1.51,.85),(.74,-.19,.53),62),
        ("switches",(.72,-1.08,.67),(.05,-.49,.28),41),
    ]
