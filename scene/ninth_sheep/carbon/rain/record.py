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
from edit_rain import FPS,FRAMES,PRINT,STOP,shot,words
from props import cassette,impression,night

HERE=Path(__file__).resolve().parent
sys.path.insert(0,str(HERE.parent))
from build import OUT as CARBON_OUT,Print,VERT

OUT=CARBON_OUT/"rain"
FILM=OUT/"复写·雨声.mp4"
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
    def __init__(self,width,meter):
        super().__init__(width)
        self.meter=meter
        self.props=self.gl.program(vertex_shader=VERT,fragment_shader=(HERE/"objects.frag").read_text())
        self.objects=self.gl.vertex_array(self.props,[])
        self.locations=[]
        for i,(uniform,image) in enumerate([("deckPlate",cassette()),("street",night()),("printMap",impression())],4):
            tex=self.gl.texture(image.size,len(image.getbands()),image.tobytes())
            tex.repeat_x=tex.repeat_y=False
            tex.build_mipmaps()
            tex.use(i)
            self.props[uniform]=i
            self.locations.append(tex)

    def frame(self,f):
        name,version,age=shot(f)
        if name in OBJECTS:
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


def build(source,width,stills):
    meter=read_meter(source)
    OUT.mkdir(parents=True,exist_ok=True)
    film=RainPrint(width,meter)
    if stills:
        for f in stills:
            if not 0<=f<FRAMES:
                raise ValueError("Still outside edit.")
            Image.frombytes("RGB",film.size,film.frame(f)).save(OUT/f"study-{f:04}.jpg",quality=94)
        return
    with tempfile.TemporaryDirectory(dir=OUT) as temp:
        target=Path(temp)/"print.mp4"
        cmd=["ffmpeg","-v","error","-y","-f","rawvideo","-pix_fmt","rgb24","-s",
             f"{film.size[0]}x{film.size[1]}","-framerate",str(FPS),"-i","pipe:0","-i",str(source),
             "-map","0:v:0","-map","1:a:0","-map_metadata","-1","-map_chapters","-1",
             "-vf","scale=out_color_matrix=bt709,format=yuv420p","-color_primaries","bt709",
             "-colorspace","bt709","-color_trc","bt709","-c:v","libx264","-crf","19","-preset","fast",
             "-c:a","copy","-movflags","+faststart","-metadata","title=复写·雨声",str(target)]
        with subprocess.Popen(cmd,stdin=subprocess.PIPE) as encoder:
            try:
                for f in range(FRAMES):
                    encoder.stdin.write(film.frame(f))
                    if f%300==0: print(f"{f}/{FRAMES}",flush=True)
            finally:
                encoder.stdin.close()
            if encoder.wait(): raise RuntimeError("Encoding failed.")
        os.replace(target,FILM if width==1440 else OUT/f"复写·雨声-{width}.mp4")


if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("reference",type=Path)
    parser.add_argument("--width",type=int,default=1440)
    parser.add_argument("--stills",type=int,nargs="+")
    args=parser.parse_args()
    if args.width<320 or args.width%8: parser.error("Width must be at least 320 and divisible by 8.")
    build(args.reference,args.width,args.stills)
