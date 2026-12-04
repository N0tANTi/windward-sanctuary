"""Paint insect scales, leaf veins and flower tissue in local coordinates."""
from math import pi
import numpy as np
from scipy.interpolate import PchipInterpolator
from ink import Plate


def rgb(h):
    return np.asarray(list(bytes.fromhex(h)),dtype='f')


def mix(a,b,t):
    t=np.clip(t,0,1)[...,None]
    return a*(1-t)+b*t


def grid(n):
    return np.meshgrid(*[(np.arange(n,dtype='f')+.5)*1000/n-500]*2)


def rgba(c,mask):
    return np.dstack((c.clip(0,255),mask*255)).astype('u1')


def wing(k):
    rng=np.random.default_rng(86+k)
    x,y=grid(1400 if k==0 else 950)
    x=abs(x)
    a=np.arctan2(y,x)*180/pi
    r=np.hypot(x,y)
    # forewing apex, cleft, rounded hindwing and tails
    radii=[
        [0,110,317,537,553,508,463,405,350,344,393,422,424,393,350,260,0],
        [0,112,290,502,572,520,437,357,315,308,350,353,379,401,330,270,0],
        [0,160,360,535,550,517,448,422,349,343,391,395,379,341,301,223,0],
        [0,177,365,482,490,467,446,416,320,314,367,386,372,352,300,230,0],
        [0,160,293,503,560,525,463,423,345,335,367,385,381,360,295,210,0]]
    R=PchipInterpolator([-90,-62,-51,-41,-34,-27,-15,0,14,16,27,40,50,60,72,81,90],
                        radii[k])(a)
    if k==1:R+=165*np.exp(-((a-47)/1.43)**2)
    t=r/(R+1)
    noise=rng.normal(0,1,x.shape)
    t+=.002*noise+.0025*np.sin(a*2.3+t*10)
    v=(a-15)/8.1+.32*np.sin((t-1)*6+a/35)+.08*np.sin(a*.59)+noise*.012
    rib=abs((v+.5)%1-.5)
    cell=np.floor(v)
    edge=1+.013*np.cos(v*2*pi)
    eye=np.hypot((a-np.where(a<15,-26,39)+6*np.sin(t*5))/12,(r-141)/119)
    vein=(rib<(.036 if k!=2 else .070)+.012*np.sin(9*t)) & (eye>1)
    vein|=(abs(eye-1)<.035)|(abs(a-15)<.8)
    c0,c1,c2=[('17386b','128cb8','82dace'),('91572c','f4b234','fff2a7'),
              ('812a11','ef5322','fbc358'),('3c7059','91c294','ffe09d'),
              ('590c23','b12734','fd6436')][k]
    col=mix(rgb(c0),rgb(c1),.23+.83*np.sin(t*2.96))
    col=mix(col,rgb(c2),(.6+.35*np.sin(v*2.5))*np.sin(pi*t)**2*np.minimum(rib*3+.16,1))
    cap=np.exp(-((a+35)/15)**2)
    band=.81+.05*np.sin(v*.51)-.16*cap-.047*np.cos(v*2*pi)
    black=(t>band)|(a<-49)|(a>79)
    if k==1:
        black|=(np.cos(r/20+a/18)>.35+(a+38)*.025)&(a<4)
    if k==4:
        black|= (a<15)&((t<.39+.07*np.sin(a/8))|(t>.65+.04*np.sin(a/9)))
    dark=rgb(['171d28','242121','281c15','3d3731','231d23'][k])
    col=mix(col,dark,black+vein*(.58 if k in (0,3) else .94))
    # Rows of uneven lunules and small cream markings.
    u=(v%1-.51)
    dots=(u/.21)**2+((t-.951-.009*np.sin(cell))/.014)**2<1
    dots|=((u/.31)**2+((t-.893-.014*np.cos(cell))/.022)**2<1)&(k!=3)
    dots|=((u/.39)**2+((t-.782-.019*np.sin(v*2))/.038)**2<1)&(cap>.31)
    col=mix(col,rgb('faebc1'),dots&black)
    if k in (0,1,4):
        blue=(abs(t-.827+.024*np.cos(v*2*pi))<.019)&(rib>.09)&(a>21)
        col=mix(col,rgb('71b6c6'),blue)
    for cx,cy,sz in ([(292,-180,61),(198,160,47)] if k==3 else
                     [(94,278,32)] if k in (0,1,4) else []):
        e=np.hypot(x-cx,y-cy)/sz+.024*noise
        for rad,h in [(1,'382920'),(.89,'e99b49'),(.66,'401821'),(.47,'171b26'),(.23,'719696')]:
            col[e<rad]=rgb(h)
    scratch=np.sin(10*a+2*t+3*np.sin(a))+np.sin(23*a+5*t)
    hatch=(np.sin(x*1.28+y*1.06+noise*.6)>.58)
    col+=(7.6*scratch+11*noise-14*hatch+6*np.sin(v*2*pi))[...,None]
    return rgba(col,t<edge)


