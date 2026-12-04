"""Small plates interleaved with the large illustrations."""
from math import sin,cos,pi,sqrt
import random
import numpy as np
from ink import Plate,frame
from plates import unit
from wash import wash


def egg(p,r):
    col=r.choice(['654632 e9b87a e0c3a9 77543c','426363 cce1d7 8cb8b2 365257',
                  '8d734a f5dfa6 efce94 957252','958363 fefada fcebdd a29475'])
    path=wash(p,[(0,-58),(-40,-58,-70,55,-3,56),(70,57,35,-58,0,-58)],
              col,(-49,0),(41,13),width=.55)
    p.c.clipPath(path,True)
    for j in range(r.randrange(130,820)):
        x,y=r.gauss(0,25),r.gauss(21,34)
        w=.18+r.expovariate(1.5)
        p.oval(x,y,w,w*r.uniform(.48,1.33),'#4b291f',a=r.uniform(.42,.94))
    for j in range(140):
        x=r.uniform(-52,58)
        p.path([(x,-62),(x+19,17,x+30,28,x-19,63)],'#372e2c',.29,.23)


def shell(p,r):
    base=r.choice(['643431 e9af94 ca8061 efc59e','733424 efa558 cb574b f4d7c2',
                   '573b35 eddcc2 ae9780 ead7b8'])
    def at(a,t):
        return np.array([sin(a)*.8,-cos(a)])*(112-49*a*a)*t+[0,49]
    angles=np.linspace(-1.18,1.18,370)
    pts=[(-18,54)]+[at(a,1+.027*sin(a*63)) for a in angles]+[(21,56)]
    path=wash(p,pts,base,(0,42),(0,-49))
    p.c.clipPath(path,True)
    for a in angles:
        z=sin(63*a)
        p.path([at(a,.03),at(a,1.12)],'#612d23' if z<0 else '#ffebc7',.63,abs(z)*.69)
    for i in range(55):
        t=r.uniform(.08,1.03)
        p.path([at(a,t+.024*sin(a*63)) for a in angles[::4]],'#573824',.31,.5)


def cabinet(key):
    p=Plate(2400)
    r=random.Random(213)
    shells=key=='shell'
    for j,u in enumerate(np.linspace(0,.958,20)):
        xy,t,n=frame(u)
        ax=(-1)**j
        p.pose(*(xy+n*ax*19), r.uniform(-2.7,2.7),r.uniform(.77,1.22))
        (shell if shells else egg)(p,r)
        p.pop()
        p.text(str(j+1),*(xy+n*(ax*82)),8,'timesi')
        if r.random()>.28:
            p.pose(*(xy-n*ax*59), r.uniform(-3.14,3.14),r.uniform(.33,.6))
            (shell if shells else egg)(p,r)
            p.pop()
    return p.array()


def sky():
    p=Plate()
    r=random.Random(413)
    for j in range(2200):
        p.oval(r.randrange(1000),r.randrange(1000),r.expovariate(2.4)+.25,c='#eee4ad')
    for j,u in enumerate(np.linspace(0,.955,17)):
        xy,_,_=frame(u)
        p.pose(*xy,.25)
        p.oval(0,0,55,c='#eec888',w=.9)
        p.oval(0,0,52,c='#403d39')
        for y in np.arange(-50,50,.38):
            w=sqrt(max(0,50*50-y*y))
            lit=.71*cos(j*.75)*w
            p.path([(lit,y),((-1 if j>8 else 1)*w,y)],'#f5deb1',.65,r.uniform(.66,1))
        for i in range(131):
            x=r.uniform(-48,48)
            y=r.uniform(-42,42)
            if x*x+y*y<45*45:
                p.oval(x,y,r.expovariate(.51),c='#7c7161',a=.39)
        p.pop()
    return p.array()
