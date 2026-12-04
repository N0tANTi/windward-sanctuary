"""Build from source only. Requires ffmpeg and ffprobe on PATH."""
import argparse
from pathlib import Path
import subprocess as sp
from PIL import Image
from motion import FPS,N

OUT=Path(__file__).resolve().parents[2]/'output/six'
MASTER=OUT/'GPT-6.mp4'
PREVIEW=OUT/'preview.mp4'
RAW=OUT/'silent.mp4'
SCORE=OUT/'score.wav'
FF=['ffmpeg','-y','-v','error']
ENC=['-pix_fmt','yuv420p','-c:v','libx264','-preset','medium','-threads','10',
     '-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709']


def edition_option(ap):
    ap.add_argument('--folio',nargs='?',choices=('red','blue'),const='red',
                    help='Atlas cut with a red (default) or blue title background')


def destination(folio):
    return OUT/{None:'', 'red':'folio', 'blue':'folio-blue'}[folio]


def render(size,still,dest=OUT,folio=False):
    from render import Renderer
    if folio:
        from folio import Folio
        g=Folio(size)
        g.page['blueCover']=folio=='blue'
    else:g=Renderer(size)
    if still:
        for i in still:
            if not 0<=i<N:raise ValueError(i)
            Image.frombytes('RGB',(size,size),g.frame(i)).save(dest/f'frame{i:03d}.png')
        return
    cmd=FF+['-f','rawvideo','-pixel_format','rgb24','-video_size',f'{size}x{size}',
            '-framerate',str(FPS),'-i','pipe:0','-vf','scale=out_color_matrix=bt709',
            *ENC,'-crf','15',str(dest/RAW.name)]
    with sp.Popen(cmd,stdin=sp.PIPE) as proc:
        for i in range(N):
            proc.stdin.write(g.frame(i))
            if i%48==0:print('Frame',i,flush=True)
        proc.stdin.close()
        if proc.wait():raise RuntimeError('Video encoding failed')


def mux(dest=OUT,folio=False):
    from score import compose
    music=dest/SCORE.name
    movie=dest/MASTER.name
    if folio:
        from folio import CUTS
        compose(music,CUTS)
    else:compose(music)
    sp.run(FF+['-i',dest/RAW.name,'-i',music,'-c:v','copy','-c:a','aac','-b:a','320k',
               '-movflags','faststart',movie],check=True)
    sp.run(FF+['-i',movie,'-vf','scale=1080:1080:flags=lanczos',*ENC,'-crf','21',
               '-maxrate','7M','-bufsize','10M',
               '-c:a','copy','-movflags','faststart',dest/PREVIEW.name],check=True)


def compare(ref,dest=OUT,left_v1=False):
    # The source is two frames shorter. Keep the first frame aligned.
    pad=0 if left_v1 else 2
    name='editions.mp4' if left_v1 else 'compare.mp4'
    graph=(f'[0:v]scale=864:864:flags=lanczos,setsar=1,tpad=stop_mode=clone:stop={pad}[l];'
           '[1:v]scale=864:864:flags=lanczos,setsar=1[r];[l][r]hstack[v]')
    sp.run(FF+['-i',ref,'-i',dest/MASTER.name,'-filter_complex',graph,'-map','[v]','-map','1:a',
               *ENC,'-crf','21','-c:a','copy','-movflags','faststart',dest/name],check=True)


if __name__=='__main__':
    ap=argparse.ArgumentParser(description=__doc__)
    choices=ap.add_mutually_exclusive_group()
    choices.add_argument('--picture',action='store_true')
    choices.add_argument('--mux',action='store_true')
    choices.add_argument('--still',type=int,nargs='+')
    choices.add_argument('--compare',type=Path)
    choices.add_argument('--editions',action='store_true',help='Compare v1 against --folio')
    edition_option(ap)
    ap.add_argument('--size',type=int,default=2160)
    args=ap.parse_args()
    dest=destination(args.folio)
    dest.mkdir(parents=True,exist_ok=True)
    if args.compare:
        compare(args.compare,dest)
    elif args.editions:
        if not args.folio:ap.error('--editions requires --folio')
        compare(MASTER,dest,True)
    else:
        if not args.mux:render(args.size,args.still,dest,args.folio)
        if not (args.picture or args.still):mux(dest,args.folio)
