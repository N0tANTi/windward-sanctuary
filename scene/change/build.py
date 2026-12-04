"""Build the standalone player, render the film and optionally compare locally."""
import argparse
import base64
import io
import json
import shutil
import subprocess
from pathlib import Path

from PIL import Image, ImageChops, ImageStat
from playwright.sync_api import sync_playwright

SRC = Path(__file__).resolve().parent
OUT = SRC.parents[1] / 'output/change'
FF = shutil.which('ffmpeg')
PROBE = (shutil.which('ffprobe',path=str(Path(FF).parent)) if FF else None) or shutil.which('ffprobe')
RATE = '24000/1001'
ENCODE = ['-pix_fmt','yuv420p','-c:v','libx264','-threads','8','-preset','veryfast',
          '-crf','15','-colorspace','bt709','-color_primaries','bt709','-color_trc',
          'bt709','-movflags','+faststart']


def run(*args):
    subprocess.run([FF,'-v','error','-y',*args], check=True)


def streams(file):
    return json.loads(subprocess.check_output([PROBE,'-v','error','-show_streams',
                                               '-of','json',file]))['streams']


def check(file, width, height, audio):
    info = streams(file)
    v = next(s for s in info if s['codec_type']=='video')
    if (v['width'],v['height'],v['avg_frame_rate'],v['nb_frames']) != (width,height,RATE,'489'):
        raise ValueError('Unexpected video dimensions or timing: '+str(file))
    if audio and not any(s['codec_name']=='aac' and 20.39<float(s['duration'])<20.5 for s in info):
        raise ValueError('Expected full-length AAC')
    print(file.name, width, height, RATE, v['nb_frames'],flush=True)


def package(ref):
    audio = ''
    if ref:
        check(ref,2880,2160,True)
        run('-i',ref,'-map','0:a:0','-c:a','copy',OUT/'sound.m4a')
        b64 = base64.b64encode((OUT/'sound.m4a').read_bytes()).decode()
        audio = 'src="data:audio/mp4;base64,'+b64+'"'
    read = lambda n:(SRC/n).read_text('utf-8')
    scripts = ('icons','draw','question','figures','orbit','words','player')
    code = '\n'.join(read(n+'.js') for n in scripts)
    html = read('player.html').replace('__FILM__',read('film.frag')).replace('__CODE__',code)
    (OUT/'change.html').write_text(html.replace('__AUDIO__', audio),'utf-8')


def finish(tmp, name, w, h, ref):
    check(tmp,w,h,ref)
    run('-xerror','-i',tmp,'-f','null','-')
    if ref:
        def digest(path):
            return subprocess.check_output([FF,'-v','error','-i',path,'-map','0:a:0',
                                            '-c','copy','-f','hash','-'])
        if digest(tmp)!=digest(ref):
            raise ValueError('Audio payload mismatch')
    tmp.replace(OUT/name)


def capture(args):
    with sync_playwright() as p:
        b = p.chromium.launch(channel='msedge',args=['--enable-gpu','--use-angle=d3d11'])
        page = b.new_page(offline=True)
        errors = []
        page.on('pageerror',lambda e:errors.append(str(e)))
        url = (OUT/'change.html').as_uri()
        page.goto(url)
        page.locator('#play').click()
        page.wait_for_function('f>5',timeout=5000)
        page.keyboard.press('ArrowLeft')
        page.keyboard.press('Home')
        page.keyboard.press('ArrowRight')
        assert page.evaluate('f') == 1
        if args.ref:
            page.keyboard.press('m')
            assert page.evaluate('document.querySelector("audio").muted')
        page.goto('about:blank')
        page.goto(url+'#export')
        page.evaluate('w=>film.size(w)',args.width)
        def frame(i):
            if errors:
                raise RuntimeError(errors)
            return base64.b64decode(page.evaluate('n=>film.frame(n)',i))
        first = frame(168)
        frame(350)
        # GPU gradient dithering can change JPEG bytes on an identical redraw.
        diff = ImageChops.difference(Image.open(io.BytesIO(first)),
                                     Image.open(io.BytesIO(frame(168))))
        delta = ImageStat.Stat(diff)
        print('Redraw MAE', max(delta.mean), 'RMS', max(delta.rms), flush=True)
        if max(delta.mean)>.05 or max(delta.rms)>.5:
            raise ValueError('Inconsistent redraw')
        for i in args.frames:
            (OUT/f'{i:03}.jpg').write_bytes(frame(i))
        if args.film:
            tmp = OUT/'film.tmp.mp4'
            cmd = [FF,'-v','error','-y','-f','image2pipe','-framerate',RATE,'-i','-']
            if args.ref:
                cmd += ['-i',str(OUT/'sound.m4a'),'-map','0:v','-map','1:a','-c:a','copy']
            cmd += ['-vf','scale=out_color_matrix=bt709:out_range=tv',*ENCODE,str(tmp)]
            with subprocess.Popen(cmd,stdin=subprocess.PIPE) as proc:
                for i in range(489):
                    proc.stdin.write(frame(i))
                    if i%60==0:
                        print(i,flush=True)
            if proc.returncode:
                raise RuntimeError('Encoder failed')
            finish(tmp,'change.mp4',args.width,args.width*3//4,args.ref)
        if errors:
            raise RuntimeError(errors)
        b.close()


def compare(ref):
    tmp = OUT/'compare.tmp.mp4'
    # Assign identical integer timestamps before stacking to avoid framesync drift.
    flt = ';'.join(f'[{i}:v]scale=1280:960:flags=lanczos,setsar=1,settb=1001/24000,setpts=N[v{i}]'
                   for i in range(2))
    flt += ';[v0][v1]hstack=inputs=2:shortest=1[v]'
    run('-i',ref,'-i',OUT/'change.mp4','-filter_complex',flt,'-map','[v]','-map','0:a:0',
        '-c:a','copy','-r',RATE,*ENCODE,tmp)
    finish(tmp,'compare.mp4',2560,960,ref)


def main():
    cli = argparse.ArgumentParser()
    cli.add_argument('--ref',type=Path,help='Local reference MP4, used for audio and optional comparison only')
    cli.add_argument('--film',action='store_true')
    cli.add_argument('--compare',action='store_true')
    cli.add_argument('--width',type=int,choices=[640,1280,1920,2880],default=2880)
    cli.add_argument('frames',nargs='*',type=int)
    args = cli.parse_args()
    if any(not 0<=i<489 for i in args.frames) or (args.compare and not args.ref):
        cli.error('Use frames 0 to 488. Comparison requires --ref.')
    OUT.mkdir(parents=True,exist_ok=True)
    package(args.ref)
    capture(args)
    if args.compare:
        compare(args.ref)


if __name__=='__main__':
    main()
