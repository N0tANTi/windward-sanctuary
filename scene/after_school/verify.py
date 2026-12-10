"""Compare the decoded recomposition with the supplied shot, and inspect swap tests."""
import argparse
import hashlib
import json
from pathlib import Path
import re
import shutil
import subprocess as sp
import tempfile
from PIL import Image, ImageChops, ImageDraw, ImageFont
from io import BytesIO


def frame(path, index, width):
    raw=sp.check_output(['ffmpeg','-v','error','-i',str(path),'-vf',
                         f'select=eq(n\\,{index}),scale={width}:-1','-frames:v','1',
                         '-c:v','png','-f','image2pipe','-'])
    return Image.open(BytesIO(raw)).convert('RGB')


def sound_hash(path):
    data=sp.check_output(['ffmpeg','-v','error','-i',str(path),'-map','0:a:0','-c:a','copy','-f','adts','-'])
    return hashlib.sha256(data).hexdigest()


def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('source',type=Path)
    p.add_argument('folder',type=Path)
    args=p.parse_args()
    source,folder=args.source.resolve(),args.folder.resolve()
    movie=folder/'after-school.mp4'
    binary=Path(shutil.which('ffmpeg')).resolve()
    probe=binary.with_name('ffprobe'+binary.suffix)
    media=json.loads(sp.check_output([str(probe),'-v','error','-count_frames','-show_streams','-of','json',str(movie)]))
    v,a=media['streams']
    assert (v['width'],v['height'],v['avg_frame_rate'],v['nb_read_frames'])==(2560,1440,'30/1','401')
    assert a['channels']==2 and a['sample_rate']=='44100'
    assert sound_hash(source)==sound_hash(movie)
    with tempfile.TemporaryDirectory() as temp:
        run=sp.run(['ffmpeg','-hide_banner','-nostats','-i',str(source),'-i',str(movie),
                    '-lavfi','[0:v][1:v]ssim=stats_file=frames.log','-an','-f','null','-'],
                   cwd=temp,stderr=sp.PIPE,text=True,check=True)
        scores=[float(n) for n in re.findall(r'All:([0-9.]+)',(Path(temp)/'frames.log').read_text())]
        assert len(scores)==401
        mean=float(re.search(r'All:([0-9.]+)',run.stderr).group(1))
        print(f'401 decoded frames, mean SSIM {mean:.6f}, lowest {min(scores):.6f}, identical AAC packets.')
    reference=frame(source,117,960)
    rebuilt=frame(movie,117,960)
    sheet=Image.new('RGB',(1920,579),'#24262b')
    font=ImageFont.truetype('arial.ttf',18)
    d=ImageDraw.Draw(sheet)
    for x,im,title in [(0,reference,'REFERENCE'),(960,rebuilt,'LAYER COMPOSITE')]:
        sheet.paste(im,(x,39))
        d.text((x+14,8),title+'   /   00:03.900',fill='#f1e9dc',font=font)
    sheet.save(folder/'comparison.jpg',quality=94)
    qa=folder/'checks'
    if (qa/'timeline-replaced.png').exists():
        normal,empty,replaced=[Image.open(qa/(n+'.png')).convert('RGB') for n in
                               ['timeline-frame','timeline-no-actor','timeline-replaced']]
        # Frame 118 uses a different leg pose from the injected still. The CRT
        # and visible foreground must be identical for all three renders.
        for box in [(85,10,180,115),(721,668,780,704)]:
            assert ImageChops.difference(normal.crop(box),empty.crop(box)).getbbox() is None
            assert ImageChops.difference(normal.crop(box),replaced.crop(box)).getbbox() is None
        assert ImageChops.difference(normal.crop((830,260,1150,535)),replaced.crop((830,260,1150,535))).getbbox()
        assert ImageChops.difference(normal,empty).getbbox()
        print('Blender substitution and foreground checks passed.')


if __name__=='__main__':main()
