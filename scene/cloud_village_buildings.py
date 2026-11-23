"""Editable architecture for the floating village. All dimensions are in metres."""

import math
import random

import bpy
from mathutils import Vector


PALETTE = {
    'plaster': '#e9debe', 'chalk': '#f4e8cb', 'ochre': '#dfc88d',
    'stone': '#d8c4a0', 'stone_lit': '#dfccaa', 'stone_pale': '#e4d2b1',
    'stone_shade': '#baa991', 'stone_joint': '#a69783', 'trim': '#b6a48a',
    'ashlar_warm': '#ddc8a6', 'ashlar_cool': '#d7c7ab', 'mortar_faint': '#beb19b',
    'timber': '#5a514b', 'timber_lit': '#776457', 'wood': '#a17d60',
    'tile': '#a5573b', 'tile_lit': '#bb6a46', 'slate': '#515e6a',
    'slate_lit': '#63737b', 'olive': '#686e51', 'olive_lit': '#7d835f',
    'glass': '#344e59', 'glass_lit': '#59737a', 'cavity': '#393c41',
    'sage': '#708a76', 'blue': '#51778a', 'red': '#aa5443', 'gold': '#d3a953',
    'linen': '#eee1bd', 'iron': '#504d44', 'brass': '#b39157',
    'leaves': '#708853', 'flowers': '#ca7969', 'brick': '#a86c52',
    'limewash': '#f4efdf', 'lime_patch': '#ece7d9', 'lime_shadow': '#ded9ce',
    'plaster_wear': '#e4ddcb', 'plaster_light': '#f9f4e6', 'sill': '#c6bdac',
    'glass_sheen': '#71878c', 'shutter_joint': '#65776b', 'wood_grain': '#8d6f55',
    'soffit': '#4d504f', 'linen_blue': '#86a4b5', 'slate_weather': '#586773',
    'slate_faded':'#62707a', 'slate_ink':'#475661', 'tile_faded':'#b77458',
    'tile_ink':'#98583f', 'olive_faded':'#788067', 'olive_ink':'#5e6852',
    'ivy_dark': '#476749', 'ivy_light': '#799256', 'lamp_glass': '#f2d89c',
}


class Builder:
    """Write one mesh per building, with local geometry and a shared colour palette."""

    def __init__(self, collection):
        self.collection = collection
        self.verts, self.faces, self.face_mats = [], [], []
        self.keys = []

    def poly(self, points, faces, color):
        if color not in self.keys:
            self.keys.append(color)
        offset = len(self.verts)
        self.verts.extend(points)
        self.faces.extend(tuple(offset + i for i in face) for face in faces)
        self.face_mats.extend([self.keys.index(color)] * len(faces))

    def box(self, x, y, z, w, d, h, color):
        a, b = w / 2, d / 2
        ring = [(x-a,y-b), (x+a,y-b), (x+a,y+b), (x-a,y+b)]
        self.poly([(u,v,z) for u,v in ring] + [(u,v,z+h) for u,v in ring],
                  [(3,2,1,0), (4,5,6,7), (0,1,5,4), (1,2,6,5), (2,3,7,6), (3,0,4,7)], color)

    def prism(self, outline, y0, y1, color):
        # Closed cross section in the X/Z plane, counter-clockwise seen from -Y.
        n = len(outline)
        area = sum(outline[i-1][0]*outline[i][1] - outline[i][0]*outline[i-1][1] for i in range(n))
        if area < 0:
            outline = list(reversed(outline))
        self.poly([(x,y,z) for y in (y0,y1) for x,z in outline],
                  [tuple(range(n)), tuple(reversed(range(n,2*n)))] +
                  [(i, n+i, n+(i+1)%n, (i+1)%n) for i in range(n)], color)

    def beam(self, start, end, width, color, depth=None):
        a, b = Vector(start), Vector(end)
        axis = (b-a).normalized()
        ref = Vector((0,1,0)) if abs(axis.y) < .9 else Vector((1,0,0))
        v = axis.cross(ref).normalized() * (width/2)
        u = v.cross(axis).normalized() * ((depth if depth is not None else width)/2)
        self.poly([tuple(p + q) for p in (a,b) for q in (u+v,-u+v,-u-v,u-v)],
                  [(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)], color)

    def taper(self, x, y, z, h, r0, r1, sides, color, phase=0):
        angles = [phase+i*2*math.pi/sides for i in range(sides)]
        points = [(x+r*math.cos(a), y+r*math.sin(a), zz) for r,zz in ((r0,z),(r1,z+h)) for a in angles]
        self.poly(points, [tuple(reversed(range(sides))), tuple(range(sides,2*sides))] +
                  [(i,(i+1)%sides,sides+(i+1)%sides,sides+i) for i in range(sides)], color)

    def finish(self, name, at=(0,0,0), angle=0, scale=1):
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(self.verts, [], self.faces)
        mesh.update()
        for key in self.keys:
            name_mat = 'Village · ' + key
            mat = bpy.data.materials.get(name_mat)
            if mat is None:
                mat = bpy.data.materials.new(name_mat)
                def linear(n):
                    c = int(n,16)/255
                    return c/12.92 if c < .04045 else ((c+.055)/1.055)**2.4
                mat.diffuse_color = tuple(linear(PALETTE[key][i:i+2]) for i in (1,3,5)) + (1,)
            mesh.materials.append(mat)
        mesh.polygons.foreach_set('material_index', self.face_mats)
        obj = bpy.data.objects.new(name, mesh)
        self.collection.objects.link(obj)
        obj.location = at
        obj.rotation_euler.z = math.radians(angle)
        obj.scale = (scale,)*3
        return obj


