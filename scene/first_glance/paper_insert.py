"""The lifted petal. A short, front-lit paper and ink animation in BGR."""

from functools import lru_cache
import math

import cv2
import numpy as np


WIDTH, HEIGHT = 1280, 532
PX, PY = 80, 42
AA = cv2.LINE_AA


def _rgb(hex_code):
    return tuple(bytes.fromhex(hex_code)[::-1])


def _mix(a, b, t):
    return tuple(int(round(v + (w - v) * t)) for v, w in zip(a, b))


def _smooth(a, b, x):
    u = np.clip((x - a) / (b - a), 0, 1)
    return float(u * u * (3 - 2 * u))


def _pts(points):
    return np.rint(np.asarray(points) * 16).astype(np.int32)


def _fill(image, points, col):
    cv2.fillPoly(image, [_pts(points)], col, AA, shift=4)


def _line(image, points, col, width=1):
    cv2.polylines(image, [_pts(points)], False, col, width, AA, shift=4)


def _bezier(points, n=18):
    a, b, c, d = np.asarray(points, np.float64)
    t = np.linspace(0, 1, n)[:, None]
    return (1-t)**3*a + 3*t*(1-t)**2*b + 3*t*t*(1-t)*c + t**3*d


def _leaf(matte, base, end, width, value, tilt=0.2):
    delta = end - base
    side = np.array([-delta[1], delta[0]]) / max(np.linalg.norm(delta), 0.01)
    ridge = _bezier([base, base + .25*delta + width*tilt*side,
                     base + .8*delta + width*tilt*side, end])
    thickness = np.sin(np.linspace(0, np.pi, len(ridge)))**.82
    left = ridge + thickness[:, None]*side*width
    right = ridge - thickness[:, None]*side*width*.63
    _fill(matte, np.vstack((left, right[::-1])), value)


def _botanical_sheet(seed, near):
    """Draw an ink separation at greater than delivery size for the camera move."""
    rng = np.random.default_rng(seed)
    w, h = WIDTH + 2*PX, HEIGHT + 2*PY
    m = np.zeros((h, w), np.uint8)
    for _ in range(30 if near else 65):
        x = rng.uniform(-55, WIDTH+55)
        margin = min(abs(x-620)/490, 1)
        height = rng.uniform(65, 270)*(0.27+.9*margin) if near else rng.uniform(100, 350)
        if near and x < 160:
            height *= 1.6
        by = PY + HEIGHT + rng.uniform(-5 if near else -50, 100)
        base = np.array([PX+x, by])
        slant = rng.uniform(-.56, .40)*height
        top = base + [slant, -height]
        path = _bezier([base, base+[.06*slant, -.45*height],
                        top+[-.57*slant, .34*height], top], 44)
        width = float(rng.uniform(1, 2.9) if near else rng.uniform(.6, 1.9))
        val = int(rng.uniform(167, 242) if near else rng.uniform(120, 221))
        _line(m, path, val, max(1, round(width)))
        for j in range(rng.integers(4, 9)):
            n = int(rng.uniform(8, 36)); node = path[n]
            side = (-1 if j % 2 else 1)
            size = rng.uniform(.13, .31)*height * (1.12-.45*n/43)
            tip = node + [side*size*rng.uniform(.45, 1.1), -size*rng.uniform(.13, .96)]
            _leaf(m, node, tip, max(1.4, size*rng.uniform(.045,.12)), val, side*.32)
        # Umbels and spent seed heads have a more open silhouette than their leaves.
        for j in range(rng.integers(4, 9)):
            angle = rng.uniform(-1.3,1.3)
            stalk = rng.uniform(.045,.16)*height
            end = top + [math.sin(angle)*stalk, -math.cos(angle)*stalk]
            _line(m, [top, end], val)
            for _ in range(3):
                dot = end + rng.normal(0, max(1,stalk*.09), 2)
                cv2.ellipse(m, tuple(np.rint(dot).astype(int)),
                            (max(1,round(width)),max(1,round(width*1.6))),
                            angle*40,0,360,val,-1,AA)
    if near:
        # Cropped heads at the lens edge: complete rays, gaps and crooked stalks.
        for x,y,r,lean in [(64,349,34,-.37),(204,453,19,.18),(1263,313,45,.42),(1169,436,25,-.24)]:
            centre=np.array([x+PX,y+PY])
            path=_bezier([centre+[lean*115,HEIGHT-y+60],centre+[-lean*90,104],
                          centre+[lean*50,17],centre],28)
            _line(m,path,241,3)
            for k in range(16):
                a=k*2*np.pi/16+rng.uniform(-.06,.06)
                delta=np.array([math.cos(a),.44*math.sin(a)+lean*.24*math.cos(a)])
                tip=centre+delta*r*rng.uniform(.72,1.13)
                _leaf(m,centre+delta*r*.16,tip,max(1.6,r*.074),231,.35)
            cv2.ellipse(m,tuple(centre),(int(r*.22),int(r*.12)),lean*20,0,360,246,-1,AA)
    return cv2.GaussianBlur(m,(0,0),1.95 if near else 4.8)


