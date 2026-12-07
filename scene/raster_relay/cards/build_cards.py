"""Render Flip Side locally from the supplied card archive."""
import argparse
import io
import math
import subprocess
import sys
import tempfile
import wave
import zipfile
from functools import lru_cache
from pathlib import Path

import moderngl
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy import signal

HERE=Path(__file__).resolve().parent
sys.path.insert(0,str(HERE.parent))
from score import BEAT, RATE, compose
from timeline import DESIGN_FPS, DELIVERY_FPS

OUT=HERE.parents[2]/"output/raster_relay/flip-side"
DELIVERY_FRAMES=round(48*BEAT*DELIVERY_FPS)
DURATION=DELIVERY_FRAMES/DELIVERY_FPS
ASPECT=16/9

# Folder numbers disambiguate the repeated Reze portraits in this archive.
ART={
    "denji":("01","01-denji"), "chainsaw":("01","02-chainsawman"),
    "reze":("01","06-reze"), "bomb":("01","09-bomb"),
    "street":("02","03-reze-city"), "fire":("02","08-csm-fire"),
    "cafe":("03","07-reze-cafe-wink"), "hand":("03","08-reze-pin-pull"),
    "neon":("03","03-reze-neon-boom"), "flower":("03","09-reze-violet-flower"),
}
PAPER="#e8e6d8"
BLACK="#17161c"
VIOLET="#70538d"
LILAC="#b89dc1"
RED="#e34b23"

VERTEX="""#version 330
out vec2 uv;
uniform vec2 center, size;
uniform vec3 angles;
void main(){
    const vec2 corners[4]=vec2[4](vec2(0,0),vec2(1,0),vec2(0,1),vec2(1,1));
    uv=corners[gl_VertexID];
    vec2 q=(uv-.5)*size*vec2(1.7777778,1.);
    float depth=1.+q.x*sin(angles.y)*.84+q.y*sin(angles.z)*.64;
    q*=cos(angles.yz);
    float a=angles.x;
    q=mat2(cos(a),sin(a),-sin(a),cos(a))*q;
    gl_Position=vec4((center*2.-1.)*depth+2.*q/vec2(1.7777778,1.),0.,depth);
}"""
FULLSCREEN="""#version 330
out vec2 uv;
void main(){
    uv=vec2((gl_VertexID&1)*2,(gl_VertexID>>1)*2);
    gl_Position=vec4(uv*2.-1.,0.,1.);
}"""


def ease(x):
    x=min(1,max(0,x))
    return x*x*(3-2*x)


@lru_cache(None)
def rgb(value):
    return tuple(v/255 for v in bytes.fromhex(value.lstrip("#")))


@lru_cache(None)
def font(face,size):
    return ImageFont.truetype(face,size)


def type_layer(name):
    """Compose letterpress titles at delivery size with space reserved for the art."""
    image=Image.new("RGBA",(1920,1080))
    draw=ImageDraw.Draw(image)
    def write(x,y,txt,size,colour=BLACK,face="impact.ttf"):
        draw.text((x,y),txt,anchor="lt",font=font(face,size),fill=colour)
    def micro(x,y,txt,colour=BLACK):
        write(x,y,txt,27,colour,"consolab.ttf")
    def cn(x,y,txt,colour=BLACK,size=36):
        write(x,y,txt,size,colour,"msyhbd.ttc")
    if name=="cover":
        micro(88,108,"CHAINSAW MAN")
        write(78,202,"FLIP",271)
        write(78,455,"SIDE",271)
        draw.line((91,777,638,777),fill=BLACK,width=3)
        cn(88,812,"电次 × 蕾塞")
        micro(92,931,"SIDE A   /   SIDE B",VIOLET)
    elif name in ("street","cafe"):
        micro(85,96,"SIDE A    /    REZE")
        write(76,763,"REZE",211)
        cn(531,909,"蕾塞",size=44)
    elif name=="hand":
        micro(85,98,"SIDE A    /    REZE")
        write(78,723,"PULL",232)
    elif name in ("reze","bomb","denji","chainsaw"):
        dark=name in ("bomb","chainsaw")
        x=965
        ink=PAPER if dark else BLACK
        names={"reze":("REZE","蕾塞"),"bomb":("BOMB","炸弹人"),
               "denji":("DENJI","电次"),"chainsaw":("CHAIN","电锯人")}
        title,subtitle=names[name]
        micro(x,191,"SIDE B" if dark else "SIDE A",ink)
        write(x-5,298,title,232,ink)
        if name=="chainsaw":
            write(x-5,516,"SAW",232,RED)
            cn(x,824,subtitle,ink,48)
        else:
            draw.line((x,612,x+663,612),fill=ink,width=3)
            cn(x,655,subtitle,ink,48)
    elif name=="contact":
        micro(86,76,"DENJI    /    REZE",PAPER)
        micro(87,965,"SIDE A    ×    SIDE B",PAPER)
    elif name=="fire":
        write(90,86,"CHAINSAW",126,PAPER)
        write(94,220,"MAN",126,PAPER)
    elif name=="end":
        micro(93,118,"CHAINSAW MAN",PAPER)
        write(88,239,"FLIP",203,PAPER)
        write(88,431,"SIDE",203,PAPER)
        cn(93,736,"电次 × 蕾塞",PAPER)
        draw.line((95,834,531,834),fill=LILAC,width=3)
    return image