def window(b, x, front, z, w, h, shutters='sage', planter=False):
    """Layered front window with raised mullions, shutter slats and stone sill."""
    b.box(x,front-.016,z,w+.025,.035,h+.019,'timber')
    b.box(x,front-.039,z+.019,w-.018,.023,h-.018,'glass')
    b.box(x+w*.2,front-.053,z+h*.55,w*.34,.009,h*.34,'glass_lit')
    b.poly([(x-w*.40,front-.053,z+h*.93),(x-w*.18,front-.053,z+h*.93),
            (x-w*.42,front-.053,z+h*.65)],[(0,1,2)],'glass_sheen')
    b.box(x,front-.059,z,w*.047,.019,h,'timber_lit')
    b.box(x,front-.064,z+h*.47,w,.019,h*.030,'timber_lit')
    b.box(x,front-.042,z-.031,w+.083,.115,.037,'sill')
    if shutters:
        for s in (-1,1):
            sx = x+s*w*.68
            b.box(sx,front-.032,z,w*.27,.038,h,shutters)
            for k in (.15,.32,.49,.66,.83):
                b.beam((sx-w*.12,front-.053,z+h*k),(sx+w*.12,front-.052,z+h*k+.004),.006,'shutter_joint')
    if planter:
        b.box(x,front-.13,z-.09,w*.9,.13,.085,'wood')
        for i in range(5):
            b.taper(x+(i-2)*w*.16,front-.135,z-.005,.07,.056,.038,5,'leaves',i)
            if i%2 == 0:
                b.taper(x+(i-2)*w*.16,front-.14,z+.05,.037,.033,.016,5,'flowers',i)


def roof_marks(b,point,rows,color,rng):
    """Broken lap lines, isolated slate edges and patches following the roof pitch."""
    tones={'slate':('slate_faded','slate_weather','slate_ink'),
           'tile':('tile_faded','tile_lit','tile_ink'),
           'olive':('olive_faded','olive_lit','olive_ink')}[color]
    for row in range(rows):
        v=(row+.27)/rows
        u=rng.uniform(.005,.045)
        while u<.968:
            span=min(.98-u,rng.uniform(.072,.155))
            if span<.02: break
            height=rng.uniform(.37,.79)/rows
            shape=[point(u,v+.007),point(u+span*.95,v+.004),
                   point(u+span,v+height*.59),point(u+span*.91,v+height),point(u+.006,v+height*.97)]
            if rng.random()<.28:
                normal=(Vector(shape[1])-Vector(shape[0])).cross(Vector(shape[2])-Vector(shape[0]))
                if normal.z<0: shape.reverse()
                b.poly(shape,[(0,1,2,3,4)],rng.choice((tones[0],tones[1])))
            if rng.random()<.57:
                b.beam(point(u+.005,v),point(u+span*rng.uniform(.58,.99),v+rng.uniform(-.006,.005)),
                       rng.uniform(.0026,.006),tones[2])
            if rng.random()<.20:
                b.beam(point(u,v),point(u-.002,v+height*.62),.0035,tones[2])
            u+=span


def gable(b, w, d, eave, pitch, color, highlight, dx=0, dy=0):
    left, right = dx-w/2, dx+w/2
    front, back = dy-d/2, dy+d/2
    peak = eave + pitch
    rng=random.Random(round(w*1267+d*853))
    for side in (left, right):
        section = [(side,eave-.065), (dx,peak-.065),(dx,peak+.025),(side,eave+.025)]
        b.prism(section,front,back,color)
        def on_roof(u,v):
            return (side+(dx-side)*v,front+(back-front)*u,eave+pitch*v+.030)
        roof_marks(b,on_roof,8,color,rng)
        for y in (front, back):
            b.beam((side,y,eave-.037),(dx,y,peak-.036),.050,'timber_lit')
        b.beam((side,front,eave-.04),(side,back,eave-.04),.046,'timber')
    b.beam((dx,front-.015,peak+.025),(dx,back+.015,peak+.025),.048,highlight)


