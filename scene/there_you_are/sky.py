"""Detached sky plates. Project a spiral disk, dust lanes and a seeded stellar catalogue."""
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates


def develop(name, width=1728):
    rng = np.random.default_rng({"edge":261, "spiral":283, "deep":297}[name])
    height = width*3//4
    yy,xx = np.mgrid[:height,:width].astype("f")
    xx = (xx-width*({"edge":.13,"spiral":.51,"deep":.57}[name]))/height
    yy = (yy-height*(.59 if name=="edge" else .49))/height
    angle = {"edge":-.27,"spiral":-.40,"deep":1.28}[name]
    cs,sn = np.cos(angle),np.sin(angle)
    squash = {"edge":.16,"spiral":.77,"deep":.20}[name]
    x,y = xx*cs+yy*sn,(-xx*sn+yy*cs)/squash
    tile = rng.random((256,256),dtype="f")

    def noise(u,v):
        return map_coordinates(tile,[v,u],order=1,mode="grid-wrap",prefilter=False)-.5

    def clouds(u,v):
        return sum(noise(u*freq+off,v*freq-off)*amp for freq,off,amp in
                   [(3,23,1.),(7,106,.61),(15,27,.37),(33,82,.23),(71,41,.14),(159,19,.085)])

    r=np.sqrt(x*x+y*y)
    a=np.arctan2(y,x)
    dust=clouds(x,y)
    detail=clouds(x*2.2+12,y*2.2-8)
    phase=2*a-6.9*np.log(r+.12)+dust*1.25
    arm=(.5+.5*np.cos(phase))**3
    pocket=(.5+.5*np.cos(phase+.76+detail*.7))**5
    dust_mass=np.maximum(0,.50+dust*1.25)
    extinction=np.exp(-pocket*dust_mass*4.3-np.maximum(0,dust+.1)*.43)
    stars=np.zeros((height,width,3),dtype="f")
    if name=="deep":
        disk=np.exp(-np.abs(y+.29*np.sin(x*3.6))**1.2*1.16)
        cloud=disk*np.maximum(0,.55+dust+detail*.4)**2.4
        stars+=cloud[...,None]*np.array([.035,.13,.29],dtype="f")
    else:
        disk=np.exp(-(r/(.84 if name=="edge" else .66))**1.28)
        bulge=np.exp(-np.sqrt((x*2.7)**2+(y*squash*8.2)**2)*3.65)
        old=disk*(.032+arm*.30)*(1.1+.50*detail)
        young=disk*arm*np.maximum(.03,.63+detail*1.3)**2.2
        stars+=(old*extinction)[...,None]*np.array([.97,.64,.42],dtype="f")
        stars+=(young*extinction)[...,None]*np.array([.18,.34,.62],dtype="f")
        stars+=(bulge*(.27+.73*extinction))[...,None]*np.array([2.9,1.77,.94],dtype="f")
        stars+=(disk*arm*np.maximum(0,detail-.12)**3)[...,None]*np.array([1.5,.22,.34],dtype="f")
        if name=="edge":
            # We see the near dust layer in silhouette against a thick, hot bulge.
            # Turbulence breaks the lane into cloudlets before projection.
            warp=clouds(x*2.4+9,y*.58-3)
            grain=clouds(x*5.1-7,y*2.6+8)
            height_in_disk=y+.18*warp+.11*np.sin(7*x)
            thick=np.exp(-((height_in_disk+.36)/(.34+.16*np.maximum(0,1-x)))**2)
            core=2.9*np.exp(-np.maximum(x+.28,0)*2.30)*thick
            veil=np.exp(-((height_in_disk-.02+.10*grain)/.29)**2)
            opacity=np.clip(veil*(.9+.62*warp+.44*grain),0,.96)
            stars*=.46
            stars+=core[...,None]*np.array([1.,.77,.56],dtype="f")
            stars+=(thick*np.maximum(0,x+.25))[...,None]*np.array([.07,.34,.58],dtype="f")
            stars*=(1-opacity)[...,None]
            knots=np.maximum(0,warp+.6*grain+.18)**2*veil
            stars+=knots[...,None]*np.array([.20,.20,.28],dtype="f")
    # Subpixel young stars follow the disk density. A second, independent near-field
    # population has a broad brightness distribution and a photographic halo.
    count=width*height//3
    sx,sy=rng.integers(0,width,count),rng.integers(0,height,count)
    density=(disk[sy,sx] * (.16+.95*arm[sy,sx]) * extinction[sy,sx])
    energy=rng.exponential(.18,count)*density
    pop=np.zeros((height,width),dtype="f")
    np.add.at(pop,(sy,sx),energy)
    stars+=gaussian_filter(pop,.44)[...,None]*np.array([1.5,1.65,1.8],dtype="f")
    foreground=np.zeros_like(pop)
    n=width*height//110
    sx,sy=rng.integers(0,width,n),rng.integers(0,height,n)
    lum=np.clip(.006/(rng.random(n)+.001)**.96,.008,4)
    np.add.at(foreground,(sy,sx),lum)
    halo=gaussian_filter(foreground,.68)*2.5+gaussian_filter(foreground,2.4)*2.0
    stars+=halo[...,None]*np.array([.86,.96,1.22],dtype="f")
    if name!="deep":
        stars+=gaussian_filter(np.maximum(stars-.4,0), (5,5,0))*.16
    rgb=np.clip((1-np.exp(-stars*1.6))**.64,0,1)
    return Image.fromarray(np.rint(rgb*255).astype("u1"))