@lru_cache(maxsize=1)
def _plates():
    rng = np.random.default_rng(412038)
    h, w = HEIGHT + 2*PY, WIDTH + 2*PX
    y,x = np.mgrid[0:h,0:w].astype(np.float32)
    x=(x-PX)/WIDTH; y=(y-PY)/HEIGHT
    noise = np.zeros((h,w),np.float32)
    for rows, cols, power in [(5,11,.43),(15,38,.22),(42,110,.095),(128,230,.035)]:
        field = rng.normal(size=(rows,cols)).astype(np.float32)
        noise += cv2.resize(field,(w,h),interpolation=cv2.INTER_CUBIC)*power
    # Broad wet pools of pigment and a broken diagonal band of window light.
    light = np.zeros((h,w),np.float32)
    for centre, radius, weight in [(.740,.105,.48),(.82,.023,.12),(.62,.027,.045)]:
        light += weight*np.exp(-((x+.256*y-centre)/radius)**2)
    spot = np.exp(-((x-.53)/.48)**2-((y-.43)/.78)**2)
    field=np.clip(.15+.32*spot + .13*noise + light - .11*y,0,1)
    b=np.array(_rgb('0c222b'),np.float32)
    g=np.array(_rgb('849b85'),np.float32)
    cool = b + (g-b)*field[:,:,None]
    # Out-of-focus petal-shaped flecks of reflected light, painted into the wash.
    dapple = np.zeros((h,w),np.uint8)
    for _ in range(480):
        cx,cy = rng.uniform(-20,w+20),rng.uniform(-20,h+20)
        r=rng.uniform(2,18)
        cv2.ellipse(dapple,(int(cx),int(cy)),(int(r*1.75),int(r*.60)),
                    rng.uniform(-53,-19),0,360,int(rng.integers(12,72)),-1,AA)
    dapple=cv2.GaussianBlur(dapple,(0,0),5).astype(np.float32)
    cool += dapple[:,:,None]*np.array([.25,.34,.35],np.float32)*(.33+.67*spot[:,:,None])
    grain=rng.normal(0,1.4,(h,w)).astype(np.float32)
    # Individual laid paper fibres stay fixed to the painted background.
    for _ in range(2500):
        ix,iy=int(rng.uniform(0,w)),int(rng.uniform(0,h))
        cv2.line(grain,(ix,iy),(ix+int(rng.uniform(2,15)),iy+int(rng.uniform(-2,2))),
                 float(rng.uniform(-3,3)),1)
    cool += grain[:,:,None]
    warm = cool + (np.array(_rgb('898950'),np.float32)-np.array(_rgb('687e77'),np.float32))*(.32+.72*field[:,:,None])
    background = tuple(np.uint8(np.clip(a,0,255)) for a in (cool,warm))
    rain = rng.uniform([0,0,0],[WIDTH,HEIGHT,1],size=(75,3))
    return background, _botanical_sheet(42,False), _botanical_sheet(725,True), rain


def _camera(plate, t, depth):
    zoom = 1 + (.022*depth)*_smooth(0,1,t)
    dx = depth*(11*t + 1.1*math.sin(t*math.pi))
    dy = depth*(5*t - 1.7*math.sin(t*math.pi))
    affine = np.float32([[zoom,0,(1-zoom)*WIDTH*.53-PX*zoom+dx],
                         [0,zoom,(1-zoom)*HEIGHT*.47-PY*zoom+dy]])
    return cv2.warpAffine(plate,affine,(WIDTH,HEIGHT),flags=cv2.INTER_LINEAR)


def _ink_layer(image, mask, colour, opacity):
    matte = mask.astype(np.float32)*(opacity/255)
    for i,value in enumerate(colour):
        channel=image[:,:,i]
        channel[:]=np.uint8(channel+(float(value)-channel)*matte)


