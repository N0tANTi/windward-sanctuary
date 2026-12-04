"""Frame clock for an atlas opening, accelerating, then taking flight."""
import random
from math import pi, cos, sin, exp, atan2
import numpy as np
from ink import six, frame
from plates import unit

FPS=24
N=492
MIDDLE=np.array([500.,500.])

# start, background style, plate/actor, initial magnification, look-at, roll
SHOTS=[
 (0,0,'flight',4.1,0,0),
 (36,1,'map',3.75,.20,-.48),
 (62,0,'time',3.35,.52,.29),
 (84,0,'garden',3.2,.85,-.21),
 (102,0,'music',2.82,.15,-.092),
 (114,0,'solids',2.22,.35,.09),
 (124,0,'flight',1.84,.83,-.12),
 (134,5,'garden',1.63,.29,.08),
 (142,1,'map',1.51,.93,-.08),
 (150,0,'solids',1.36,None,.03),
 (158,0,'time',1.26,None,-.024),
 (166,0,'music',1.17,None,-.04),
 (174,7,'',1.09,None,0),
 (181,0,'type',1.04,None,0),
 (188,0,'snake',1.01,None,0),
 (195,0,'garden',1.,None,0),
 (202,16,'',1.,None,0),
 (208,8,'',1.,None,0),
 (214,1,'map',1.,None,0),
 (220,0,'flight',1.,None,0),
 (226,14,'',1.,None,0),
 (232,4,'code',1.,None,0),
 (238,13,'',1.,None,0),
 (244,2,'fern',1.,None,0),
 (250,6,'',1.,None,0),
 (256,9,'',1.,None,0),
 (262,12,'',1.,None,0),
 (268,11,'',1.,None,0),
 (273,15,'leaves',1.,None,0),
 (278,2,'fern',1.,None,0),
 (283,17,'network',1.,None,0),
 (288,9,'',1.,None,0),
 (292,15,'time',1.,None,0),
 (296,18,'',1.,None,0),
 (300,11,'',1.,None,0),
 (304,10,'',1.04,None,0),
 (330,0,'bloom',1.,None,0),
 (354,0,'flight',1.,None,0),
 (384,3,'title',1.,None,0),
 (444,4,'end',1.,None,0),
 (486,0,'flight',1.,None,0)]
CUTS=[s[0] for s in SHOTS]


def limit(v):
    return max(0,min(1,v))


def smooth(v):
    x=limit(v)
    return x*x*(3-2*x)


def blend(a,b,x):
    return a+(b-a)*x


def actors():
    rng=random.Random(27)
    sizes=[108,75,156,86,140,95,144,93,117,82,155,90,140,110,152,94,191,80,142,119,97,130]
    swarm=[]
    u=np.cumsum(sizes)-np.array(sizes)*.5
    for i,z in enumerate((u-u[0])/(u[-1]-u[0])*.948):
        xy,t,n=frame(z)
        a=rng.uniform(-pi,pi)
        swarm.append((xy+n*rng.uniform(-19,19),a,sizes[i],(i*3+2)%5))
        if i%4!=1:
            swarm.append((xy+n*((-1)**i*64)+t*36,a+1,rng.uniform(34,58),(i+3)%5))
    # Blue morpho is the foreground actor, beginning and ending the loop.
    i=max(range(len(swarm)),key=lambda j:swarm[j][2])
    xy,_,w,k=swarm.pop(i)
    swarm.append((xy,-.84,w,0))
    return swarm


SWARM=actors()


def camera(shot,idx):
    start,style,item,z,focal,roll=shot
    f=idx-start
    span=CUTS[CUTS.index(start)+1]-start if start<486 else 6
    q=limit(f/span)
    center=MIDDLE.copy()
    if start in (0,486):
        x=f if start==0 else f-6
        z=3.12+3.55*exp(-.156*x)
        center=SWARM[-1][0]+np.array([-14.,-22.])+unit(-1.6)*26*(1-exp(-x*.085))
        roll=.074*exp(-x*.11)
    elif start<180:
        if focal is not None:
            center=blend(center,six(focal),min(1.,(z-1.)*.72))
        z*=1.-q*(.108 if start<142 else .047)
        roll+=q*.016
    elif start<304:
        z*=1.015-.02*q
    elif start==304:
        z-=.045*q
    elif start==384:
        z+=.19*exp(-f*.24)-.04*q
    elif start==444:
        z-=.08*smooth((f-35)/7)
    if start<384:
        center+=np.array([sin(idx*7.12),cos(idx*1.92)])*.61/z
    return tuple(center),z,roll


