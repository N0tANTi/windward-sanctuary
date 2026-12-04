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
from scene.wildtype.score import compose, N, FPS
from scene.change.build import FF, run, streams, ENCODE

OUT=ROOT/'output/wildtype'


def package(draft):
    if not draft or not (OUT/'cues.json').exists() or not (OUT/'score.m4a').exists():
        cues=compose(OUT/'score.wav')
        run('-i',OUT/'score.wav','-c:a','aac','-b:a','320k',OUT/'score.m4a')
        (OUT/'cues.json').write_text(json.dumps(cues),encoding='utf-8')
    audio=base64.b64encode((OUT/'score.m4a').read_bytes()).decode()
    read=lambda p:p.read_text('utf-8')
    js=f'const N={N},FPS={FPS},cues='+read(OUT/'cues.json')+';\n'
    js+='\n'.join(read(p) for p in [SRC/'plates.js',SRC/'engine.js',
                                     SRC.parent/'resonance/play.js'])
    src='\n'.join(f'<script type="text/plain" id="{p.name}">{read(p)}</script>'
                  for p in sorted(SRC.iterdir()) if p.suffix in ('.glsl','.vert','.frag'))
    template=read(SRC.parent/'change/player.html')
    template=template.replace('CHANGE','wildtype').replace('4/3','4/5').replace('4 / 3','4 / 5')
    template=template.replace('133.333dvh','80dvh').replace('#ed3b35','#ec919e').replace('#ff6256','#ec919e')
    html=template.replace('__AUDIO__','src="data:audio/mp4;base64,'+audio+'"')
    html=html.replace('<script type="text/plain" id="film">__FILM__</script>',src)
    path=OUT/('draft.html' if draft else 'wildtype.html')
    html=html.replace('__CODE__',js).replace('zh-CN','en')
    translations={'逐帧动画':'Frame player','动画，点击播放或暂停':'Play or pause',
                  '帧位置，左右箭头逐帧查看':'Frame, use left and right to step',
                  '播放速度':'Speed','空格':'Space','播放':'Play','暂停':'Pause',
                  '静音':'Mute','开声':'Unmute','全屏':'Full'}
    for label,value in translations.items():
        html=html.replace(label,value)
    path.write_text(html,'utf-8')
    return path.as_uri()


def finish(tmp,width,name,fps=FPS):
    def digest(path):
        return subprocess.check_output([FF,'-v','error','-i',path,'-map','0:a:0','-c','copy','-f','hash','-'])
    v,a=streams(tmp)
    if (v['width'],v['height'],v['avg_frame_rate'],int(v['nb_frames']))!=(width,width*5//4,f'{fps}/1',N*fps//FPS):
        raise ValueError('Video geometry or timing mismatch')
    if float(a['duration'])!=N/FPS or digest(tmp)!=digest(OUT/'score.m4a'):
        raise ValueError('Audio timing or payload mismatch')
    run('-xerror','-i',tmp,'-f','null','-')
    tmp.replace(OUT/name)
    print(name,width,int(v['nb_frames']),v['duration'],a['duration'],flush=True)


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
            page.evaluate('film.size(800)')
            grid=Image.new('RGB',(2400,3000))
            for i,n in enumerate([0,178,344,622,1390,460,693,828,1064]):
                with Image.open(io.BytesIO(frame(n))) as tile:
                    grid.paste(tile,(800*(i%3),1000*(i//3)))
            grid.save(OUT/'poster.jpg',quality=96,subsampling=0)
            page.evaluate('w=>film.size(w)',opts.width)
        check_redraw(page,[441])
        for n in opts.frames:
            (OUT/f'{n:03}.jpg').write_bytes(frame(n))
        if opts.film:
            tmp=OUT/'working.mp4'
            encode=ENCODE.copy()
            encode[encode.index('-crf')+1]='15'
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
            finish(tmp,opts.width,'wildtype.mp4')
            if opts.width>=1920:
                run('-i',OUT/'wildtype.mp4','-vf','scale=864:1080:flags=lanczos',
                    '-c:v','libx264','-crf','18','-maxrate','16M','-bufsize','24M',
                    '-preset','fast','-c:a','copy','-movflags','+faststart',tmp)
                finish(tmp,864,'preview.mp4')
        if errors:
            raise RuntimeError(errors)
        b.close()


if __name__=='__main__':
    cli=argparse.ArgumentParser()
    cli.add_argument('--film',action='store_true')
    cli.add_argument('--poster',action='store_true',help='Create a contact sheet')
    cli.add_argument('--draft',action='store_true',help='Reuse the cached score for visual tests')
    cli.add_argument('--width',type=int,choices=[640,960,1280,2048],default=2048)
    cli.add_argument('frames',type=int,nargs='*')
    args=cli.parse_args()
    if any(i<0 or i>=N for i in args.frames) or args.draft and args.film:
        cli.error('Use frames 0 to 1439. Draft mode does not export MP4.')
    OUT.mkdir(parents=True,exist_ok=True)
    render(args,package(args.draft))
