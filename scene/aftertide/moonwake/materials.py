"""Fetch the credited source material and render a wooded ridge for parallax."""
from pathlib import Path
from urllib.request import Request, urlopen
import numpy as np
from PIL import Image, ImageDraw

SOUNDS={1195:'Close sea waves loop',1204:'Gentle sea wave',1489:'Air woosh',1198:'Sea water splash'}
MOON='https://svs.gsfc.nasa.gov/vis/a000000/a004700/a004720/lroc_color_2k.jpg'


def fetch(folder: Path):
    folder.mkdir(exist_ok=True,parents=True)
    assets={'lroc_color_2k.jpg':MOON}
    assets.update({f'{i}.wav':f'https://assets.mixkit.co/active_storage/sfx/{i}/{i}.wav' for i in SOUNDS})
    for name,url in assets.items():
        path=folder/name
        if path.is_file():continue
        request=Request(url,headers={'User-Agent':'Mozilla/5.0','Referer':'https://mixkit.co/'})
        with urlopen(request,timeout=30) as reply:
            body=reply.read()
        if name.endswith('.wav') and body[:4]!=b'RIFF':raise ValueError(name)
        if name.endswith('.jpg') and body[:2]!=b'\xff\xd8':raise ValueError(name)
        tmp=path.with_suffix('.part');tmp.write_bytes(body);tmp.replace(path)


def forest():
    """Plant articulated clumps on three irregular slopes, farthest first."""
    rng=np.random.default_rng(1159)
    width,height=2304,670
    img=Image.new('RGBA',(width,height))
    draw=ImageDraw.Draw(img)
    u=np.arange(width)/width
    woods=np.array([[32,49,35],[68,73,39],[103,56,34],[122,48,31],[151,67,35],[145,101,51]])
    for layer in range(3):
        ridge=(.39+.13*np.sin(8*u+layer*1.06)+.16*np.sin(14*u-1.08*layer)
               +.11*layer+.06*np.sin(27*u+3*layer))
        for dots,amp in [(30,.095),(91,.028),(330,.013)]:
            ridge+=amp*np.interp(u,np.linspace(0,1,dots),rng.random(dots)-.5)
        ridge*=height
        draw.polygon([(0,height),*[(j,int(ridge[j])) for j in range(0,width,2)],(width,height)],
                     fill=(26+6*layer,43-5*layer,39-5*layer,255))
        count=30000-layer*2000
        x=rng.integers(-12,width+12,count)
        crest=ridge[np.clip(x,0,width-1)]
        y=crest+(height-crest+20)*rng.random(count)
        depth=np.maximum(0,(y-crest)/height)
        sizes=(.9+1.4*layer+14*depth)*rng.uniform(.62,1.37,count)
        coarse=Image.fromarray(rng.integers(0,256,(17,48),dtype='u1')).resize((width,height),Image.Resampling.BICUBIC)
        patch=np.asarray(coarse)[np.clip(y.astype(int),0,height-1),np.clip(x,0,width-1)]/255
        variation=1.71*(patch-.5)+.36*np.sin(x*.006+1.46*np.sin(y*.009))
        for k in np.argsort(y):
            xx,yy=x[k],y[k];r=sizes[k]
            idx=min(5,max(0,int(2.6+variation[k]*1.7+rng.normal(0,.73))))
            tone=woods[idx]*(.79+.23*rng.random())*(.84+.08*layer)
            if layer==0:tone=.71*tone+np.array([15,26,27])
            for dx,dy,rad,gain in [(0,0,1,.49),(-.31,-.27,.78,.68),(.25,-.30,.78,.92),
                                    (-.07,-.55,.61,1.11),(.26,-.63,.35,1.26)]:
                cx,cy=xx+dx*r,yy+dy*r
                w=r*rad;h=w*rng.uniform(.72,.97)
                draw.ellipse((cx-w,cy-h,cx+w,cy+h),fill=tuple((tone*gain).astype(int))+(255,))
    return img
