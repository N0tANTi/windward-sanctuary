"""Etchings for the match cuts. All positions share a constant-speed spline."""
from math import pi, sin, cos, atan2
import random
import numpy as np
from scipy.spatial import ConvexHull, cKDTree
from ink import Plate, points, six, frame, INK


def unit(a):
    return np.array([cos(a),sin(a)])


def star(p,x,y,r,c,w=0,n=8):
    p.path([(x,y)+unit(pi*i/n)*(r if i%2==0 else r*.24) for i in range(n*2)],c,w,close=True)


def dial(k):
    p=Plate(1150)
    p.pose(500,500)
    gold='#b68437'
    ivory='#f4df9d'
    navy='#173447'
    paper='#f9ebcc'
    for size,col in [(481,INK),(476,gold),(468,ivory),(462,gold),(451,INK),
                     (444,paper),(428,INK),(423,ivory),(379,gold)]:
        p.oval(0,0,size,c=col)
    for i in range(360):
        d=unit(i*pi/180)
        p.path([d*423,d*(383 if i%10==0 else 400 if i%5==0 else 411)],INK,2)
        p.path([d*451,d*472],INK,2.5,.36+.28*d[1])
    blue=k%2==0
    fg=ivory if blue else INK
    p.oval(0,0,371,c=navy if blue else paper)
    for i,t in enumerate('XII I II III IV V VI VII VIII IX X XI'.split()):
        a=i*pi/6
        p.pose(*unit(a-pi/2)*321,a)
        p.text(t if k<2 else str(i*30),0,0,64,'times',fg)
        p.pop()
    for r in (266,273,363,356):
        p.oval(0,0,r,c=fg,w=2.6)
    if blue:
        rng=random.Random(800)
        for i in range(190):
            star(p,*unit(i*2.4)*rng.uniform(36,259),rng.uniform(2,13),ivory,n=4)
        for r in range(95,261,28):
            p.oval(0,0,r,c=gold,w=1.4)
        p.pose(0,0,-.54)
        for i in range(5):
            p.oval(0,0,259,31+49*i,ivory,1.5)
        p.pop()
        star(p,0,0,162,gold,n=24)
        p.oval(0,0,68,c=ivory)
        p.oval(-5,-10,55,c=gold)
    else:
        for i in range(64):
            a=i*pi/32
            p.pose(0,0,a)
            p.oval(0,0,260,68,INK,.7,.55)
            p.pop()
        star(p,0,0,221,INK,n=16)
        star(p,0,0,200,gold,n=16)
    return p.array()


def hand():
    p=Plate(700)
    p.pose(500,500)
    p.path([(0,168),(-7,62),(-13,-12),(-4,-252),(-24,-285),
            (0,-337),(24,-285),(4,-252),(13,-12),(7,62)],INK,0,close=True)
    p.path([(0,141),(0,-323)],'#efc37d',5)
    p.oval(0,0,30,c=INK)
    p.oval(-3,-3,20,c='#ce903b')
    p.oval(-7,-10,9,c='#fff2cd')
    return p.array()


def map_labels(p,rng):
    names=('Tinos Rhodes Paros Melos Creta Corcyra Naxos Patmos Syros Chios Thera Delos '
           'Amorgos Ios Hydrea Andros Cythera Ikaria Antiparos Samos Ithaca Aegina').split()
    for i,u in enumerate(np.linspace(0,.962,135)):
        xy,t,n=frame(u)
        x,y=xy+n*rng.uniform(-41,41)
        p.oval(x,y,1.4,w=.54)
        p.text(rng.choice(names),x+9,y-3,rng.uniform(4,7.6),'timesi')
        for j in range(5):
            X,Y=x+rng.uniform(-16,16),y+rng.uniform(-7,7)
            sz=rng.uniform(1,5)
            p.path([(X-sz,Y),(X,Y-sz*.91),(X+sz*1.6,Y+1)],w=.45)
            for l in range(1,5):
                p.path([(X-l*sz/5,Y-sz*(1-l/5)),(X-l*sz/7,Y)],w=.37)
    for x,y in [(103,850),(876,227),(460,640)]:
        for i in range(32):
            p.path([(x,y),(x,y)+unit(pi*i/16)*1500],w=.46,a=.49)
        for i in range(16):
            d=unit(i*pi/8)
            u=(x,y)+d*(41 if i%2==0 else 23)
            p.path([(x,y)+unit(pi*i/8+1.57)*4,u,(x,y)],INK,0)
            p.path([(x,y)-unit(pi*i/8+1.57)*4,u,(x,y)],INK,.63)
        p.oval(x,y,21,w=1)
    p.text('MARE',642,285,16,'timesi',space=8)
    p.text('INCOGNITUM',643,318,13,'times',space=5)


