"""Plot moving vector traces in the manner of a film camera pointed at an oscilloscope."""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

WIDTH, HEIGHT = 864,648
TAU = np.pi*2


def expose(name, t):
    film = Image.new("RGB",(WIDTH,HEIGHT))
    pen = ImageDraw.Draw(film)
    def stroke(x,y,color,width=1):
        points=np.column_stack((x*WIDTH,y*HEIGHT))
        pen.line([tuple(p) for p in points],fill=color,width=width)

    if name in ("fan","saddle"):
        r=np.linspace(0,1,96)
        a=np.linspace(-1,1,112)
        def project(u,v):
            if name=="fan":
                ease=v**.93
                bend=np.sin(2.9*u+t*.72)*v*(1-v)*.43
                x=.625+ease*(.49*u-.135)+bend*.3
                y=.84-ease*(.68-.19*u*u+.052*u)-bend
            else:
                hill=.14*np.cos(1.8*u+.8*t)+.23*(v-.65)**2
                x=.52+.389*u+.115*(v-.5)
                y=.50+.19*(v-.5)-hill*u+.15*(u*u-.6)*np.cos(v*3.9)
            return np.broadcast_arrays(x,y)
        for i,u in enumerate(np.linspace(-1,1,23)):
            c=int(120+98*(.5+.5*np.cos(i*.76+t*.8)))
            stroke(*project(u,r),(c,int(c*.82),int(c*.36)),2 if i%6==0 else 1)
        for j,v in enumerate(np.linspace(.035,1,24)):
            stroke(*project(a,v),(155,128,62) if j%5 else (213,196,122))
        if name=="fan":
            stroke(np.array([.05,.625,.625]),np.array([.44,.84,.08]),(104,209,164),1)
    elif name=="field":
        rng=np.random.default_rng(230)
        z=np.linspace(-1.70,1.70,81)
        for i in range(76):
            ang=i*TAU/76+.17*t
            radius=.22+.47*(1-np.exp(-2.0*z*z))
            x=.50+np.cos(ang)*radius*.65
            y=.50+.235*z+.16*np.sin(ang)*radius+.045*np.sin(3*z+t)
            weight=.3+.7*(i%7)/6
            stroke(x,y,(int(17*weight),int(86*weight),int(216*weight)))
            for j in range(i%3,81,3):
                light=int(115+rng.random()*138)
                u,v=x[j]*WIDTH,y[j]*HEIGHT
                pen.ellipse((u-1,v-1,u+1,v+1),fill=(int(light*.50),int(light*.82),light))
    elif name=="atom":
        a=np.linspace(0,TAU,360)
        for i in range(5):
            angle=t*.27+i*2.19
            x,y=.43*np.cos(a),.12*np.sin(a)
            xp=.5+x*np.cos(angle)-y*np.sin(angle)
            yp=.5+(x*np.sin(angle)+y*np.cos(angle))*1.19
            stroke(xp,yp,(32,61+i*8,153+i*9),2)
            j=int((t*73+i*37)%len(a))
            u,v=xp[j]*WIDTH,yp[j]*HEIGHT
            pen.ellipse((u-3,v-3,u+3,v+3),fill=(165,235,255))
        for r in range(16,0,-1):
            k=(16-r)/16
            pen.ellipse((WIDTH/2-r,HEIGHT/2-r,WIDTH/2+r,HEIGHT/2+r),
                        fill=(int(37+176*k),int(117+128*k),255))
    elif name=="tube":
        a=np.linspace(0,TAU,165)
        for i in range(13):
            z=((i*.085+.14*t)%1.18)
            radius=.035+.45*z*z
            x=.66-.68*z+radius*.38*np.cos(a)
            y=.42+.28*z+radius*np.sin(a)
            val=int(46+149*z/1.18)
            stroke(x,y,(int(val*.81),val,int(val*.90)),2)
    else:
        x=np.linspace(.06,.94,420)
        for i in range(4):
            y=.48+.15*np.sin(x*(5.2+i*.18)+t)*np.cos(x*12-t*.3)+.025*np.sin(x*51+t*2)+i*.049
            stroke(x,y,(83,198-i*15,134+i*12),2)
        a=np.linspace(0,5.7,120)
        stroke(.36+.13*np.cos(a)-.047*np.cos(2*a),.33+.19*np.sin(a),(167,97,166),1)
    # A secondary, slightly defocused exposure provides a soft phosphor halo.
    wide=np.asarray(film.filter(ImageFilter.GaussianBlur(5)),dtype="f")
    near=np.asarray(film.filter(ImageFilter.GaussianBlur(1.3)),dtype="f")
    value=np.asarray(film,dtype="f")*.78+near*.91+wide*1.7
    return Image.fromarray(np.clip(value,0,255).astype("u1"))