class Director:
    def __init__(self,archive,width,catalog=ART):
        self.width=width
        self.height=width*9//16
        gl=self.gl=moderngl.create_standalone_context(require=330)
        self.prog=gl.program(vertex_shader=VERTEX,fragment_shader=(HERE/"paper.frag").read_text())
        self.mesh=gl.vertex_array(self.prog,[])
        self.finish=gl.program(vertex_shader=FULLSCREEN,fragment_shader=(HERE.parent/"finish.frag").read_text())
        self.screen=gl.vertex_array(self.finish,[])
        self.targets=[]
        for _ in range(2):
            tex=gl.texture((self.width,self.height),4)
            tex.repeat_x=tex.repeat_y=False
            self.targets.append(gl.framebuffer([tex]))
        self.art={}
        self.aspects={}
        with zipfile.ZipFile(archive) as src:
            for tag,(group,stem) in catalog.items():
                hits=[n for n in src.namelist() if Path(n).parent.name.startswith(group+"-")
                      and Path(n).name==stem+".jpg"]
                if len(hits)!=1:
                    raise ValueError(f"Expected one {group}/{stem}.jpg in the card archive")
                with Image.open(io.BytesIO(src.read(hits[0]))) as im:
                    self.aspects[tag]=im.width/im.height
                    im.thumbnail((1700,2050),Image.Resampling.LANCZOS)
                    self.art[tag]=self.texture(im.convert("RGB"))
        self.type={}
        self.blank=self.texture(Image.new("RGB",(1,1)))
        self.prog["picture"]=0
        self.finish["artwork"]=1
        self.targets[0].color_attachments[0].use(1)
        self.gl.blend_func=moderngl.SRC_ALPHA,moderngl.ONE_MINUS_SRC_ALPHA

    def texture(self,image):
        tex=self.gl.texture(image.size,len(image.getbands()),image.tobytes())
        tex.repeat_x=tex.repeat_y=False
        tex.build_mipmaps()
        return tex

    def draw(self,kind,center=(.5,.5),size=(1.,1.),texture=None,crop=(0.,0.,1.,1.),
             angles=(0.,0.,0.),ink=BLACK,stock=PAPER,alpha=1.,tilt=0.,intensity=1.):
        pg=self.prog
        pg["kind"]=kind
        pg["center"]=center
        pg["size"]=size
        pg["crop"]=crop
        pg["angles"]=angles
        pg["ink"]=rgb(ink)
        pg["stock"]=rgb(stock)
        pg["alpha"]=alpha
        pg["tilt"]=tilt
        pg["intensity"]=intensity
        (texture or self.blank).use(0)
        self.mesh.render(moderngl.TRIANGLE_STRIP,vertices=4)

    def title(self,name,dx=0,dy=0,alpha=1):
        if name not in self.type:
            self.type[name]=self.texture(type_layer(name))
        self.draw(4,(.5+dx,.5+dy),texture=self.type[name],alpha=alpha)

    def card(self,tag,x,y,h,roll=0,yaw=0,pitch=0,edge=LILAC):
        w=h*self.aspects[tag]/ASPECT
        angles=(roll,yaw,pitch)
        self.draw(3,(x+.010,y+.022),(w*1.11,h*1.09),angles=angles)
        self.draw(1,(x,y),(w,h),self.art[tag],angles=angles,ink=edge,tilt=yaw+roll)

    def panel(self,tag,rect,focus=(.5,.5),zoom=1.,duo=None,alpha=1.):
        x,y,w,h=rect
        ratio=w/h*ASPECT/self.aspects[tag]
        dw,dh=min(1.,ratio)/zoom,min(1.,1/ratio)/zoom
        u=min(1-dw,max(0,focus[0]-dw*.5))
        v=min(1-dh,max(0,focus[1]-dh*.5))
        self.draw(8 if duo else 2,(x,y),(w,h),self.art[tag],(u,v,dw,dh),
                  ink=duo[0] if duo else BLACK,stock=duo[1] if duo else PAPER,alpha=alpha)

    def cover(self,b):
        a=ease(b/1.3)
        self.draw(0,ink=VIOLET)
        self.draw(5,(.70,.49),(.59,1.05),ink=RED,tilt=-1.6+.13*b)
        self.title("cover",dx=-.055*(1-a))
        self.card("denji",.565-.09*(1-a),.49,.76,-.115+.016*math.sin(b),-.17,.04,RED)
        self.card("reze",.804+.22*(1-a),.54,.79,.080-.019*math.cos(b),.19,-.05)
        if 6.5<=b<7.45:
            slide=ease((b-6.5)/.95)
            self.draw(6,(.14+.91*slide,.726),(.26,.069),ink=VIOLET,alpha=math.sin(math.pi*slide))

    def daylight(self,b,cafe):
        progress=b/4
        card="cafe" if cafe else "street"
        self.draw(0,stock="#eadce0" if cafe else PAPER,ink=VIOLET)
        self.panel(card,(.375,.447,.66,.49),(.47+.04*progress,.31 if cafe else .19),
                   zoom=1.06+.10*progress,duo=(VIOLET,"#f8ead8") if cafe else None)
        self.panel(card,(.315,.716,.54,.031),(.47,.44),zoom=1.35)
        self.draw(5,(.76,.53),(.53,.94),ink=VIOLET,tilt=-1.+.18*b)
        self.card(card,.75+.018*math.sin(b),.51,.83,.040*math.sin(.8*b),
                  -.21+.29*progress,.04)
        self.title("cafe" if cafe else "street")

    def gesture(self,b):
        self.draw(0,stock=PAPER,ink=VIOLET)
        self.panel("hand",(.338,.447,.60,.37),(.36,.252),zoom=1.61+.20*b/4)
        self.card("hand",.755,.515,.85,.030*math.sin(b),-.17-.085*b,.03)
        # The enlargement fixes the hand in the left quarter of the page.
        release=ease((b-2.7)/1.3)
        self.draw(5,(.32-.03*release,.435+.045*release),
                  (.18+.29*release,.32+.52*release),ink=RED,tilt=-1.8+b*.33+1.6*release)
        self.title("hand")

    def flip(self,b,denji):
        front,back=("denji","chainsaw") if denji else ("reze","bomb")
        f=ease((b-1.34)/1.22)
        reverse=f>=.5
        art=back if reverse else front
        yaw=math.pi*(f-1 if reverse else f)+.046*math.sin(b*2)
        paper=("#2c201d" if denji else "#25202f") if reverse else PAPER
        spot=RED if denji else LILAC
        self.draw(0,stock=paper,ink=spot)
        self.panel(art,(.259,.46,.48,.65),(.53,.31),1.22,
                   (BLACK,spot) if reverse else (VIOLET,PAPER),.57)
        self.draw(5,(.29,.48),(.50,.89),ink=spot,tilt=-.87+1.35*f)
        self.card(art,.286,.50,.855+.065*math.sin(math.pi*f),
                  -.039+.079*f,yaw,.046,spot)
        self.title(art,dx=.083*math.sin(math.pi*f)*(1 if reverse else -1))

    def contact(self,b):
        self.draw(0,stock=BLACK,ink=LILAC)
        for j,tag in enumerate(("denji","reze","chainsaw","bomb")):
            delay=j*.15
            shift=.17*(1-ease((b-delay)/.69))
            x=.145+j*.237
            self.panel(tag,(x,.50+shift,.213,.59),(.52,.28),1.13+.085*b)
            self.panel(tag,(x,.823+shift,.213,.027),(.5,.23),1.23)
        self.title("contact")

    def collision(self,b):
        # Alternating long and short exposures keep the two protagonists legible.
        sequence=((0,"fire"),(1.5,"neon"),(2.0,"fire"),(2.5,"neon"),(3.0,"fire"),
                  (4.5,"neon"),(5.5,"fire"),(6.0,"neon"),(6.5,"fire"))
        start,tag=next(item for item in reversed(sequence) if b>=item[0])
        local=b-start
        hot=tag=="fire"
        ink=RED if hot else VIOLET
        self.draw(0,stock=BLACK if hot else "#bba8c8",ink=ink)
        x=.58 if hot else .42
        focus=(.48,.31) if hot else (.62,.27)
        self.panel(tag,(x,.49,.86,.70),focus,1.05+.12*local)
        self.panel(tag,(1.-x,.88,.69,.044),focus,1.30,duo=(BLACK,ink))
        # The copy occupies peripheral scan strips while the central face stays intact.
        for j in range(3):
            delta=.075*math.exp(-4.8*local)*(1 if j%2 else -1)
            py=.15+j*.036
            self.panel(tag,(x+delta,py,.80,.022),(.47,.15+.025*j),1.13)
        if hot:
            self.draw(7,(.85,.69),(.29,.48),ink=RED,tilt=.45*local)
            self.title("fire")
        else:
            self.draw(6,(.78+.09*local,.72),(.35,.117),ink=LILAC)
        if local<.71:
            speed=math.exp(-4.2*local)
            y=.75 if hot else .19
            for j in range(4,0,-1):
                x=.37+.62*local-.037*j*speed
                self.draw(6,(x,y),(.28,.087),ink=RED if hot else PAPER,alpha=.10+.075*(4-j))

    def afterimage(self,b):
        self.draw(0,stock="#302838",ink=LILAC)
        self.panel("flower",(.726,.485,.56,.87),(.47+.015*math.sin(b*.52),.51),1.04+.05*b/8)
        self.panel("flower",(.743,.946,.47,.014),(.52,.71),1.08,duo=(VIOLET,LILAC))
        self.title("end",dy=.019*(1-ease(b/1.5)))

    def frame(self,index):
        t=index/DESIGN_FPS
        beat=t/BEAT
        self.targets[0].use()
        self.gl.enable(moderngl.BLEND)
        self.prog["time"]=t
        if beat<8:self.cover(beat)
        elif beat<16:self.daylight((beat-8)%4,beat>=12)
        elif beat<20:self.gesture(beat-16)
        elif beat<28:self.flip((beat-20)%4,beat>=24)
        elif beat<32:self.contact(beat-28)
        elif beat<40:self.collision(beat-32)
        else:self.afterimage(beat-40)
        # Use the parent film's optical pass only around cut and flip accents.
        marks=(0,8,12,16,20,22,24,26,28,32,33.5,34,34.5,35,36.5,37.5,38,38.5,40)
        mark=next(m for m in reversed(marks) if beat>=m)
        phase=(beat-mark)/.52
        self.gl.disable(moderngl.BLEND)
        self.targets[1].use()
        pg=self.finish
        pg["seed"]=17.71+3.1*mark
        pg["frameIndex"]=float(index)
        pg["phase"]=min(.46,phase) if mark else .46
        pg["split"]=2.15*(1-ease(phase)) if mark else .02
        pg["tear"]=1.3*(1-ease(phase)) if mark else 0.
        pg["feedback"]=0
        self.screen.render(vertices=3)
        return self.targets[1].read(components=3,alignment=1)


