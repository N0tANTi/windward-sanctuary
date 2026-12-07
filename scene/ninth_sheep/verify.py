"""Verify the encoded count, sound, gaze and delivery. Optional local texture comparison."""
import argparse
import io
import json
from pathlib import Path
import shutil
import subprocess

import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy.signal import butter,sosfilt
from edit import COUNT_IN,FPS,FRAMES,LANDINGS,PORTRAIT,REVERSE,caption

OUT=Path(__file__).resolve().parents[2]/"output/ninth_sheep"
FILM=OUT/"第九只羊.mp4"


def decode(*args):
    return subprocess.check_output(["ffmpeg","-v","error","-xerror",*map(str,args)])


def still(path,seconds):
    data=decode("-ss",f"{seconds:.6f}","-i",path,"-frames:v",1,"-c:v","png","-f","image2pipe","-")
    return Image.open(io.BytesIO(data)).convert("RGB")


def check():
    binary=Path(shutil.which("ffmpeg")).with_stem("ffprobe")
    info=json.loads(subprocess.check_output([str(binary),"-v","error","-count_frames",
        "-show_streams","-of","json",str(FILM)]))
    v,a=info["streams"]
    assert (v["codec_name"],v["width"],v["height"],v["avg_frame_rate"],int(v["nb_read_frames"]))==(
        "h264",1440,1080,"24/1",FRAMES)
    assert a["codec_name"]=="aac" and a["channels"]==2 and a["sample_rate"]=="48000"
    assert all(abs(float(stream["duration"])-FRAMES/FPS)<.001 for stream in (v,a))
    decode("-i",FILM,"-f","null","-")
    raw=decode("-ss",COUNT_IN/FPS,"-i",FILM,"-frames:v",168,"-vf","scale=384:288,crop=384:21:0:241",
               "-pix_fmt","rgb24","-f","rawvideo","-")
    raster=np.frombuffer(raw,np.uint8).reshape(-1,21,384,3)
    pcm=np.frombuffer(decode("-i",FILM,"-vn","-ar",48000,"-ac",1,"-f","f32le","-"),"<f4")
    high=sosfilt(butter(3,760,fs=48000,btype="highpass",output="sos"),pcm)
    timing=[]
    for i,frame in enumerate(LANDINGS):
        x=round(384*(.215+(i+.5)*.074))
        light=raster[:,6:15,x-3:x+4,1].max(axis=(1,2)).astype(float)
        midpoint=(light[frame-COUNT_IN-4]+light[min(len(light)-1,frame-COUNT_IN+2)])/2
        on=np.flatnonzero(light>midpoint)[0]+COUNT_IN
        assert abs(on-frame)<=1,(i,int(on),frame)
        start=round(frame*48000/FPS)
        attack=np.max(abs(high[start:start+800]))
        floor=np.max(abs(high[start-1600:start-300]))
        assert attack>floor*1.9,(i,attack,floor)
        timing.append(int(on-frame))
    assert all(not caption(f) for f in range(PORTRAIT,REVERSE))
    print(f"Verified {FRAMES} frames, eight relay attacks, lamp offsets {timing}.")
    preview=Image.new("RGB",(1208,604),(22,20,22))
    for i,f in enumerate((15,174,289,608,769,891)):
        im=still(FILM,f/FPS).resize((400,300),Image.Resampling.LANCZOS)
        preview.paste(im,((i%3)*404,(i//3)*304))
    preview.save(OUT/"preview.jpg",quality=92)


def compare(ref,previous):
    width,margin=450,16
    sheet=Image.new("RGB",(3*width+4*margin,491),(23,23,25))
    pen=ImageDraw.Draw(sheet)
    title=ImageFont.truetype("msyh.ttc",21)
    small=ImageFont.truetype("msyh.ttc",16)
    rows=[(ref,"参考原片",7.75,26.52),(previous,"上一版《原来你在这儿》",7.75,26.52),
          (FILM,"新版《第九只羊》",4.75,14.56)]
    for i,(path,name,when,detail) in enumerate(rows):
        x=margin+(width+margin)*i
        pen.text((x,12),name,font=title,fill=(227,224,214))
        image=still(path,when)
        assert image.size==(1440,1080),"The comparison requires matching native resolution."
        a=np.asarray(image,dtype=float)
        yy,xx=np.nonzero((a[:,:,0]>65)&(a[:,:,1]>42)&(a[:,:,0]>a[:,:,2]*1.48))
        u,v=xx.min()-12,yy.min()-12
        crop=image.crop((u,v,u+225,v+82)).resize((450,164),Image.Resampling.NEAREST)
        sheet.paste(crop,(x,54))
        pen.text((x,224),f"文字局部   {when:.2f} 秒   ·   原始像素放大 2 倍",font=small,fill=(169,165,156))
        detail_crop=still(path,detail).crop((0,225,1440,866)).resize((450,200),Image.Resampling.LANCZOS)
        sheet.paste(detail_crop,(x,259))
        pen.text((x,464),f"电子显示镜头   {detail:.2f} 秒",font=small,fill=(169,165,156))
    sheet.save(OUT/"质感对照.png")


if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--compare",nargs=2,type=Path,metavar=("REFERENCE","PREVIOUS"))
    args=parser.parse_args()
    check()
    if args.compare:
        compare(*args.compare)
