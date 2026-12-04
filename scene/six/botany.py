"""Loose herbarium cuttings. Locations and stem connections are composed by hand."""
from math import sin,cos,pi,atan2
import random
from functools import lru_cache
import numpy as np
from ink import Plate, six
from plates import unit
from motion import smooth
from wash import print_wash, wash

PETALS=[
    'fcebdb c18a96 720f36 521230 842340', # upper two pelargonium petals
    'ffcdb4 da9dab b46287 d4a7b5 e7c8bc',
    'c68496 f8e6c5 f5d8d7 ecbaca eedbce',
    'fadd7a fde3aa c85067 91223c af364c',
    'ebb952 fbe2bf e79e9f d76984 b44662',
    'fed9c2 dc9796 a7475d 952d46 762136']


def petal(k):
    r=random.Random(k+83)
    p=Plate(720)
    p.pose(500,500)
    # A short rounded rose petal or a narrow, spoon-shaped geranium petal.
    if k>2:
        pts=[(0,5),(-77,-52,-301,-138,-266,-304),(-258,-427,-97,-492,-1,-419),
             (48,-451,204,-435,249,-339),(311,-154,102,-72,0,5)]
    else:
        pts=[(0,8),(-77,-196,-183,-210,-173,-345),(-164,-443,-41,-454,32,-442),
             (145,-462,223,-356,153,-235),(92,-171,47,-96,0,8)]
    path=wash(p,pts,PETALS[k],(0,0),(41,-415),'#74374e',3)
    p.c.clipPath(path,True)
    p.path([(-2,-4),(-94,-255,-231,-250,-102,-461),
            (-222,-427),(-306,-239),(-5,-1)],'#571736',0,.16)
    for i in range(181):
        u=r.uniform(-1,1)
        a=u*(.67 if k<3 else 1.27)
        z=r.uniform(153,490)
        end=unit(a-pi/2)*z
        x=u*20+r.gauss(0,6)
        pts=[(x,0),(x+sin(a)*63,-118,end[0]*.67-18,-z*.55,*end)]
        p.path(pts,r.choice(['#521a32','#fff1ce']),r.uniform(.6,3.8),r.uniform(.04,.28))
    if k==2:
        for j in range(44):
            x=r.uniform(-60,60)
            p.path([(x*.2,-13),(x,-152),(x*1.55,-r.uniform(154,254))],'#72163d',r.uniform(1,6),.61)
    if k==0:
        p.path([(-13,-7),(-24,-80,-77,-136,-35,-262),(27,-246),
                (12,-184,32,-62,19,0)],'#f0bfbd',0,.69)
    p.c.drawPath(path,p.paint('#fee9da',9,.51))
    return print_wash(p.array(),k,.88)


def leaf(k):
    # Use an off-centre midrib and unequal serrations. The underside is paler.
    r=random.Random(k+283)
    p=Plate(720)
    p.pose(500,500)
    fan=k in (2,3)
    dark='#223829'
    pale='#ded699'
    palettes=['233e26 62824b 335937 557847','526c39 8fa55d 406535 647c38',
              '224432 6e8962 395d4c 8ba084','789770 466c55 719478 a4b093',
              '65714e 87967e 729478 afbb93','252e17 807939 3e5c28 789342']
    bend=[-71,84,-26,-87,93,-36][k]
    def mid(t):
        return np.array([bend*t*t+13*sin(t*4),-447*t])
    def border(t,s):
        w=[118,124,335,275,107,137][k]*(1+.08*s)
        if fan:w*=.91+.082*cos(8*pi*t)
        return mid(t)+[s*w*(max(0,sin(t*pi))**(.52 if fan else .81)),0]
    steps=54 if fan else 44
    pts=[]
    for s in (-1,1):
        for i in range(steps+1):
            t=i/steps if s==-1 else 1-i/steps
            z=(i%2)*r.uniform(5,22)*sin(t*pi)
            pts.append(border(t,s)+[s*z,-z*.8])
    path=wash(p,pts,palettes[k],(-126,-193),(202,-133),dark,3)
    p.c.clipPath(path,True)
    for s in (-1,1):
        for j in range(1,10):
            v=j/11+r.uniform(-.023,.023)
            x=mid(v*.3 if fan else max(0,v-.18))
            top=border(v,s)
            span=top-x
            def point(t):
                return x+span*t+[14*s*sin(pi*t),12*sin(pi*t)]
            p.path([x,point(.4),top,top+[0,-32],point(.48)+[0,-18]],dark,0,.19)
            for i in range(47):
                t=r.random()
                v0=point(t)
                sign=1 if i%2 else -1
                deep=r.uniform(16,63)*(1-.42*t)
                p.path([v0,v0+span*.13+[0,sign*deep]],dark if i%2 else pale,r.uniform(1,3),.23)
            trail=[point(t) for t in np.linspace(0,1,20)]
            p.path(trail,dark,4.6,.85)
            p.path(np.array(trail)-[0,2],pale,2.9,.86)
            for t in (.37,.69):
                p.path([point(t),point(t+.08)-[0,11],point(t+.19)-[0,47]],pale,1.33,.65)
    for j in range(32):
        t=j/32
        p.path([mid(t),mid(t+1/32)],dark,12-9*t)
        p.path([mid(t)+[2,0],mid(t+1/32)+[1,0]],pale,7-6*t,.87)
    return print_wash(p.array(),k)