def printing(p,rng,code):
    rows=['There is a passage between every pair of pages.',
          'Begin with a question. Look again. Follow the line',
          'from the vein of a leaf to the branching of a river.',
          'Listen for the same interval in a distant orbit.',
          'A change of scale alters what meets the eye.',
          'A little blue on the wing of a butterfly becomes',
          'the sea on a chart. A winding coast becomes a line',
          'of music. Notes in the margin become a sky full',
          'of stars. What other patterns wait to be found?',
          'Take a thread and follow it as far as it goes.',
          'Gather what you find along the way. Turn the page.']
    if code:rows=[''.join(str(rng.randrange(2)) for _ in range(90)) for j in range(5)]
    words=' '.join(rows).split()*6
    cursor=0
    tree=cKDTree(points)
    for j,y in enumerate(range(57,961,20 if code else 21)):
        X=np.arange(1000)
        hit=tree.query(np.stack((X,X*0+y),1))[0]<73
        cuts=np.flatnonzero(hit[:-1]!=hit[1:])
        for a,b in zip(cuts[::2],cuts[1::2]):
            n=int((b-a)/(12 if code else 10))
            if n<3:continue
            if code:
                text=rows[j%5][:n]
            else:
                text=words[cursor]
                cursor+=1
                while len(text)+len(words[cursor])*.5+1<n:
                    text+=' '+words[cursor]
                    cursor+=1
            p.text(text,(a+b)/2,y,21,'consola' if code else ('timesi' if j%6==0 else 'timesbd'),
                   '#112844' if code else INK,width=b-a)


def music(p,rng):
    for k in range(17):
        y=52+57*k
        for j in range(5):p.path([(34,y+6*j),(966,y+6*j)],w=.8)
        for i in range(7):
            x=34+i*155
            p.path([(x,y),(x,y+24)],w=1.15)
        # notes and slurs form the ink of the numeral
        beams=[]
        for i in range(71):
            x=55+i*12.6
            if np.min(np.linalg.norm(points-[x,y+12],axis=1))>83:
                beams=[]
                continue
            h=y+rng.randrange(6)*3+8
            for j in range(rng.randrange(1,4)):
                p.pose(x,h-j*6,-.37)
                p.oval(0,0,4.4,3.02)
                p.pop()
            p.path([(x+3.7,h),(x+3.7,y-12)],w=1.12)
            beams.append((x+3.7,y-12))
            if len(beams)==4:
                p.path(beams,w=3.24)
                if i%4:p.path(np.array(beams[-2:])+[0,5],w=2.3)
                p.path([(x-37,y+27),(x-25,y+38,x-10,y+36,x,y+28)],w=.78)
                beams=[]
            if i%7==0:p.text(rng.choice(['ff','p','dolce','pp','mf']),x,y+36,11,'timesbi')


def solids(p,rng):
    phi=(1+5**.5)/2
    ico=[[0,a,b] for a in [-1,1] for b in [-phi,phi]]
    shapes=[np.vstack([np.roll(ico,j,axis=1) for j in range(3)]),
            np.array([[a,b,c] for a in [-1,1] for b in [-1,1] for c in [-1,1]]),
            np.r_[np.eye(3),-np.eye(3)]]
    for i,u in enumerate(np.linspace(.004,.951,18)):
        pts=shapes[i%3]
        q=np.linalg.qr(np.random.default_rng(i).normal(size=(3,3)))[0]
        pts=(pts@q)*61/np.linalg.norm(pts[0])
        hull=ConvexHull(pts)
        p.pose(*six(u))
        for face,eq in zip(hull.simplices,hull.equations):
            vs=pts[face,:2]
            if eq[2]<0:continue
            p.path(vs,w=1,close=True)
            for z in np.linspace(.02,.98,int(33+eq[0]*31)):
                p.path([(1-z)*vs[0]+z*b for b in vs[1:]],w=.7,a=.88)
        p.text('Fig. '+str(i+1),0,66,11,'timesi')
        p.pop()


def fern(p,rng):
    white='#e7f6ff'
    p.path(points,white,4)
    for j,u in enumerate(np.linspace(.005,.964,66)):
        xy,t,n=frame(u)
        twig=(n*(-1)**j-t*.59)*rng.uniform(46,115)
        p.path([xy,xy+twig],white,1.25)
        for k in range(26):
            a=k/26
            root=xy+twig*a
            to=(t*(-1)**k*.27+twig/285)*np.linalg.norm(twig)*(1-a)**.72
            norm=np.array([-to[1],to[0]])
            coords=[root]
            for s in [-1,1]:
                steps=np.linspace(.04,1,21)[::-s]
                for m,v in enumerate(steps):
                    coords.append(root+v*to+norm*(s*(.09+.033*(m%2))*sin(v*pi)+.1*v*v))
            p.path(coords,white,0,rng.uniform(.55,.95))


