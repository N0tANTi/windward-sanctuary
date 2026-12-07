"""Print a local, sound-matched edition of 复写 with the given reference's AAC stream."""
import argparse
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

import numpy as np
from PIL import Image
from edit_rain import FPS,FRAMES,PRINT,STOP,RAIN_MACRO_IN,TraceEdit,add_trace_options,media_path,shot,words
from memories import glimpse,negatives
from pressed_flower import specimen
from props import cassette,impression,night

HERE=Path(__file__).resolve().parent
sys.path.insert(0,str(HERE.parent))
from build import OUT as CARBON_OUT,Print,VERT

OUT=CARBON_OUT/"rain"
OBJECTS=("deck","hub","rain","glass","touch")


def read_meter(source):
    exe=shutil.which("ffmpeg")
    if not exe:
        raise RuntimeError("FFmpeg is required.")
    probe=Path(exe).with_stem("ffprobe")
    info=json.loads(subprocess.check_output([str(probe),"-v","error","-select_streams","a:0",
        "-show_entries","stream=codec_name,duration","-of","json",str(source)]))
    streams=info["streams"]
    if not streams or streams[0]["codec_name"]!="aac" or abs(float(streams[0]["duration"])-FRAMES/FPS)>.10:
        raise ValueError("This picture edit requires the original 55.42-second AAC reference mix.")
    command=[exe,"-v","error","-i",str(source),"-map","0:a:0","-ac","1","-ar","24000","-f","f32le","-"]
    samples=np.frombuffer(subprocess.check_output(command),"<f4")
    blocks=samples[:FRAMES*1000].reshape(FRAMES,1000)
    db=10.*np.log10(np.mean(blocks*blocks,axis=1)+1.e-10)
    raw=np.clip((db+35)/33,0,1)
    meter=raw.copy()
    for i in range(1,len(meter)):
        speed=.63 if raw[i]>meter[i-1] else .23
        meter[i]=meter[i-1]+speed*(raw[i]-meter[i-1])
    return meter


class RainPrint(Print):
    def __init__(self,width,meter,still_life=False,memories=False,*,traces=False):
        super().__init__(width)
        self.meter=meter
        self.props=self.gl.program(vertex_shader=VERT,fragment_shader=(HERE/"objects.frag").read_text())
        self.objects=self.gl.vertex_array(self.props,[])
        self.still_life=still_life or memories or traces
        self.memories=memories and not traces
        self.traces=traces
        if self.still_life:
            self.glass=self.gl.program(vertex_shader=VERT,fragment_shader=(HERE/"still_life.frag").read_text())
            self.still_object=self.gl.vertex_array(self.glass,[])
        self.locations=[]
        plates=[("street",night()),("printMap",impression())]
        if not self.still_life:
            plates.append(("deckPlate",cassette()))
        for i,(uniform,image) in enumerate(plates,4):
            tex=self.gl.texture(image.size,len(image.getbands()),image.tobytes())
            tex.repeat_x=tex.repeat_y=False
            tex.build_mipmaps()
            tex.use(i)
            self.props[uniform]=i
            self.locations.append(tex)
        if self.still_life:
            self.props["deckPlate"]=self.props["street"].value
        if traces:
            self.macro=self.gl.program(vertex_shader=VERT,fragment_shader=(HERE/"water_traces.frag").read_text())
            self.macro["street"]=self.props["street"].value
            self.rain_macro=self.gl.vertex_array(self.macro,[])
        if traces==TraceEdit.FLOWER_PRINT:
            self.letter=self.gl.program(vertex_shader=VERT,fragment_shader=(HERE/"flower_letter.frag").read_text())
            self.letter_view=self.gl.vertex_array(self.letter,[])
            petal,imprint=specimen()
            for unit,(uniform,image) in enumerate([("flower",petal),("imprint",imprint)],7):
                texture=self.gl.texture(image.size,len(image.getbands()),image.tobytes())
                texture.repeat_x=texture.repeat_y=False
                texture.build_mipmaps()
                texture.use(unit)
                self.letter[uniform]=unit
                self.locations.append(texture)
        if self.memories:
            self.flash=self.gl.program(vertex_shader=VERT,fragment_shader=(HERE/"memories.frag").read_text())
            self.flash_object=self.gl.vertex_array(self.flash,[])
            layers,alley=negatives()
            tex=self.gl.texture_array((*layers[0].size,len(layers)),4,b"".join(im.tobytes() for im in layers))
            background=self.gl.texture(alley.size,3,alley.tobytes())
            for unit,(uniform,texture) in enumerate([("people",tex),("alley",background)],7):
                texture.repeat_x=texture.repeat_y=False
                texture.build_mipmaps()
                texture.use(unit)
                self.flash[uniform]=unit
                self.locations.append(texture)
            self.flash["city"]=self.props["street"].value

    def frame(self,f):
        name,version,age=shot(f,self.traces)
        if name=="drops":
            self.macro["seconds"]=(f-RAIN_MACRO_IN)/FPS
            self.macro["closeUp"]=version
            self.stock.use()
            self.rain_macro.render(vertices=3)
            return self.develop(f,words(f),0)
        if name=="letter":
            self.letter["seconds"]=(f-RAIN_MACRO_IN)/FPS
            self.letter["take"]=version
            self.stock.use()
            self.letter_view.render(vertices=3)
            return self.develop(f,words(f),0)
        insert=glimpse(f) if self.memories else None
        if insert:
            scene,take,moment,age=insert
            self.flash["scene"],self.flash["take"]=scene,take
            self.flash["moment"],self.flash["shotTime"]=moment,age
            self.flash["clock"]=f/FPS
            self.stock.use()
            self.flash_object.render(vertices=3)
            return self.develop(f,words(f),0)
        if self.still_life and name in ("hub","deck"):
            self.glass["detail"]=int(name=="hub")
            self.glass["take"]=version
            self.glass["time"],self.glass["age"]=f/FPS,age
            self.glass["level"]=float(self.meter[f])
            self.glass["settle"]=max(0.,(f-STOP)/FPS)
            self.stock.use()
            self.still_object.render(vertices=3)
            stock=0
        elif name in OBJECTS:
            program=self.props
            program["viewId"],program["take"]=OBJECTS.index(name),version
            program["time"],program["age"]=f/FPS,age
            program["meter"]=float(self.meter[f])
            program["stopAge"]=(f-STOP)/FPS if f>=STOP else -1.
            program["press"]=min(1.13,max(-.15,(f-PRINT-12)/48))
            self.stock.use()
            self.objects.render(vertices=3)
            stock=0
        else:
            release=min(1.,age/1.39) if f>=398 and f<476 else 1.
            self.draw_plate(name,f/FPS*.49+age*.31,version,release)
            stock=4 if name=="black" else (3 if name in ("bank","wire") else 0)
        return self.develop(f,words(f),stock)


