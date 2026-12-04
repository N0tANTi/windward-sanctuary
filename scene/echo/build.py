"""Build the standalone film and player from local source only."""
import argparse
import base64
import io
import json
from pathlib import Path
import subprocess
import sys

from PIL import Image
from playwright.sync_api import sync_playwright

SRC=Path(__file__).resolve().parent
ROOT=SRC.parents[1]
sys.path.insert(0,str(ROOT))
from scene.echo.music import select_audio, N, FPS
from scene.change.build import FF, run, streams, ENCODE

OUT=ROOT/'output/echo'


def package(draft,music):
    if not draft or not (OUT/'cues.json').exists() or not (OUT/'score.m4a').exists():
        cues=select_audio(music,OUT/'score.wav')
        run('-i',OUT/'score.wav','-c:a','aac','-b:a','320k',OUT/'score.m4a')
        (OUT/'cues.json').write_text(json.dumps(cues),encoding='utf-8')
    audio=base64.b64encode((OUT/'score.m4a').read_bytes()).decode()
    read=lambda p:p.read_text('utf-8')
    js=f'const N={N},FPS={FPS},cues='+read(OUT/'cues.json')+';\n'
    js+='\n'.join(read(p) for p in [SRC/'objects.js',SRC/'stage.js',SRC/'motion.js',SRC/'engine.js',
                                     SRC.parent/'resonance/play.js'])
    src='\n'.join(f'<script type="text/plain" id="{p.name}">{read(p)}</script>'
                  for p in sorted(SRC.iterdir()) if p.suffix in ('.glsl','.vert','.frag'))
    template=read(SRC.parent/'change/player.html')
    template=template.replace('CHANGE','echo').replace('4/3','16/9').replace('4 / 3','16 / 9')
    template=template.replace('133.333dvh','177.777dvh').replace('#ed3b35','#ec919e').replace('#ff6256','#ec919e')
    html=template.replace('__AUDIO__','src="data:audio/mp4;base64,'+audio+'"')
    html=html.replace('<script type="text/plain" id="film">__FILM__</script>',src)
    path=OUT/('draft.html' if draft else 'echo.html')
    html=html.replace('__CODE__',js).replace('zh-CN','en')
    translations={'逐帧动画':'Frame player','动画，点击播放或暂停':'Play or pause',
                  '帧位置，左右箭头逐帧查看':'Frame, use left and right to step',
                  '播放速度':'Speed','空格':'Space','播放':'Play','暂停':'Pause',
                  '静音':'Mute','开声':'Unmute','全屏':'Full'}
    for label,value in translations.items():
        html=html.replace(label,value)
    path.write_text(html,'utf-8')
    return path.as_uri()


def finish(tmp,width,name):
    def digest(path):
        return subprocess.check_output([FF,'-v','error','-i',path,'-map','0:a:0','-c','copy','-f','hash','-'])
    v,a=streams(tmp)
    if (v['width'],v['height'],v['avg_frame_rate'],int(v['nb_frames']))!=(width,width*9//16,f'{FPS}/1',N):
        raise ValueError('Video geometry or timing mismatch')
    if float(a['duration'])!=N/FPS or digest(tmp)!=digest(OUT/'score.m4a'):
        raise ValueError('Audio timing or payload mismatch')
    run('-xerror','-i',tmp,'-f','null','-')
    tmp.replace(OUT/name)
    print(name,width,N,v['duration'],a['duration'],flush=True)


def check_redraw(page, frames):
    # Check RGB directly: JPEG quantization amplifies rounding on gradient edges.
    stats=page.evaluate("""(xs)=>{
     const {width:w,height:h}=screenCanvas
     const x=new Uint8Array(4*w*h),y=x.slice()
     function read(i,q){paint(i);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,q)}
     return xs.map(i=>{
       read(i,x);paint(N-1-i);read(i,y)
       let peak=0,err=0
       for(let k=0;k<x.length;k++){
         const delta=Math.abs(x[k]-y[k])
         peak=Math.max(delta,peak)
         err+=delta
       }
       return [i,peak,err/(3*w*h)]
     })
    }""",frames)
    if any(peak>2 or mean>.001 for _,peak,mean in stats):
        raise RuntimeError(f'Non-repeatable redraw: {stats}')
    print('Raw RGB peak difference on redraw',max(x[1] for x in stats))


def render(opts,url):
    with sync_playwright() as p:
        b=p.chromium.launch(channel='msedge',args=['--enable-gpu','--use-angle=d3d11'])
        page=b.new_page(offline=True)
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto(url+'#export')
        if errors:
            raise RuntimeError(errors)
        page.evaluate('w=>film.size(w)',opts.width)
        def frame(n):
            return base64.b64decode(page.evaluate('n=>film.frame(n)',n))
        if opts.poster:
            page.evaluate('film.size(1280)')
            grid=Image.new('RGB',(3840,2160))
            for i,n in enumerate([94,320,490,735,2105,902,1123,1337,1546]):
                with Image.open(io.BytesIO(frame(n))) as tile:
                    grid.paste(tile,(1280*(i%3),720*(i//3)))
            grid.save(OUT/'poster.jpg',quality=96,subsampling=0)
            page.evaluate('w=>film.size(w)',opts.width)
        check_redraw(page,[441])
        for n in opts.frames:
            (OUT/f'{n:03}.jpg').write_bytes(frame(n))
        if opts.film:
            tmp=OUT/'working.mp4'
            encode=ENCODE.copy()
            encode[encode.index('-crf')+1]='17'
            cmd=[FF,'-v','error','-y','-f','image2pipe','-framerate',str(FPS),'-i','-',
                 '-i',str(OUT/'score.m4a'),'-map','0:v','-map','1:a','-c:a','copy',
                 '-vf','scale=in_color_matrix=bt601:out_color_matrix=bt709:out_range=tv',*encode,str(tmp)]
            with subprocess.Popen(cmd,stdin=subprocess.PIPE) as proc:
                for n in range(N):
                    proc.stdin.write(frame(n))
                    if n%96==0:
                        print(n,flush=True)
            if proc.returncode:
                raise RuntimeError('Encoder failed')
            finish(tmp,opts.width,'echo.mp4')
            if opts.width>=1920:
                run('-i',OUT/'echo.mp4','-vf','scale=1440:810:flags=lanczos',
                    '-c:v','libx264','-crf','20','-maxrate','10M','-bufsize','16M',
                    '-preset','fast','-c:a','copy','-movflags','+faststart',tmp)
                finish(tmp,1440,'preview.mp4')
        if errors:
            raise RuntimeError(errors)
        b.close()


if __name__=='__main__':
    cli=argparse.ArgumentParser()
    cli.add_argument('--film',action='store_true')
    cli.add_argument('--poster',action='store_true',help='Create a 4K contact sheet')
    cli.add_argument('--draft',action='store_true',help='Reuse the cached score for visual tests')
    cli.add_argument('--width',type=int,choices=[960,1280,1920,2560,3840],default=2560)
    cli.add_argument('frames',type=int,nargs='*')
    cli.add_argument('--music',type=Path,help='Local copy of Koloto - Cedar Shed.mp3')
    args=cli.parse_args()
    if any(i<0 or i>=N for i in args.frames) or args.draft and args.film:
        cli.error('Use frames 0 to 2159. Draft mode does not export MP4.')
    OUT.mkdir(parents=True,exist_ok=True)
    render(args,package(args.draft,args.music))
