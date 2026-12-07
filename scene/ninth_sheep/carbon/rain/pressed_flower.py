"""Pigment and silhouette of one pressed cosmos, in the coordinates of a sheet of paper."""
import math

import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter


def specimen():
    w,h=896,1254
    rng=np.random.default_rng(1713)
    stem=Image.new("RGBA",(w,h))
    pen=ImageDraw.Draw(stem)
    def stroke(points,color,width):
        pen.line([(round(x*w),round(y*w)) for x,y in points],fill=color,width=width,joint="curve")
    def limb(start,control,tip,width):
        t=np.linspace(0.,1.,47)[:,None]
        points=(1.-t)**2*np.asarray(start)+2.*t*(1.-t)*np.asarray(control)+t*t*np.asarray(tip)
        stroke(points,(64,58,37),width)
        if width>3:
            stroke(points+np.array([-.0017,0.]),(132,119,66),max(1,width//3))
        return points
    # Finely divided cosmos leaves survive pressing mostly as brittle threads.
    limb((.510,.449),(.435,.765),(.595,1.252),8)
    for base,tip,direction in [((.506,.906),(.266,.695),-1),
                               ((.537,1.075),(.751,.813),1)]:
        mid=(base[0]+direction*.132,base[1]-.064)
        rachis=limb(base,mid,tip,4)
        for j in (8,16,24,32,39):
            x,y=rachis[j]
            reach=.077*(1.-j/53.)
            for sign in (-1,1):
                tx=x+direction*reach*(1.+.60*sign)
                ty=y-reach*(1.-.87*sign)
                branch=limb((x,y),(tx+.010*direction,ty+.024),(tx,ty),2)
                if j<32:
                    kx,ky=branch[21]
                    limb((kx,ky),(kx+direction*.014,ky-.019),(kx+direction*.015,ky-.032),1)

    # Eccentric rays with pleated tips, branching veins and different amounts of fading.
    left,top,right,bottom=int(.095*w),int(.057*w),int(.903*w),int(.856*w)
    patch=np.asarray(stem.crop((left,top,right,bottom))).astype("f")/255.
    rgb=patch[:,:,:3]*patch[:,:,3:]
    alpha=patch[:,:,3]
    transfer=np.asarray(stem.getchannel("A")).astype("f")/420.
    pressure=transfer[top:bottom,left:right]
    yy,xx=np.mgrid[top:bottom,left:right].astype("f")/w
    x,y=xx-.505,yy-.451
    dust=rng.standard_normal(x.shape).astype("f")
    cloud=gaussian_filter(dust,7)
    cloud/=cloud.std()
    speck=gaussian_filter(dust,1.4)
    speck/=speck.std()
    rays=[(-109,.271,.073,-.027),(-63,.343,.087,.034),(-20,.288,.075,-.043),
          (24,.335,.098,.041),(72,.277,.079,-.026),(114,.330,.096,.040),
          (153,.297,.079,-.023),(191,.338,.089,.018)]
    for index in (1,4,7,2,5,0,3,6):
        deg,length,width,curve=rays[index]
        angle=math.radians(deg)
        c,s=math.cos(angle),math.sin(angle)
        t=(x*c+y*s)/length
        u=np.clip(t,0.,1.)
        cross=-x*s+y*c-curve*np.sin(u*2.9)-.013*np.sin(u*6.3+index)*u
        breadth=width*(.17+.88*np.sin(2.04*u)**.86)
        v=cross/breadth
        tip=1.-.116*v*v-.025*np.cos(10.6*v+index)-.013*np.cos(23.*v-index)
        edge=np.minimum(np.minimum((1.-abs(v))*breadth,(tip-t)*length),t*length+.013)
        edge+=.0018*cloud+.0007*speck
        opacity=np.clip(edge*w+.6,0.,1.)
        phase=(v*(4.1+.36*index)+.72*np.sin(2.3*u+index)+.40*np.sin(7.8*u+v*2.)*u)*math.pi
        vein=np.exp(-18.*np.sin(phase)**2)
        small=np.exp(-27.*np.sin(phase*2.+.8*np.sin(3.*u))**2)
        light=.71+.10*np.cos(phase)+.42*u-.14*v+.064*cloud+.042*speck
        rim=np.exp(-np.maximum(0.,edge)/.004)
        pigments=np.array([.66+.082*math.sin(index),.284+.060*math.cos(index),.316+.045*index/7.])
        color=light[:,:,None]*pigments
        color+=(.094*vein+.037*small)[:,:,None]*np.array([1.,.79,.55])
        color+=((.29*u**3+.12*rim)*(.74+.15*cloud))[:,:,None]*np.array([.62,.59,.37])
        color*=1.-(.19*np.exp(-16.*(v-.37*np.sin(3.*u+index))**2)*u)[:,:,None]
        # Dry membranes thin to amber around small fractures in the distal half.
        cracks=np.exp(-np.minimum(60.,((v-.34*np.sin(3.8*u+index)-.13*cloud)/.037)**2))
        cracks*=np.clip((u-.45)*3.3,0.,1.)*np.clip(.57+.56*speck,0.,1.)
        color+=(.13*cracks)[:,:,None]*np.array([1.,.88,.49])
        color-=((1.-u)**3*.15)[:,:,None]*np.array([.89,.82,.71])
        # Oxidation spreads from the tips in patches; a few thin places transmit
        # the colour of the paper instead of the deeper central carmine.
        bleached=np.clip((u-.55)*2.7+.17*cloud+.18*np.sin(8.*v+index)-.26,0.,1.)
        color+=(bleached*(.22 if index in (0,5,7) else .10))[:,:,None]*np.array([.81,.70,.43])
        hairline=np.exp(-np.minimum(65.,((u-.69-.21*v-.038*cloud)/.009)**2))
        color-=(.095*hairline*np.clip(.54+.36*speck,0.,1.))[:,:,None]
        if index in (0,3,6):
            tear=np.exp(-np.minimum(60.,((v-.31-.15*np.sin(6.*u+index))/.044)**2))
            opacity*=1.-tear*np.clip((u-.74)*10.,0.,1.)
        grainContact=np.clip(.46+.20*cloud+.13*speck,0.,1.)
        mark=(.055+.42*vein+.20*small+.38*rim+.17*cracks+.22*(1.-u))*grainContact
        pressure[:]=np.maximum(pressure,opacity*mark)
        # Contact shadow from this petal onto the one directly underneath.
        shade=gaussian_filter(np.roll(opacity,(3,2),axis=(0,1)),2.7)
        rgb*=1.-.32*shade[:,:,None]
        rgb=rgb*(1.-opacity[:,:,None])+color*opacity[:,:,None]
        alpha=alpha*(1.-opacity)+opacity
    rgba=np.dstack((rgb/np.maximum(alpha[:,:,None],.00001),alpha))
    stem.paste(Image.fromarray(np.uint8(255*np.clip(rgba,0.,1.))),(left,top))
    # Seed florets retain individual hooked anthers and dark pits in the dry disk.
    cx,cy=.505*w,.451*w
    radius=.057*w
    arc=np.linspace(0,2*math.pi,103)
    rr=radius*(.95+.038*np.sin(5*arc)+.046*np.sin(17*arc))
    pen.polygon(list(zip(cx+rr*np.cos(arc),cy+.91*rr*np.sin(arc))),fill=(82,52,39))
    for i in range(560):
        r=radius*math.sqrt((i+.45)/560.)
        a=i*2.399963+rng.normal(0.,.06)
        x0=cx+r*math.cos(a);y0=cy+.91*r*math.sin(a)
        size=rng.uniform(1.55,3.65)
        v=int(83+91*r/radius+rng.uniform(-27,33))
        pen.ellipse((x0-size,y0-size,x0+size,y0+size),fill=(v,int(v*.72),int(v*.37)))
        pen.line((x0-size*.8,y0,x0-size*.6,y0-size*.75,x0+.25*size,y0-size*.63),
                 fill=(min(250,v+40),v,int(v*.56)),width=1)
        pen.point((x0+.6,y0+.6),fill=(77,60,34))
    rr=np.hypot(x/.058,y/.053)
    pressure[:]=np.maximum(pressure,np.clip((1.-rr)*18.,0.,1.)*np.clip(.53+.22*speck,.04,.85))
    for _ in range(120):
        x0=cx+rng.normal(65,54);y0=cy+rng.normal(111,48)
        if rng.random()<.65 and .12*w<x0<.9*w:
            pen.ellipse((x0,y0,x0+1.6,y0+1.2),fill=(164,126,65,204))
    return stem,Image.fromarray(np.uint8(255*np.clip(transfer,0.,1.)))
