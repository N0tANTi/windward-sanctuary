"""Render a new abstract negative for 复写, with the character optics of 第九只羊."""
import argparse
import math
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

import moderngl as mgl
from PIL import Image
from cut import AFTERIMAGE,DRIVE_OFF,FPS,FRAMES,KINDS,TAPS,exposure,words
from dye import emulsion

HERE=Path(__file__).resolve().parent
PROJECT=HERE.parents[2]
OUT=PROJECT/"output/ninth_sheep/carbon"
sys.path.append(str(HERE.parent))
from stock import Type

NATIVE=(480,360)
VERT="""#version 330
out vec2 uv;
void main(){uv=vec2((gl_VertexID&1)*2,(gl_VertexID>>1)*2);gl_Position=vec4(2.*uv-1.,0.,1.);}
"""
COUNTS={"veil":176*768,"wire":66*1536,"dust":176000}


class Print:
    def __init__(self,width):
        self.size=(width,width*3//4)
        gl=self.gl=mgl.create_standalone_context(require=330)
        print(gl.info["GL_RENDERER"],flush=True)
        self.plate=gl.program(vertex_shader=VERT,fragment_shader=(HERE/"plate.frag").read_text())
        self.beam=gl.program(vertex_shader=(HERE/"particles.vert").read_text(),
                             fragment_shader=(HERE/"particles.frag").read_text())
        self.transfer=gl.program(vertex_shader=VERT,fragment_shader=(HERE.parent/"transfer.frag").read_text())
        self.field=gl.vertex_array(self.plate,[])
        self.cloud=gl.vertex_array(self.beam,[])
        self.project=gl.vertex_array(self.transfer,[])
        self.stock=gl.framebuffer([gl.texture(NATIVE,3)])
        self.screen=gl.framebuffer([gl.texture(self.size,3)])
        self.exposed=gl.framebuffer([gl.texture(NATIVE,4,dtype="f2")])
        for target,unit in [(self.stock,0),(self.exposed,2)]:
            tex=target.color_attachments[0]
            tex.repeat_x=tex.repeat_y=False
            tex.use(unit)
        plate=emulsion()
        self.dye=gl.texture((plate.shape[1],plate.shape[0]),4,plate.tobytes())
        self.dye.build_mipmaps()
        self.dye.use(3)
        self.letters=gl.texture((384,288),1)
        self.letters.repeat_x=self.letters.repeat_y=False
        self.letters.use(1)
        self.type=Type()
        self.last=None
        self.plate["grains"],self.plate["dyes"]=2,3
        self.transfer["negative"],self.transfer["letters"]=0,1
        gl.enable(mgl.PROGRAM_POINT_SIZE)
        gl.blend_func=mgl.ONE,mgl.ONE

    def draw_plate(self,name,t,version,release_fraction=1.,free_time=0.,impulse=0.):
        kind=KINDS.index(name)
        if name in COUNTS:
            self.exposed.use()
            self.exposed.clear()
            self.gl.enable(mgl.BLEND)
            self.beam["kind"],self.beam["passNo"],self.beam["exposure"]=kind,version,t
            self.beam["releaseFraction"]=release_fraction
            self.cloud.render(mode=mgl.POINTS,vertices=COUNTS[name])
            self.gl.disable(mgl.BLEND)
        self.plate["kind"],self.plate["passNo"],self.plate["exposure"]=kind,version,t
        self.plate["freeTime"]=free_time
        self.plate["impulse"]=impulse
        self.stock.use()
        self.field.render(vertices=3)

    def develop(self,f,text,stock_kind):
        if text!=self.last:
            self.letters.write(self.type.draw(text).tobytes())
            self.last=text
        self.transfer["kind"]=stock_kind
        self.transfer["frame"]=f
        self.screen.use()
        self.project.render(vertices=3)
        return self.screen.read(components=3,alignment=1)

    def frame(self,f):
        name,t,version,age=exposure(f)
        elapsed=f-AFTERIMAGE
        impulse=sum(math.exp(-(elapsed-tap)/3.15) for tap in TAPS if tap<=elapsed<DRIVE_OFF)
        release=min(1.,age/1.78) if 106<=f<203 else 1.
        self.draw_plate(name,t,version,release,max(0.,(elapsed-DRIVE_OFF)/FPS),impulse)
        return self.develop(f,words(f),4 if name=="black" else (3 if name in ("bank","wire") else 0))


def render(width,stills):
    OUT.mkdir(exist_ok=True,parents=True)
    film=Print(width)
    if stills:
        for f in stills:
            if not 0<=f<FRAMES:
                raise ValueError("Frame outside edit.")
            Image.frombytes("RGB",film.size,film.frame(f)).save(OUT/f"study-{f:04}.jpg",quality=93)
        return
    from music import record
    ffmpeg=shutil.which("ffmpeg")
    if not ffmpeg:
        raise RuntimeError("FFmpeg is required for the movie print.")
    with tempfile.TemporaryDirectory(dir=OUT) as td:
        tmp=Path(td)
        record(tmp/"mix.wav")
        cmd=[ffmpeg,"-v","error","-y","-f","rawvideo","-pix_fmt","rgb24","-s",
             f"{film.size[0]}x{film.size[1]}","-framerate",str(FPS),"-i","pipe:0","-i",str(tmp/"mix.wav"),
             "-vf","scale=out_color_matrix=bt709,format=yuv420p","-color_primaries","bt709",
             "-colorspace","bt709","-color_trc","bt709","-c:v","libx264","-crf","19","-preset","fast",
             "-c:a","aac","-b:a","224k","-movflags","+faststart","-metadata","title=复写",str(tmp/"film.mp4")]
        with subprocess.Popen(cmd,stdin=subprocess.PIPE) as encoder:
            try:
                for f in range(FRAMES):
                    encoder.stdin.write(film.frame(f))
                    if f%240==0: print(f"{f}/{FRAMES}",flush=True)
            finally:
                encoder.stdin.close()
            if encoder.wait():
                raise RuntimeError("Encoding failed.")
        name="复写.mp4" if width==1440 else f"复写-{width}.mp4"
        os.replace(tmp/"film.mp4",OUT/name)


if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--width",type=int,default=1440)
    parser.add_argument("--stills",type=int,nargs="+")
    args=parser.parse_args()
    if args.width<320 or args.width%8:
        parser.error("Use a width of at least 320, divisible by eight.")
    render(args.width,args.stills)