def chimney(b, x, y, roof_z, extra):
    b.box(x,y,roof_z,.245,.26,extra,'stone_lit')
    for h in (.20,.46,.7):
        if h < extra:
            b.box(x,y-.131,roof_z+h,.236,.012,.014,'trim')
    b.box(x,y,roof_z+extra-.065,.29,.31,.06,'stone_shade')
    b.box(x,y,roof_z+extra-.012,.326,.33,.064,'stone_pale')
    b.box(x,y,roof_z+extra+.053,.16,.17,.012,'cavity')


def cottage(col, name, at, yaw, sz, roof, seed, balcony=False, terrace=False):
    rng = random.Random(seed)
    b = Builder(col)
    w, d, h = (2.08,2.34,1.78) if balcony else (1.55+rng.random()*.34,1.8+rng.random()*.34,1.49+rng.random()*.22)
    p, f = w*.46, -d/2
    wall = 'limewash' if balcony else rng.choice(('chalk','plaster','plaster','ochre'))
    if terrace:
        footing=.91/sz
        b.box(0,0,-footing,w+.085,d+.085,footing,'stone_lit')
        limestone_courses(b,-w/2,w/2,f-.047,-footing+.04,-.06,random.Random(seed+209))
    b.box(0,0,-.11,w+.12,d+.12,.23,'stone_shade')
    b.box(0,0,.12,w,d,h-.12,wall)
    b.prism([(-w/2,h),(w/2,h),(0,h+p)],f,-f,wall)
    for x in (-w/2+.018,w/2-.018):
        for y in (f+.016,-f-.016):
            b.box(x,y,.12,.053,.060,h-.09,'timber')
        b.box(x,0,h*.51,.080,d,.039,'timber')
        b.box(x,0,h-.055,.080,d,.052,'timber_lit')
    for y in (f,-f):
        b.box(0,y,h*.51,w,.045,.047,'timber')
        b.box(0,y,h,w,.046,.043,'timber')
        b.box(0,y,h,.038,.048,p-.04,'timber')
        for s in (-1,1):
            b.beam((s*w*.37,y,h+p*.35),(.015*s,y,h+.038),.029,'timber_lit')
    win_w, win_h = w*.19,h*.235
    shutter = rng.choice(('blue','sage','sage'))
    for x in (-w*.255,w*.255):
        window(b,x,f,h*.61,win_w,win_h,shutter,planter=x>0)
    window(b,-w*.255,f,h*.16,win_w,win_h,shutter)
    window(b,0,f,h+p*.25,w*.11,p*.34,None)
    bx = w*.25
    b.box(bx,f-.025,.085,w*.255,.07,h*.411,'timber')
    b.box(bx,f-.071,.09,w*.205,.04,h*.386,'wood')
    for i in range(4):
        xx=bx+(i-1.5)*w*.048
        pen_stroke(b,(xx,.12),(xx+.001,h*.414),f-.093,.006,'wood_grain',rng)
    b.box(bx+w*.064,f-.10,h*.24,.035,.025,.038,'brass')
    b.box(bx,f-.16,.003,w*.34,.30,.09,'stone_lit')
    for x in (-w/2,w/2):
        for y in (-d*.24,d*.24):
            b.box(x,y,h*.6,.075,d*.235,h*.29,'timber')
            b.box(x+math.copysign(.038,x),y,h*.625,.014,d*.196,h*.24,'glass')
            b.box(x+math.copysign(.051,x),y,h*.625,.02,.027,h*.24,'wood')
            b.box(x,y,h*.585,.13,d*.29,.045,'stone_pale')
    accents = {'slate':'slate_lit','tile':'tile_lit','olive':'olive_lit'}
    gable(b,w+.28,d+.30,h-.055,p+.13,roof,accents[roof])
    if balcony:
        chimney(b,-w*.25,-d*.17,h+p*.38,p*1.14+.34)
    else:
        chimney(b,-w*.255,d*.24,h+p*.35,p*.8+.24)
    if balcony:
        # The transverse wing pushes the porch to the left of the main gable.
        x0, x1, y0 = -1.79,-.49,f-.70
        wall_y=f-.11
        b.box(-1.11,-.55,.10,1.27,1.47,h-.12,'limewash')
        window(b,-1.09,wall_y,1.01,.32,.52,'sage')
        for x in (-1.70,-.51):
            b.box(x,wall_y,.09,.043,.064,h-.12,'timber_lit')
        for x in (-.94,.90):
            b.beam((x,f-.012,h*.50),(x+(-.17 if x>0 else .17),f-.014,h*.32),.045,'timber')
        # Quiet irregular lime inclusions and old patches of exposed brick at the foot.
        for face_y,xmin,xmax in ((f,-w*.47,w*.47),(wall_y,-1.69,-.50)):
            for _ in range(74):
                x,z=rng.uniform(xmin+.07,xmax-.07),rng.uniform(.19,h*.96)
                width=rng.uniform(.012,.095); height=width*rng.uniform(.3,1.1)
                ring=[]
                for k in range(9):
                    a=math.tau*k/9; scale=rng.uniform(.58,1.08)
                    ring.append((x+width*scale*math.cos(a),face_y-.006,z+height*scale*math.sin(a)))
                b.poly(ring,[tuple(range(9))],rng.choice(('lime_patch','lime_patch','plaster_light','plaster_wear')))
        for x,z in ((-.39,.19),(-.30,.18),(-.34,.24),(.91,.38),(.82,.37),(.85,.42)):
            b.box(x,f-.011,z,.077,.012,.028,'stone_lit')
        bm = (x0+x1)/2
        b.box(bm,(wall_y+y0)/2,h*.48,x1-x0+.095,wall_y-y0+.09,.071,'timber')
        for s in range(16):
            x = x0+(x1-x0)*s/15
            b.box(x,(wall_y+y0)/2,h*.48+.07,.067,wall_y-y0,.026,'wood')
            b.box(x,y0,h*.48+.09,.027,.030,.31,'timber_lit')
        b.box(bm,y0,h*.48+.395,x1-x0+.08,.060,.042,'wood')
        for x in (x0,x1):
            b.box(x,y0,h*.48+.08,.047,.048,.79,'timber')
            b.beam((x,wall_y,h*.26),(x,y0,h*.48),.050,'timber_lit')
            b.beam((x,y0,h*.48+.395),(x,wall_y,h*.48+.395),.041,'wood')
        # A continuous, solid cross-gable projects beyond the walls and covers the balcony.
        left,ridge=x0-.13,-.76
        front,back=y0-.11,.35
        for eave in (front,back):
            ze,zr=1.72,2.49
            # Valley line ends where the wing meets the pitched main roof.
            right_eave=-.66 if eave==front else -.98
            right_ridge=-.39
            corners=[(left,eave,ze),(right_eave,eave,ze),(right_ridge,ridge,zr),(left,ridge,zr)]
            if eave>ridge: corners.reverse()
            b.poly(corners+[(x,y,z-.068) for x,y,z in corners],[(0,1,2,3),(7,6,5,4),
                   (0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)],'slate')
            b.beam((left,eave,ze-.042),(right_eave,eave,ze-.042),.039,'timber_lit')
            b.beam((left,eave,ze-.019),(left,ridge,zr-.019),.041,'timber')
            def on_wing(u,v):
                end=right_eave+(right_ridge-right_eave)*v
                return (left+(end-left)*u,eave+(ridge-eave)*v,ze+(zr-ze)*v+.005)
            roof_marks(b,on_wing,7,'slate',rng)
        b.poly([(x0+.038,front+.53,1.67),(x0+.038,ridge,2.40),(x0+.038,back-.11,1.73)],[(0,1,2)],'limewash')
        b.beam((left,ridge,2.49),(-.39,ridge,2.49),.040,'slate_lit')
        for x,c,length in ((bm-.26,'linen',.23),(bm,'red',.21),(bm+.26,'linen_blue',.30)):
            upper=h*.48+.421
            vertices=[]
            for i in range(6):
                xx=x+(i/5-.5)*.234
                sag=.012*math.sin(i*1.55)
                vertices.extend(((xx,y0-.021,upper+sag*.12),
                                 (xx+sag*.35,y0-.050+sag,upper-length+sag)))
            b.poly(vertices,[(2*i,2*i+1,2*i+3,2*i+2) for i in range(5)],c)
    return b.finish(name,at,yaw,sz)


