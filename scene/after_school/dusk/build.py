"""Render the replacement actor and colour-matched room from the local edit kit."""
import argparse
import json
from pathlib import Path
import shutil
import subprocess as sp
import sys
import tempfile
import cv2
import numpy as np
import resvg_py
from PIL import Image

from drawing import actor
from light import Dusk
from performance import motion
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from compose import compose


ROOT=Path(__file__).resolve().parents[3]/'output/after_school'


def palette(sheet):
    pic=np.asarray(Image.open(sheet).convert('RGB'))
    if pic.shape[:2]!=(663,1000):
        raise ValueError('Expected the supplied 1000 x 663 turnaround.')
    def swatch(x,y):
        value=np.median(pic[y-1:y+2,x-1:x+2],axis=(0,1)).astype(int)
        return '#%02x%02x%02x'%tuple(value)
    return dict(hair=swatch(530,78),skin=swatch(513,116),shirt=swatch(520,230),
                shorts=swatch(501,352),sock=swatch(506,436),shoe=swatch(530,615),
                choker=swatch(526,141),ink='#3b3541',iris='#76a07c')


def read_image(path,mode=-1):
    return cv2.imdecode(np.fromfile(path,np.uint8),mode)


def save(path,img):
    ok,buf=cv2.imencode(path.suffix,img)
    if not ok:raise ValueError(path)
    buf.tofile(path)


def render_actor(colors,i,pose,grade):
    svg=actor(colors,i,pose)
    png=resvg_py.svg_to_bytes(svg_string=svg,skip_system_fonts=True)
    rgba=cv2.imdecode(np.frombuffer(png,np.uint8),cv2.IMREAD_UNCHANGED)
    rgba[:,:,:3]=grade.apply(rgba[:,:,:3],pose[4])
    rgba[rgba[:,:,3]==0]=0
    return rgba


def render_screen(source,target,rect):
    x,y,w,h=rect
    grade=Dusk(w,h,x,y)
    read=['ffmpeg','-v','error','-i',str(source),'-threads','2','-f','rawvideo','-pix_fmt','bgr24','-']
    write=['ffmpeg','-v','error','-y','-f','rawvideo','-pixel_format','bgr24','-video_size',f'{w}x{h}',
           '-framerate','30','-i','-','-vf','scale=out_color_matrix=bt709,format=yuv420p','-colorspace','bt709',
           '-color_trc','bt709','-color_primaries','bt709','-c:v','libx264','-crf','12','-preset','fast',str(target)]
    with sp.Popen(read,stdout=sp.PIPE) as reader,sp.Popen(write,stdin=sp.PIPE) as writer:
        count=0
        while data:=reader.stdout.read(w*h*3):
            pixels=np.frombuffer(data,np.uint8).reshape(h,w,3)
            writer.stdin.write(grade.apply(pixels).tobytes())
            count+=1
        writer.stdin.close()
        if writer.wait() or reader.wait() or count!=401:raise RuntimeError('Incomplete screen pass')


def over(base,layer,x=0,y=0):
    h,w=layer.shape[:2]
    a=layer[:,:,3:4].astype('f')/255
    patch=base[y:y+h,x:x+w]
    patch[:]=np.round(patch*(1-a)+layer[:,:,:3]*a).astype(np.uint8)


def build(sheet,base,dest,still):
    cfg=json.loads((base/'layers.json').read_text(encoding='utf8'))
    x,y,w,h=cfg['actor']['rect']
    colors=palette(sheet)
    poses=motion(base)
    light=Dusk(*cfg['size'])
    skin_light=Dusk(w,h,x,y,True)
    room=light.apply(read_image(base/cfg['room'],cv2.IMREAD_COLOR))
    cat=read_image(base/cfg['foreground'])
    cat[:,:,:3]=light.apply(cat[:,:,:3]);cat[cat[:,:,3]==0]=0
    if still:
        for i in (0,117,371):
            scene=room.copy();over(scene,render_actor(colors,i,poses[i],skin_light),x,y);over(scene,cat)
            save(dest/f'look-{i:03d}.jpg',scene)
        return
    save(dest/cfg['room'],room);save(dest/cfg['foreground'],cat)
    render_screen(base/cfg['tv']['file'],dest/cfg['tv']['file'],cfg['tv']['rect'])
    shutil.copyfile(base/cfg['audio'],dest/cfg['audio'])
    encoder=['ffmpeg','-v','error','-y','-f','rawvideo','-pixel_format','bgra','-video_size',f'{w}x{h}',
             '-framerate','30','-i','-','-c:v','qtrle','-pix_fmt','argb','-threads','2',str(dest/cfg['actor']['file'])]
    with sp.Popen(encoder,stdin=sp.PIPE) as proc:
        for i,pose in enumerate(poses):
            rgba=render_actor(colors,i,pose,skin_light)
            proc.stdin.write(rgba.tobytes())
            if i in (0,117):save(dest/f'pose-{i:03d}.png',rgba)
            if (i+1)%100==0:print(f'{i+1}/401',flush=True)
        proc.stdin.close()
        if proc.wait():raise RuntimeError('Actor encoding failed')
    (dest/'layers.json').write_text(json.dumps(cfg,indent=2)+'\n',encoding='utf8')
    compose(dest,dest/'dusk.mp4')


if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('sheet',type=Path)
    p.add_argument('--base',type=Path,default=ROOT)
    p.add_argument('--out',type=Path,default=ROOT/'dusk')
    p.add_argument('--still',action='store_true')
    a=p.parse_args()
    if a.base.resolve()==a.out.resolve():p.error('Use a separate variant directory.')
    cv2.setNumThreads(3)
    a.out.mkdir(parents=True,exist_ok=True)
    with tempfile.TemporaryDirectory(dir=a.out,prefix='render-') as temp:
        staging=Path(temp)
        build(a.sheet,a.base,staging,a.still)
        for f in staging.iterdir():f.replace(a.out/f.name)