def _perch(image, base, t):
    """A spent flower with a bent neck, sepals, seeds and curled paper bracts."""
    x,y=base
    root=np.array([x-177,HEIGHT+38]); tip=np.array([x,y])
    curve=_bezier([root,root+[87,-89],tip+[-51,19],tip],42)
    _line(image,curve,_rgb('293b30'),6); _line(image,curve+[-1.5,-1],_rgb('87947b'),1)
    for k,(n,off) in enumerate([(9,[-70,-9]),(16,[45,-47]),(23,[-45,-18])]):
        _leaf(image,curve[n],curve[n]+off,7-k,_rgb('3e5847'),.68)
        _line(image,[curve[n],curve[n]+np.array(off)*.82],_rgb('788776'),1)
    for k,(angle,length) in enumerate([(2.33,55),(2.62,53),(2.94,39),(2.1,48),(3.32,34)]):
        v=np.array([math.cos(angle),math.sin(angle)])*length
        mid=tip+v*.47+[-3,-4]; end=tip+v+[3,9]
        front=_bezier([tip,mid+[-3,-5],end+[-9,-4],end],14)
        back=_bezier([end,end+[-4,4],mid+[4,3],tip],14)
        col=['798776','a0a38b','626e5c','818973','b3b39a'][k]
        _fill(image,np.vstack((front,back)),_rgb(col))
        _line(image,front,_rgb('b4b59a'))
    cv2.ellipse(image,(round(x-2),round(y+1)),(14,6),-26,0,360,_rgb('979052'),-1,AA)
    for i in range(36):
        a=i*2.4; r=(i/36)**.55
        loc=(round(x-2+12*r*math.cos(a)),round(y+1+4.3*r*math.sin(a)-4.6*r*math.cos(a)))
        cv2.circle(image,loc,1,_rgb('d3bb71' if i%3 else '606243'),-1,AA)


# Bottom, centre and head are shared hinges. The perimeter unfolds from an actual
# petal outline; adjacent faces use exactly the same moving edge during the turn.
_CLOSED = np.float32([[0,37],[0,-8],[0,-42],[0,-80],[8,-88],[19,-82],[24,-65],
                      [23,-44],[19,-21],[11,5],[4,27],[10,-43],[10,-10], [0,-87]])
_OPEN = np.float32([[0,37],[0,-8],[0,-38],[0,-46],[117,-88],[100,-35],[82,-8],
                    [52,2],[68,27],[37,57],[12,36],[42,-29],[28,11], [0,-44]])
_FACES = [(2,3,13),(3,4,13),(3,11,4),(11,5,4),(11,6,5),(1,11,2),
          (2,11,3),(1,7,11),(11,7,6),(1,12,7),(12,8,7),(12,9,8),
          (1,0,12),(0,10,12),(10,9,12)]
_PAINT = ['e1d8ab','d9d0a9','ebe3c8','f2ecd5','c3c4ad','dddcc4','c1c4b0',
          'a6ad98','c8cbb5','c1b080','caa96b','e1c68a','a8ad86','9b9868','c6b083']


@lru_cache(maxsize=1)
def _fibres():
    rng=np.random.default_rng(96421)
    result=[]
    for i in range(len(_FACES)):
        uv=rng.random((12,2))
        uv=np.where((uv.sum(axis=1)>1)[:,None],1-uv,uv)
        result.append((uv, rng.uniform(.018,.064,len(uv))))
    return result


@lru_cache(maxsize=1)
def _rag_paper():
    rng=np.random.default_rng(74163)
    w,h=780,440
    pulp=rng.normal(0,1.8,(h,w)).astype(np.float32)
    for rows,cols,amount in [(14,28,1.5),(58,113,.9)]:
        pulp+=cv2.resize(rng.normal(0,amount,(rows,cols)).astype(np.float32),(w,h),
                         interpolation=cv2.INTER_CUBIC)
    for _ in range(8500):
        x,y=rng.integers(0,w),rng.integers(0,h)
        length=rng.uniform(1,8)
        cv2.line(pulp,(x,y),(round(x+length),round(y+length*rng.uniform(-.8,.6))),
                 float(rng.uniform(-5,4.5)),1)
    return pulp