def bell_tower(col):
    b = Builder(col)
    w, top, belfry = 1.43, 4.86, 3.53
    b.box(0,0,-.95,w+.09,w+.09,.86,'stone')
    b.box(0,0,-.13,w+.16,w+.16,.31,'stone_shade')
    b.box(0,0,.18,w,w,belfry-.18,'stone_lit')
    for tier in (.25,2.87,belfry-.08,top-.13):
        b.box(0,0,tier,w+.075,w+.075,.075,'stone')
        b.box(0,0,tier+.071,w+.11,w+.11,.039,'stone_pale')
    rng = random.Random(121)
    for j in range(1,15):
        z = .21+j*.235
        if z >= belfry-.1:
            break
        for s in (-1,1):
            x = s*(w*.5-.11)
            width = (.24,.32)[j%2]
            b.box(x,-w/2-.009,z,width,.025,.208,rng.choice(('stone','stone_lit','stone_pale')))
            b.box(s*(w/2+.006), -w/2+.13,z,.021,width,.208,'stone')
        for i in range(2):
            x = rng.uniform(-.43,.43)
            b.box(x,-w/2-.012,z,rng.uniform(.084,.19),.013,.016,'stone')
    # True twin arched openings on each face, with recessed bell silhouettes behind them.
    spring, radius = 4.30, .181
    for side in range(4):
        def point(u,v,z):
            return ((u,v,z),(-v,u,z),(-u,-v,z),(v,-u,z))[side]
        def band(outline, y0, y1, color):
            source = Builder(col)
            source.prism(outline,y0,y1,color)
            b.poly([point(x,y,z) for x,y,z in source.verts],source.faces,color)
        u0 = -w/2
        for cx in (-.283,.283):
            band([(u0,belfry),(cx-radius,belfry),(cx-radius,top),(u0,top)],-w/2,-w/2+.145,'stone_lit')
            for k in range(10):
                a, c = math.pi*k/10,math.pi*(k+1)/10
                x0,z0 = cx+radius*math.cos(a),spring+radius*math.sin(a)
                x1,z1 = cx+radius*math.cos(c),spring+radius*math.sin(c)
                band([(x1,z1),(x0,z0),(x0,top),(x1,top)],-w/2,-w/2+.145,'stone_lit')
            u0 = cx+radius
            # Slightly projecting ashlar around each opening.
            for k in range(7):
                a, c = math.pi*k/7+.009,math.pi*(k+1)/7-.009
                rr=radius+.053
                band([(cx+r*math.cos(q),spring+r*math.sin(q)) for r,q in ((radius,a),(rr,a),(rr,c),(radius,c))],
                     -w/2-.023,-w/2+.01,'stone_pale' if k%3 else 'stone')
        band([(u0,belfry),(w/2,belfry),(w/2,top),(u0,top)],-w/2,-w/2+.145,'stone_lit')
    b.box(0,0,belfry+.008,.94,.94,1.16,'cavity')
    b.taper(0,0,belfry+.13,.55,.43,.16,12,'brass')
    b.taper(0,0,top-.03,.13,1.15,1.10,4,'wood',math.pi/4)
    # Faceted slate spire with a lower flared skirt and fine ribs.
    b.taper(0,0,top+.08,.22,1.25,.94,4,'slate',math.pi/4)
    b.taper(0,0,top+.30,1.19,.94,.028,4,'slate',math.pi/4)
    for i in range(4):
        a = (i+.5)*math.pi/2
        b.beam((.94*math.cos(a),.94*math.sin(a),top+.30),(.025*math.cos(a),.025*math.sin(a),top+1.48),.028,'slate_lit')
    b.taper(0,0,top+1.48,.48,.026,.014,7,'iron')
    b.poly([(0,0,top+1.93),(.26,-.044,top+1.93),(.52,.006,top+1.88),(.46,-.026,top+1.71),(.24,-.066,top+1.75),(0,0,top+1.76)],[(0,1,4,5),(1,2,3,4)],'red')
    b.finish('Sancta Livia | square campanile',(-7.1,1.2,.85),-5)
    # Chapel spans sideways to form a long, quiet slate silhouette beneath the tower.
    b = Builder(col)
    cw, cd, ch = 1.83,3.56,2.07
    b.box(0,0,-.93,cw+.085,cd+.085,.88,'stone_lit')
    limestone_courses(b,-cw/2,cw/2,-cd/2-.046,-.89,-.07,random.Random(57))
    b.box(0,0,-.06,cw+.13,cd+.13,.25,'stone')
    b.box(0,0,.19,cw,cd,ch-.19,'chalk')
    b.prism([(-cw/2,ch),(cw/2,ch),(0,ch+.83)],-cd/2,cd/2,'plaster')
    gable(b,cw+.29,cd+.22,ch-.015,.93,'slate','slate_lit')
    for s in (-1,1):
        x=s*cw/2
        for y in (-1.33,-.42,.42,1.33):
            b.box(x,y,.18,.22,.15,1.58,'stone_lit')
        for y in (-.87,0,.87):
            b.box(x,y,.92,.067,.33,.67,'cavity')
            b.box(x,y,.95,.082,.245,.59,'glass_lit')
            b.box(x,y,.94,.093,.033,.61,'timber_lit')
            b.box(x,y,1.22,.092,.248,.032,'timber_lit')
    b.finish('Sancta Livia | chapel nave',(-8.69,1.26,.85),83)


