"""Original camera plates for a cassette transport and a rainy apartment window."""
import math

import numpy as np
from PIL import Image,ImageDraw,ImageFilter,ImageFont
from scipy.ndimage import gaussian_filter


def font(name,size):
    return ImageFont.truetype(name,size)


def cassette():
    w,h=1200,900
    yy,xx=np.mgrid[:h,:w].astype("f")
    rng=np.random.default_rng(6295)
    grit=rng.standard_normal((h,w)).astype("f")
    brushed=gaussian_filter(grit,(.36,7.))*3.2
    gradient=1.-.19*xx/w-.20*yy/h+.18*np.exp(-((xx-270)/510)**2)
    base=np.clip(gradient[...,None]*np.array([113,120,114])+
                 (4*grit+11*brushed)[...,None],0,255)
    film=Image.fromarray(base.astype("u1")).convert("RGB")
    pen=ImageDraw.Draw(film)

    def bevel(box,r,face,shine,shade,depth=4):
        x,y,X,Y=box
        pen.rounded_rectangle((x-2,y-2,X+3,Y+4),r+2,fill=shade)
        pen.rounded_rectangle(box,r,fill=shine)
        pen.rounded_rectangle((x+depth,y+depth,X-2,Y-2),max(1,r-depth),fill=face)

    def screw(x,y,r,angle):
        pen.ellipse((x-r-2,y-r-2,x+r+2,y+r+3),fill=(29,30,28))
        for s in range(r,0,-1):
            shade=int(111+52*math.cos((r-s)/r*math.pi))
            pen.ellipse((x-s,y-s,x+s,y+s),fill=(shade+8,shade+7,shade))
        for a in (angle,angle+math.pi/2):
            dx,dy=math.cos(a)*r*.69,math.sin(a)*r*.69
            pen.line((x-dx,y-dy+1,x+dx,y+dy+1),fill=(179,176,161),width=4)
            pen.line((x-dx,y-dy,x+dx,y+dy),fill=(39,39,34),width=3)

    def text(x,y,words,name,size,col):
        pen.text((x,y),words,font=font(name,size),fill=col,anchor="lt")

    # Upper fascia: etched nomenclature, pilot lamps, a narrow moving-coil meter.
    text(133,53,"立体声磁带录放机","simhei.ttf",23,(40,47,45))
    text(134,83,"STEREO CASSETTE RECORDER","consola.ttf",12,(53,58,53))
    pen.line((129,108,1067,108),fill=(64,70,63),width=2)
    text(552,71,"播放  PLAY","simhei.ttf",13,(33,42,39))
    bevel((675,67,709,83),7,(73,43,24),(56,60,53),(191,184,155),2)
    bevel((781,33,1033,98),5,(204,190,150),(43,48,46),(193,194,176),4)
    for i in range(32):
        q=i/31
        x=796+218*q;y=75-14*math.sin(q*math.pi)
        c=(140,51,37) if i>22 else (49,49,39)
        pen.line((x,y,x-2+4*q,y-(9 if i%4==0 else 4)),fill=c,width=2)
    text(859,74,"LEVEL     dB","consola.ttf",11,(69,66,51))
    for x in (67,1137):
        for y in (55,845):
            screw(x,y,9,rng.random()*3)
    # Recess, rubber lip and cassette housing cast separate, directional shadows.
    bevel((144,127,1057,689),29,(31,34,32),(65,68,62),(163,167,148),8)
    bevel((178,147,1023,663),22,(15,19,18),(20,22,21),(89,92,79),8)
    bevel((204,159,995,647),24,(60,62,54),(115,118,101),(11,14,14),6)
    bevel((216,171,983,635),17,(59,59,50),(80,80,69),(29,31,28),3)
    for i in range(19):
        y=243+i*13
        for x,X in ((220,250),(949,981)):
            pen.line((x,y,X,y),fill=(84,83,69),width=3)
            pen.line((x,y+3,X,y+3),fill=(37,39,34),width=2)
    # A yellowing, slightly uneven paper label wrapped around the head window.
    label=[(266,206),(909,209),(929,224),(925,477),(915,488),(270,487),(256,473),(256,219)]
    pen.polygon([(x+2,y+3) for x,y in label],fill=(30,31,27))
    pen.polygon(label,fill=(218,207,165))
    for i in range(3):
        pen.line((259,337+5*i,925,339+5*i),fill=(69,97,96),width=3)
    for y in (250,299):
        pen.line((342,y,904,y+1),fill=(155,154,128),width=1)
    bevel((275,224,327,272),5,(52,70,65),(85,97,81),(49,52,42),1)
    text(285,229,"A","bahnschrift.ttf",38,(223,214,182))
    text(276,284,"60","bahnschrift.ttf",35,(61,77,69))
    ink=Image.new("RGBA",(495,89))
    inkpen=ImageDraw.Draw(ink)
    inkpen.text((2,5),"雨 声",font=font("simkai.ttf",62),fill=(37,53,61,248),stroke_width=0)
    ink=ink.rotate(2.6,Image.Resampling.BICUBIC,expand=False)
    film.paste(ink,(366,225),ink)
    text(729,274,"窗边　夜","simkai.ttf",26,(66,71,72))
    text(280,470,"LOW NOISE    •    TYPE I","consolab.ttf",12,(57,78,74))
    text(814,470,"M  /  60","consola.ttf",12,(70,83,74))
    bevel((318,350,872,452),18,(32,31,26),(42,43,36),(150,142,112),5)
    pen.rounded_rectangle((327,356,863,447),13,fill=(37,28,22))
    for x in (404,787):
        pen.ellipse((x-66,402-66,x+66,402+66),fill=(100,100,81))
        pen.ellipse((x-62,402-62,x+62,402+62),fill=(32,32,27))
    # Mould line and the five apertures in the raised trapezoidal head shield.
    pen.polygon([(274,627),(316,514),(882,514),(928,627)],fill=(111,111,87))
    pen.polygon([(280,629),(320,521),(878,521),(922,629)],fill=(48,50,43))
    for y in range(530,612,5):
        pen.line((321-(y-530)*.29,y,877+(y-530)*.29,y),fill=(64,65,54))
    for x,r in ((332,19),(451,10),(747,10),(867,19)):
        pen.ellipse((x-r-2,590-r-2,x+r+2,590+r+2),fill=(98,97,76))
        pen.ellipse((x-r,590-r,x+r,590+r),fill=(14,18,16))
        pen.arc((x-r+3,590-r+3,x+r-3,590+r-3),215,332,fill=(146,141,109),width=2)
    for x in (244,954):
        for y in (195,615):
            screw(x,y,9,rng.random()*3)
    screw(600,543,8,.63)
    pen.rectangle((517,617,684,639),fill=(28,27,23))
    pen.rectangle((547,626,653,635),fill=(111,82,48))
    # A row of keys is large enough to read when the camera returns to the deck.
    bevel((180,707,1018,844),12,(35,40,37),(56,63,57),(153,151,128),4)
    for i,mark in enumerate(("录音","倒带","播放","快进","停止","暂停")):
        x=191+136*i
        bevel((x,722,x+124,831),5,(141,143,126) if i!=2 else (168,164,139),
              (193,192,173),(43,47,40),3)
        for j in range(5):
            pen.line((x+9,799+j*4,x+115,799+j*4),fill=(95,100,89))
        text(x+44,765,mark,"simhei.ttf",17,(42,48,43))
        col=(126,49,37) if i==0 else (51,59,53)
        cx=x+63
        if i==0: pen.ellipse((cx-7,738,cx+7,752),fill=col)
        elif i==4: pen.rectangle((cx-7,738,cx+7,752),fill=col)
        elif i==5:
            for z in (-6,2): pen.rectangle((cx+z,738,cx+z+4,752),fill=col)
        else:
            direction=-1 if i==1 else 1
            for shift in ((-5,4) if i!=2 else (0,)):
                pen.polygon([(cx+shift-4*direction,736),(cx+shift+7*direction,745),
                             (cx+shift-4*direction,754)],fill=col)
    for side in (110,1081):
        for row in range(34):
            for i in range(3):
                x=side+i*6+(row%2)*2;y=231+row*9
                pen.ellipse((x,y,x+2,y+3),fill=(39,47,43))
    # Handling marks are densest at exposed edges; the paper takes up uneven dye.
    for _ in range(870):
        x,y=rng.uniform(0,w),rng.uniform(0,h)
        if 255<x<930 and 207<y<488:
            if rng.random()<.87: continue
            col=(167,157,124)
        else:
            col=(98,99,85)
        pen.line((x,y,x+rng.exponential(2.4),y+rng.normal(.4,.7)),fill=col,width=1)
    data=np.asarray(film,dtype="f")
    fall=1.03-.17*(xx/w)**2-.11*(yy/h)**2
    soft=gaussian_filter(grit,12);soft/=soft.std()
    data=data*fall[...,None]+(grit*2.7+soft*1.4)[...,None]
    return Image.fromarray(np.uint8(np.clip(data,0,255)))


