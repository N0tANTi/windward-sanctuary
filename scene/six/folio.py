"""Second cut of GPT-6. Independent choreography, material and mark-making."""
from math import atan2,cos,sin,exp,pi
from bisect import bisect_right
import numpy as np
import botany
import cabinet
import moths
import motion
import nature
from motion import limit, smooth, blend, MIDDLE, N
from ink import Plate
from plates import unit
from render import Renderer


# Position, breadth, orientation, species. The opening is an entomologist's
# close-up. The flight plate mixes the same specimens at many different scales.
OPEN=[
 (313,502,256,.44,2),(469,413,88,-.98,8),(578,395,156,-.63,1),
 (662,450,127,.61,5),(632,526,91,.34,6),(653,626,151,-.45,7),
 (419,584,90,-1.88,3),(475,683,108,.77,6),(341,389,93,-1.81,4),
 (530,535,198,-1.19,0)]
SWARM=[
 (661,125,161,.21,1),(554,150,71,-.54,5),(517,98,56,-1.12,3),
 (447,174,155,-.21,4),(374,255,85,.21,8),(415,270,75,-.62,6),
 (306,294,68,-1.5,3),(348,365,126,1.93,0),(261,386,80,-1.04,7),
 (292,498,195,.55,2),(207,602,79,-.87,6),(294,623,116,-1.24,1),
 (252,680,79,.36,7),(309,762,149,-.55,5),(391,828,98,1.36,0),
 (419,776,60,.49,8),(489,864,127,.16,4),(591,867,89,-.97,3),
 (639,803,95,-1.15,6),(724,714,194,.16,7),(802,604,91,.8,0),
 (677,588,55,1.43,8),(600,435,115,-.79,2),(528,381,64,-.92,7),
 (506,447,99,.44,6),(436,456,72,.91,3),(390,518,123,.54,5),
 (363,593,43,.17,3),(312,206,36,-.97,6),(594,208,58,-1.21,8),
 (778,797,44,.33,5),(554,786,64,-.66,7),(207,758,43,-.2,8),
 (691,501,184,-.74,4)]

FAST=[
 (0,'egg'),(1,'map'),(0,'type'),(0,'fruit'),(0,'snake'),(0,'shell'),
 (0,'music'),(5,'garden'),(0,'time'),(21,'flight'),(0,'solids'),(0,'garden'),
 (21,'egg'),(7,''),(0,'flight'),(8,''),(0,'shell'),(14,''),(4,'code'),
 (13,''),(2,'fern'),(20,'flight'),(17,'network'),(20,'garden'),
 (17,'sky'),(9,''),(15,'fruit'),(6,''),(22,'music'),(11,''),
 (15,'leaves'),(22,'snake'),(20,'shell'),(9,'')]
assert len(FAST)==34
SHOTS=motion.SHOTS[:3]+[(84,0,'fruit',3.49,.84,-.2)]+motion.SHOTS[4:7]+[
    (134,5,'garden',1.75,.26,.07),(142,0,'solids',1.58,.96,.13),
    (148,0,'egg',1.43,None,-.11),(154,0,'music',1.31,None,-.047),
    (160,0,'shell',1.19,None,.037),(166,1,'map',1.11,None,0),
    (170,21,'garden',1.07,None,0),(174,0,'type',1.04,None,0),
    (178,0,'snake',1.02,None,0),(182,0,'time',1.01,None,0),
    (186,0,'garden',1.,None,0),(190,16,'',1.,None,0),
    (194,0,'solids',1.,None,0),(198,0,'flight',1.,None,0)]
SHOTS+=[(202+3*j,s,it,1.,None,0) for j,(s,it) in enumerate(FAST)]
SHOTS+=[s if s[0]!=384 else (384,19,'title',1.,None,0) for s in motion.SHOTS if s[0]>=304]
CUTS=[s[0] for s in SHOTS]


