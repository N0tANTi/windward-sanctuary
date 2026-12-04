"""Full stream decode, audio sync, image changes and a proof sheet from the master."""
import argparse
import hashlib
import json
import subprocess as sp
import numpy as np
from scipy.io import wavfile
from scipy.signal import correlate
from PIL import Image
from build import MASTER,SCORE,PREVIEW,N,FPS,FF,edition_option,destination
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


def sound(dest):
    rate,a=wavfile.read(dest/SCORE.name)
    b=sp.check_output(FF+['-i',dest/MASTER.name,'-vn','-f','f32le','-'])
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


def proof(dest,folio=False):
    cuts=CUTS
    picks=[31,217,63,245,399,190,311,345,358]
    if folio:
        from folio import CUTS as cuts
        assert [i for i in cuts if 202<=i<=304]==list(range(202,305,3))
        picks=[26,207,339,202,404,275,90,357,262]
    buf=sp.check_output(FF+['-i',dest/PREVIEW.name,'-an','-vf','scale=128:128',
                            '-f','rawvideo','-pix_fmt','rgb24','-'])
    frames=np.frombuffer(buf,'u1').reshape(N,128,128,3).astype('i2')
    # Sample the clear cloth above the title after the butterflies have left.
    red,green,blue=frames[430,18:38,24:104].mean((0,1))
    if folio=='red':assert red>blue+80
    else:assert blue>red+105 and blue>green+60
    changes=np.abs(np.diff(frames,axis=0)).mean((1,2,3))
    print('minimum visual cut difference',min(changes[i-1] for i in cuts[1:]))
    assert all(changes[i-1]>6 for i in cuts[1:])
    for a,b in ((24,29),(63,75),(330,344),(355,374),(383,388)):
        assert np.abs(frames[b]-frames[a]).mean()>2
    select='+'.join(f'eq(n\\,{i})' for i in picks)
    buf=sp.check_output(FF+['-i',dest/MASTER.name,'-an','-vf',f'select={select},scale=540:540',
                            '-fps_mode','passthrough','-f','rawvideo','-pix_fmt','rgb24','-'])
    shots=np.frombuffer(buf,'u1').reshape(9,540,540,3)
    out=Image.new('RGB',(1620,1620))
    for i,idx in enumerate(picks):
        out.paste(Image.fromarray(shots[sorted(picks).index(idx)]),(540*(i%3),540*(i//3)))
    out.save(dest/'poster.jpg',quality=94)


if __name__=='__main__':
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--compare',action='store_true')
    edition_option(ap)
    ap.add_argument('--editions',action='store_true')
    args=ap.parse_args()
    dest=destination(args.folio)
    digests=[verify(dest/MASTER.name,2160,2160),verify(dest/PREVIEW.name,1080,1080)]
    if args.compare:digests.append(verify(dest/'compare.mp4',1728,864))
    if args.editions:digests.append(verify(dest/'editions.mp4',1728,864))
    assert len(set(digests))==1
    sound(dest)
    proof(dest,args.folio)
