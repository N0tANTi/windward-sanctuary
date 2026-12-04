"""Render 共振. Optional local audio and side-by-side comparison."""
import argparse
import base64
import json
import subprocess
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

SRC = Path(__file__).resolve().parent
OUT = SRC.parents[1]/'output/resonance'
sys.path.insert(0,str(SRC.parents[1]))
from scene.change.build import FF, run, streams, ENCODE

NAME = 'resonance'
N = 600


def check(path,w,h):
    video = next(s for s in streams(path) if s['codec_type']=='video')
    if (video['width'],video['height'],video['avg_frame_rate'],int(video['nb_frames']))!=(w,h,'24/1',N):
        raise ValueError('Expected 600 frames at 24 fps and specified size')
    print(path.name,w,h,video['duration'],flush=True)


def levels(ref):
    """Band energy per exposure. No look-ahead or wall clock at playback time."""
    import numpy as np
    pcm = subprocess.check_output([FF,'-v','error','-i',ref,'-map','0:a:0',
                                   '-ar','48000','-ac','1','-f','f32le','-'])
    x = np.frombuffer(pcm,'<f4')[:2000*N].reshape(N,2000)
    mag = np.abs(np.fft.rfft(x*np.hanning(2000),axis=1))
    pair = np.column_stack([np.linalg.norm(mag[:,a:b],axis=1) for a,b in [(1,7),(44,334)]])
    pair = np.clip(pair/np.maximum(1e-6,np.percentile(pair,98,axis=0)),0,1)
    for i in range(1,N):
        pair[i]=np.maximum(pair[i],pair[i-1]*[.74,.51])
    return pair.round(4).tolist()


def package(ref):
    audio = ''
    if ref:
        check(ref,1440,1080)
        a = next(s for s in streams(ref) if s['codec_type']=='audio')
        if a['codec_name']!='aac' or not 25<=float(a['duration'])<25.1 or float(a['start_time'])!=0:
            raise ValueError('Expected full-length AAC at t=0')
        run('-i',ref,'-map','0:a:0','-c:a','copy',OUT/'sound.m4a')
        audio = 'src="data:audio/mp4;base64,'+base64.b64encode((OUT/'sound.m4a').read_bytes()).decode()+'"'
    js='\n'.join((SRC/(name+'.js')).read_text('utf-8') for name in ('atlas','score','engine','play'))
    js='const levels='+json.dumps(levels(ref) if ref else [])+';\n'+js
    shaders='\n'.join(f'<script id="{p.name}" type="text/plain">{p.read_text("utf-8")}</script>'
                      for p in sorted(SRC.iterdir()) if p.suffix in ('.glsl','.vert','.frag'))
    template=(SRC.parent/'change/player.html').read_text('utf-8')
    html=template.replace('CHANGE','共振').replace('__AUDIO__',audio).replace('__CODE__',js)
    html=html.replace('<script type="text/plain" id="film">__FILM__</script>',shaders)
    player=OUT/(NAME+'.html' if ref else NAME+'-silent.html')
    player.write_text(html,'utf-8')
    return player.as_uri()


def finish(path,w,h,target,ref):
    check(path,w,h)
    run('-xerror','-i',path,'-f','null','-')
    if ref:
        def digest(p):
            return subprocess.check_output([FF,'-v','error','-i',p,'-map','0:a:0','-c','copy','-f','hash','-'])
        if digest(path)!=digest(ref):
            raise ValueError('AAC payload mismatch')
    path.replace(target)


def capture(args,url):
    with sync_playwright() as p:
        b=p.chromium.launch(channel='msedge',args=['--enable-gpu','--use-angle=d3d11'])
        page=b.new_page(offline=True)
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto(url+'#export')
        if errors:
            raise RuntimeError(errors)
        page.evaluate('w=>film.size(w)',args.width)
        def frame(i):
            if errors:
                raise RuntimeError(errors)
            return base64.b64decode(page.evaluate('n=>film.frame(n)',i))
        first=frame(171)
        frame(432)
        assert frame(171)==first, 'Non-deterministic frame'
        for i in args.frames:
            (OUT/f'{i:03}.jpg').write_bytes(frame(i))
        if args.film:
            name=NAME if args.ref else NAME+'-silent'
            file=OUT/(name+'.mp4')
            temp=OUT/'render.tmp.mp4'
            cmd=[FF,'-y','-v','error','-f','image2pipe','-framerate','24','-i','-']
            if args.ref:
                cmd+=['-i',str(OUT/'sound.m4a'),'-map','0:v','-map','1:a:0','-c:a','copy']
            options=ENCODE.copy()
            options[options.index('-crf')+1]='18'
            cmd+=['-vf','scale=out_color_matrix=bt709:out_range=tv',*options,str(temp)]
            with subprocess.Popen(cmd,stdin=subprocess.PIPE) as proc:
                for i in range(N):
                    proc.stdin.write(frame(i))
                    if i%100==0:
                        print(i,flush=True)
            if proc.returncode:
                raise RuntimeError('Encoder failed')
            finish(temp,args.width,args.width*3//4,file,args.ref)
            if args.width>1440:
                run('-i',file,'-vf','scale=1440:1080:flags=lanczos','-c:v','libx264','-crf','19',
                    '-preset','fast','-c:a','copy','-movflags','+faststart',temp)
                finish(temp,1440,1080,OUT/(name+'-1080.mp4'),args.ref)
        b.close()


def compare(ref):
    temp=OUT/'compare.tmp.mp4'
    flt=';'.join(f'[{i}:v]scale=960:720:flags=lanczos,setsar=1,settb=1/24,setpts=N[v{i}]' for i in range(2))
    flt+=';[v0][v1]hstack=inputs=2:shortest=1[v]'
    run('-i',ref,'-i',OUT/(NAME+'.mp4'),'-filter_complex',flt,'-map','[v]','-map','0:a:0',
        '-r','24','-c:v','libx264','-crf','18','-preset','fast','-c:a','copy','-movflags','+faststart',temp)
    finish(temp,1920,720,OUT/'compare.mp4',ref)


if __name__=='__main__':
    cli=argparse.ArgumentParser()
    cli.add_argument('--ref',type=Path)
    cli.add_argument('--film',action='store_true')
    cli.add_argument('--compare',action='store_true')
    cli.add_argument('--width',type=int,choices=[960,1440,1920,2880],default=2880)
    cli.add_argument('frames',type=int,nargs='*')
    args=cli.parse_args()
    if any(i<0 or i>=N for i in args.frames) or args.compare and not args.ref:
        cli.error('Frame range 0-599. Comparison requires --ref.')
    OUT.mkdir(parents=True,exist_ok=True)
    capture(args,package(args.ref))
    if args.compare:
        compare(args.ref)