def score(folder):
    base=folder/"relay.wav"
    compose(base)
    with wave.open(str(base),"rb") as f:
        mix=np.frombuffer(f.readframes(round(DURATION*RATE)),dtype="<i2").reshape(-1,2)/32768
    t=np.arange(len(mix))/RATE
    beat=t/BEAT
    # The same break recedes beneath the daylight cards and the flower coda.
    low=signal.sosfilt(signal.butter(3,940,fs=RATE,output="sos"),mix,axis=0)
    lift=np.interp(beat,[0,2,7.5,8,16,20,27.8,28,39.7,40,47.8],[.18,.60,.68,.33,.48,.83,1,.92,1,.04,.01])
    mix=(low*(1-lift[:,None])+mix*lift[:,None])*np.interp(beat,[0,1,39.8,40.1,48],[.48,.88,.95,.45,.17])[:,None]
    rng=np.random.default_rng(841)
    for mark in (8,16,22,26,28,32,40):
        i=round(mark*BEAT*RATE)
        tt=np.arange(round(.26*RATE))/RATE
        hiss=signal.sosfilt(signal.butter(2,[1300,7500],fs=RATE,btype="bandpass",output="sos"),rng.normal(size=len(tt)))
        snap=np.sin(2*math.pi*(1300*tt+8*(1-np.exp(-tt/.014))))*np.exp(-tt/.019)
        sound=(.12*hiss*np.exp(-tt/.044)+.11*snap)*np.minimum(tt/.002,1)
        mix[i:i+len(tt)]+=sound[:,None]*[.76,1.]
    coda=np.maximum(0,t-40*BEAT)
    tail=(.068*np.sin(2*np.pi*329.63*coda)+.033*np.sin(2*np.pi*493.88*coda))*np.exp(-coda*1.3)*np.minimum(coda/.028,1)
    mix+=tail[:,None]*[1.,.83]
    mix*=np.minimum(t/.016,1)[:,None]*np.minimum((DURATION-t)/.31,1)[:,None]
    mix*=.78/max(.01,np.max(np.abs(mix)))
    dest=folder/"cut.wav"
    with wave.open(str(dest),"wb") as f:
        f.setparams((2,2,RATE,0,"NONE",""))
        f.writeframes((mix*32767).astype("<i2").tobytes())
    return dest


