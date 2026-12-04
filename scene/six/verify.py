"""Full stream decode, audio sync, image changes and a proof sheet from the master."""
import argparse
import hashlib
import json
import subprocess as sp
import numpy as np
from scipy.io import wavfile
from scipy.signal import correlate
from PIL import Image
from build import OUT,MASTER,SCORE,PREVIEW,N,FPS,FF
from motion import CUTS


def verify(path,w,h):
    info=json.loads(sp.check_output(['ffprobe','-v','error','-show_streams','-of','json',path]))
    v,a=info['streams']
    assert (v['codec_name'],v['width'],v['height'],v['nb_frames'],v['avg_frame_rate'])==(
        'h264',w,h,str(N),f'{FPS}/1')
    assert (a['codec_name'],a['channels'],a['sample_rate'])==('aac',2,'48000')
    for s in (v,a):
        assert abs(float(s['start_time']))<.001 and abs(float(s['duration'])-N/FPS)<.001
    sp.run(FF+['-xerror','-i',path,'-f','null','-'],check=True)
    print(path.name,w,h,N,N/FPS)
    packet=sp.check_output(FF+['-i',path,'-vn','-c:a','copy','-f','adts','-'])
    return hashlib.sha256(packet).hexdigest()


def sound():
    rate,a=wavfile.read(SCORE)
    b=sp.check_output(FF+['-i',MASTER,'-vn','-f','f32le','-'])
    raw=a.astype(float).mean(axis=1)
    dec=np.frombuffer(b,'<f4').reshape(-1,2).mean(axis=1)
    assert len(a)==rate*N//FPS
    for idx in (1,102,256,304,384,444):
        start=idx*rate//FPS
        ref=raw[start:start+12000]
        match=dec[start-1024:start+13024]
        lag=int(correlate(match,ref,mode='valid').argmax())-1024
        rho=np.corrcoef(ref,dec[start:start+12000])[0,1]
        print('audio',idx,lag,round(rho,5))
        assert abs(lag)<=4 and rho>.98


def proof():
    buf=sp.check_output(FF+['-i',PREVIEW,'-an','-vf','scale=128:128',
                            '-f','rawvideo','-pix_fmt','rgb24','-'])
    frames=np.frombuffer(buf,'u1').reshape(N,128,128,3).astype('i2')
    changes=np.abs(np.diff(frames,axis=0)).mean((1,2,3))
    print('minimum visual cut difference',min(changes[i-1] for i in CUTS[1:]))
    assert all(changes[i-1]>6 for i in CUTS[1:])
    for a,b in ((24,29),(63,75),(330,344),(355,374),(383,388)):
        assert np.abs(frames[b]-frames[a]).mean()>2
    picks=[31,217,63,245,399,190,311,345,358]
    select='+'.join(f'eq(n\\,{i})' for i in picks)
    buf=sp.check_output(FF+['-i',MASTER,'-an','-vf',f'select={select},scale=540:540',
                            '-fps_mode','passthrough','-f','rawvideo','-pix_fmt','rgb24','-'])
    shots=np.frombuffer(buf,'u1').reshape(9,540,540,3)
    out=Image.new('RGB',(1620,1620))
    for i,idx in enumerate(picks):
        out.paste(Image.fromarray(shots[sorted(picks).index(idx)]),(540*(i%3),540*(i//3)))
    out.save(OUT/'poster.jpg',quality=94)


if __name__=='__main__':
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--compare',action='store_true')
    args=ap.parse_args()
    digests=[verify(MASTER,2160,2160),verify(PREVIEW,1080,1080)]
    if args.compare:digests.append(verify(OUT/'compare.mp4',1728,864))
    assert len(set(digests))==1
    sound()
    proof()