def body(k):
    p=Plate(1100)
    p.pose(500,500)
    rng=np.random.default_rng(88)
    black='#251e1b'
    for s in [-1,1]:
        p.path([(s*9,-101),(s*33,-165,s*93,-216,s*129,-254)],black,3.7)
        p.path([(s*123,-249),(s*134,-261)],black,7)
        for j in range(3):
            p.path([(0,j*8),(s*(36+j*10),-32+j*11),(s*(49+j*18),-101+j*14)],black,3)
    p.oval(0,95,21,116,black)
    for j in range(9):
        p.oval(-4,52+j*17,13-j*.75,7,'#907450')
        p.oval(0,55+j*17,10-j*.6,6,'#3d3229')
    p.oval(0,-14,32,69,black)
    fur=['#376571','#b98b37','#bd7542','#a99767','#895d43'][k]
    for j in range(890):
        x,y=rng.uniform(-29,29),rng.uniform(-73,46)
        if (x/31)**2+((y+13)/62)**2<1:
            p.path([(x,y),(x*1.25,y+rng.uniform(5,21))],
                   rng.choice([fur,black,'#cdb186']),rng.uniform(.5,2),.8 if x<3 else .34)
    for x in [-10,10]:
        p.oval(x,-88,15,22,black)
        p.oval(x-3,-96,6,6,'#7b6c48')
        p.oval(x-5,-99,3,c='#ddd4ae')
    p.pop()
    return p.array()


def tissue(k):
    # Stem end at centre, growing upward.
    x,y=grid(700)
    rng=np.random.default_rng(322+k)
    noise=rng.normal(0,1,x.shape)
    if k<2:
        t=np.clip(-y/478,0,1)
        dx=x-36*np.sin(t*5)
        wid=np.sin(pi*t.clip(.0001,.9999))**.83*(110 if k==0 else 76)
        u=dx/(wid+1)
        v=t*11-abs(dx/85)**.79*(1.13+.16*np.sin(9*t))-.25*(dx>0)
        mask=(abs(u)<1-.064*((v*3)%1))&(t>0)&(t<1)
        c=mix(rgb('173f33'),rgb('819633' if k==0 else '7aa488'),
              .46-.19*np.sign(dx)+.21*np.sin(v*6)+.16*np.cos(t*10))
        c=mix(c,rgb('d9d099'),.64*((abs(dx)<3-2*t)|(v%1<.043)))
        c+=(6*noise+6*np.sin(v*84+dx*.1))[...,None]
    else:
        a=np.arctan2(x,-y)
        t=np.hypot(x,y)/457
        fan=a/(.68 if k!=4 else .34)
        phase=fan*17+2*np.sin(t*4+fan*6)
        mask=(abs(fan)<.88+.14*np.sin(t*4))&(t<1-.26*fan**4+
                .029*np.sin(phase)+.012*np.sin(phase*3.9)+noise*.003)
        lo,mid,hi=[('321523','c51f3a','ff8b67'),('872049','ea708d','fff0d3'),
                   ('291550','3352ad','a6bfee'),('902e25','f59a19','ffec99'),
                   ('997433','ebc38f','fffaf1')][k-2]
        z=t+.072*np.sin(phase)+.04*np.sin(phase*2.62)+.11*fan
        c=mix(rgb(lo),rgb(mid),z*1.7-.11)
        c=mix(c,rgb(hi),2*z-1)
        c+=(noise*7+8*np.sin(phase*11.2)-11*(np.sin(phase*6.2)>.85))[...,None]
    return rgba(c,mask)


def stamens(k):
    p=Plate(420)
    rng=np.random.default_rng(k)
    p.pose(500,500)
    for i in range(120):
        a=rng.uniform(0,6.28)
        x,y=np.array([np.cos(a),np.sin(a)])*rng.uniform(185,410)
        p.path([(0,0),(x,y)],'#51361d',4)
        p.oval(x,y,16,24,'#301923' if k==2 else '#ae541b')
        p.oval(x-6,y-10,9,11,'#baa685' if k==2 else '#ffcb3c')
    for j in range(221):
        a=2.39996*j
        x,y=np.array([np.cos(a),np.sin(a)])*12*np.sqrt(j)
        p.oval(x,y,14,c='#212426' if k==2 else '#70421b')
        p.oval(x-3,y-5,9,c='#798369' if k==2 else '#f6ae22')
    p.pop()
    return p.array()
