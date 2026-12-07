"""Render The Ninth Sheep with no image inputs. All plates are made in memory."""
import argparse
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

import moderngl
from PIL import Image
from edit import FPS,FRAMES,caption,shot
from stock import Type,fleece,grasses,noise_volume,panorama

HERE=Path(__file__).resolve().parent
OUT=HERE.parents[1]/"output/ninth_sheep"
sys.path.append(str(HERE.parent/"there_you_are"))
from geometry import Laboratory

KINDS=("pupil","contact","relay","raster","black","count","walk","gate","portrait","reverse","tape")
VERT="""#version 330
out vec2 uv;
void main(){uv=vec2((gl_VertexID&1)*2,(gl_VertexID>>1)*2);gl_Position=vec4(2.*uv-1.,0.,1.);}
"""
NATIVE=(480,360)


class Renderer:
    def __init__(self,width):
        self.size=(width,width*3//4)
        gl=self.gl=moderngl.create_standalone_context(require=330)
        print(gl.info["GL_RENDERER"],flush=True)
        src=(HERE/"picture.frag").read_text().replace("// EWE",(HERE/"ewe.glsl").read_text())
        self.picture=gl.program(vertex_shader=VERT,fragment_shader=src)
        self.transfer=gl.program(vertex_shader=VERT,fragment_shader=(HERE/"transfer.frag").read_text())
        self.first=gl.vertex_array(self.picture,[])
        self.last=gl.vertex_array(self.transfer,[])
        self.lab=Laboratory(gl,NATIVE)
        self.stock=gl.framebuffer([gl.texture(NATIVE,3)])
        self.screen=gl.framebuffer([gl.texture(self.size,3)])
        self.stock.color_attachments[0].repeat_x=self.stock.color_attachments[0].repeat_y=False
        self.stock.color_attachments[0].use(0)
        self.type=Type()
        self.letters=gl.texture((384,288),1)
        self.letters.repeat_x=self.letters.repeat_y=False
        self.letters.use(1)
        self.text=None
        self.maps=[]
        for slot,im in [(2,panorama()),(7,fleece()),(9,grasses())]:
            tex=gl.texture(im.size,len(im.getbands()),im.tobytes())
            tex.build_mipmaps()
            tex.use(slot)
            self.maps.append(tex)
        noise=noise_volume()
        self.volume=gl.texture3d(noise.shape[:3],4,noise.tobytes())
        self.volume.build_mipmaps()
        self.volume.use(6)
        self.lab.color.use(8)
        for k,v in dict(sky=2,volume=6,fiber=7,lab=8,grass=9).items():
            self.picture[k]=v
        self.transfer["negative"],self.transfer["letters"]=0,1

    def frame(self,frame):
        name,local=shot(frame)
        kind=KINDS.index(name)
        if name=="relay":
            self.lab.draw("meters" if frame<100 else "register",frame/FPS,local/FPS)
        self.picture["kind"],self.picture["time"],self.picture["age"]=kind,frame/FPS,local/FPS
        self.stock.use()
        self.first.render(vertices=3)
        lines=caption(frame)
        if self.text!=lines:
            self.letters.write(self.type.draw(lines).tobytes())
            self.text=lines
        self.transfer["kind"],self.transfer["frame"]=kind,frame
        self.screen.use()
        self.last.render(vertices=3)
        return self.screen.read(components=3,alignment=1)


def build(width,stills):
    OUT.mkdir(exist_ok=True,parents=True)
    film=Renderer(width)
    if stills:
        for frame in stills:
            if not 0<=frame<FRAMES:
                raise ValueError("Still frame outside the edit.")
            Image.frombytes("RGB",film.size,film.frame(frame)).save(OUT/f"still-{frame:04}.png")
        return
    from sound import compose
    ffmpeg=shutil.which("ffmpeg")
    if not ffmpeg:
        raise RuntimeError("FFmpeg is required for sound and picture encoding.")
    with tempfile.TemporaryDirectory(dir=OUT) as td:
        tmp=Path(td)
        compose(tmp/"mix.wav")
        cmd=[ffmpeg,"-v","error","-y","-f","rawvideo","-pixel_format","rgb24","-video_size",
             f"{film.size[0]}x{film.size[1]}","-framerate",str(FPS),"-i","pipe:0","-i",str(tmp/"mix.wav"),
             "-vf","scale=out_color_matrix=bt709,format=yuv420p","-colorspace","bt709","-color_trc","bt709",
             "-color_primaries","bt709","-c:v","libx264","-preset","fast","-crf","19","-c:a","aac",
             "-b:a","224k","-movflags","+faststart","-metadata","title=第九只羊",str(tmp/"film.mp4")]
        with subprocess.Popen(cmd,stdin=subprocess.PIPE) as enc:
            try:
                for f in range(FRAMES):
                    enc.stdin.write(film.frame(f))
                    if f%240==0:
                        print(f"{f}/{FRAMES}",flush=True)
            finally:
                enc.stdin.close()
            if enc.wait():
                raise RuntimeError("Movie encoding failed.")
        name="第九只羊.mp4" if width==1440 else f"第九只羊-{width}.mp4"
        os.replace(tmp/"film.mp4",OUT/name)
    print(f"Saved {FRAMES} frames.",flush=True)


if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--width",type=int,default=1440)
    parser.add_argument("--stills",type=int,nargs="+")
    args=parser.parse_args()
    if args.width%8 or args.width<320:
        parser.error("Width must be a multiple of eight and at least 320.")
    build(args.width,args.stills)