def butterfly(draw,xy,a,w,k,time,phase,gain,bank,defocus=0):
    b=time*(4.3+.45*sin(phase))*2*pi+phase
    hinge=gain*(.56+.65*sin(b))+.061
    delay=-.58*cos(b)*gain
    draw('wing%d'%k,xy,a,w,1,(hinge,bank,delay),defocus)
    draw('body%d'%k,xy,a,w,blur=defocus)


def flight(draw,idx):
    t=(idx if idx<486 else idx-N)/24
    launch=354<=idx<444
    if idx<36 or idx>=486:
        extras=[(-135,12,75,4),(-129,98,92,1),(115,-148,146,2),
                (158,16,100,3),(-37,-176,40,4),(25,-170,57,1)]
        for j,(x,y,w,k) in enumerate(extras):
            butterfly(draw,SWARM[-1][0]+[x,y],j*1.93-.23,w,k,t,j,.54,.03)
    for i,(xy,a,w,k) in enumerate(SWARM):
        hero=i==len(SWARM)-1
        phase=i*.939
        gain=.34+.26*sin(phase)
        bank=.04*sin(phase+t*2)
        blur=0
        if launch:
            e=max(0,idx-358-(i*7%13))
            if not hero:
                # Tangential lift, then a banking turn outwards.
                u=e/(32+(i*11)%27)
                out=atan2(*(xy-MIDDLE)[::-1])+.59*sin(phase)
                v=unit(a-pi/2)
                xy=xy+v*117*sin(min(pi,u*4.2))+unit(out)*1050*u**1.75
                a+=atan2(sin(out+pi/2-a),cos(out+pi/2-a))*smooth(u*3)
                a+=.47*sin(u*8)*sin(i)
                w*=1+u*u*(3.8 if i%5==3 else -.28)
                blur=3.8*limit(u)*(i%5==3)
            else:
                u=smooth((idx-362)/22)
                xy=blend(xy,np.array([615.,680.]),u)+np.array([-112.,-94.])*sin(u*pi)
                a+=.64*u
                w+=2950*limit((idx-363)/21)**4.15
                if idx>=384:
                    xy=xy+np.array([-128.,-292.])*(idx-384)
                blur=5.3*u**4
            gain=blend(gain,.88,smooth(e/7))
            if hero:gain*=1-.86*smooth((idx-378)/5)
            bank=.13*sin(i+t*6)
        elif hero:
            gain=.79
            phase=.08
        butterfly(draw,xy,a,w,k,t,phase,gain,bank,blur)


def garden(draw,idx,bloom,leaves):
    rng=random.Random(24)
    t=idx/24
    for j in range(98):
        xy,_,n=frame(j/99)
        a=atan2(n[1],n[0])+pi/2+(j%2)*pi+rng.uniform(-.98,.98)
        a+=.11*sin(5*t+j*.42)
        draw('pet%d'%(j%2),xy,a,rng.uniform(123,246),2,(.30+.24*sin(j+t*5),0,0))
    if leaves:return
    petals=[]
    for i in range(35):
        xy,_,n=frame(.954*i/34)
        xy+=n*rng.uniform(-32,32)
        k=[2,3,6,4,5,3,2,4,6][i%9]
        diameter=rng.uniform(75,134)*(1 if i%2==0 else .61)
        q=smooth((idx-325-(i*5%9))/15) if bloom else 1
        for layer in range(2 if k in (3,4,5) else 1):
            count=12 if k==4 else 7
            for j in range(count):
                a=i+(j+layer*.55)*pi*2/count+rng.uniform(-.09,.09)
                w=diameter*rng.uniform(.88,1.2)*(.71 if layer else 1.)
                cup=.32+layer*.32+.09*sin(t*6+i)+1.07*(1-q)
                drop=0
                if bloom and (i+j)%5==0:
                    drop=limit((idx-342-(j*i)%7)/14)
                if drop:
                    petals.append((k,xy+unit(a-1.57+drop)*215*drop**1.5,
                                   a+2*drop,w*(1+drop*.42),cup+1.6*drop))
                else:
                    draw('pet%d'%k,xy,a,w,2,(cup,0,0))
        draw('heart%d'%k,xy,i,diameter*(.2+.11*q))
    for k,xy,a,w,cup in petals:
        draw('pet%d'%k,xy,a,w,2,(cup,0,0))


def animate(draw,shot,idx):
    item=shot[2]
    if item=='flight' or item=='title' and idx<419:
        flight(draw,idx)
    elif item in ('garden','bloom','leaves'):
        garden(draw,idx,item=='bloom',item=='leaves')
    elif item=='time':
        for i,u in enumerate(np.linspace(0,.941,17)):
            xy=six(u)
            w=126+30*cos(i*pi)
            draw('dial%d'%(i%4),xy,i,w)
            draw('hand',xy,-i+idx*.046,w*.68)
            draw('hand',xy,i+idx*.16,w)