def trailing_ivy(b, x, y, z, length, seed):
    rng=random.Random(seed)
    for stalk in range(4):
        px=x+(stalk-1.5)*.074
        pz=z
        for k in range(rng.randint(7,12)):
            nx=px+rng.uniform(-.040,.040); nz=pz-length*rng.uniform(.068,.101)
            b.beam((px,y,pz),(nx,y,nz),.012,'ivy_dark')
            for sign in (-1,1):
                ww=rng.uniform(.025,.064); dy=y-rng.uniform(.008,.028)
                b.poly([(px,dy,pz),(px+sign*ww*.63,dy-.012,pz+.028),
                        (px+sign*ww,dy,pz+.009),(px+sign*ww*.86,dy-.01,pz-.055)],
                       [(0,1,2,3)],rng.choice(('leaves','ivy_dark','ivy_light')))
            px,pz=nx,nz


def railing_lamp(b,x,y):
    b.box(x,y,.11,.103,.103,.073,'iron')
    b.taper(x,y,.18,.70,.025,.016,6,'iron')
    b.beam((x,y,.85),(x-.11,y,.93),.030,'iron')
    b.beam((x-.11,y,.93),(x-.19,y,.89),.026,'iron')
    b.taper(x-.19,y,.83,.053,.071,.019,4,'iron',math.pi/4)
    b.taper(x-.19,y,.704,.126,.039,.055,4,'lamp_glass',math.pi/4)
    b.taper(x-.19,y,.69,.027,.045,.065,4,'iron',math.pi/4)
    for s in (-1,1):
        b.beam((x-.19+s*.029,y-.030,.709),(x-.19+s*.044,y-.039,.829),.011,'iron')