def _paint_face(image, face, node_ids, side, color, turn):
    _fill(image,face,color)
    if abs(cv2.contourArea(face.astype(np.float32)))<50:
        return
    x,y,w,h=cv2.boundingRect(face.astype(np.float32))
    x0=max(0,x);y0=max(0,y);x1=min(WIDTH,x+w);y1=min(HEIGHT,y+h)
    if x0>=x1 or y0>=y1:
        return
    coordinates=_OPEN[list(node_ids)].copy()
    coordinates[:,0]=390+(1 if side else -1)*coordinates[:,0]*2.9
    coordinates[:,1]=254+coordinates[:,1]*2.35
    # Legible catchlight at the raised rim and a soft contact shadow at the hinge.
    # Paper UVs remain attached to all three corners through every fold and flutter.
    local=(face-[x0,y0]).astype(np.float32)
    yy,xx=np.mgrid[0:y1-y0,0:x1-x0].astype(np.float32)
    inv=cv2.getAffineTransform(local,np.float32([[0,0],[1,0],[0,1]]))
    u=xx*inv[0,0]+yy*inv[0,1]+inv[0,2]
    v=xx*inv[1,0]+yy*inv[1,1]+inv[1,2]
    inside=(u>=0)&(v>=0)&(u+v<=1)
    tex=cv2.warpAffine(_rag_paper(),cv2.getAffineTransform(coordinates,local),
                       (x1-x0,y1-y0),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
    shade=tex+((u*.5+v)*7-4)*(turn+.2)
    shade-=6*np.exp(-25*np.maximum(0,u))*(.3+.7*turn)
    shade+=3*np.exp(-22*np.maximum(0,1-u-v))*turn
    patch=image[y0:y1,x0:x1]
    patch[inside]=np.clip(np.asarray(color)+shade[inside,None],0,255).astype(np.uint8)


def _butterfly(image, t, base):
    turn=_smooth(.15,.59,t)
    release=_smooth(.52,1,t)
    foil=_smooth(.19,.46,t)*(1-_smooth(.48,.65,t))
    tilt=math.radians(58-73*turn+36*release+3*math.sin(9*t)*turn)
    rotate=np.array([[math.cos(tilt),-math.sin(tilt)],[math.sin(tilt),math.cos(tilt)]])
    scale=1.33+.08*turn-.88*release
    pivot=np.array(base)+[-3*foil+488*release,5*foil-393*release+15*math.sin(release*2*math.pi)]
    flap=_smooth(.56,.7,t)*(.5-.5*math.cos(2*math.pi*(t-.575)*5.0))

    def place(points):
        return ((points-[0,37])@rotate.T)*scale+pivot

    shapes=[]
    for sign in (-1,1):
        ease=_smooth(.145 if sign<0 else .18,.57 if sign<0 else .61,t)
        points=_CLOSED+(_OPEN-_CLOSED)*ease
        points=points.copy()
        depth=(.36 if sign<0 else .51)*foil + flap*(.93 if sign<0 else 1.18)
        span=points[:,0].copy()
        points[:,0]*=sign*math.cos(depth)*(1-(.16 if sign<0 else -.04)*ease)
        points[:,1]-=span*math.sin(depth)*.66
        points[:,1]+=span*ease*(.10 if sign<0 else -.035)
        shapes.append(place(points))

    # Shadows are cast onto the flower close to the hinge; they break away as it lifts.
    if t<.74:
        shadow=np.zeros((HEIGHT,WIDTH),np.uint8)
        for p in shapes:
            _fill(shadow,p[[0,10,9,8,7,6,5,4,13,3,2,1]]+[-9-34*release,10+24*release],180)
        small=cv2.resize(shadow,(WIDTH//3,HEIGHT//3),interpolation=cv2.INTER_AREA)
        soft=cv2.resize(cv2.GaussianBlur(small,(0,0),2+4*release),(WIDTH,HEIGHT))
        _ink_layer(image,soft,_rgb('162b29'),.28*(1-_smooth(.47,.74,t)))
    for side,points in enumerate(shapes):
        for k,f in enumerate(_FACES):
            face=points[list(f)]
            tint=_rgb(_PAINT[k])
            if side==0:
                tint=_mix(tint,_rgb('637c75'),.13)
            glint=foil*(.17 if k in (3,6,11) else .035)+.06*flap*(k%3)
            tint=_mix(tint,_rgb('fff4cc'),glint)
            neutral=_rgb(('e3debf','eae4c8','f2ebd3','efe7c9','e1ddc1')[k%5])
            if side==0: neutral=_mix(neutral,_rgb('8e9e8e'),.10)
            color=_mix(neutral,tint,turn)
            _paint_face(image,face,f,side,color,turn)
            if abs(cv2.contourArea(face.astype(np.float32))) < 80:
                continue
            uv, strand_lengths=_fibres()[k]
            strand_starts=face[0]+uv[:,0,None]*(face[1]-face[0])+uv[:,1,None]*(face[2]-face[0])
            for j,(s,length) in enumerate(zip(strand_starts,strand_lengths)):
                # Hatching belongs to its triangular face through the entire fold.
                e=s+length*(face[2]-face[0])
                stroke=_mix(color,_rgb('fff6dd' if j%3 else '647468'),.19 if j%3 else .14)
                _line(image,[s,e],stroke)
            if side==0 and k==3 and turn>.17:
                # A single worn vermilion impression is inside the folded sheet.
                # Use the face's coordinates so its print also turns edge-on.
                def printed(uv):
                    coords=np.asarray(uv)
                    return face[0]+coords[:,0,None]*(face[1]-face[0])+coords[:,1,None]*(face[2]-face[0])
                strength=_smooth(.17,.84,turn)
                stamp=printed([(.24,.22),(.34,.30),(.48,.18),(.38,.10)])
                _fill(image,stamp,_mix(color,_rgb('a65844'),strength))
                _line(image,printed([(.354,.17),(.386,.20),(.385,.215)]),
                      _mix(color,_rgb('e7cf9e'),strength))
        # Tiny broken ink marks along two turned edges leave the rest unoutlined.
        for i,j in [(4,5),(6,7),(8,9)]:
            _line(image,[points[i],points[j]],_mix(_rgb('d4cfb4'),_rgb('778269'),.68*turn))
        _line(image,points[[1,11,4]],_mix(_rgb('e2dbc0'),_rgb('fff2cd'),.85*turn))
        _line(image,points[[0,12,8]],_mix(_rgb('ded9bb'),_rgb('ede1b1'),turn))
        if turn<.98:
            for j in (5,6):
                q=points[0]*.15+points[1]*.85
                end=q+(points[j]-q)*.86
                ctrl=q+(end-q)*.33+[2,-2]
                _line(image,_bezier([q,ctrl,.62*end+.38*ctrl,end],12),
                      _mix(_rgb('b6b69a'),_rgb('d4d0b7'),turn))
    if turn>.02:
        visible=_smooth(.32,.58,t)
        heady=-37
        # The dark spine first appears as a thin central crease in the pale petal.
        spine=place(np.float32([[-2,29],[-3,-7],[-2.2,heady],[0,-42],
                                [2.4,heady],[2,-5],[.6,36]]))
        _fill(image,spine,_mix(_rgb('c4c2a7'),_rgb('465747'),visible))
        for side in [-1,1]:
            antenna=np.array([[0,heady],[side*2,heady-6*visible],
                              [side*10,heady-14*visible],[side*11,heady-19*visible]])
            if visible>.08:
                _line(image,place(_bezier(antenna,12)),_mix(_rgb('bcbe9e'),_rgb('68765c'),visible))


def render_insert(t):
    """Return a full 1280x720 uint8 BGR frame at progress t, inclusive of both ends."""
    t=float(np.clip(t,0,1))
    plates, distance, front, rain=_plates()
    grade=_smooth(.12,.90,t)
    background=cv2.addWeighted(plates[0],1-grade,plates[1],grade,0)
    image=_camera(background,t,.60)
    _ink_layer(image,_camera(distance,t,1.65),_mix(_rgb('183a3e'),_rgb('415944'),grade),.7)
    if t<.54:
        wet=image.copy()
        movement=1-(1-min(t/.53,1))**2
        for x,y,depth in rain:
            yy=(y+movement*(85+90*depth))%(HEIGHT+38)-16
            xx=x-movement*(36+44*depth)
            n=3+depth*11
            _line(wet,[(xx,yy),(xx-0.39*n,yy+n)],_rgb('bdcabc'))
        a=.21*(1-_smooth(.12,.54,t))
        image=cv2.addWeighted(image,1-a,wet,a,0)
    base=(563+12*t,352+4*t)
    _perch(image,base,t)
    _butterfly(image,t,base)
    _ink_layer(image,_camera(front,t,2.85),_mix(_rgb('10262b'),_rgb('223a34'),grade),.92)
    frame=np.zeros((720,1280,3),np.uint8)
    frame[94:626]=image
    return frame
