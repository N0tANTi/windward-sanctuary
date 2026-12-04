"""Paper-bound pigment. Spatial variation is baked in object space, never reseeded per frame."""
from functools import lru_cache
import numpy as np
import skia
from PIL import Image
from ink import color


def contour(pts):
    path=skia.Path()
    path.moveTo(*pts[0])
    for p in pts[1:]:
        if len(p)==6:path.cubicTo(*p)
        else:path.lineTo(*p)
    path.close()
    return path


def wash(p,pts,stops,a,b,rim='#4e4023',width=1.2):
    path=contour(pts)
    paint=p.paint()
    paint.setShader(skia.GradientShader.MakeLinear([tuple(a),tuple(b)],list(map(color,stops.split()))))
    p.c.drawPath(path,paint)
    if width:p.c.drawPath(path,p.paint(rim,width,.74))
    return path


def field(n,rng,s):
    a=rng.normal(0,1,(s,s)).astype('f')
    return np.asarray(Image.fromarray(a).resize((n,n), Image.Resampling.BICUBIC))


@lru_cache(maxsize=3)
def fibres(n):
    rng=np.random.default_rng(n)
    xy=np.mgrid[:n,:n].astype('f')
    for layer in xy:
        layer+=(5*field(n,rng,9)+2.1*field(n,rng,23)+field(n,rng,91)+
                .67*field(n,rng,334))*n/1000
    # Dry brush, broken colour, occasional bright flecks on the fibre peaks.
    g=field(n,rng,18)*.57+field(n,rng,80)*.52+field(n,rng,331)*.62
    g+=rng.normal(0,.57,g.shape)
    return xy.clip(0,n-1).astype('i4'),g


def print_wash(arr,seed,power=1.):
    n=len(arr)
    xy,g=fibres(n)
    out=arr[xy[0],xy[1]].copy()
    g=np.roll(g,(seed*83,seed*157),(0,1))
    for i in range(3):
        v=out[:,:,i].astype('f')
        out[:,:,i]=np.clip(v+power*g*(8+.058*v)+power*np.maximum(g-1.8,0)*41,0,255)
    out[:,:,3]=(out[:,:,3]*np.clip(1.-np.maximum(0,g-1.69)*.28*power,0,1)).astype('u1')
    return out