def night():
    """Windows, a wet street and lamps, seen out of focus beyond the pane."""
    w,h=1180,890
    rng=np.random.default_rng(426)
    yy,xx=np.mgrid[:h,:w].astype("f")
    g=np.exp(-((xx-730)/650)**2-((yy-360)/240)**2)
    sky=np.stack((22+44*g,42+51*g,55+49*g),axis=2)
    im=Image.fromarray(np.uint8(sky))
    d=ImageDraw.Draw(im)
    for layer in range(2):
        x=-50
        while x<w+20:
            width=int(rng.integers(52,116))
            top=int(rng.uniform(168,342)+layer*65)
            level=rng.uniform(0,1)
            wall=tuple(int(c+level*11) for c in ((42,58,64) if layer==0 else (22,33,36)))
            d.rectangle((x,top,x+width,665),fill=wall)
            d.rectangle((x-2,top+4,x+width+2,top+9),fill=tuple(max(0,c-6) for c in wall))
            if rng.random()<.65:
                d.rectangle((x+9,top-13,x+width//2,top),fill=wall)
            for y in range(top+20,638,31 if layer else 25):
                for a in range(x+8,x+width-8,20):
                    lit=rng.choice([0,1,2,3],p=[.61,.20,.15,.04])
                    color=[(19,30,34),(71,90,88),(164,124,74),(223,178,103)][lit]
                    d.rectangle((a,y,a+11,y+15),fill=color)
                    d.line((a+7,y,a+7,y+14),fill=wall,width=2)
                if layer:
                    d.line((x,y+20,x+width,y+20),fill=(21,29,30),width=3)
            x+=width+int(rng.integers(2,9))
    d.polygon([(0,617),(655,558),(1180,623),(1180,890),(0,890)],fill=(30,42,44))
    for _ in range(7000):
        x,y=rng.uniform(0,w),rng.uniform(605,h)
        near=math.exp(-((x-831-(y-610)*.45)/96)**2)
        pale=math.exp(-((x-305+(y-600)*.52)/55)**2)
        light=rng.random()**2
        color=tuple(int(c) for c in (35+near*135*light+pale*35,46+near*79*light+pale*55,
                                      48+near*30*light+pale*66))
        d.line((x,y,x+rng.uniform(1,19),y-.4),fill=color,width=1)
    lamps=Image.new("RGB",(w,h))
    l=ImageDraw.Draw(lamps)
    for x,y,r in [(837,444,10),(697,502,5),(595,539,3),(319,528,6)]:
        d.line((x-18,637,x-18,y+9,x-11,y-1,x,y-1),fill=(38,46,43),width=4)
        l.ellipse((x-r,y-r*.64,x+r,y+r*.64),fill=(255,213,134))
    raw=np.asarray(im.filter(ImageFilter.GaussianBlur(3.5)),dtype="f")
    for radius,power in ((3,1.2),(10,1.3),(30,2.6)):
        raw+=np.asarray(lamps.filter(ImageFilter.GaussianBlur(radius)),dtype="f")*power
    return Image.fromarray(np.uint8(np.clip(raw,0,255)))


def impression():
    """Pressure and friction ridges of a hand touching a steamed pane."""
    n=768
    y,x=np.mgrid[:n,:n].astype("f")/n
    rng=np.random.default_rng(143)
    raw=rng.normal(size=(n,n)).astype("f")
    def low(radius):
        a=gaussian_filter(raw,radius)
        return a/a.std()
    cloud=low(12)
    x=x+.0024*low(7)
    y=y+.0023*low(5)
    pressure=np.zeros_like(x)
    ridges=np.zeros_like(x)
    def pad(cx,cy,rx,ry,angle,weight,spiral=False):
        nonlocal pressure,ridges
        c,s=math.cos(angle),math.sin(angle)
        u=(x-cx)*c+(y-cy)*s
        v=-(x-cx)*s+(y-cy)*c
        edge=1-(u/rx)**2-(v/ry)**2
        p=np.clip(edge*3.4+.12*cloud,0,1)*weight
        if spiral:
            phase=960*np.sqrt((u*.94)**2+((v+.009)*.77)**2)+.72*np.arctan2(v+.009,u)
        else:
            phase=950*(u+.17*v+2.1*v*v)+.43*cloud
        r=.5+.5*np.sin(phase)
        ridges=np.where(p>pressure,r,ridges)
        pressure=np.maximum(p,pressure)
    # Three separate phalangeal deposits per finger. Real prints have breaks at
    # the flexion creases and comparatively little contact in the palm hollow.
    fingers=[
        ((.406,.518),(.323,.197),.036),
        ((.474,.497),(.441,.124),.039),
        ((.539,.513),(.557,.164),.036),
        ((.596,.549),(.679,.287),.031),
        ((.383,.693),(.219,.453),.045),
    ]
    for (bx,by),(tx,ty),radius in fingers:
        dx,dy=tx-bx,ty-by
        length=math.hypot(dx,dy)
        angle=math.atan2(-dx,dy)
        pad(bx+dx*.50,by+dy*.50,radius*.66,length*.52,angle,.34)
        for u,extent,wide,weight in [(1.,.144,.91,1.),(.723,.157,.80,.84),
                                     (.440,.163,.87,.80),(.159,.164,1.,.91)]:
            pad(bx+dx*u,by+dy*u,radius*wide,length*extent,angle,weight,u==1.)
    pad(.422,.671,.077,.164,-.43,.94)
    pad(.557,.682,.081,.146,.28,.95)
    pad(.490,.574,.143,.089,-.12,.89)
    pad(.472,.770,.086,.055,-.06,.74)
    for cx,cy in [( .404,.524),(.475,.510),(.54,.524),(.598,.552)]:
        pad(cx,cy,.041,.056,-.07,.88)
    creases=np.ones_like(x)
    for xx,yy,slope,bow,span in ((.50,.628,.10,1.0,.128),(.49,.593,.19,1.75,.120),
                                  (.425,.675,-1.35,4.3,.072),(.49,.766,-.13,.76,.094)):
        z=x-xx
        gap=np.exp(-((y-yy-z*slope-z*z*bow)/.0031)**2-(z/span)**4)
        creases*=1.-.75*gap
    pressure*=creases*np.clip(.91+.11*cloud+.062*low(3),.29,1.)
    wet=gaussian_filter(pressure,4)
    arrival=np.clip(.16+1.01*y+.07*(x-.46)+cloud*.017,0,1)
    return Image.fromarray(np.uint8(np.clip(np.stack([pressure,ridges,arrival,wet],axis=2),0,1)*255))
