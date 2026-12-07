"""Build the 128-beat ensemble cut of Flip Side from the user's local archive."""
import math
from bisect import bisect_right

import moderngl
import numpy as np
from PIL import Image, ImageDraw
from scipy.spatial import Delaunay

from build_cards import (ART, ASPECT, BEAT, BLACK, DESIGN_FPS, FULLSCREEN, HERE,
                         LILAC, OUT, PAPER, RED, VIOLET, Director, build_edition,
                         ease, font, rgb)
from overdrive_audio import DROPS, DURATION, soundtrack

TAU=math.tau
EXTRA={
    "power":("01","04-power"), "aki":("01","05-aki"), "angel":("01","08-angel"),
    "makima":("01","03-makima"), "pochita":("01","07-pochita"),
    "power_denji":("02","05-power-denji"), "aki_city":("02","06-aki"),
    "pair":("02","07-aki-angel"), "makima_veil":("02","01-makima"),
    "spark":("03","04-reze-twilight-spark"), "violet":("03","01-reze-purple-glow"),
    "inkburst":("03","06-reze-explosion-art"),
}

# Poster, illustration, focus point, spot colours and printed name.
CAST=(
    ("power","power_denji",(.34,.34),"#efe53b","#f5485d","POWER","帕瓦"),
    ("aki","aki_city",(.51,.40),"#83bfc6","#e4c899","AKI","早川秋"),
    ("angel","pair",(.47,.26),"#efc2c0","#d6c890","ANGEL","天使恶魔"),
    ("makima","makima_veil",(.55,.32),"#e6514d","#d4ae7c","MAKIMA","玛奇玛"),
    ("pochita","denji",(.48,.26),"#ff9c52","#ef528c","POCHITA","波奇塔"),
)
MARKS=(0,4,12,16,20,24,28,32,36,40,44,48,52,54,56,58,60,64,68,72,76,80,84,
       88,92,96,98,100,101,102,103,104,108,112,116,120)


