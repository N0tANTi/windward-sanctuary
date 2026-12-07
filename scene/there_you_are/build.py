"""Render the Chinese short directly with a standalone OpenGL context and FFmpeg."""
import argparse
import os
from pathlib import Path
import shutil
import subprocess
import tempfile

import moderngl
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

from edit import FPS, FRAMES, PLATES, SCOPES, SKIES, SYNTH, shot, text_cues
from geometry import Laboratory
from scopes import expose
from score import compose
from sky import develop

HERE=Path(__file__).resolve().parent
OUT=HERE.parents[1]/"output/there_you_are"
VERT="""#version 330
out vec2 uv;
void main(){
    uv=vec2((gl_VertexID&1)*2,(gl_VertexID>>1)*2);
    gl_Position=vec4(uv*2.-1.,0.,1.);
}
"""


def numerals():
    sheet=Image.new("L",(960,128))
    draw=ImageDraw.Draw(sheet)
    font=ImageFont.truetype("Dengl.ttf",122)
    for i in range(10):
        char=str(i)
        l,t,r,b=font.getbbox(char)
        draw.text((96*i+(96-r-l)/2,(128-b-t)/2),char,font=font,fill=255)
    return sheet


class Letterpress:
    def __init__(self,gl,size):
        self.size=size
        self.fonts={scale:ImageFont.truetype("simsun.ttc",round(size[1]*.0438*scale))
                    for scale in (.81,.91,1.,1.12,1.27)}
        self.texture=gl.texture(size,3)
        self.previous=None

    def set(self,cues):
        if cues==self.previous:
            return
        self.previous=cues
        w,h=self.size
        src=Image.new("L",self.size)
        d=ImageDraw.Draw(src)
        for words,x,y,scale,level,center in cues:
            font=self.fonts[scale]
            size=font.size
            stride=size*1.08
            dx=x*w-(len(words)*stride*.5 if center else 0.)
            for c in words:
                d.text((round(dx),round(y*h)),c,font=font,fill=round(level*255),
                       anchor="lm",stroke_width=0)
                dx+=stride
        # Slightly broaden the hot ink before simulating scatter in the emulsion.
        expanded=src.filter(ImageFilter.MaxFilter(3))
        core=Image.blend(src,expanded,.34)
        glow=expanded.filter(ImageFilter.GaussianBlur(h*.0028))
        shadow=expanded.filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(h*.002))
        self.texture.write(Image.merge("RGB",(core,glow,shadow)).tobytes())


class Film:
    def __init__(self,width):
        self.size=(width,width*3//4)
        self.gl=gl=moderngl.create_standalone_context(require=330)
        print("OpenGL:",gl.info["GL_RENDERER"],flush=True)
        self.laboratory=Laboratory(gl,self.size)
        self.p=gl.program(vertex_shader=VERT,fragment_shader=(HERE/"film.frag").read_text())
        self.draw=gl.vertex_array(self.p,[])
        self.screen=gl.framebuffer([gl.texture(self.size,3)])
        self.p["photo"],self.p["lettering"],self.p["digits"],self.p["zmap"]=0,1,2,4
        self.type=Letterpress(gl,self.size)
        self.type.texture.use(1)
        glyphs=numerals()
        self.digits=gl.texture(glyphs.size,1,glyphs.tobytes())
        self.digits.build_mipmaps()
        self.digits.use(2)
        self.skies={}
        for name in SKIES:
            with develop(name) as sky:
                self.skies[name]=gl.texture(sky.size,3,sky.tobytes())
                self.skies[name].build_mipmaps()
        self.scope=gl.texture((864,648),3)
        self.laboratory.depth.use(4)

    def frame(self,f):
        name,start,age=shot(f)
        age/=FPS
        t=f/FPS
        family,mode=next((i,names.index(name)) for i,names in enumerate((SYNTH,PLATES,SCOPES,SKIES))
                         if name in names)
        if family==1:
            self.laboratory.draw(name,t,age)
            self.laboratory.color.use(0)
        elif family==2:
            self.scope.write(expose(name,t).tobytes())
            self.scope.use(0)
        elif family==3:
            self.skies[name].use(0)
        self.type.set(text_cues(f))
        for k,v in dict(frame=f,family=family,mode=mode,age=age,t=t,start=start).items():
            self.p[k]=v
        self.screen.use()
        self.draw.render(vertices=3)
        return self.screen.read(components=3,alignment=1)


def render(width,stills):
    OUT.mkdir(parents=True,exist_ok=True)
    film=Film(width)
    if stills:
        for f in stills:
            if not 0<=f<FRAMES:
                raise ValueError(f"Frame outside the film: {f}")
            Image.frombytes("RGB",film.size,film.frame(f)).save(OUT/f"frame-{f:04}.jpg",quality=94)
        return
    ffmpeg=shutil.which("ffmpeg")
    if not ffmpeg:
        raise RuntimeError("FFmpeg with libx264 and AAC is required.")
    # The previous movie remains playable until both streams have finished encoding.
    with tempfile.TemporaryDirectory(dir=OUT) as temporary:
        tmp=Path(temporary)
        compose(tmp/"score.wav")
        cmd=[ffmpeg,"-hide_banner","-loglevel","error","-y","-f","rawvideo","-pix_fmt","rgb24",
             "-s",f"{film.size[0]}x{film.size[1]}","-framerate",str(FPS),"-i","pipe:0",
             "-i",str(tmp/"score.wav"),"-vf","scale=out_color_matrix=bt709,format=yuv420p",
             "-colorspace","bt709","-color_trc","bt709","-color_primaries","bt709",
             "-c:v","libx264","-crf","20","-preset","fast","-c:a","aac","-b:a","224k",
             "-movflags","+faststart","-metadata","title=原来你在这儿",str(tmp/"film.mp4")]
        with subprocess.Popen(cmd,stdin=subprocess.PIPE) as encoder:
            try:
                for f in range(FRAMES):
                    encoder.stdin.write(film.frame(f))
                    if f%240==0:
                        print(f"Picture {f}/{FRAMES}",flush=True)
            finally:
                encoder.stdin.close()
            if encoder.wait():
                raise RuntimeError("FFmpeg encoding failed.")
        target=OUT/("原来你在这儿.mp4" if width==1440 else f"原来你在这儿-{width}.mp4")
        os.replace(tmp/"film.mp4",target)
        print(f"Saved {FRAMES} frames, {target.stat().st_size:,} bytes.",flush=True)


if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--width",type=int,default=1440)
    parser.add_argument("--stills",type=int,nargs="+")
    opts=parser.parse_args()
    if opts.width<320 or opts.width%8:
        parser.error("Width must be at least 320 and divisible by eight for 4:3 YUV420.")
    render(opts.width,opts.stills)
