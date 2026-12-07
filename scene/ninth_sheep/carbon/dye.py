"""Generate an unexposed interference plate from a periodic reaction-diffusion bath."""
import numpy as np
from scipy.ndimage import gaussian_filter


def emulsion():
    rng=np.random.default_rng(714)
    n=384
    yy,xx=np.mgrid[:n,:n]
    a=np.ones((n,n),dtype="f")
    b=np.zeros_like(a)
    for _ in range(100):
        cx,cy=rng.uniform(0,n,2)
        r=rng.uniform(3,19)
        h=np.minimum(abs(xx-cx),n-abs(xx-cx))
        v=np.minimum(abs(yy-cy),n-abs(yy-cy))
        mark=h*h+v*v<r*r
        b[mark]=rng.uniform(.52,.87)
        a[mark]=.42
    def stock(scale):
        g=gaussian_filter(rng.normal(size=(n,n)).astype("f"),scale,mode="wrap")
        return g/g.std()
    clouds=stock(23)
    feed=.030+.0039*np.clip(clouds,-2.,2.)
    kill=.059+.0028*np.sin(xx/n*np.pi*2)
    def lap(x):
        return np.roll(x,1,0)+np.roll(x,-1,0)+np.roll(x,1,1)+np.roll(x,-1,1)-4*x
    for _ in range(680):
        reaction=a*b*b
        a+=.175*lap(a)-reaction+feed*(1.-a)
        b+=.085*lap(b)+reaction-(kill+feed)*b
    channels=[b*1.9,1.-a,clouds*.15+.5,stock(2.5)*.16+.5]
    return np.uint8(np.clip(np.stack(channels,axis=-1),0,1)*255)