def pod(k):
    p=Plate(720)
    p.pose(500,500)
    r=random.Random(520)
    if k==2: # a small cluster of currants
        for i in range(12):
            x=sin(i*4.5)*224
            y=370-55*i
            p.path([(0,-405),(x*.28,y-127),(x,y)],'#66562e',6)
            w=r.uniform(76,113)
            poly=[(x,y)+unit(j*pi/22)*w for j in range(44)]
            wash(p,poly,'a02817 d44324 912918 5f1818',(x-w*.53,y-w*.6),(x+w,y+w),'#8f291d',3)
            p.oval(x-w*.33,y-w*.51,12,6,'#ffe3ad')
            p.oval(x+10,y+57,12,9,'#45251c')
    else:
        poly=[(-10,0),(-231,-65,-153,-306,24,-351),(187,-273,151,-59,-10,0)]
        path=wash(p,poly,'563621 a73624 ec7356 7f1a23' if k==1 else
                  '682037 b04964 f5adbc 7d203b',(-128,0),(111,-20))
        p.c.save()
        p.c.clipPath(path,True)
        for j in range(92):
            x=r.uniform(-134,134)
            p.path([(x,-34),(x+34,-166,x,-260,34,-371)],'#532226',1.32,.34)
        p.pop()
        p.oval(0,0,74,45,'#515329')
        for s in [-1,1]:
            pts=[(0,22),(s*111,-34,s*180,-82,s*147,-170),
                 (s*128,-242,s*170,-303,s*195,-316),
                 (s*127,-282,s*118,-83,0,0)]
            wash(p,pts,'343624 789349 a79a44',(0,0),(s*172,-103))
    return print_wash(p.array(),k)


# x, y, diameter, species, roll, tilt
FLOWERS=[
 (503,127,123,0,-.39,.37),(574,160,99,0,.31,.31),(615,116,106,2,-.3,.41),
 (687,133,127,2,.94,.2),(621,194,93,2,.11,.26),(483,200,116,0,-1.3,.58),
 (545,92,109,0,.18,.29),(454,153,78,0,-1.52,.64),
 (300,728,156,4,.72,.34),(379,811,119,4,-.81,.68),
 (663,802,144,3,.37,.21),(750,630,135,3,1.02,.26),
 (622,448,152,3,-.91,.34),(505,445,75,5,-1.85,.75)]


