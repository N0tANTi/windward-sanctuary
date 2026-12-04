"""Build and validate 留灯 locally. No input media or network required."""
import argparse
import base64
from fractions import Fraction
import io
from pathlib import Path
import subprocess
import sys

from PIL import Image, ImageChops, ImageStat
from playwright.sync_api import sync_playwright

SRC = Path(__file__).resolve().parent
OUT = SRC.parents[1] / 'output/light'
SHARED = SRC.parent / 'change'
sys.path.insert(0, str(SRC.parents[1]))
from scene.change.build import FF, RATE, run, streams, ENCODE

N = 552
NAME = 'liudeng'
DURATION = N / Fraction(RATE)


def player(scored=True):
    audio = ''
    if scored:
        from scene.light.score import compose
        compose(OUT/'score.wav', N)
        run('-i', OUT/'score.wav', '-c:a', 'aac', '-b:a', '256k', OUT/'score.m4a')
        audio = 'src="data:audio/mp4;base64,'+base64.b64encode((OUT/'score.m4a').read_bytes()).decode()+'"'
    code = [SRC/'scenes.js', SRC/'objects.js', SHARED/'draw.js',
            SRC/'people.js', SRC/'turn.js', SHARED/'player.js']
    js = '\n'.join(p.read_text('utf-8') for p in code)
    glsl = (SHARED/'film.frag').read_text('utf-8').replace('#version 300 es','#version 300 es\n#define LIGHT')
    html = (SHARED/'player.html').read_text('utf-8').replace('CHANGE','留灯')
    path = OUT/(NAME+'.html' if scored else 'draft.html')
    path.write_text(html.replace('__FILM__',glsl).replace('__CODE__',js).replace('__AUDIO__',audio),'utf-8')
    return path


def fingerprint(path):
    return subprocess.check_output([FF,'-v','error','-i',path,'-map','0:a:0','-c','copy','-f','hash','-'])


def finish(path,width,target):
    v,a = streams(path)
    if (v['width'],v['height'],v['avg_frame_rate'],int(v['nb_frames'])) != (width,width*3//4,RATE,N):
        raise ValueError('Wrong film geometry or frame rate')
    if abs(float(a['duration'])-float(DURATION))>.002 or fingerprint(path)!=fingerprint(OUT/'score.m4a'):
        raise ValueError('Audio length or payload mismatch')
    run('-xerror','-i',path,'-f','null','-')
    print(target,width,N,RATE,v['duration'],a['duration'],flush=True)
    path.replace(OUT/target)


def capture(opts,html):
    with sync_playwright() as p:
        b = p.chromium.launch(channel='msedge',args=['--enable-gpu','--use-angle=d3d11'])
        page = b.new_page(offline=True)
        errors = []
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto(html.as_uri())
        if errors:
            raise RuntimeError(errors)
        assert page.evaluate('N')==N
        page.locator('#play').click()
        page.wait_for_function('f>=8')
        page.keyboard.press('ArrowLeft')
        page.keyboard.press('Home')
        page.keyboard.press('ArrowRight')
        assert page.evaluate('f')==1
        page.goto('about:blank')
        page.goto(html.as_uri()+'#export')
        page.evaluate('w=>film.size(w)',opts.width)
        def frame(i):
            if errors:
                raise RuntimeError(errors)
            return base64.b64decode(page.evaluate('i=>film.frame(i)',i))
        sample = Image.open(io.BytesIO(frame(124)))
        frame(446)
        diff = ImageStat.Stat(ImageChops.difference(sample,Image.open(io.BytesIO(frame(124)))))
        if max(diff.mean)>.05 or max(diff.rms)>.55:
            raise ValueError('Inconsistent redraw')
        print('Redraw MAE',max(diff.mean),'RMS',max(diff.rms),flush=True)
        for i in opts.frames:
            (OUT/f'{i:03}.jpg').write_bytes(frame(i))
        if opts.film:
            tmp = OUT/'render.tmp.mp4'
            enc = ENCODE.copy()
            enc[enc.index('-crf')+1]='18'
            cmd = [FF,'-y','-v','error','-f','image2pipe','-framerate',RATE,'-i','-',
                   '-i',str(OUT/'score.m4a'),'-map','0:v','-map','1:a','-c:a','copy',
                   '-vf','scale=out_color_matrix=bt709:out_range=tv',*enc,str(tmp)]
            with subprocess.Popen(cmd,stdin=subprocess.PIPE) as encoder:
                for i in range(N):
                    encoder.stdin.write(frame(i))
                    if i%92==0:
                        print(i,flush=True)
            if encoder.returncode:
                raise RuntimeError('Encoder failed')
            finish(tmp,opts.width,NAME+'.mp4')
            if opts.width>1440:
                run('-i',OUT/(NAME+'.mp4'),'-vf','scale=1440:1080:flags=lanczos',
                    '-c:a','copy','-c:v','libx264','-crf','19','-preset','fast','-movflags','+faststart',tmp)
                finish(tmp,1440,'preview.mp4')
        if errors:
            raise RuntimeError(errors)
        b.close()


if __name__=='__main__':
    cli = argparse.ArgumentParser()
    cli.add_argument('--film',action='store_true')
    cli.add_argument('--draft',action='store_true',help='Silent animation checks only')
    cli.add_argument('--width',type=int,choices=[640,1280,1440,1920,2880],default=2880)
    cli.add_argument('frames',nargs='*',type=int)
    opts = cli.parse_args()
    if any(i<0 or i>=N for i in opts.frames) or opts.film and opts.draft:
        cli.error('Invalid frame number or --draft with --film')
    OUT.mkdir(parents=True,exist_ok=True)
    capture(opts,player(not opts.draft))