def render_movie(d,dest,duration,make_score):
    frames=math.ceil(duration*DESIGN_FPS)
    with tempfile.TemporaryDirectory(dir=dest.parent) as temp:
        folder=Path(temp)
        audio=make_score(folder)
        movie=folder/"render.mp4"
        command=["ffmpeg","-v","error","-y","-f","rawvideo","-pix_fmt","rgb24","-s",f"{d.width}x{d.height}",
                 "-r",str(DESIGN_FPS),"-i","pipe:0","-i",str(audio),"-map","0:v","-map","1:a",
                 "-vf",f"fps={DELIVERY_FPS}:round=up,scale=out_color_matrix=bt709,format=yuv420p",
                 "-t",str(duration),"-c:v","libx264","-crf","17","-preset","veryfast","-threads","8",
                 "-colorspace","bt709","-color_primaries","bt709","-color_trc","bt709",
                 "-c:a","aac","-b:a","256k","-movflags","+faststart",str(movie)]
        with subprocess.Popen(command,stdin=subprocess.PIPE) as proc:
            try:
                for i in range(frames):proc.stdin.write(d.frame(i))
            finally:
                proc.stdin.close()
            if proc.wait():raise RuntimeError("Video encoding failed.")
        movie.replace(dest)
        print(dest)


def build_edition(description,director,make_score,folder,title,duration):
    parser=argparse.ArgumentParser(description=description)
    parser.add_argument("archive",type=Path)
    parser.add_argument("--width",type=int,default=1920)
    parser.add_argument("--still",type=int,nargs="+",help="24 fps design frames")
    args=parser.parse_args()
    if args.width<=0 or args.width%32:parser.error("Use a width divisible by 32")
    frames=math.ceil(duration*DESIGN_FPS)
    if args.still and any(not 0<=i<frames for i in args.still):parser.error("Frame outside film")
    folder.mkdir(parents=True,exist_ok=True)
    d=director(args.archive,args.width)
    if args.still:
        for i in args.still:
            Image.frombytes("RGB",(d.width,d.height),d.frame(i)).save(folder/f"frame-{i:03}.png")
        return
    dest=folder/(f"{title}.mp4" if d.width==1920 else f"{title}-{d.width}.mp4")
    render_movie(d,dest,duration,make_score)


def main():
    build_edition(__doc__,Director,score,OUT,"Flip Side",DURATION)


if __name__=="__main__":
    main()
