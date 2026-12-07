"""Procedural panorama, three-dimensional noise stock and character generator."""
import math
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy.ndimage import gaussian_filter, map_coordinates
from scipy.spatial import cKDTree


def panorama():
    rng=np.random.default_rng(1968)
    w,h=3072,576
    x=np.arange(w)
    y=np.arange(h)[:,None]/h
    def cloud(sy,sx):
        a=gaussian_filter(rng.standard_normal((h,w)).astype("f"),(sy,sx),mode="wrap")
        return (a-a.mean())/a.std()
    cloudbank=.45*cloud(9,65)+.26*cloud(3,24)+.13*cloud(1,8)+.36*cloud(30,110)
    high=np.array([37.,66.,71.])
    low=np.array([212.,168.,111.])
    grad=np.clip((y+.06)/.81,0,1)**1.45
    rgb=high+(low-high)*grad[:,:,None]
    mist=np.exp(-((y-.65)/.12)**2)
    sky=rgb+cloudbank[:,:,None]*(5+8*np.sin(y*np.pi))[:,:,None]
    sky+=mist[:,:,None]*np.array([13.,6.,-2.])
    im=Image.fromarray(np.uint8(np.clip(sky,0,255)))
    draw=ImageDraw.Draw(im)
    for i,color in enumerate([(141,140,120),(118,128,114),(86,108,103),(57,83,82)]):
        wave=gaussian_filter(rng.standard_normal(w),24+i*3,mode="wrap")
        wave/=wave.std()
        horizon=(.618+i*.019+.014*np.sin(x/w*math.tau*(3+i)+i)+wave*.005)*h
        draw.polygon([(0,h),*zip(x,horizon),(w,h)],fill=color)
    # Distant roofs and water towers sit in the same band of aerial perspective.
    for cluster in (140,530,980,1350,1830,2270,2760):
        for _ in range(38):
            cx=cluster+rng.normal(0,59)
            base=400+rng.uniform(-2,12)
            height=rng.uniform(5,24)
            wide=rng.uniform(5,23)
            c=tuple(rng.choice([69,75,82])+np.array([0,11,10]))
            draw.rectangle((cx,base-height,cx+wide,base),fill=c)
            if height>17:
                draw.line((cx+wide*.7,base-height,cx+wide*.7,base-height-8),fill=c)
            for k in range(1,int(height/4)):
                if rng.random()<.45:
                    draw.line((cx+2,base-height+k*4,cx+wide*.7,base-height+k*4),fill=(144,138,100))
    def pylon(cx,base,height):
        c=(63,77,75)
        for side in (-1,1):
            draw.line([(cx+side*height*.15,base),(cx+side*height*.045,base-height*.79),(cx,base-height)],fill=c,width=2)
        for j in range(7):
            a,b=j/8,(j+1)/8
            wa,wb=(.15-.125*a)*height,(.15-.125*b)*height
            draw.line((cx-wa,base-height*a,cx+wb,base-height*b),fill=c)
            draw.line((cx+wa,base-height*a,cx-wb,base-height*b),fill=c)
        for q in (.64,.84):
            draw.line((cx-height*.24,base-height*q,cx+height*.24,base-height*q),fill=c,width=2)
            draw.line((cx-height*.24,base-height*q,cx,base-height*(q+.11),cx+height*.24,base-height*q),fill=c)
    for cx in range(-135,w+330,391):
        pylon(cx,417,68)
        for z in (0,11):
            draw.line([(cx+k*391/70,360+z+13*math.sin(k*math.pi/70)) for k in range(71)],fill=(88,99,89))
    return im


def noise_volume():
    rng=np.random.default_rng(548)
    n=96
    fine=rng.normal(size=(n,n,n)).astype("f")
    bands=[]
    for scale in (.95,2.6,6.):
        a=gaussian_filter(fine,scale,mode="wrap")
        bands.append(np.clip(128+40*a/a.std(),0,255))
    centers=np.indices((16,16,16)).reshape(3,-1).T*6+rng.uniform(.25,5.75,(4096,3))
    grid=np.indices((n,n,n),dtype="f").reshape(3,-1).T
    ds=cKDTree(centers,boxsize=n).query(grid,k=2,workers=4)[0]
    crease=np.minimum(1.,(ds[:,1]-ds[:,0])*.54)
    bands.append((np.sqrt(crease)*255).reshape((n,n,n)))
    return np.stack(bands,axis=-1).astype("u1")