def pen_stroke(b, start, end, y, width, color, rng):
    """A tapered, slightly uneven brush stroke on a vertical elevation."""
    x,z=start
    dx,dz=end[0]-x,end[1]-z
    length=math.hypot(dx,dz)
    if length < .014:
        return
    nx,nz=-dz/length,dx/length
    pts=[]
    for t,w,drift in ((0,.18,0),(.38,1,rng.uniform(-.005,.005)),
                      (.76,.75,rng.uniform(-.004,.004)),(1,.06,0)):
        for side in (-1,1):
            k=drift+side*w*width/2
            pts.append((x+t*dx+nx*k,y,z+t*dz+nz*k))
    b.poly(pts,[(0,2,3,1),(2,4,5,3),(4,6,7,5)],color)


def limestone_courses(b,x0,x1,y,z0,z1,rng,arch_center=None):
    """Washed limestone with incomplete pen joints; the arch geometry stays open."""
    def inside(x,z):
        return arch_center is None or (x-arch_center)**2+(z+1.53)**2 > .854**2
    z=z0
    while z<z1-.025:
        row=rng.uniform(.142,.22)
        x=x0
        while x<x1-.025:
            far=min(x1,x+rng.uniform(.23,.50))
            near=min(x+.012,far)
            test=min(max(arch_center if arch_center is not None else x,x),far)
            if inside(test,z):
                top=min(z1,z+row)
                # Pools of pigment occupy only a few stones. The pale base shows through elsewhere.
                if rng.random()<.16 and far-x>.11:
                    b.poly([(near,y+.001,z+.009),(far-.009,y+.001,z+.010),
                            (far-.018,y+.001,top-.011),(near+.030,y+.001,top-.018),
                            (near+.009,y+.001,top-.057)],[(0,1,2,3,4)],
                           rng.choice(('ashlar_warm','ashlar_cool')))
                col=rng.choice(('mortar_faint','mortar_faint','stone_joint'))
                if rng.random()<.87:
                    xstart=x+(far-x)*rng.uniform(.0,.27)
                    xend=far-(far-x)*rng.uniform(.0,.20)
                    pen_stroke(b,(xstart,z),(xend,z+rng.uniform(-.007,.007)),y,.009,col,rng)
                if rng.random()<.70 and x>x0+.012:
                    pen_stroke(b,(x,z+.001),(x+rng.uniform(-.014,.015),z+(top-z)*rng.uniform(.54,.99)),
                               y,.008,col,rng)
            x=far
        z+=row


