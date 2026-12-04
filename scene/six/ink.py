"""Small plate drawing vocabulary. Page coordinates are in thousandths."""
import math
import numpy as np
import skia
from functools import lru_cache
from scipy.interpolate import CubicSpline

INK = '#382f22'


def bezier(a,b,c,d):
    t = np.linspace(0,1,150,endpoint=False)[:,None]
    return ((1-t)**3*a + 3*t*(1-t)**2*b + 3*t*t*(1-t)*c + t**3*d)


knots = [(670,142),(419,95),(268,366),(268,641),
         (268,775),(365,860),(510,860),
         (655,860),(746,774),(746,644),
         (746,514),(638,427),(515,427),
         (388,427),(268,510),(268,641)]
points = np.vstack([bezier(*knots[i:i+4]) for i in range(0,15,3)]+[[knots[-1]]])
lengths = np.r_[0,np.linalg.norm(np.diff(points,axis=0),axis=1).cumsum()]
LENGTH = lengths[-1]
six = CubicSpline(lengths/LENGTH,points)
JOIN = lengths[150]/LENGTH


def frame(u):
    t = six(u,1)/LENGTH
    return six(u), t, np.stack((-t[...,1],t[...,0]),axis=-1)


@lru_cache
def color(c):
    return 0xff000000+int(c.strip('#'),16)


@lru_cache
def face(name):
    f=skia.Typeface.MakeFromFile('C:/Windows/Fonts/'+name+'.ttf')
    if not f:
        raise RuntimeError('Missing font '+name)
    return f


class Plate:
    def __init__(self,n=2400):
        self.s = skia.Surface(n,n)
        self.c = self.s.getCanvas()
        self.c.scale(n/1000,n/1000)

    def paint(self,c=INK,w=0,a=1):
        p = skia.Paint(AntiAlias=True,Color=color(c),Alphaf=a)
        if w:
            p.setStyle(skia.Paint.kStroke_Style)
            p.setStrokeWidth(w)
            p.setStrokeJoin(skia.Paint.kRound_Join)
            p.setStrokeCap(skia.Paint.kRound_Cap)
        return p

    def path(self,pts,c=INK,w=1,a=1,close=False):
        p = skia.Path()
        p.moveTo(*pts[0])
        for point in pts[1:]:
            if len(point)==2:p.lineTo(*point)
            else:p.cubicTo(*point)
        if close:p.close()
        self.c.drawPath(p,self.paint(c,w,a))

    def oval(self,x,y,rx,ry=None,c=INK,w=0,a=1):
        if ry is None:ry=rx
        self.c.drawOval(skia.Rect.MakeLTRB(x-rx,y-ry,x+rx,y+ry),self.paint(c,w,a))

    def text(self,text,x,y,size,name='times',c=INK,space=0,width=None):
        f=skia.Font(face(name),size)
        f.setHinting(skia.FontHinting.kNone)
        f.setSubpixel(True)
        bounds=skia.Rect()
        f.measureText(text,bounds=bounds)
        advances=[f.measureText(char) for char in text]
        span=sum(advances)+space*(len(text)-1)
        self.c.save()
        self.c.translate(x,y)
        if width:self.c.scale(width/span,1)
        x=-span/2
        for ch,step in zip(text,advances):
            self.c.drawString(ch,x,-bounds.centerY(),f,self.paint(c))
            x+=step+space
        self.c.restore()

    def pose(self,x,y,angle=0,scale=1):
        self.c.save()
        self.c.translate(x,y)
        self.c.rotate(math.degrees(angle))
        self.c.scale(scale,scale)

    def pop(self):
        self.c.restore()

    def array(self):
        return self.s.makeImageSnapshot().toarray(colorType=skia.ColorType.kRGBA_8888_ColorType)