class Overdrive(Director):
    def __init__(self,archive,width):
        super().__init__(archive,width,ART|EXTRA)
        self.lettering={}
        self.spread=self.gl.program(vertex_shader=FULLSCREEN,fragment_shader=(HERE/"overdrive.frag").read_text())
        self.full=self.gl.vertex_array(self.spread,[])
        self.spread["firstArt"]=3
        self.spread["secondArt"]=4
        self.shards=self.gl.program(vertex_shader=(HERE/"shards.vert").read_text(),
                                    fragment_shader=(HERE/"shards.frag").read_text())
        self.shards["image"]=5
        self.pieces=self.make_shards()
        self.impulse=self.gl.program(vertex_shader=FULLSCREEN,fragment_shader=(HERE/"impact.frag").read_text())
        self.impulse_quad=self.gl.vertex_array(self.impulse,[])

    def make_shards(self):
        rng=np.random.default_rng(416)
        # The centre breaks into splinters, the edges into large readable pieces.
        edges=np.linspace(0,1,7)
        border=[(a,b) for v in edges for a,b in ((v,0),(v,1),(0,v),(1,v))]
        cloud=np.vstack((border,rng.uniform(0,1,(48,2)),
                         np.clip(rng.normal((.46,.48),(.12,.16),(52,2)),.001,.999)))
        points=np.unique(cloud,axis=0)
        rows=[]
        for tri in Delaunay(points).simplices:
            pts=points[tri]
            center=pts.mean(axis=0)
            direction=(center-(.46,.48))*(ASPECT,1.)
            dist=np.linalg.norm(direction)
            direction/=max(.006,dist)
            drift=direction*rng.uniform(.31,.82)+rng.normal(0,.095,2)
            spin=rng.uniform((1.6,-2.2),(5.2,2.2))
            spin[0]*=rng.choice((-1,1))
            seed=rng.uniform(0,1)
            for corner,p in enumerate(pts):
                rows.append((*p,*center,*drift,*spin,*np.eye(3)[corner],seed))
        buffer=self.gl.buffer(np.asarray(rows,dtype="f4").tobytes())
        return self.gl.vertex_array(self.shards,[(buffer,"2f 2f 2f 2f 3f 1f",
            "point","centre","drift","spin","barycentric","seed")])

    def words(self,text,x,y,points,colour=PAPER,face="impact.ttf",scale=1.,alpha=1.):
        key=(text,points,colour,face)
        if key not in self.lettering:
            f=font(face,points)
            l,t,r,b=f.getbbox(text)
            im=Image.new("RGBA",(r-l+10,b-t+10))
            ImageDraw.Draw(im).text((5-l,5-t),text,font=f,fill=colour)
            self.lettering[key]=(self.texture(im),im.size)
        tex,(w,h)=self.lettering[key]
        size=(scale*w/1920,scale*h/1080)
        self.draw(4,(x+size[0]*.5,y+size[1]*.5),size,texture=tex,alpha=alpha)

    def spread_page(self,mode,a,b,local,length,focus_a,focus_b,width_a,width_b,
                    spot=RED,other=LILAC,impact=None):
        pg=self.spread
        pg["mode"]=mode
        pg["local"]=local
        pg["progress"]=min(1.,local/length)
        pg["beat"]=self.beat
        pg["hit"]=math.exp(-3.2*(local%2)) if impact is None else impact
        pg["spot"]=rgb(spot)
        pg["other"]=rgb(other)
        pg["cameraA"]=(*focus_a,width_a,self.aspects[a])
        pg["cameraB"]=(*focus_b,width_b,self.aspects[b])
        self.art[a].use(3)
        self.art[b].use(4)
        self.full.render(vertices=3)

    def eyes(self,b):
        self.spread_page(0,"denji","reze",b,4,(.46,.265),(.52,.30),1.20+.036*b,1.18+.026*b)
        self.words("DENJI",.035,.065,54,"#ed864e")
        self.words("REZE",.864,.852,54,"#c19cda")
        self.words("OVERDRIVE",.434,.075,36,PAPER,"consolab.ttf",alpha=ease(b/.8))

    def shock(self,age,origin,colour,seed,weight=1.):
        self.impulse["age"]=age
        self.impulse["origin"]=origin
        self.impulse["colour"]=rgb(colour)
        self.impulse["seed"]=seed
        self.impulse["weight"]=weight
        self.impulse_quad.render(vertices=3)

    def cast_portrait(self,index,local):
        poster,drawing,focus,colour,accent,name,cn=CAST[index]
        spread=.69 if name=="ANGEL" else .65
        self.spread_page(1,poster,drawing,local,4,(.50,.46 if name=="POCHITA" else .29),focus,
                         .49+.018*local,spread+.027*local,colour,accent)
        if name=="POWER":
            self.shock(local*.86,(.84,.18),accent,3.,.76)
        elif name=="ANGEL":
            width=spread+.027*local
            halo=(.723+(.573-focus[0])*width,.41+(.066-focus[1])*width*ASPECT/self.aspects[drawing])
            self.draw(5,halo,(.12,.20),ink="#fff4d7",angles=(-.14,0.,1.25),
                      tilt=.7*local,alpha=.56)
        elif name=="MAKIMA":
            for j in (0,1,2):
                r=.10+.058*j+.016*math.sin(local*1.5)
                self.draw(5,(.903,.746),(r,r*ASPECT),ink=colour,tilt=local*.8+j*1.4,alpha=.56)
        entry=1-ease(local/.9)
        x=.042-.22*entry
        self.words(name,x+.004,.697,169,accent)
        self.words(name,x,.690,169)
        self.words(cn,x+.004,.875,37,colour,"msyhbd.ttc")
        if local>2.8:
            self.draw(6,(.35+.26*ease((local-2.8)/1.2),.92),(.21,.044),ink=accent,
                      alpha=.77*math.sin(math.pi*ease((local-2.8)/1.2)))

    def runway(self,b,fast):
        palette=("#f5485d","#7755a6") if fast else ("#d7a869","#85669c")
        self.spread_page(4,"reze","denji",b,8,(.5,.5),(.5,.5),1,1,*palette)
        tags=(("power","aki","angel","makima","pochita","bomb","chainsaw","reze","denji")
              if not fast else ("denji","reze","angel","power","makima","pochita","aki","bomb","chainsaw"))
        # Draw each lane back-to-front. The cards expand past the camera rather
        # than disappearing at the vanishing point.
        travel=(.91 if fast else .74)*b
        for j in range(14,-1,-1):
            z=.85+j*.75-travel
            if z<.35 or z>6.7:continue
            s=1/z
            side=1 if j%2 else -1
            bend=.052*math.sin(z*1.46+b*.65)
            x=.5+(side*.54+bend)*s
            y=.476+(.093*math.sin(j*1.8+b*.49))*s
            turns=.36*math.sin(z*.94+j)-side*.24
            roll=side*(.10+.07*math.sin(b*.80))
            if fast:
                phi=.72*math.sin(b*.54)+.42*(z-1.)
                dx,dy=(x-.5)*ASPECT,y-.47
                x=.5+(dx*math.cos(phi)-dy*math.sin(phi))/ASPECT
                y=.47+dx*math.sin(phi)+dy*math.cos(phi)
                roll+=phi
            self.card(tags[j%len(tags)],x,y,.96*s,roll,
                      turns,-.12*math.cos(z),palette[j%2])
        if not fast:
            self.words("FLIP SIDE",.423,.465,47,"#e3c3d7",scale=.91)

    def fuse(self,b):
        self.spread_page(2,"spark","violet",b,12,(.54,.27),(.49,.36),
                         .94+.032*b,.91+.015*b,"#dca25f","#ba91e6",impact=0.)
        if 3.5<b<9.5:
            u=ease((b-3.5)/6)
            size=.16+.22*u
            self.draw(5,(.382+.13*u,.445),(size,size*ASPECT),ink="#fccb86",
                      tilt=-.45-2.8*u,alpha=math.sin(math.pi*u)*.57)

    def fracture(self,tag,focus,width,age,ink):
        pg=self.shards
        pg["elapsed"]=age
        pg["view"]=(*focus,width,self.aspects[tag])
        pg["reverseInk"]=rgb(ink)
        self.art[tag].use(5)
        self.pieces.render()

    def first_drop(self,b):
        focus=(.51+.029*math.sin(b*.76),.31+.015*math.cos(b*.84))
        self.spread_page(6,"fire","neon",b,8,focus,(.5,.28),.97+.037*b,.7,
                         "#ff7138","#b94793")
        if b<4.8:
            self.fracture("spark",(.54,.27),.99,b*1.16,"#dca0c5")
        self.shock(b%4,(.47,.39),"#ffb44e",17. if b<4 else 58.)
        if b>2.5:
            u=ease((b-2.5)/1.2)
            self.words("CHAINSAW",.034-.28*(1-u),.73,143,BLACK)
            self.words("CHAINSAW",.030-.28*(1-u),.725,143,PAPER)
            self.words("电次",.036,.897,37,PAPER,"msyhbd.ttc",alpha=u)

    def duel(self,b,second=False):
        u=b/8
        pulse=math.exp(-3*(b%2))
        self.spread_page(3,"fire","inkburst" if second else "neon",b,8,
                         (.48+.03*u,.315),(.52 if second else .56,.27),
                         .58+.053*u,.61+.046*u,"#fc672b","#ca8ce0",impact=pulse)
        if second and b<4.8:
            self.fracture("violet",(.51,.34),.99,b*.92,"#fa8736")
        self.shock(b%4,(.49,.46),"#efa9d5" if second else "#ffd077",35.,.92)
        if not second or b>2.4:
            self.words("CHAINSAW",.023,.846,90,BLACK)
            self.words("CHAINSAW",.021,.84,90,PAPER)
            self.words("BOMB",.805,.846,90,BLACK)
            self.words("BOMB",.803,.84,90,PAPER)

    def comic(self,b):
        # Alternating asymmetric panels culminate in the uninterrupted drawing
        # that breaks apart on the following downbeat.
        seq=((0,"power_denji","aki_city","fire"),(2,"makima_veil","pair","neon"),
             (4,"pochita","power","inkburst"),(5,"aki","angel","fire"),
             (6,"makima","denji","neon"))
        if b>=7:
            self.spread_page(6,"violet","fire",b-7,1,(.51,.34),(.5,.27),.99,.6)
            return
        mark,a,c,hero=next(s for s in reversed(seq) if b>=s[0])
        age=b-mark
        self.draw(0,stock="#e6dfca",ink=RED)
        rise=math.exp(-4.5*age)*.12
        self.panel(a,(.212,.252+rise,.398,.46),(.46,.34),1.03+.08*age)
        self.panel(c,(.212,.744-rise,.398,.46),(.47,.30),1.07)
        self.panel(hero,(.708,.5,.564,.944),(.51,.34),1.13+.06*age)
        for j in range(3):
            self.panel(hero,(.64+.036*j+rise,.744+.044*j,.48,.026),
                       (.51,.40+.035*j),1.27,duo=(BLACK,"#f79c61") if j==0 else None)
        self.draw(6,(.427+.046*age,.515),(.19,.082),ink=BLACK)

    def landing(self,b):
        self.spread_page(4,"fire","neon",b,8,(.5,.5),(.5,.5),1,1,"#ee5d36","#98669d")
        turn=ease((b-4)/1.6)
        hero=turn<.5
        angle=math.pi*(turn if hero else turn-1)
        fly=math.exp(-b*1.85)
        gap=.172+.53*fly
        h=.87+.08*math.sin(math.pi*turn)
        self.draw(5,(.5,.50),(.63,1.12),ink=LILAC,tilt=-1.75+.23*b)
        self.card("chainsaw" if hero else "denji",.50-gap,.50,h,-.09-.47*fly,
                  angle+.08,.053,RED)
        self.card("bomb" if hero else "reze",.50+gap,.51,h,.07+.46*fly,
                  -angle-.07,-.05,LILAC)
        self.words("SIDE B" if hero else "SIDE A",.032,.885,55,PAPER,"consolab.ttf")

    def frame(self,index):
        b=self.beat=index/(DESIGN_FPS*BEAT)
        self.targets[0].use()
        self.gl.enable(moderngl.BLEND)
        self.prog["time"]=index/DESIGN_FPS
        if b<4:self.eyes(b)
        elif b<12:self.cover(b-4)
        elif b<16:self.daylight(b-12,False)
        elif b<36:self.cast_portrait(int((b-16)//4),(b-16)%4)
        elif b<44:self.runway(b-36,False)
        elif b<48:self.daylight(b-44,True)
        elif b<52:self.gesture(b-48)
        elif b<60:self.flip((b-52)%4,b>=56)
        elif b<DROPS[0]:self.fuse(b-60)
        elif b<80:self.first_drop(b-DROPS[0])
        elif b<88:self.duel(b-80)
        elif b<96:self.runway(b-88,True)
        elif b<DROPS[1]:self.comic(b-96)
        elif b<112:self.duel(b-DROPS[1],True)
        elif b<120:self.landing(b-112)
        else:self.afterimage(b-120)
        self.gl.disable(moderngl.BLEND)
        self.targets[1].use()
        mark=MARKS[bisect_right(MARKS,b)-1]
        age=b-mark
        hit=(1-ease(age/.84)) if mark else 0.
        if 70.8<=b<72 or b>=120.6:hit=0.
        pg=self.finish
        pg["frameIndex"]=float(index)
        pg["seed"]=3.71+1.63*mark
        pg["phase"]=.46*(1-hit)
        pg["split"]=.035+3.5*hit
        pg["tear"]=1.76*hit
        pg["feedback"]=0
        self.screen.render(vertices=3)
        return self.targets[1].read(components=3,alignment=1)


if __name__=="__main__":
    build_edition(__doc__,Overdrive,soundtrack,OUT/"overdrive","Flip Side - Overdrive",DURATION)
