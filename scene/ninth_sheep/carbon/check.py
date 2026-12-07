"""Measure the last shared stimulus and the independent afterimage in the encoded print."""
import json
from pathlib import Path
import shutil
import subprocess
import sys

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter1d
from cut import AFTERIMAGE,DRIVE_OFF,FPS,FRAMES,TAPS

HERE=Path(__file__).resolve().parent
sys.path.append(str(HERE.parent))
from verify import decode,still

OUT=HERE.parents[2]/"output/ninth_sheep/carbon"
FILM=OUT/"复写.mp4"


def check():
    probe=Path(shutil.which("ffmpeg")).with_stem("ffprobe")
    info=json.loads(subprocess.check_output([str(probe),"-v","error","-count_frames",
        "-show_streams","-of","json",str(FILM)]))
    video,audio=info["streams"]
    assert (video["codec_name"],video["width"],video["height"],video["avg_frame_rate"],
            int(video["nb_read_frames"]))==("h264",1440,1080,"24/1",FRAMES)
    assert (audio["codec_name"],audio["sample_rate"],audio["channels"])==("aac","48000",2)
    assert all(abs(float(stream["duration"])-FRAMES/FPS)<.001 for stream in (video,audio))
    decode("-i",FILM,"-f","null","-")
    pcm=np.frombuffer(decode("-i",FILM,"-vn","-f","f32le","-"),"<f4").reshape(-1,2)
    cutoff=(AFTERIMAGE+DRIVE_OFF)*48000//FPS
    assert np.max(abs(pcm[cutoff+2048:]))<.00005
    raw=decode("-ss",AFTERIMAGE/FPS,"-i",FILM,"-frames:v",155,"-vf","scale=320:240",
               "-pix_fmt","rgb24","-f","rawvideo","-")
    frames=np.frombuffer(raw,"u1").reshape(-1,240,320,3)[:,74:165].astype("f")
    red,green,blue=np.moveaxis(frames,3,0)
    warm=gaussian_filter1d(np.maximum(0,red-.90*blue-15).sum(1),4,axis=1)
    cool=gaussian_filter1d(np.maximum(0,blue-.91*red-15).sum(1),4,axis=1)
    for tap in TAPS:
        i=(AFTERIMAGE+tap)*48000//FPS
        assert np.max(abs(pcm[i:i+2048]))>.08
        assert cool[tap].max()>1.30*cool[tap-1].max()
        # Broadband intensity also catches the amber core as it saturates white.
        x=round((.5+(-.36+.20*tap/FPS)/1.33333)*320)
        y0=int(240*.52)-74
        assert green[tap,y0:y0+25,x-13:x+13].sum()>green[tap-1,y0:y0+25,x-13:x+13].sum()
    at_rest=DRIVE_OFF+20
    returned=DRIVE_OFF+65
    x0,x1=int(warm[at_rest].argmax()),int(warm[returned].argmax())
    assert cool[at_rest:returned].max()<10 and x0-x1>60
    card=Image.new("RGB",(1208,604),(20,18,21))
    for i,frame in enumerate((123,186,313,412,592,1021)):
        card.paste(still(FILM,frame/FPS).resize((400,300),Image.Resampling.LANCZOS),((i%3)*404,(i//3)*304))
    card.save(OUT/"preview.jpg",quality=93)
    print(f"{FRAMES} frames; three joint pulses; silent return from x={x0} to {x1} on a 320px print.")


if __name__=="__main__":
    check()
