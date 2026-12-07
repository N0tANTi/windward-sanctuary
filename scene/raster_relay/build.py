"""Build the code-only motion study with Blender, ModernGL and FFmpeg."""
import argparse
import os
from pathlib import Path
import random
import shutil
import subprocess
import tempfile

import moderngl
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageOps

from score import compose
from timeline import (CUTS, DELIVERY_FPS, DESIGN_FPS, DESIGN_FRAMES, DURATION, INKS, LAYOUTS,
                      exposure)


HERE=Path(__file__).resolve().parent
OUT=HERE.parents[1]/"output/raster_relay"
FULLSCREEN="""#version 330
out vec2 uv;
void main(){
    uv=vec2((gl_VertexID&1)*2,(gl_VertexID>>1)*2);
    gl_Position=vec4(uv*2.-1.,0.,1.);
}"""


def load_font(size,bold=False):
    names=("consolab.ttf","DejaVuSansMono-Bold.ttf") if bold else ("consola.ttf","DejaVuSansMono.ttf")
    for name in names:
        try:
            return ImageFont.truetype(name,size)
        except OSError:
            continue
    raise RuntimeError("Install Consolas or DejaVu Sans Mono to render the type.")


def type_atlas():
    width,height=768,120
    atlas=Image.new("L",(width,height*16))
    draw=ImageDraw.Draw(atlas)
    small=load_font(23)
    large=load_font(103,True)
    registers=("0x11","0110.82%","0x3F","0101 0011","0x25","0427/0048","0110","0x0B")
    for i,digits in enumerate(registers):
        lines=["> raster --scan --cols 96",f"  frame {47+i*31:04d}/{DESIGN_FRAMES:04d}_",
               "  0x3F 0xA1 0x9C 0x00 0x7E"]
        for line,txt in enumerate(lines[:1+i%3]):
            draw.text((3,i*height+4+line*27),txt,font=small,fill=255)
        draw.text((4,(i+8)*height+1),digits,font=large,fill=255,stroke_width=1)
    return atlas


def rgb(value):
    return tuple(channel/255 for channel in bytes.fromhex(value))


