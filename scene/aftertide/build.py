"""Render the 18-second Aftertide motion study with the local Edge GPU."""
import argparse
import base64
import io
from pathlib import Path
import subprocess
import sys
import tempfile

import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright

import volume
from score import compose, LENGTH

SRC=Path(__file__).resolve().parent
ROOT=SRC.parents[1]
sys.path.insert(0,str(ROOT))
from scene.change.build import FF, ENCODE, streams, run

OUT=ROOT/'output/aftertide'
FPS=24
FRAMES=LENGTH*FPS
SAMPLES=(12,90,148,216,257,307,369,421)


def render(preview):
    OUT.mkdir(parents=True,exist_ok=True)
    html='<canvas width="960" height="640"></canvas>'
    for name,file in [('common','world.glsl'),('cloud','cloud.frag'),('coast','coast.frag')]:
        html+=f'<script type="text/plain" id="{name}">{(SRC/file).read_text("utf8")}</script>'
    noise=np.random.default_rng(913).integers(0,256,(256,256),dtype='u1')
    data=volume.generate()
    encode=lambda b:base64.b64encode(b).decode('ascii')
    with sync_playwright() as pw, tempfile.TemporaryDirectory(dir=OUT) as folder:
        edge=pw.chromium.launch(channel='msedge',args=['--enable-gpu','--use-angle=d3d11'])
        page=edge.new_page(offline=True)
        page.set_content(html)
        page.add_script_tag(content=(SRC/'render.js').read_text('utf8'))
        page.evaluate('info=>prepare(info)',{'data':encode(data),'noise':encode(noise),
                     'dimensions':[volume.WIDTH,volume.HEIGHT,volume.DEPTH]})
        def frame(index):
            return base64.b64decode(page.evaluate('n=>drawFrame(n)',index))
        film=Path(folder)/'Aftertide.mp4'
        if preview:
            sheet=Image.new('RGB',(4*384,2*256))
            for i,n in enumerate(SAMPLES):
                with Image.open(io.BytesIO(frame(n))) as im:
                    sheet.paste(im.resize((384,256),Image.Resampling.LANCZOS),
                                (i%4*384,i//4*256))
            sheet.save(OUT/'study.jpg',quality=91)
        else:
            wav=Path(folder)/'score.wav'
            compose(wav)
            args=[FF,'-v','error','-y','-f','image2pipe','-framerate',str(FPS),'-i','-',
                  '-i',str(wav),'-vf','scale=in_color_matrix=bt601:out_color_matrix=bt709:out_range=tv',
                  *ENCODE,'-c:a','aac','-b:a','256k',str(film)]
            with subprocess.Popen(args,stdin=subprocess.PIPE) as proc:
                for n in range(FRAMES):
                    proc.stdin.write(frame(n))
                    if n%72==0: print(f'{n}/{FRAMES}',flush=True)
            if proc.returncode:raise RuntimeError('Encoding failed')
            video,audio=streams(film)
            assert (video['width'],video['height'],int(video['nb_frames']))==(960,640,FRAMES)
            assert video['avg_frame_rate']=='24/1' and audio['channels']==2
            assert float(video['duration'])==float(audio['duration'])==LENGTH
            run('-xerror','-i',film,'-f','null','-')
            film.replace(OUT/'Aftertide.mp4')
        assert page.evaluate('gl.getError()===0')
        edge.close()


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--preview',action='store_true')
    render(parser.parse_args().preview)
