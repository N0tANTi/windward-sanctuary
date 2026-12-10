"""Extract local editable layers from the supplied 2560x1440 locked shot."""
import argparse
import json
import shutil
import subprocess as sp
import tempfile
from pathlib import Path

import cv2
import numpy as np
from layers import Room, HeadTrack, actor_alpha
from compose import compose


OUT=Path(__file__).resolve().parents[2]/'output/after_school'
WIDTH,HEIGHT=2560,1440
# Even coordinates in original pixels, including all extremes of the motion.
ACTOR=(880,432,1464,860)
SCREEN=(312,0,478,652)
COLOR=['-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709']


def read_frames(source, sampling=None):
    args=['ffmpeg','-v','error','-nostdin','-i',str(source),'-map','0:v:0']
    if sampling: args+=['-vf',sampling]
    args+=['-threads','2','-pix_fmt','bgr24','-f','rawvideo','pipe:1']
    with sp.Popen(args,stdout=sp.PIPE) as decoder:
        try:
            while data:=decoder.stdout.read(WIDTH*HEIGHT*3):
                yield np.frombuffer(data,np.uint8).reshape(HEIGHT,WIDTH,3)
            if decoder.wait(): raise RuntimeError('Source decode failed')
        finally:
            decoder.stdout.close()
            if decoder.poll() is None: decoder.kill()


def write_image(path, data):
    ok, encoded=cv2.imencode(path.suffix,data)
    if not ok: raise RuntimeError(f'Could not write {path}')
    encoded.tofile(path)


def make_layers(source, out, preview):
    first=next(read_frames(source))
    room=Room(first)
    clean,cat=room.clean(read_frames(source,'fps=3'))
    write_image(out/'empty-room.png',clean)
    fg=cv2.cvtColor(first,cv2.COLOR_BGR2BGRA)
    fg[:,:,3]=cat
    fg[cat==0]=0
    write_image(out/'foreground-cat.png',fg)
    if preview:return
    sx,sy,sw,sh=SCREEN
    # A bezel patch around the glass avoids seams through anti-aliased curved ink.
    # Retain its frame-zero appearance on the base so it is also a usable still.
    sp.run(['ffmpeg','-v','error','-y','-i',str(source),'-map','0:v:0','-an','-vf',f'crop={sw}:{sh}:{sx}:{sy}',
            '-c:v','libx264','-preset','fast','-qp','0',*COLOR,str(out/'television.mp4')],check=True)
    sp.run(['ffmpeg','-v','error','-y','-i',str(source),'-map','0:a:0','-c:a','copy',str(out/'room-sound.m4a')],check=True)
    x,y,w,h=ACTOR
    bg=clean[y:y+h,x:x+w]
    front=cat[y:y+h,x:x+w]
    track=HeadTrack(first[y:y+h,x:x+w],(x,y),room.scale)
    encoder=['ffmpeg','-v','error','-y','-f','rawvideo','-pixel_format','bgra','-video_size',f'{w}x{h}',
             '-framerate','30','-i','pipe:0','-c:v','qtrle','-pix_fmt','argb','-threads','2',str(out/'character.mov')]
    with sp.Popen(encoder,stdin=sp.PIPE) as proc:
        try:
            count=0
            for f in read_frames(source):
                crop=f[y:y+h,x:x+w]
                a=actor_alpha(crop,bg,room.scale,front,(x,y),track.mask(crop))
                rgba=cv2.cvtColor(crop,cv2.COLOR_BGR2BGRA)
                rgba[:,:,3]=a
                rgba[a==0]=0
                proc.stdin.write(rgba.tobytes())
                if count in (0,117):write_image(out/f'pose-{count:03d}.png',rgba)
                count+=1
                if count%100==0:print(f'{count}/401 poses',flush=True)
            proc.stdin.close()
            if proc.wait() or count!=401:raise RuntimeError(f'Unexpected actor length ({count})')
        finally:
            if proc.poll() is None:proc.kill()
    project={'size':[WIDTH,HEIGHT],'fps':30,'frames':401,'room':'empty-room.png','foreground':'foreground-cat.png',
             'actor':{'file':'character.mov','rect':ACTOR},'tv':{'file':'television.mp4','rect':SCREEN},'audio':'room-sound.m4a'}
    (out/'layers.json').write_text(json.dumps(project,indent=2)+'\n',encoding='utf-8')


def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('source',type=Path)
    ap.add_argument('--plate',action='store_true',help='Inspect the reconstructed plate only')
    ap.add_argument('--out',type=Path,default=OUT)
    args=ap.parse_args()
    ffmpeg=Path(shutil.which('ffmpeg')).resolve()
    probe=ffmpeg.with_name('ffprobe'+ffmpeg.suffix)
    media=json.loads(sp.check_output([str(probe),'-v','error','-show_streams','-of','json',str(args.source)]))
    v=next(s for s in media['streams'] if s['codec_type']=='video')
    if (v['width'],v['height'],v['avg_frame_rate'],v['nb_frames'])!=(WIDTH,HEIGHT,'30/1','401'):
        ap.error('This layout is registered to the supplied 401-frame 1440p shot.')
    args.out.mkdir(parents=True,exist_ok=True)
    cv2.setNumThreads(3)
    with tempfile.TemporaryDirectory(dir=args.out,prefix='build-') as tmp:
        dest=Path(tmp)
        make_layers(args.source,dest,args.plate)
        if not args.plate:compose(dest, dest/'after-school.mp4')
        for item in dest.iterdir():item.replace(args.out/item.name)


if __name__=='__main__':main()