def camera(shot,idx):
    start,style,item,z,focal,roll=shot
    if start in (0,486):
        t=idx if idx<36 else idx-N
        a=exp(-t*.143)
        z=2.87+4.48*a
        xy=(503+25*a,491+26*a)
        return xy,z,.043*a
    if start==84:
        return (696,532),3.09-.034*(idx-start),-.23
    if start<134 or start>=304:
        return motion.camera(shot,idx)
    u=(idx-start)/(CUTS[CUTS.index(start)+1]-start)
    c=MIDDLE.copy()
    if focal:
        c=blend(c,motion.six(focal),.62*(z-1))
    # Registration varies a little from one plate to the next.
    c+=np.array([cos(start*.723),sin(start*6.51)])*6
    return tuple(c),z*(1.017-u*(.036 if z>1.06 else .009)),roll+.014*sin(start)


def flight(draw,idx):
    launch=354<=idx<444
    macro=idx<36 or idx>=486
    t=(idx if idx<486 else idx-N)/24
    group=OPEN if macro else SWARM
    for i,(x,y,w,a,k) in enumerate(group):
        xy=np.array([x,y],dtype=float)
        bank=.045*cos(i)
        phase=i*2.39996
        blur=0
        gain=(.13 if macro else .07)+.14*sin(i*.92)**2
        if macro:
            if i==len(group)-1:
                gain=.33+.36*exp(-abs(t-.26)*5)
                phase=.35
            else:
                gain*=.76
            draw('tag%d'%i,xy+unit(a+1.99)*w*.41,.04*sin(i),12)
        if launch:
            e=max(0,idx-357-(i*13%16))
            leap=smooth(e/6.8)
            gain=blend(gain,.88,leap)
            bank=.125*sin(i+t*4)*leap
            if i==len(group)-1:
                u=smooth((idx-362)/22)
                xy=blend(xy,np.array([558,552]),u)+[-130*sin(u*pi),115*sin(u*pi)]
                w+=2670*limit((idx-365)/19)**3.9
                a-=u*.28
                if idx>=384:xy+=np.array([-294.,-179.])*(idx-384)
                gain*=1-.89*smooth((idx-377)/6)
                blur=4.3*u**3
            else:
                u=e/(30+(i*13)%37)
                out=atan2(y-515,x-505)+.85*sin(phase)
                xy+=unit(a-pi/2)*115*sin(min(pi,u*4.4))+unit(out)*1030*u**1.82
                a+=atan2(sin(out+pi/2-a),cos(out+pi/2-a))*smooth(u*3)+sin(u*9+phase)*.41*leap
                w*=1+u*u*(4.65 if i%6==3 else -.31)
                blur=3.4*limit(u)*(i%6==3)
        motion.butterfly(draw,xy,a,w,k,t,phase,gain,bank,blur)


def animate(draw,shot,idx):
    item=shot[2]
    if item=='flight' or item=='title' and idx<426:
        flight(draw,idx)
    elif item in ('garden','bloom','fruit'):
        botany.garden(draw,idx,item=='bloom',item=='fruit')
    elif item=='leaves':
        for name,xy,a,w in botany.herbarium()[1]:
            draw(name,xy,a,w,2)
    elif item=='time':
        motion.animate(draw,shot,idx)


def tag(i):
    p=Plate(180)
    p.text(str([24,7,1,3,15,19,8,12,18,9][i]),500,500,483,'timesi','#644832')
    return p.array()


class Folio(Renderer):
    shots=SHOTS
    cuts=CUTS
    labels={**Renderer.labels,'fruit':'stems'}
    animate=staticmethod(animate)
    camera=staticmethod(camera)
    finish_shader='antique.frag'
    artists={'wing':moths.wings,'body':moths.body,'tag':tag,
             'blade':botany.leaf,'bud':botany.pod,'paint':botany.petal}

    def art(self,name):
        if name not in self.cache:
            if name[:-1] in self.artists:a=self.artists[name[:-1]](int(name[-1]))
            elif name=='stems':a=botany.herbarium()[0]
            elif name=='pollen':a=nature.stamens(5)
            elif name in ('egg','shell'):a=cabinet.cabinet(name)
            elif name=='sky':a=cabinet.sky()
            else:return super().art(name)
            self.cache[name]=self.texture(a)
        self.cache[name].use(0)

    def frame(self,i,proof=False):
        shot=self.shots[bisect_right(self.cuts,i)-1]
        xy,_,a=camera(shot,i)
        self.finish['plateId']=shot[0]
        self.finish['origin']=xy
        self.finish['roll']=a
        self.finish['style']=shot[1]
        return super().frame(i,proof)