class Renderer:
    def __init__(self,width):
        self.size=(width,width*9//16)
        gl=self.gl=moderngl.create_standalone_context(require=330)
        print("OpenGL:",gl.info["GL_RENDERER"],flush=True)
        self.programs=[gl.program(vertex_shader=FULLSCREEN,fragment_shader=(HERE/name).read_text())
                       for name in ("relay.frag","finish.frag")]
        self.draws=[gl.vertex_array(p,[]) for p in self.programs]
        self.targets=[]
        for _ in self.programs:
            surface=gl.texture(self.size,4)
            surface.repeat_x=surface.repeat_y=False
            self.targets.append(gl.framebuffer([surface]))
        lookup=type_atlas()
        self.type=gl.texture(lookup.size,1,lookup.tobytes())
        self.type.build_mipmaps()
        layers=[]
        for i in range(12):
            with Image.open(OUT/"plates"/f"{i:02}.png") as im:
                # Meter each viewpoint independently to retain shadow detail in a duotone.
                gray=im.convert("L")
                plate=Image.blend(ImageOps.autocontrast(gray,cutoff=(1,1)),
                                  ImageOps.equalize(gray),.57)
                layers.append(plate.tobytes())
                size=plate.size
        self.plates=gl.texture_array((*size,len(layers)),1,b"".join(layers))
        self.plates.build_mipmaps()
        self.plates.use(0)
        self.type.use(1)
        self.programs[0]["plates"]=0
        self.programs[0]["typeAtlas"]=1
        self.programs[0]["px"]=.56/self.size[1]
        self.programs[1]["artwork"]=2
        self.targets[0].color_attachments[0].use(2)

    def frame(self,frame):
        index,phase=exposure(frame)
        cut=CUTS[index]
        rng=random.Random(741+index*17)
        scene,finish=self.programs
        width=rng.uniform(.48,.72)
        height=rng.uniform(.43,.67)
        if cut.layout in ("frame","arrows"):
            width,height=rng.uniform(.37,.54),rng.uniform(.38,.58)
        if cut.layout=="glass":
            width,height=rng.uniform(.67,.87),rng.uniform(.50,.76)
        if cut.layout=="fold":
            width,height=rng.uniform(.62,.78),rng.uniform(.54,.75)
        cx,cy=rng.uniform(.43,.59),rng.uniform(.41,.58)
        scene["windowRect"]=(cx,cy,width,height)
        for var,value in zip(("ink","shadowInk","secondInk","accent"),INKS[cut.ink]):
            scene[var]=rgb(value)
        scene["plate"]=cut.plate
        scene["layoutId"]=LAYOUTS.index(cut.layout)
        scene["labelRow"]=index%8
        scene["darkStock"]=int(cut.dark)
        scene["clockTime"]=frame/DESIGN_FPS
        seed=1.63+index*1.71
        for program in self.programs:
            program["phase"]=phase
            program["seed"]=seed
        finish["frameIndex"]=float(frame)
        first_hit=(index%5==2 and phase<.3)
        split=.65 if cut.layout=="glass" else .08
        feedback=0
        if cut.layout=="feedback":
            feedback=1 if frame/DESIGN_FPS<30.5 else 2
            split=7.5 if feedback==1 else .65
        finish["split"]=max(split,2.3) if first_hit else split
        active=cut.layout in ("blocks","fold","feedback") or index%4==1
        finish["tear"]=(1.4 if phase<.32 else .54) if active else .07
        finish["feedback"]=feedback
        for target,draw in zip(self.targets,self.draws):
            target.use()
            draw.render(vertices=3)
        return self.targets[-1].read(components=3,alignment=1)


def ensure_plates(force):
    if not force and all((OUT/"plates"/f"{i:02}.png").is_file() for i in range(12)):
        return
    blender=os.environ.get("BLENDER") or shutil.which("blender")
    if not blender:
        installed=Path(os.environ.get("ProgramFiles","C:/Program Files"))/"Blender Foundation"
        blender=next(iter(sorted(installed.glob("Blender */blender.exe"),reverse=True)),None)
    if not blender:
        raise RuntimeError("Set BLENDER to the Blender executable.")
    subprocess.run([blender,"-b","--factory-startup","--python-exit-code","1","-P",HERE/"plates.py"],check=True)


def render_movie(renderer,dest):
    ffmpeg=shutil.which("ffmpeg")
    if not ffmpeg:
        raise RuntimeError("FFmpeg is required on PATH.")
    w,h=renderer.size
    with tempfile.TemporaryDirectory(dir=dest.parent) as tmp:
        movie=Path(tmp)/"render.mp4"
        wav=Path(tmp)/"break.wav"
        compose(wav)
        cmd=[ffmpeg,"-y","-v","error","-f","rawvideo","-pixel_format","rgb24","-video_size",f"{w}x{h}",
             "-framerate",str(DESIGN_FPS),"-i","pipe:0","-i",str(wav),"-map","0:v","-map","1:a",
             "-vf",f"fps={DELIVERY_FPS}:round=up,scale=out_color_matrix=bt709,format=yuv420p",
             "-t",str(DURATION),"-c:v","libx264","-crf","17","-preset","veryfast","-threads","8",
             "-colorspace","bt709","-color_primaries","bt709","-color_trc","bt709",
             "-c:a","aac","-b:a","256k","-movflags","+faststart",str(movie)]
        with subprocess.Popen(cmd,stdin=subprocess.PIPE) as proc:
            try:
                for i in range(DESIGN_FRAMES):
                    proc.stdin.write(renderer.frame(i))
                    if i%120==0:print(f"Frame {i}/{DESIGN_FRAMES}",flush=True)
            finally:
                proc.stdin.close()
            if proc.wait():
                raise RuntimeError("FFmpeg failed during export.")
        movie.replace(dest)


def compare(reference):
    master=OUT/"Raster Relay.mp4"
    if not master.is_file():
        raise SystemExit("Build the 1920 px master before comparing.")
    with tempfile.TemporaryDirectory(dir=OUT) as tmp:
        footer=Image.new("RGB",(1536,32),(24,26,26))
        draw=ImageDraw.Draw(footer)
        for x,title in ((14,"REFERENCE"),(782,"CODE STUDY  /  RASTER RELAY")):
            draw.text((x,6),title,font=load_font(15),fill=(221,225,218))
        strip=Path(tmp)/"caption.png"
        footer.save(strip)
        pair=Path(tmp)/"pair.mp4"
        graph=("[0:v]scale=768:432:flags=lanczos,setsar=1[l];"
               "[1:v]scale=768:432:flags=lanczos,setsar=1[r];"
               "[l][r]hstack=shortest=1[film];[film][2:v]vstack=shortest=1[v]")
        subprocess.run(["ffmpeg","-y","-v","error","-i",reference,"-i",master,
                        "-loop","1","-framerate",str(DELIVERY_FPS),"-i",strip,"-filter_complex",graph,
                        "-map","[v]","-map","1:a","-t",str(DURATION),"-pix_fmt","yuv420p",
                        "-c:v","libx264","-preset","veryfast","-crf","20","-threads","8",
                        "-c:a","copy","-movflags","+faststart",pair],check=True)
        pair.replace(OUT/"comparison.mp4")


def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--width",type=int,default=1920)
    ap.add_argument("--stills",type=int,nargs="+",metavar="DESIGN_FRAME")
    ap.add_argument("--rebuild-plates",action="store_true")
    ap.add_argument("--compare",type=Path,metavar="REFERENCE_MP4",
                    help="Compare the local 60 fps reference and the finished master")
    args=ap.parse_args()
    if args.width<32 or args.width%32:
        ap.error("width must be a positive multiple of 32")
    if args.stills and any(not 0<=i<DESIGN_FRAMES for i in args.stills):
        ap.error(f"design frames range from 0 to {DESIGN_FRAMES-1}")
    OUT.mkdir(exist_ok=True,parents=True)
    if args.compare:
        compare(args.compare)
        return
    ensure_plates(args.rebuild_plates)
    renderer=Renderer(args.width)
    if args.stills:
        for i in args.stills:
            Image.frombytes("RGB",renderer.size,renderer.frame(i)).save(OUT/f"proof-{i:03}.png")
    else:
        dest=OUT/("Raster Relay.mp4" if args.width==1920 else f"Raster Relay-{args.width}.mp4")
        render_movie(renderer,dest)
        print(dest)


if __name__=="__main__":
    main()
