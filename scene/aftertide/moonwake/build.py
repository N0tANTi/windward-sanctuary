"""Render both MOONWAKE mixes locally from the supplied Cedar Shed recording."""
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

from materials import fetch,forest
from mix import mix,FRAMES,LENGTH
HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[2]
sys.path.insert(0,str(ROOT))
from scene.aftertide import volume
from scene.change.build import FF,ENCODE,streams,run

OUT=ROOT/'output/aftertide/moonwake'
SAMPLES=[10,97,142,174,213,271,322,369,413,487,560,675]


def build(music,preview):
    source=OUT/'source';fetch(source)
    encode=lambda a:base64.b64encode(a).decode('ascii')
    wood=forest()
    noise=np.random.default_rng(1627).integers(0,256,(256,256),dtype='u1')
    shaders={p.name:p.read_text('utf8') for p in HERE.iterdir() if p.suffix in ('.glsl','.frag')}
    with tempfile.TemporaryDirectory(dir=OUT) as scratch,sync_playwright() as pw:
        temp=Path(scratch)
        cues=mix(FF,source,music,temp)
        payload={'cloud':encode(volume.generate()),'dims':[volume.WIDTH,volume.HEIGHT,volume.DEPTH],
                 'noise':encode(noise),'moon':encode(Image.open(source/'lroc_color_2k.jpg').convert('L').tobytes()),
                 'forest':encode(wood.tobytes()),'forestSize':wood.size,'cues':cues}
        browser=pw.chromium.launch(channel='msedge',args=['--enable-gpu','--use-angle=d3d11'])
        page=browser.new_page(offline=True)
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.evaluate('data=>window.shaders=data',shaders)
        page.add_script_tag(content=(HERE/'engine.js').read_text('utf8'))
        if errors:raise RuntimeError(errors)
        page.evaluate('data=>prepare(data)',payload)
        def frame(n):
            return base64.b64decode(page.evaluate('n=>frame(n)',n))
        if preview:
            sheet=Image.new('RGB',(4*360,3*240))
            for i,n in enumerate(SAMPLES):
                with Image.open(io.BytesIO(frame(n))) as img:
                    sheet.paste(img.resize((360,240),Image.Resampling.LANCZOS),(i%4*360,i//4*240))
            sheet.save(OUT/'frames.jpg',quality=94)
        else:
            first=temp/'Moonwake.mp4';second=temp/'Moonwake-field.mp4'
            enc=ENCODE.copy();enc[enc.index('-crf')+1]='18'
            args=[FF,'-v','error','-y','-f','image2pipe','-framerate','30','-i','-','-i',str(temp/'music.wav'),
                  '-vf','scale=in_color_matrix=bt601:out_color_matrix=bt709:out_range=tv',*enc,'-c:a','aac',
                  '-b:a','256k','-metadata','title=MOONWAKE','-metadata','comment=Music: Koloto - Cedar Shed. SFX: Mixkit. Lunar albedo: NASA/SVS, LROC.',
                  str(first)]
            with subprocess.Popen(args,stdin=subprocess.PIPE) as proc:
                for n in range(FRAMES):
                    proc.stdin.write(frame(n))
                    if n%120==0:print(n,flush=True)
            if proc.returncode:raise RuntimeError('Encoder failed')
            run('-i',first,'-i',temp/'field.wav','-map','0:v','-map','1:a','-c:v','copy','-c:a','aac',
                '-b:a','256k','-map_metadata','-1','-metadata','title=MOONWAKE - Field mix',
                '-metadata','comment=SFX: Mixkit. Lunar albedo: NASA/SVS, LROC.','-movflags','+faststart',second)
            for file in (first,second):
                v,a=streams(file)
                assert (v['width'],v['height'],int(v['nb_frames']),v['avg_frame_rate'])==(1080,720,FRAMES,'30/1')
                assert a['channels']==2 and float(a['duration'])==float(v['duration'])==LENGTH
                run('-xerror','-i',file,'-f','null','-')
            for file in (first,second):file.replace(OUT/file.name)
        if errors:raise RuntimeError(errors)
        browser.close()


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--music',required=True,type=Path)
    parser.add_argument('--preview',action='store_true')
    args=parser.parse_args()
    build(args.music,args.preview)