def build(source,width,stills,still_life=False,memories=False,*,traces=False):
    meter=read_meter(source)
    target_path=media_path(OUT,still_life,memories,traces=traces)
    directory,title=target_path.parent,target_path.stem
    directory.mkdir(parents=True,exist_ok=True)
    film=RainPrint(width,meter,still_life,memories,traces=traces)
    if stills:
        for f in stills:
            if not 0<=f<FRAMES:
                raise ValueError("Still outside edit.")
            Image.frombytes("RGB",film.size,film.frame(f)).save(directory/f"study-{f:04}.jpg",quality=94)
        return
    with tempfile.TemporaryDirectory(dir=directory) as temp:
        target=Path(temp)/"print.mp4"
        cmd=["ffmpeg","-v","error","-y","-f","rawvideo","-pix_fmt","rgb24","-s",
             f"{film.size[0]}x{film.size[1]}","-framerate",str(FPS),"-i","pipe:0","-i",str(source),
             "-map","0:v:0","-map","1:a:0","-map_metadata","-1","-map_chapters","-1",
             "-vf","scale=out_color_matrix=bt709,format=yuv420p","-color_primaries","bt709",
             "-colorspace","bt709","-color_trc","bt709","-c:v","libx264","-crf","19","-preset","fast",
             "-c:a","copy","-movflags","+faststart","-metadata",f"title={title}",str(target)]
        with subprocess.Popen(cmd,stdin=subprocess.PIPE) as encoder:
            try:
                for f in range(FRAMES):
                    encoder.stdin.write(film.frame(f))
                    if f%300==0: print(f"{f}/{FRAMES}",flush=True)
            finally:
                encoder.stdin.close()
            if encoder.wait(): raise RuntimeError("Encoding failed.")
        suffix="" if width==1440 else f"-{width}"
        os.replace(target,directory/f"{title}{suffix}.mp4")


if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("reference",type=Path)
    parser.add_argument("--width",type=int,default=1440)
    parser.add_argument("--stills",type=int,nargs="+")
    parser.add_argument("--still-life",action="store_true",help="Print the glass and willow edition.")
    parser.add_argument("--memories",action="store_true",help="Print the still-life cut with memories after 36 seconds.")
    add_trace_options(parser)
    args=parser.parse_args()
    if args.width<320 or args.width%8: parser.error("Width must be at least 320 and divisible by 8.")
    build(args.reference,args.width,args.stills,args.still_life,args.memories,traces=args.traces)