def grasses():
    rng=np.random.default_rng(438)
    atlas=Image.new("RGBA",(1024,160))
    for i in range(8):
        tile=Image.new("RGBA",(128,160))
        d=ImageDraw.Draw(tile)
        for j in range(157 if i%3 else 87):
            base=rng.uniform(-9,138)
            height=14+122*rng.random()**2.8
            lean=rng.uniform(-37,43)
            nodes=np.linspace(0,1,11)
            x=base+lean*nodes**1.35+7*np.sin(nodes*2.2)
            y=159-height*nodes+.29*abs(lean)*nodes**2
            shade=rng.uniform(.53,1.)
            color=tuple(int(v*shade) for v in (134+i*3,145+i*2,91+i))+(255,)
            half=rng.uniform(.65,1.65)*(1-nodes)**.65
            d.polygon(list(zip(x-half,y))+list(zip((x+half)[::-1],y[::-1])),fill=color)
            if j%8==0:
                for k in range(5):
                    q=.71+.065*k
                    sx=np.interp(q,nodes,x);sy=np.interp(q,nodes,y);side=1 if k%2 else -1
                    d.line((sx,sy,sx+side*4,sy-6),fill=(187,170,114,255),width=2)
        atlas.paste(tile,(i*128,0))
    return atlas


def fleece():
    # A tile of tangled staples. Each strand has a bright convex rim and
    # a displaced dark edge that survives optical reduction to television size.
    rng=np.random.default_rng(969)
    dim=512
    y,x=np.mgrid[:dim,:dim]
    tile=rng.normal(size=(64,64))
    def warp(x,y):
        return map_coordinates(tile,[y,x],order=3,mode="grid-wrap")
    u=x+7*warp(x/32,y/32)+2*warp(x/8,y/8)
    v=y+7*warp((x+120)/32,(y+32)/32)+2*warp((x+60)/8,y/8)
    cell=16
    xx,yy=np.floor(u/cell).astype(int),np.floor(v/cell).astype(int)
    seeds=rng.uniform(.12,.88,(dim//cell,dim//cell,3))
    dist=np.full((dim,dim),50.)
    angle=np.zeros_like(dist)
    turn=np.zeros_like(dist)
    for dy in (-1,0,1):
        for dx in (-1,0,1):
            seed=seeds[(yy+dy)%32,(xx+dx)%32]
            px=u-(xx+dx+seed[:,:,0])*cell
            py=v-(yy+dy+seed[:,:,1])*cell
            r=np.hypot(px,py)
            use=r<dist
            angle[use]=np.arctan2(py[use],px[use])
            turn[use]=seed[:,:,2][use]
            dist=np.minimum(r,dist)
    rings=np.sin(dist*1.7-angle+turn*11.)
    fiber=120+30*rings+19*np.sin(dist*3.4-2*angle)+26*warp(x/17,y/17)+rng.normal(0,6,x.shape)
    return Image.fromarray(np.uint8(np.clip(fiber,0,255)))


class Type:
    def __init__(self):
        self.fonts={n:ImageFont.truetype("simsun.ttc",n) for n in (12,16,22)}

    def draw(self,lines):
        mask=Image.new("L",(384,288))
        pen=ImageDraw.Draw(mask)
        for text,x,y,size,gain in lines:
            glyph=Image.new("L",(size*len(text)+4,size+8))
            d=ImageDraw.Draw(glyph)
            d.text((0,1),text,font=self.fonts[size],anchor="lt",fill=255)
            a=np.asarray(glyph)
            # Drive a stepped dot matrix, keeping narrow intersections bright.
            levels=np.where(a>=148,249,np.where(a>=64,205,np.where(a>=25,105,0)))
            pen.bitmap((x,y),Image.fromarray(np.uint8(levels)),fill=round(255*gain))
        return mask
