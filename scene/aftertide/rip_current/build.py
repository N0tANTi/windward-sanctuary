"""Build the 20 s Rip Current cut. Run with --preview for key poses."""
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

HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[2]
sys.path.insert(0,str(ROOT))
from scene.aftertide import volume
from scene.change.build import ENCODE,FF,run,streams
from score import compose

OUT=ROOT/'output/aftertide/rip_current'
FRAMES=600
FPS=30


def sky_texture():
    density=np.frombuffer(volume.generate(),dtype='u1').reshape(volume.DEPTH,volume.HEIGHT,volume.WIDTH,3)
    shade=np.zeros((volume.HEIGHT,volume.WIDTH),dtype='f4')
    alpha=np.zeros_like(shade)
    for layer in density[::-1]:
        d,light,normal=layer.transpose(2,0,1)/255
        opacity=(1-alpha)*(1-np.exp(-.28*d))
        shade+=opacity*np.minimum(1,light*(.38+.85*normal))
        alpha+=opacity
    return np.stack([shade,shade,shade,alpha],axis=-1).__mul__(255).astype('u1')


def render(preview):
    OUT.mkdir(exist_ok=True,parents=True)
    encode=lambda b:base64.b64encode(b).decode('ascii')
    sky=sky_texture()
    noise=np.random.default_rng(731).integers(0,256,(256,256),dtype='u1')
    shaders={p.name:p.read_text('utf8') for p in sorted(HERE.iterdir()) if p.suffix in ('.glsl','.vert','.frag')}
    with sync_playwright() as pw,tempfile.TemporaryDirectory(dir=OUT) as temp:
        browser=pw.chromium.launch(channel='msedge',args=['--enable-gpu','--use-angle=d3d11'])
        page=browser.new_page(offline=True)
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.evaluate('(s)=>window.shaders=s',shaders)
        for script in ['motion.js','engine.js']:
            page.add_script_tag(content=(HERE/script).read_text('utf8'))
            if errors:raise RuntimeError(errors)
        page.evaluate('info=>prepare(info)',{'grains':encode(noise),'cloud':encode(sky),'width':sky.shape[1],'height':sky.shape[0]})
        def frame(n):
            return base64.b64decode(page.evaluate('n=>renderFrame(n)',n))
        if preview:
            poses=[8,64,99,138,174,193,218,249,291,310,335,348,367,392,421,454,476,503,534,582]
            sheet=Image.new('RGB',(5*300,4*180))
            for i,n in enumerate(poses):
                with Image.open(io.BytesIO(frame(n))) as img:
                    sheet.paste(img.resize((300,180),Image.Resampling.LANCZOS),(i%5*300,i//5*180))
            sheet.save(OUT/'poses.jpg',quality=94)
        else:
            wav=Path(temp)/'score.wav'
            compose(wav)
            film=Path(temp)/'Rip Current.mp4'
            args=[FF,'-v','error','-y','-f','image2pipe','-framerate',str(FPS),'-i','-','-i',str(wav),
                  '-vf','scale=in_color_matrix=bt601:out_color_matrix=bt709:out_range=tv',*ENCODE,
                  '-c:a','aac','-b:a','256k',str(film)]
            with subprocess.Popen(args,stdin=subprocess.PIPE) as proc:
                for n in range(FRAMES):
                    proc.stdin.write(frame(n))
                    if n%120==0:print(f'{n}/{FRAMES}',flush=True)
            if proc.returncode:raise RuntimeError('Encoding failed')
            video,audio=streams(film)
            assert (video['width'],video['height'],int(video['nb_frames']))==(1080,648,600)
            assert video['avg_frame_rate']=='30/1' and audio['channels']==2
            assert float(video['duration'])==float(audio['duration'])==20
            run('-xerror','-i',film,'-f','null','-')
            film.replace(OUT/'Rip Current.mp4')
        browser.close()


if __name__=='__main__':
    cli=argparse.ArgumentParser()
    cli.add_argument('--preview',action='store_true')
    render(cli.parse_args().preview)