def stems(p,rng):
    for w,c in [(9,'#483627'),(6,'#667438'),(2,'#abd06d')]:p.path(points,c,w)
    for i in range(64):
        base,t,n=frame((i+.2)/66)
        vec=n*(-1)**i*67-t*rng.uniform(20,75)
        for k in range(6):
            end=base+vec+rng.randrange(-23,23)*t+rng.uniform(-20,20)*n
            p.path([base,(*tuple(base+vec*.45),*tuple(end+t*14),*end)],'#708346',1)
            r=rng.uniform(1.4,4.5)
            p.oval(*end,r,c=rng.choice(['#c79c44','#a04c29','#b48d44','#d66442']))
            p.oval(*(end-1),r*.34,c='#ffe5b6')


def snake(p,rng):
    us=np.linspace(0,1,640)
    xy,t,n=frame(us)
    w=38*(.68+.44*np.sin(pi*us))*(1-us**6)+.7
    edge= n*w[:,None]
    hull=np.r_[xy+edge,(xy-edge)[::-1]]
    p.path(hull,'#c99a58',0)
    p.path(hull,INK,2,close=True)
    for j,(pt,T,N,r) in enumerate(zip(xy,t,n,w)):
        for k in range(-8,8):
            a=(k+.5+.5*(j%2))*pi/16
            x=pt+sin(a)*r*N
            mark=cos(j*.22+sin(a*4))*.43+cos(6*a)>.75
            ww=r*cos(a)*.108
            poly=[x-T*4,x+N*ww,x+T*4,x-N*ww]
            p.path(poly,'#323227' if mark else '#735736',0,1 if mark else .55+.4*sin(a))
            p.path(poly,INK,.64,close=True)
            p.path([x-T*2,x-N*ww], '#f2d196',.65)
    p.pose(*six(0),.18)
    profile=[(-23,-23),(5,-24,18,-43,43,-33),(71,-23,98,-18,98,-3),
             (94,20,61,29,32,33),(15,32,4,22,-22,24)]
    p.path(profile,'#846339',0)
    p.path(profile,w=2)
    for j in range(280):
        x,y=rng.uniform(-18,91),rng.uniform(-21,21)
        if y*y/520+(x-30)**2/3780<1:p.oval(x,y,3,2,w=.6)
    p.path([(21,9),(56,19,79,7,98,0)],w=2)
    p.oval(48,-10,10,c='#332217')
    p.oval(48,-10,7,c='#efad44')
    p.oval(48,-10,2,6)
    p.oval(45,-13,1.6,c='#fff7d2')
    p.oval(86,-7,2)
    for y in [11,23]:p.path([(98,2),(124,6),(138,y)],'#941f27',1.8)
    p.pop()


def plate(name):
    p=Plate(3200 if name=='map' else 2160)
    rng=random.Random(467)
    if name=='title':
        p.text('GPT-6',500,497,245,'times','#fffcf0',space=-5,width=665)
    elif name=='end':
        p.text('OpenAI',500,500,169,'seguisb','#141414',space=-8,width=578)
        p.text('UNOFFICIAL CONCEPT FILM',500,908,19,'segoeui','#403e36',space=3.3)
    elif name=='network':
        dots=[]
        for i in range(830):
            xy,_,n=frame(rng.uniform(0,.988))
            dots.append(xy+n*rng.gauss(0,35))
        for a,b in sorted(cKDTree(dots).query_pairs(48)):
            p.path([dots[a],dots[b]],'#77baba',.84,rng.uniform(.25,.71))
        for xy in dots:
            p.oval(*xy,rng.uniform(.9,4.1),c=rng.choice(['#fff8c3','#37ece0','#fa7c32']))
    elif name=='time':
        for i,u in enumerate(np.linspace(.004,.945,17)):
            xy,t,n=frame(u)
            m=80 if i%2==0 else 51
            for r in (m,m+2,m+4):
                p.oval(*xy,r,c='#593920',w=.66)
            p.pose(*(xy+n*(-1)**i*(m+18)),.07)
            p.text('Tab. '+str(i+1),0,0,10,'timesi')
            p.pop()
    elif name in ['type','code']:
        printing(p,rng,name=='code')
    else:
        dict(map=map_labels,music=music,solids=solids,fern=fern,stems=stems,snake=snake)[name](p,rng)
    return p.array()