@lru_cache
def herbarium():
    p=Plate(2800)
    actors=[]
    r=random.Random(50)

    def twig(a,b,w=3,col='#70804c',bend=0):
        m=(np.array(a)+b)*.5+[bend,9]
        line=[a,(*m,*m,*b)]
        p.path(line,'#453a29',w+1.3)
        p.path(line,col,w)
        p.path(line,'#ebd795',w*.21,.84)

    def blade(xy,ang,d,k):
        actors.append(('blade%d'%k,xy,ang,d*2.22))
    def compound(a,b,k,count=3):
        twig(a,b,2.3)
        delta=np.array(b)-a
        angle=atan2(delta[0],-delta[1])
        size=39+np.linalg.norm(delta)*.34
        blade(b,angle,size,k)
        for i in range(count):
            for s in (-1,1):
                t=(.14+.73*i/count)+r.uniform(0,.08)
                base=np.array(a)+delta*t+[0,6*sin(pi*t)]
                blade(base,angle+s*r.uniform(.79,1.43),size*r.uniform(.56,1.05),
                      k if i%2==0 else r.choice([0,4,1]))

    def bud(a,b,ang,k=0):
        twig(a,b,2.4,'#5e622c',r.uniform(-10,10))
        actors.append(('bud%d'%k,b,ang,r.uniform(85,129)))

    # Long pelargonium stems, flowers supported by two separate umbels.
    for a,b,w,bend in [((250,527),(455,222),8,-24),((278,486),(519,212),6,-38),
                       ((243,482),(331,360),5,-16),((331,360),(356,279),4,-11)]:
        twig(a,b,w,'#7d8f63',bend)
    for x,y,d,k,a,tilt in FLOWERS[:8]:
        twig((455,222) if k==0 else (519,212),(x,y),2.2,'#797848')
    for a,b,ang,d,k in [((334,361),(373,349),.94,134,2),((327,382),(310,353),-.46,94,2),
                       ((274,481),(319,431),1.05,74,3),((391,302),(413,283),.99,84,3),
                       ((351,292),(351,270),-.3,65,3),((298,404),(269,410),-.96,59,2)]:
        twig(a,b,3.5)
        blade(b,ang,d,k)
    bud((352,301),(353,250),.34)
    bud((443,241),(407,201),-.28)
    # Cut rose boughs trace the lower loop without an unbroken circular stem.
    for line in [[(273,571),(251,680),(358,782),(438,855),(534,860)],
                 [(571,874),(674,789),(721,702),(743,602),(696,514),(608,460)],
                 [(319,521),(412,463),(474,458),(537,429)]]:
        for j,(a,b) in enumerate(zip(line,line[1:])):
            twig(a,b,7.8-j*.97,'#8c6855',r.uniform(-16,16))
            x,y=b
            p.path([(x-4,y),(x-17,y-14),(x+5,y)],'#794a33',0)
    for f,origin in zip(FLOWERS[8:],[(251,680),(358,782),(674,789),(742,604),(608,460),(474,458)]):
        twig(origin,f[:2],3.1)
    for a,b,k in [((253,661),(277,558),0),((276,704),(222,630),4),
                  ((335,776),(399,765),1),((429,849),(522,837),0),((610,838),(569,886),0),
                  ((701,753),(778,694),1),((736,645),(658,582),4),
                  ((714,550),(680,476),0),((377,490),(456,430),4),
                  ((410,464),(333,493),0)]:
        compound(a,b,k)
    for a,b,d,k in [((251,664),(205,668),-1.1,0),((283,696),(326,639),.79,0),
                    ((694,514),(772,506),.8,0),((712,565),(799,548),1.23,0),
                    ((421,851),(412,895),3.4,1),((455,863),(467,912),2.21,1),
                    ((537,431),(548,395),.43,1)]:
        bud(a,b,d,k)
    return p.array(),actors


def garden(draw,idx,bloom,fruit):
    for i,(name,xy,a,w) in enumerate(herbarium()[1]):
        draw(name,xy,a+.032*sin(i+idx*.25),w,2,(.14,0,0))
    loose=[]
    r=random.Random(173)
    for i,(x,y,d,k,a,tilt) in enumerate(FLOWERS):
        if fruit:
            draw('bud2',(x,y),.19*sin(i+idx*.14),d)
            continue
        v=1-smooth((idx-321-i%8)/16) if bloom else 0
        for j in (2,3,4,0,1):
            ang=a+(j-.5)*2*pi/5+r.uniform(-.19,.19)
            size=d*r.uniform(.97,1.29)*(1.16 if j<2 and k<3 else 1.)
            # Different foreshortening on the near and far petals.
            cup=.24+tilt*(1.-cos(ang-a))*.71+.89*v
            pet=k if k>=3 or j<2 else 1 if k==0 else 2
            asset='paint%d'%pet
            drop=smooth((idx-340-(i*7+j)%9)/15) if bloom and (i+2*j)%7==0 else 0
            if drop:
                pos=(x,y)+unit(ang-1.57+.4*drop)*182*drop
                loose.append((asset,pos,ang+1.85*drop,size,2,(cup+1.1*drop,0,0)))
            else:
                draw(asset,(x,y),ang,size,2,(min(1.39,cup),0,0))
        draw('pollen',(x,y),a,d*(.137 if k<3 else .284)*(1-.5*v))
    for args in loose:draw(*args)