def bridge(col):
    b = Builder(col)
    rng = random.Random(37)
    span = 10 / 6
    cz, rr, ro, depth, deck = -1.53,.664,.818,.78,.10
    for j in range(7):
        x = j*span
        b.box(x,0,-3.99,.46,depth+.02,.25,'stone_shade')
        b.box(x,0,-3.74,.362,depth,cz+3.74,'stone')
        limestone_courses(b,x-.180,x+.180,-depth/2-.004,-3.71,cz-.10,rng)
        b.box(x,0,cz-.115,.435,depth+.085,.105,'stone_shade')
        b.box(x,0,cz-.043,.451,depth+.12,.069,'stone_pale')
    for j in range(6):
        cx = span*(j+.5)
        for k in range(13):
            a, c = k*math.pi/13, (k+1)*math.pi/13
            # All arch blocks have curved inner faces and a flat soffit spanning the deck width.
            outline = [(cx+r*math.cos(t),cz+r*math.sin(t)) for r,t in ((rr,a),(ro,a),(ro,c),(rr,c))]
            b.prism(outline,-depth/2,depth/2,rng.choice(('stone','ashlar_warm','ashlar_cool')))
            if k%2:
                r=rr-.004
                xx,zz=cx+r*math.cos(a),cz+r*math.sin(a)
                b.beam((xx,-.37,zz),(xx,rng.uniform(.12,.375),zz),.006,'mortar_faint')
            for yy in ((-.15,.14) if k%2 else (-.24,.05,.27)):
                r=rr-.003
                b.beam((cx+r*math.cos(a),yy,cz+r*math.sin(a)),
                       (cx+r*math.cos(c),yy,cz+r*math.sin(c)),.006,'mortar_faint')
            for side in (-1,1):
                y=side*depth/2
                arc_r=ro+.035 if k == 6 else ro
                outline = [(cx+r*math.cos(t),cz+r*math.sin(t)) for r,t in ((rr,a+.007),(arc_r,a+.007),(arc_r,c-.007),(rr,c-.007))]
                b.prism(outline,y-.017,y+.017,rng.choice(('stone','ashlar_cool','ashlar_warm','stone_lit')))
                if side<0 and k>0:
                    pen_stroke(b,(cx+rr*math.cos(a),cz+rr*math.sin(a)),
                               (cx+arc_r*math.cos(a+.006),cz+arc_r*math.sin(a+.006)),
                               y-.018,.008,'stone_joint',rng)
            x0, x1 = cx+ro*math.cos(a), cx+ro*math.cos(c)
            z0, z1 = cz+ro*math.sin(a), cz+ro*math.sin(c)
            b.prism([(x0,z0),(x0,deck-.11),(x1,deck-.11),(x1,z1)],-depth*.49,depth*.49,'stone_lit')
        limestone_courses(b,cx-span/2,cx+span/2,-depth*.49-.003,cz+.03,deck-.11,rng,cx)
        b.box(cx,0,deck-.145,span+.01,depth+.09,.106,'stone_shade')
        b.box(cx,0,deck-.051,span+.012,depth+.14,.079,'stone_pale')
    for s in (-1,1):
        y=s*(depth/2+.015)
        b.box(5,y,deck+.025,10,.083,.115,'stone_lit')
        for z in (.30,.48):
            b.beam((0,y,z),(10,y,z),.023,'iron')
        for j in range(19):
            x=10*j/18
            b.box(x,y,deck+.095,.031,.032,.302,'iron')
            if j%3 == 0:
                b.taper(x,y,deck+.383,.06,.037,.016,5,'brass')
    for j in (1,3,5):
        x=j*span; y=-depth/2-.055
        color = {1:'red',3:'blue',5:'gold'}[j]
        b.prism([(x-.13,-.12),(x+.13,-.12),(x+.13,-.99),(x,-1.13),(x-.13,-.99)],y-.026,y,color)
        for z in (-.22,-.86):
            b.box(x,y-.03,z,.261,.012,.042,'linen')
        b.beam((x-.154,y,-.13),(x+.154,y,-.13),.038,'wood')
    for idx,x in enumerate((.66,2.42,4.36,6.35,8.89)):
        trailing_ivy(b,x,-depth/2-.058,.105,.45+.095*(idx%3),360+idx)
    for x in (1.06,4.64,8.19):
        railing_lamp(b,x,depth/2+.015)
    b.finish('Six arches | bridge, masonry, railings and pennants',(0,-.45,0))


def village_terrace(col):
    # Follow the verified front cliff rather than burying the outer stones inside its lip.
    contour=[(-6.88,-4.55),(-5.90,-4.59),(-4.96,-4.68),(-3.92,-4.42),(-2.94,-4.21)]
    rng=random.Random(95)
    for j,((x,y),(u,v)) in enumerate(zip(contour,contour[1:])):
        b=Builder(col); width=math.hypot(u-x,v-y)
        b.box(width/2,.38,-1.18,width+.045,.82,1.22,'stone_lit')
        limestone_courses(b,0,width,-.033,-1.15,-.04,rng)
        b.box(width/2,.36,-.064,width+.06,.88,.056,'stone_shade')
        b.box(width/2,.36,-.012,width+.076,.90,.083,'stone_pale')
        if j in (0,2):
            b.box(.03,.08,.072,.15,.16,.19,'stone_lit')
            b.box(.03,.08,.26,.18,.18,.042,'stone_pale')
        for t in (.03,.52):
            b.box(t*width,.13,.069,.023,.023,.36,'iron')
        for z in (.237,.416):
            b.beam((0,.13,z),(width,.13,z),.019,'iron')
        if j in (0,1,3): trailing_ivy(b,width*.72,-.098,.063,.75,146+j)
        b.finish('Balcony walk | parapet '+str(j+1),(x,y,0),math.degrees(math.atan2(v-y,u-x)))


