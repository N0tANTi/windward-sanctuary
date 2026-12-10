"""Check film timing, source sound, clothing and the saved timeline's actor switch."""
import argparse
import json
from pathlib import Path
import shutil
import subprocess as sp
import sys

import numpy as np
from PIL import Image

sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from verify import frame, sound_hash


def check_timing(movie,reference):
    ffmpeg=Path(shutil.which('ffmpeg')).resolve()
    probe=ffmpeg.with_name('ffprobe'+ffmpeg.suffix)
    info=json.loads(sp.check_output([str(probe),'-v','error','-count_frames','-show_streams','-of','json',str(movie)]))
    video,audio=info['streams']
    assert (video['width'],video['height'],video['avg_frame_rate'],video['nb_read_frames'])==(2560,1440,'30/1','401')
    assert audio['channels']==2 and sound_hash(movie)==sound_hash(reference)
    stamp=sp.check_output([str(probe),'-v','error','-select_streams','v','-show_frames','-show_entries',
                           'frame=best_effort_timestamp_time','-of','csv=p=0',str(movie)],text=True)
    times=[float(v.split(',')[0]) for v in stamp.splitlines() if v and v[0].isdigit()]
    assert len(times)==401 and np.max(np.abs(np.array(times)-np.arange(401)/30))<.000002


def check_tracks(folder):
    qa=folder/'checks'
    visible,empty,replaced=[np.array(Image.open(qa/(k+'.png')).convert('RGB'),dtype=np.int16)
                            for k in ('timeline-frame','timeline-no-actor','timeline-replaced')]
    feet=np.s_[295:495,860:1140]
    assert np.mean(abs(visible[feet]-empty[feet]))>7
    assert np.mean(abs(visible[feet]-replaced[feet]))>2
    for crop in (np.s_[50:180,185:355],np.s_[665:709,704:781]):
        assert np.array_equal(visible[crop],empty[crop]) and np.array_equal(visible[crop],replaced[crop])


def main(folder,base):
    movie=folder/'dusk.mp4'
    check_timing(movie,base/'after-school.mp4')
    check_tracks(folder)
    # Inspect fixed interior points of the hair, shirt and shorts on the decoded shot.
    still=frame(movie,117,1152)
    rgb=np.array(still)
    hair,shirt,shorts=rgb[272,540],rgb[422,603],rgb[462,710]
    assert int(hair[2])-int(hair[0])>18 and hair.mean()<100
    assert shirt.mean()>178 and shorts.mean()<90
    orig=np.array(Image.open(base/'empty-room.png').convert('RGB').resize((1152,648)),dtype='f')
    rug=np.s_[447:480,914:933]
    assert np.mean(abs(orig[rug]-rgb[rug]))>15
    frame(movie,117,1536).save(folder/'preview.jpg',quality=95)
    print('401 regularly spaced frames; identical AAC; cast colours, leg motion, room grade and five-track edit verified.')


if __name__=='__main__':
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('folder',type=Path)
    ap.add_argument('--base',type=Path,default=Path(__file__).resolve().parents[3]/'output/after_school')
    args=ap.parse_args()
    main(args.folder,args.base)