def windmill(col):
    b = Builder(col)
    b.taper(0,0,-.07,1.73,.68,.44,10,'chalk',.15)
    for z,rad in ((.08,.69),(.86,.57),(1.56,.48)):
        b.taper(0,0,z,.066,rad,rad-.005,10,'timber',.15)
    b.taper(0,0,1.64,.79,.65,.085,8,'tile',.15)
    b.box(0,-.61,.06,.32,.11,.57,'wood')
    window(b,0,-.528,.97,.19,.28,None)
    mill = b.finish('Eastern island | saffron windmill',(14.25,.15,0),-12)
    sails = Builder(col)
    for i in range(4):
        a = math.radians(29)+i*math.pi/2
        axis = Vector((math.cos(a),0,math.sin(a)))
        side = Vector((-axis.z,0,axis.x))
        def xy(t,h):
            return t*axis + h*side
        sails.beam(xy(.04,0),xy(1.42,0),.052,'timber')
        sails.beam(xy(.35,.23),xy(1.4,.28),.030,'wood')
        for j in range(7):
            t=.37+j*.166
            sails.beam(xy(t,0),xy(t,.24+.035*j/6),.024,'wood')
            if j < 6:
                sails.poly([tuple(xy(t+.008,.057)),tuple(xy(t+.15,.057)),tuple(xy(t+.15,.236)),tuple(xy(t+.008,.235))],[(0,1,2,3)],'linen')
    sails.box(0,-.04,-.075,.15,.17,.15,'iron')
    rotor = sails.finish('Eastern island | four linen sails',(0,-.64,1.62))
    rotor.parent = mill
    mill['sail_rpm'] = 8.0
    mill.id_properties_ui('sail_rpm').update(description='Sail revolutions per minute at 30 fps',soft_min=0,soft_max=20)
    driver = rotor.driver_add('rotation_euler', 1).driver
    speed = driver.variables.new()
    speed.name = 'rpm'
    speed.type = 'SINGLE_PROP'
    speed.targets[0].id = mill
    speed.targets[0].data_path = '["sail_rpm"]'
    driver.expression = '(frame - 1) * rpm * 2 * pi / 1800'


def build_architecture():
    """Create the chapel, cottages, satellite hamlet, eastern mill and six-span bridge."""
    col = bpy.data.collections.new('Village architecture')
    bpy.context.scene.collection.children.link(col)
    bell_tower(col)
    bridge(col)
    village_terrace(col)
    windmill(col)
    sites = [
        ('Balcony house',(-4.5,-1.7,.01),-14,1.08,'slate',11,True),
        ('Weavers cottage',(-6.62,-1.36,.01),17,.74,'tile',8,False),
        ('Rose cottage',(-8.61,-1.28,0),-13,.78,'tile',4,False),
        ('Old rectory',(-10.59,.32,0),14,.73,'olive',31,False),
        ('Bell keeper',(-5.18,1.5,.86),-19,.82,'tile',26,False),
        ('Saddler',(-3.26,1.44,.85),23,.71,'olive',41,False),
        ('Gate house',(-1.88,-.16,0),-10,.71,'slate',19,False),
        ('East | rose house',(12.16,.18,0),-7,.75,'tile',22,False),
        ('East | bridge keeper',(10.99,.99,0),23,.60,'olive',15,False),
        ('East | miller',(14.86,1.46,0),-13,.51,'slate',30,False),
        ('Northwatch | sky warden',(.50,11.57,1.80),-18,.46,'slate',48,False),
        ('Western pine | orchard hut',(-16.58,9.57,1.80),17,.40,'tile',35,False),
        ('Lower island | cottage',(-6.80,-4.75,-12.78),-8,.67,'tile',8,False),
        ('Lower island | potting shed',(-6.0,-3.85,-12.78),21,.46,'olive',55,False),
    ]
    for name,at,yaw,scale,roof,seed,balcony in sites:
        cottage(col,name,at,yaw,scale,roof,seed,balcony,terrace=name in ('Bell keeper','Saddler'))
    return col
