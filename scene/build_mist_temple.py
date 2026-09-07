"""Mistbound Gate: modeled from the user's second architectural reference.

Blender 5.2, no downloaded geometry or image textures. Run in a fresh background
process. Output is separate from the earlier Windward Sanctuary scene.
"""
import bpy, math, random, os, json
from pathlib import Path
from mathutils import Vector
from mathutils.noise import noise_vector
from math import sin, cos, pi, tau

SEED=831
random.seed(SEED)
OUT=Path(__file__).resolve().parents[1]/'output/mistbound_gate'
OUT.mkdir(parents=True,exist_ok=True)
PREVIEW=os.environ.get('TEMPLE_PREVIEW','0')=='1'
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
for d in list(bpy.data.materials):bpy.data.materials.remove(d)
for d in list(bpy.data.collections):
    if d.name!='Collection':bpy.data.collections.remove(d)

def coll(name):
    c=bpy.data.collections.new(name);bpy.context.scene.collection.children.link(c);return c
ARCH=coll('01 | Gatehouse · architecture');ROOF=coll('02 | Ceramic roofs & brackets')
CARVE=coll('03 | Stone carving & inscriptions');STAIR=coll('04 | Pilgrim stair & balustrades')
GROUND=coll('05 | Wet path & retaining rocks');TREES=coll('06 | Ancient trees');PLANTS=coll('07 | Ferns, moss & grasses')
PROPS=coll('08 | Stone lanterns');FIGURE=coll('09 | Travellers · scale figures');BG=coll('10 | Forest depth');ENV=coll('11 | Atmosphere & cameras')

def assign(o,c,m=None):
    for old in list(o.users_collection):old.objects.unlink(o)
    c.objects.link(o)
    if m:o.data.materials.append(m)
    return o
def mesh(name,v,f,m,c,smooth=False):
    me=bpy.data.meshes.new(name);me.from_pydata(v,[],f);me.update();ob=bpy.data.objects.new(name,me);c.objects.link(ob)
    for a in m if isinstance(m,list) else [m]:me.materials.append(a)
    if smooth:
        for p in me.polygons:p.use_smooth=True
    return ob
def bevel(o,w=.04,seg=2):
    m=o.modifiers.new('Soft weathered edges','BEVEL');m.width=w;m.segments=seg
    o.modifiers.new('Weighted corner normals','WEIGHTED_NORMAL');return o
def box(name,loc,dim,m,c=ARCH,b=.03):
    corners=[(-1,-1,-1),(-1,-1,1),(-1,1,-1),(-1,1,1),(1,-1,-1),(1,-1,1),(1,1,-1),(1,1,1)]
    vv=[tuple(a*d*.5 for a,d in zip(p,dim)) for p in corners]
    o=mesh(name,vv,[(0,4,6,2),(1,3,7,5),(0,1,5,4),(2,6,7,3),(0,2,3,1),(4,5,7,6)],m,c);o.location=loc
    if b:bevel(o,b)
    return o
ICO_CACHE={}
def ell(name,loc,scale,m,c=CARVE,sub=2):
    key=(sub,m.name)
    if key not in ICO_CACHE:
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub,radius=1);proto=bpy.context.object;data=proto.data;data.materials.append(m)
        for p in data.polygons:p.use_smooth=True
        bpy.data.objects.remove(proto,do_unlink=True);ICO_CACHE[key]=data
    o=bpy.data.objects.new(name,ICO_CACHE[key]);c.objects.link(o);o.location=loc;o.scale=scale
    return o
def cylinder(name,loc,r,depth,m,c=CARVE,n=16,r2=None):
    r2=r if r2 is None else r2
    vv=[(rad*cos(i*tau/n),rad*sin(i*tau/n),z) for rad,z in [(r,-depth/2),(r2,depth/2)] for i in range(n)]
    ff=[tuple(range(n-1,-1,-1)),tuple(range(n,n*2))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
    o=mesh(name,vv,ff,m,c);o.location=loc;bevel(o,.018,2);return o
def tube(name,pts,r,m,c=CARVE,radii=None,res=3):
    cu=bpy.data.curves.new(name,'CURVE');cu.dimensions='3D';cu.resolution_u=16;cu.bevel_depth=r;cu.bevel_resolution=res
    sp=cu.splines.new('BEZIER');sp.bezier_points.add(len(pts)-1)
    for i,(p,co) in enumerate(zip(sp.bezier_points,pts)):
        p.co=co;p.handle_left_type='AUTO';p.handle_right_type='AUTO'
        if radii:p.radius=radii[i]
    o=bpy.data.objects.new(name,cu);c.objects.link(o);o.data.materials.append(m);return o
def beam(name,a,b,w,d,m,c=ARCH):
    a,b=Vector(a),Vector(b);o=box(name,(a+b)/2,(w,d,(b-a).length),m,c,.025);o.rotation_euler=(b-a).to_track_quat('Z','Y').to_euler();return o
def simple(name,color,rough=.6,metal=0):
    m=bpy.data.materials.new(name);m.diffuse_color=(*color,1);m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*color,1);p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal;return m
def weather(name,dark,light,scale=3,rough=.75,bump=.16,wood=False):
    m=simple(name,light,rough);n=m.node_tree.nodes;l=m.node_tree.links;p=n.get('Principled BSDF')
    tc=n.new('ShaderNodeTexCoord');mapping=n.new('ShaderNodeVectorMath');mapping.operation='MULTIPLY';mapping.inputs[1].default_value=(3,3,.35) if wood else (1,1,1);l.new(tc.outputs['Object'],mapping.inputs[0])
    noise=n.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=scale;noise.inputs['Detail'].default_value=5;noise.inputs['Roughness'].default_value=.76;l.new(mapping.outputs['Vector'],noise.inputs['Vector'])
    ramp=n.new('ShaderNodeValToRGB');ramp.color_ramp.elements[0].position=.21;ramp.color_ramp.elements[0].color=(*dark,1);ramp.color_ramp.elements[1].position=.79;ramp.color_ramp.elements[1].color=(*light,1);l.new(noise.outputs['Fac'],ramp.inputs[0]);l.new(ramp.outputs[0],p.inputs['Base Color'])
    fine=n.new('ShaderNodeTexNoise');fine.inputs['Scale'].default_value=44 if not wood else 13;fine.inputs['Detail'].default_value=3;l.new(mapping.outputs[0],fine.inputs['Vector'])
    bn=n.new('ShaderNodeBump');bn.inputs['Strength'].default_value=bump;bn.inputs['Distance'].default_value=.045;l.new(fine.outputs['Fac'],bn.inputs['Height']);l.new(bn.outputs[0],p.inputs['Normal'])
    rr=n.new('ShaderNodeMapRange');rr.inputs['To Min'].default_value=max(.05,rough-.18);rr.inputs['To Max'].default_value=min(.98,rough+.12);l.new(noise.outputs['Fac'],rr.inputs[0]);l.new(rr.outputs[0],p.inputs['Roughness'])
    return m
stone=weather('Limestone | centuries of rain',(.10,.125,.102),(.39,.415,.34),2.5,.68,.32)
lightstone=weather('Carved relief | pale worn edges',(.22,.255,.195),(.56,.575,.43),4,.71,.25)
darkstone=weather('Basalt | damp joints',(.035,.052,.046),(.17,.20,.164),3,.48,.32)
stepmats=[weather('Wet flagstone %02d'%i,(.065+i*.012,.083+i*.012,.069+i*.010),(.26+i*.018,.29+i*.016,.245+i*.014),3,.33+i*.04,.28) for i in range(5)]
wood=weather('Cedar | faded black lacquer',(.022,.03,.027),(.14,.16,.118),3,.57,.3,True)
woodlight=weather('Timber | exposed grain',(.055,.065,.045),(.26,.25,.162),3,.64,.3,True)
red=weather('Oxidized red-brown lacquer',(.063,.034,.019),(.22,.12,.064),4,.64,.14,True)
tiles=[weather('Celadon grey ceramic %02d'%i,(.035+i*.008,.067+i*.008,.061+i*.006),(.16+i*.015,.235+i*.015,.194+i*.012),4,.40+i*.025,.12) for i in range(5)]
bronze=weather('Old bronze | muted patina',(.06,.086,.054),(.32,.28,.14),5,.51,.13);bronze.node_tree.nodes.get('Principled BSDF').inputs['Metallic'].default_value=.42
ink=simple('Deep recess',(.012,.02,.017),.9)
mossmat=weather('Velvet moss',(.042,.083,.023),(.20,.265,.076),7,.95,.34)
bark=weather('Ancient bark',(.025,.033,.024),(.155,.18,.107),4,.92,.6,True)
mud=weather('Damp forest soil',(.03,.044,.028),(.11,.135,.075),2,.65,.42)
leafmats=[simple('Foliage | muted olive %02d'%i,c,.63) for i,c in enumerate([(.058,.094,.033),(.10,.153,.047),(.16,.215,.066),(.225,.275,.098),(.12,.175,.074)])]
for m in leafmats:
    p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Subsurface Weight'].default_value=.045
grassmats=[simple('Sedge %02d'%i,c,.85) for i,c in enumerate([(.15,.205,.07),(.26,.29,.12),(.35,.37,.17),(.11,.18,.05)])]
puddle=simple('Thin rainwater',(.13,.18,.146),.10,.4)
cloth=weather('Traveller | charcoal cloth',(.018,.026,.021),(.075,.097,.071),12,.9,.15)
ivorycloth=weather('Traveller | unbleached linen',(.20,.22,.169),(.48,.48,.365),10,.96,.18)
leather=weather('Traveller | oxblood leather',(.025,.015,.013),(.11,.051,.035),8,.55,.15)
hair=simple('Traveller | silver hair',(.60,.62,.52),.7);steel=simple('Sword | dark steel',(.18,.23,.21),.25,.78)

print('MATERIALS_READY',flush=True)
# Ground undulates gently around a worn central route.
def ground_z(x,y):return -.23+.12*sin(x*.45)*cos(y*.4)+.08*sin(y*.77+x*.2)
v=[];f=[];nx=75;ny=85
for j in range(ny):
    y=-23+j*.75
    for i in range(nx):
        x=-28+i*.75;v.append((x,y,ground_z(x,y)))
for j in range(ny-1):
    for i in range(nx-1):
        a=j*nx+i;f.append((a,a+1,a+1+nx,a+nx))
mesh('Forest floor',v,f,mud,GROUND,True)

def slab(name,x,y,z,sx,sy,h,m,c=GROUND):
    # Jittered eight-corner paving with shallow chipped edges.
    outline=[(-.48,-.35),(-.31,-.50),(.35,-.49),(.51,-.27),(.49,.33),(.30,.50),(-.34,.48),(-.51,.25)]
    vv=[]
    offsets=[random.uniform(-.065,.065) for _ in outline]
    for zz in [-h/2,h/2]:
        for k,(px,py) in enumerate(outline):vv.append((x+(px+offsets[k])*sx,y+(py+offsets[(k+3)%8])*sy,z+zz+random.uniform(-.012,.012)))
    ff=[tuple(range(7,-1,-1)),tuple(range(8,16))]+[(i,(i+1)%8,(i+1)%8+8,i+8) for i in range(8)]
    ob=mesh(name,vv,ff,m,c);bevel(ob,.025,2);return ob
for j in range(27):
    y=-19+j*.69;center=.52*sin(y*.32)
    for k in range(5):
        if random.random()<.09:continue
        x=center+(k-2)*.85+random.uniform(-.16,.16)
        slab('Uneven pilgrim flagstone',x,y+random.uniform(-.15,.15),ground_z(x,y)+.07,random.uniform(.7,1.03),random.uniform(.54,.84),.16,random.choice(stepmats))
for j in range(35):
    x=random.uniform(-4,4);y=random.uniform(-19,-1)
    ell('Rain pool',(x,y,ground_z(x,y)+.016),(random.uniform(.25,.9),random.uniform(.12,.47),.007),puddle,GROUND,2)

# Elevated masonry terrace, with a broad staircase and retaining walls.
DECK=4.15
box('Terrace core',(0,10,1.85),(19,13,4.4),darkstone,STAIR,.1)
for side in [-1,1]:
    for row in range(7):
        for j in range(15):
            x=side*(3.7+j*.53);y=3.85+random.uniform(-.045,.045);z=.22+row*.56
            box('Terrace ashlar',(x,y,z),(.51,.60,.52),random.choice([stone,darkstone]),STAIR,.04)
for j in range(10):
    for i in range(19):
        slab('Courtyard paving',(i-9)*.94,4.3+j*.98,DECK,.92,.96,.17,random.choice(stepmats),STAIR)
STEPS=20;rise=DECK/STEPS;run=.43;start=-4.1
for j in range(STEPS):
    y=start+j*run;z=(j+1)*rise
    box('Stair riser core',(0,y,z/2-.07),(6.3,run+.07,z+.10),darkstone,STAIR,.015)
    for k in range(6):slab('Worn stair tread',-2.625+k*1.05,y,z,1.055,run+.07,.14,random.choice(stepmats),STAIR)
    for side in [-1,1]:
        box('Stair cheek masonry',(side*3.36,y,z-.2),(.53,run+.08,.65),stone,STAIR,.035)
        if j%3==0:
            for s in range(3):ell('Moss on stair joint',(side*(2.8+random.random()*.35),y+random.uniform(-.2,.2),z+.065),(.13,.08,.025),mossmat,PLANTS,1)

def finial(x,y,z,s=1,c=STAIR):
    cylinder('Lotus collar',(x,y,z),.20*s,.10*s,lightstone,c)
    for k in range(8):
        a=k*tau/8
        o=ell('Lotus petal',(x+.105*s*cos(a),y+.105*s*sin(a),z+.11*s),(.065*s,.12*s,.20*s),lightstone,c,2);o.rotation_euler=(.28*sin(a),-.28*cos(a),a)
    ell('Lotus bud',(x,y,z+.26*s),(.13*s,.13*s,.24*s),lightstone,c,2)
def post(x,y,z,s=1,c=STAIR):
    box('Balustrade pedestal',(x,y,z+.09*s),(.51*s,.51*s,.18*s),stone,c)
    box('Balustrade upright',(x,y,z+.64*s),(.27*s,.27*s,1.02*s),stone,c)
    box('Balustrade cap',(x,y,z+1.18*s),(.43*s,.43*s,.12*s),lightstone,c)
    finial(x,y,z+1.28*s,s,c)
for side in [-1,1]:
    for j in [0,4,8,12,16,19]:post(side*3.35,start+j*run,(j+1)*rise)
    for h in [.40,.94]:beam('Sloping stone handrail',(side*3.35,start,rise+h),(side*3.35,start+19*run,20*rise+h),.19,.20,stone,STAIR)
    for k in range(5):post(side*(3.35+k*1.4),4.15,DECK,.88)
    for h in [.35,.82]:beam('Terrace stone rail',(side*3.35,4.15,DECK+h),(side*8.95,4.15,DECK+h),.15,.18,stone,STAIR)
    # Etched curved stone panels flank the stair.
    for j in range(19):
        y=start+j*run;z=(j+1)*rise
        for k in range(2):
            tube('Balustrade openwork',[(side*3.35,y,z+.44+k*.12),(side*3.35,y+.18,z+.55+k*.12),(side*3.35,y+.34,z+.52+k*.12)],.023,lightstone,STAIR,res=1)

print('GROUND_AND_STAIRS_READY',flush=True)
# Gatehouse: axial arched opening and a deep, panelled timber door.
FY=7.1;CY=9.6;BASE=DECK+.10;SPRING=9.55;RI=2.53;RO=3.32
for side in [-1,1]:
    box('Monumental gate pier',(side*3.62,CY,9.05),(2.04,5,9.75),stone,ARCH,.055)
    box('Pier stone footing',(side*3.62,CY,BASE+.16),(2.36,5.28,.36),lightstone,ARCH,.055)
    for z in [BASE+.5,13.55]:box('Pier cornice',(side*3.62,CY,z),(2.2,5.17,.25),lightstone,ARCH,.04)
box('Over-door lintel',(0,CY,13.62),(9.4,5,1.12),stone,ARCH,.04)
# Spandrel wedges exactly outside the rounded opening.
for side in [-1,1]:
    vv=[];ff=[];pts=[(side*RI*cos(i*pi/2/32),SPRING+RI*sin(i*pi/2/32)) for i in range(33)]
    for y in [FY+.04,FY+.9]:
        for x,z in pts:vv.extend([(x,y,z),(x,y,13.08)])
    L=66
    for i in range(32):
        a=i*2;ff.extend([(a,a+2,a+3,a+1),(a+L+1,a+L+3,a+L+2,a+L)])
    mesh('Stone arch spandrel',vv,ff,stone,ARCH)
for i in range(23):
    a0=i*pi/23+.004;a1=(i+1)*pi/23-.004;vv=[]
    for y in [FY-.26,FY+.24]:
        for r,a in [(RI,a0),(RO,a0),(RO,a1),(RI,a1)]:vv.append((r*cos(a),y,SPRING+r*sin(a)))
    ob=mesh('Arch radial carved block %02d'%i,vv,[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],lightstone,CARVE);bevel(ob,.035)
for side in [-1,1]:
    box('Arch jamb',(side*(RI+.22),FY-.02,(BASE+SPRING)/2),(.44,.58,SPRING-BASE),lightstone,CARVE)
    for z in [BASE+.30,SPRING-.12]:box('Arch impost',(side*(RI+.25),FY-.09,z),(.66,.73,.21),lightstone,CARVE)
for radius in [RI+.06,RI+.18,RO-.07]:tube('Arch moulding',[(radius*cos(i*pi/96),FY-.34,SPRING+radius*sin(i*pi/96)) for i in range(97)],.045,lightstone,CARVE,res=2)
# Engraved botanical scrolls trace the curved border and straight jambs.
for i in range(19):
    a=(i+.5)*pi/19;cx=2.94*cos(a);cz=SPRING+2.94*sin(a)
    pts=[]
    for j in range(35):
        t=j/34;theta=t*tau*1.45;r=.29*(1-t)+.02
        px=r*cos(theta);pz=r*sin(theta)
        pts.append((cx+px*cos(a)-pz*sin(a),FY-.36,cz+px*sin(a)+pz*cos(a)))
    tube('Arch cloud-scroll relief',pts,.036,stone,CARVE,res=2)
    for direction in [-1,1]:
        ob=ell('Carved acanthus lobe',(cx+.19*cos(a),FY-.36,cz+.19*sin(a)),(.065,.045,.18),lightstone,CARVE,2);ob.rotation_euler.y=-a+direction*.6
for side in [-1,1]:
    for j in range(9):
        x=side*(RI+.22);z=BASE+.55+j*.5
        tube('Jamb vine relief',[(x+.13*sin(t*tau),FY-.345,z+t*.5) for t in [i/20 for i in range(21)]],.027,stone,CARVE,res=2)
        ob=ell('Jamb leaf carving',(x+.12*side,FY-.37,z+.24),(.065,.04,.14),stone,CARVE);ob.rotation_euler.y=side*.5
# Guardians are sculpted relief, not texture decals.
def guardian(x,y,z,s=1):
    ell('Guardian lion face',(x,y,z),(.63*s,.19*s,.58*s),stone,CARVE,3)
    for side in [-1,1]:
        ell('Guardian cheek',(x+side*.34*s,y-.15*s,z-.08*s),(.25*s,.13*s,.26*s),lightstone,CARVE,2)
        ell('Guardian sunken eye',(x+side*.24*s,y-.185*s,z+.14*s),(.16*s,.07*s,.115*s),ink,CARVE,2)
        ell('Guardian eye pearl',(x+side*.24*s,y-.24*s,z+.14*s),(.065*s,.04*s,.065*s),lightstone,CARVE,2)
        tube('Guardian fierce brow',[(x+side*.06*s,y-.23*s,z+.23*s),(x+side*.27*s,y-.26*s,z+.31*s),(x+side*.48*s,y-.16*s,z+.24*s)],.095*s,lightstone,CARVE)
        tube('Guardian curling horn',[(x+side*.4*s,y,z+.35*s),(x+side*.65*s,y+.02*s,z+.64*s),(x+side*.46*s,y+.01*s,z+.82*s)],.13*s,lightstone,CARVE,[1,.65,.03])
        tube('Guardian moustache',[(x+side*.06*s,y-.32*s,z-.09*s),(x+side*.30*s,y-.32*s,z-.24*s),(x+side*.48*s,y-.20*s,z-.02*s)],.055*s,lightstone,CARVE)
        for j in range(4):tube('Guardian mane',[(x+side*.43*s,y+.02*s,z+(.3-j*.19)*s),(x+side*(.76-j*.05)*s,y-.03*s,z+(.25-j*.21)*s),(x+side*.55*s,y,z+(.02-j*.2)*s)],.065*s,lightstone,CARVE,[1,.8,.04])
    ell('Guardian broad nose',(x,y-.28*s,z),(.19*s,.14*s,.14*s),lightstone,CARVE,2)
    tube('Guardian mouth',[(x-.28*s,y-.24*s,z-.29*s),(x,y-.28*s,z-.35*s),(x+.28*s,y-.24*s,z-.29*s)],.06*s,ink,CARVE)
    for xx in [-.19,-.07,.07,.19]:box('Guardian tooth',(x+xx*s,y-.29*s,z-.29*s),(.075*s,.09*s,.1*s),lightstone,CARVE,.014)
guardian(0,FY-.37,12.91,.85)
for side in [-1,1]:
    # Larger cloud reliefs fill the spandrels in the reference's ornamental spirit.
    cx=side*2.76;cz=12.57
    for j in range(3):
        points=[]
        for k in range(46):
            t=k/45;a=t*tau*1.2;r=(.36-j*.035)*(1-t)+.02
            points.append((cx+side*(r*cos(a)+j*.16),FY-.11,cz+r*sin(a)+j*.21))
        tube('Spandrel cloud relief',points,.035,lightstone,CARVE,res=2)
    # Discontinuous hairline cracks avoid uniformly pristine concrete walls.
    for j in range(5):
        cx=side*random.uniform(3.12,4.44);zz=random.uniform(5.6,12.8)
        tube('Stone hairline fracture',[(cx,FY-.011,zz),(cx+.06,FY-.012,zz-.22),(cx-.025,FY-.012,zz-.41),(cx+.025,FY-.012,zz-.58)],.005,darkstone,CARVE,res=1)
# Recessed door: heavy stiles, nested panels, studs and ring handles.
doorY=8.00
box('Deep doorway shadow',(0,doorY+.37,8),(5.08,.14,7.75),ink,ARCH,.0)
for side in [-1,1]:
    x=side*1.19
    box('Great cedar door leaf',(x,doorY,7.73),(2.33,.25,7.12),wood,ARCH)
    for xx in [x-1.0,x+1.0]:box('Door vertical stile',(xx,doorY-.16,7.73),(.16,.11,6.95),woodlight,ARCH)
    for z in [4.38,7.48,11.06]:box('Door cross rail',(x,doorY-.17,z),(2.17,.12,.19),woodlight,ARCH)
    for z,h in [(5.91,2.58),(9.27,3.06)]:
        box('Inset cedar panel',(x,doorY-.145,z),(1.77,.06,h),wood,ARCH)
        for inset in [0,.12]:
            for xx in [x-.85+inset,x+.85-inset]:box('Panel edge carving',(xx,doorY-.19,z),(.027,.024,h-inset*2),woodlight,CARVE,.008)
            for zz in [z-h/2+inset,z+h/2-inset]:box('Panel edge carving',(x,doorY-.19,zz),(1.72-inset*2,.024,.027),woodlight,CARVE,.008)
    for zz in [4.55,5.2,5.85,6.5,7.15,7.8,8.45,9.1,9.75,10.4,10.95]:
        for xx in [x-1.01,x+1.01]:ell('Bronze door nail',(xx,doorY-.235,zz),(.045,.035,.045),bronze,CARVE,1)
    hx=side*.36;hz=7.23
    guardian(hx,doorY-.27,hz,.24)
    tube('Heavy door ring',[(hx+.135*cos(i*tau/48),doorY-.38,hz-.19+.16*sin(i*tau/48)) for i in range(49)],.032,bronze,CARVE)
    # Chinese geometric lattice beneath the arch.
    for j in range(6):
        for k in range(4):
            xx=x-.72+k*.48;zz=9.48+j*.21
            tube('Door lattice lozenge',[(xx,doorY-.20,zz+.10),(xx+.20,doorY-.20,zz),(xx,doorY-.20,zz-.10),(xx-.20,doorY-.20,zz),(xx,doorY-.20,zz+.1)],.015,woodlight,CARVE,res=1)
# Original, readable inscriptions rather than copying uncertain reference text.
fontpath=Path('C:/Windows/Fonts/simkai.ttf');font=bpy.data.fonts.load(str(fontpath)) if fontpath.exists() else None
def textobj(text,name,loc,size,m):
    cu=bpy.data.curves.new(name,'FONT');cu.body=text;cu.align_x='CENTER';cu.align_y='CENTER';cu.size=size;cu.extrude=.006;cu.bevel_depth=.0015
    if font:cu.font=font
    o=bpy.data.objects.new(name,cu);CARVE.objects.link(o);o.location=loc;o.rotation_euler=(pi/2,0,0);o.data.materials.append(m);return o
for side,words in [(-1,'山靜聽松雨'),(1,'雲深隱古門')]:
    x=side*3.81;box('Vertical inscription panel',(x,FY-.10,9.26),(.59,.14,5.65),red,CARVE,.03)
    for j,ch in enumerate(words):textobj(ch,'Inscription · '+ch,(x,FY-.186,11.38-j*.88),.47,bronze)
box('Temple name plaque',(0,FY-.22,13.91),(2.86,.18,.63),wood,CARVE,.04)
textobj('隱 松 觀','Temple plaque',(0,FY-.33,13.91),.40,bronze)

print('GATE_AND_CARVING_READY',flush=True)
# Roof constructor: each cylindrical ceramic tile is real geometry, batched.
def roof(name,cx,cy,base,hw,hd,rise,up=.45,quality=1):
    ridge=max(.1,hw-hd*.8)
    def surface(face,u,t):
        z=base+rise*(1-t)**1.18+up*t**7+.29*abs(u)**6*t**3
        if face<2:return Vector((cx+u*(ridge+(hw-ridge)*t),cy+(-1 if face==0 else 1)*hd*t,z))
        return Vector((cx+(-1 if face==2 else 1)*(ridge+(hw-ridge)*t),cy+u*hd*t,z))
    batches=[([],[]) for _ in tiles]
    for face in range(4):
        columns=max(8,int((hw*2 if face<2 else hd*2)/.25*quality));rows=max(5,int(hd/.30*quality))
        # Dark continuous substrate closes the seams.
        vv=[];ff=[]
        for j in range(21):
            for i in range(31):vv.append(tuple(surface(face,-1+i/15,j/20)-Vector((0,0,.055))))
        for j in range(20):
            for i in range(30):a=j*31+i;ff.append((a,a+1,a+32,a+31))
        mesh(name+' | timber roof substrate',vv,ff,wood,ROOF,True)
        for j in range(rows):
            t0=max(.004,j/rows);t1=min(1,(j+1.13)/rows)
            for i in range(columns):
                if face>=2 and j==0:continue
                u0=-1+2*i/columns;u1=-1+2*(i+1)/columns
                bucket=random.randrange(len(tiles));vv,ff=batches[bucket];off=len(vv)
                for a in range(3):
                    t=t0+(t1-t0)*a/2
                    for b in range(7):
                        q=b/6;u=u0+(u1-u0)*q;p=surface(face,u,t)
                        p.z+=.065*sin(q*pi)+.018*(1-a/2);vv.append(tuple(p))
                for a in range(2):
                    for b in range(6):k=off+a*7+b;ff.append((k,k+1,k+8,k+7))
        # Exposed rafter ends and a scalloped row of fired tile end caps.
        count=max(10,int((hw*2 if face<2 else hd*2)/.31))
        for i in range(count):
            u=-1+(i+.5)*2/count;p=surface(face,u,1);q=surface(face,u,.77)
            beam(name+' | exposed eave rafter',p-Vector((0,0,.20)),q-Vector((0,0,.20)),.11,.14,woodlight,ROOF)
            ell(name+' | ceramic eave end',p+Vector((0,0,.025)),(.092,.092,.082),tiles[2],ROOF,1)
    for i,(vv,ff) in enumerate(batches):mesh(name+' | individual ceramic tiles '+str(i),vv,ff,tiles[i],ROOF,True)
    # Ridges turn upward sharply; narrow highlight bands catch the overcast sky.
    tube(name+' | main ridge',[(cx-ridge-.25,cy,base+rise+.17),(cx,cy,base+rise+.18),(cx+ridge+.25,cy,base+rise+.17)],.16,tiles[2],ROOF)
    for sx in [-1,1]:
        for sy in [-1,1]:
            pts=[(cx+sx*(ridge+(hw-ridge)*t),cy+sy*hd*t,base+rise*(1-t)**1.18+up*t**7+.29*t**3+.10) for t in [j/30 for j in range(31)]]
            tube(name+' | hip ridge',pts,.105,tiles[1],ROOF)
            p=Vector(pts[-1]);tube(name+' | swept swallow-tail',[(p.x-sx*.32,p.y-sy*.25,p.z-.04),tuple(p),(p.x+sx*.48,p.y+sy*.35,p.z+.53),(p.x+sx*.54,p.y+sy*.36,p.z+.78)],.10,tiles[2],ROOF,[1.1,1,.6,.02])
    for sx in [-1,1]:
        x=cx+sx*ridge;z=base+rise
        tube(name+' | ridge dragon silhouette',[(x-sx*.18,cy,z+.13),(x+sx*.4,cy,z+.35),(x+sx*.59,cy,z+.94),(x+sx*.30,cy,z+1.17),(x+sx*.14,cy,z+.86)],.17,tiles[2],ROOF,[1,.9,.7,.37,.02])
        for j in range(4):ell(name+' | ridge dragon scales',(x+sx*(.23+j*.07),cy,z+.44+j*.13),(.15,.13,.07),tiles[1],ROOF,1)
    return base+rise

# Upper tower, lattice windows, balcony and deep dougong bracket stacks.
for x in [-3.95,-2,0,2,3.95]:
    for y in [6.6,11.8]:
        cylinder('Upper cedar column',(x,y,16.30),.16,4.35,wood,ARCH,16)
        for k in range(4):
            z=18.02+k*.19
            box('Dougong transverse arm',(x,y,z),(.48+k*.25,.22,.17),woodlight,ROOF,.025)
            box('Dougong projecting arm',(x,y-.12*k,z+.08),(.20,.49+k*.28,.16),wood,ROOF,.02)
            for side in [-1,1]:box('Dougong bearing block',(x+side*(.18+k*.1),y,z+.12),(.18,.30,.15),woodlight,ROOF,.018)
for z in [14.55,15.05,18.15]:box('Tower ring beam',(0,9.2,z),(8.7,5.8,.30),woodlight,ARCH)
box('Upper storey shadow',(0,9.5,16.55),(7.9,4.8,3.0),ink,ARCH,.0)
for side in [-1,1]:
    for j in range(4):
        x=side*(.53+j*.92)
        box('Upper window frame',(x,6.80,16.52),(.86,.15,2.38),wood,ARCH)
        for k in range(4):box('Window upright lattice',(x-.32+k*.21,6.70,16.52),(.035,.08,2.21),woodlight,ARCH,.007)
        for k in range(9):box('Window cross lattice',(x,6.68,15.46+k*.26),(.78,.08,.033),woodlight,ARCH,.007)
box('Balcony deck',(0,5.91,14.49),(9.8,1.8,.32),woodlight,ARCH,.05)
for x in [-4.7+i*.78 for i in range(13)]:
    box('Balcony post',(x,5.13,15.04),(.17,.17,1.08),woodlight,ARCH)
    ell('Balcony post cap',(x,5.13,15.65),(.16,.16,.17),stone,ARCH,2)
for z in [14.76,15.31]:box('Balcony railing',(0,5.13,z),(9.5,.13,.13),woodlight,ARCH)
for i in range(36):box('Balcony lattice spindle',(-4.6+i*.26,5.13,15.03),(.055,.09,.46),wood,ARCH,.008)
roof('Great hip roof',0,9.15,18.58,6.35,4.5,2.42,.65)
# Low side halls suggest a larger temple complex beyond the gate.
for side in [-1,1]:
    cx=side*7.9
    box('Side hall plaster wall',(cx,11.7,7),(5.9,7,5.6),stone,ARCH,.08)
    for x in [cx-2.6,cx,cx+2.6]:
        cylinder('Side hall cedar column',(x,8.0,7.09),.22,5.66,wood,ARCH)
        for k in range(3):box('Side hall brackets',(x,7.93-k*.12,9.53+k*.19),(.45+k*.2,.56+k*.22,.18),woodlight,ROOF)
    for x in [cx-1.35,cx+1.35]:
        box('Hall window shadow',(x,8.12,7.44),(1.8,.1,2.0),ink,ARCH)
        for k in range(7):box('Hall lattice',(x-.78+k*.26,8.02,7.44),(.046,.09,1.93),woodlight,ARCH,.008)
        for k in range(7):box('Hall lattice',(x,8.00,6.52+k*.30),(1.70,.09,.047),woodlight,ARCH,.008)
    roof('Side hall roof',cx,11.35,10.02,4.08,4.5,1.77,.44,.85)

print('ROOFS_READY',flush=True)
# A library of organic lanceolate leaves batched into a few meshes.
class LeafBatch:
    def __init__(self,name,mats,c):self.name=name;self.mats=mats;self.c=c;self.v=[];self.f=[];self.idx=[]
    def leaf(self,base,tip,width,mi=0,bend=.05):
        base,tip=Vector(base),Vector(tip);axis=tip-base;side=axis.cross(Vector((0,0,1)))
        if side.length<.0001:side=Vector((1,0,0))
        side.normalize();off=len(self.v)
        # The raised midrib and curled edges make leaves readable in grazing light.
        for j in range(5):
            t=j/4;center=base+axis*t+Vector((0,0,bend*sin(t*pi)))
            w=width*sin(pi*t)**.8
            for k in [-1,0,1]:self.v.append(tuple(center+side*w*k+Vector((0,0,-abs(k)*width*.17))))
        for j in range(4):
            for k in range(2):a=off+j*3+k;self.f.append((a,a+1,a+4,a+3));self.idx.append(mi)
    def finish(self):
        ob=mesh(self.name,self.v,self.f,self.mats,self.c,True)
        for p,i in zip(ob.data.polygons,self.idx):p.material_index=i
        return ob
leaves=LeafBatch('Individual broad leaves | trees',leafmats,TREES)
def leaf_cluster(center,r=1,count=45):
    center=Vector(center)
    for _ in range(count):
        a=random.random()*tau;rr=r*random.random()**.5;z=random.uniform(-.3,.4)*r
        b=center+Vector((rr*cos(a),rr*sin(a),z));direction=Vector((cos(a+.4),sin(a+.4),random.uniform(-.5,.7)))
        length=random.uniform(.25,.60)*min(1.3,r+.3)
        leaves.leaf(b,b+direction*length,length*.20,random.randrange(5),length*.17)
def tree(name,base,scale=1,side=1):
    x,y,z=base;s=scale
    trunk=[(x,y,z),(x-side*.40*s,y+.16*s,z+1.9*s),(x+side*.12*s,y+.38*s,z+4.1*s),(x+side*.56*s,y+.17*s,z+6.3*s),(x+side*.22*s,y+.34*s,z+8.2*s)]
    tube(name+' | twisted trunk',trunk,.56*s,bark,TREES,[1.3,1.05,.78,.48,.10],4)
    for j in range(7):
        a=j*tau/7;end=(x+cos(a)*1.8*s,y+sin(a)*1.6*s,z-.12)
        tube(name+' | exposed root',[(x,y,z+.65*s),(x+cos(a)*.65*s,y+sin(a)*.6*s,z+.12),end],.18*s,bark,TREES,[1.5,.9,.03],3)
    # Trunk fluting and scars are modeled, supplementing procedural bump.
    for j in range(11):
        a=j*tau/11;pts=[(xx+cos(a)*r*.52*s,yy+sin(a)*r*.52*s,zz) for (xx,yy,zz),r in zip(trunk,[1.15,.94,.69,.41,.08])]
        tube(name+' | bark flute',pts,.025*s,woodlight,TREES,[1,.8,.6,.3,.01],2)
    def split(a,vec,length,radius,depth):
        a=Vector(a);vec=Vector(vec).normalized();b=a+vec*length;mid=a+vec*length*.53+Vector((0,0,-length*.14))
        tube(name+' | tapering bough',[a,mid,b],radius,bark,TREES,[1,.70,.28],3 if depth>1 else 2)
        if depth==0:
            leaf_cluster(b,length*.65+ .25,40);return
        for k in range(3):
            v=vec+Vector((random.uniform(-.85,.85),random.uniform(-.8,.8),random.uniform(-.05,.55)))
            split(b,v,length*random.uniform(.54,.70),radius*.48,depth-1)
    for j in range(6):
        a=trunk[2 if j<2 else 3];theta=j*2.15
        vec=(cos(theta)*1.25,sin(theta)*.85,random.uniform(.18,.48))
        split(a,vec,random.uniform(2,3.3)*s,.20*s,2)
    leaf_cluster(trunk[-1],1.25*s,100)
tree('Left sentinel tree',(-7.7,-.4,ground_z(-7.7,-.4)),1.32,-1)
tree('Right framing tree',(9.0,-.8,ground_z(9.0,-.8)),1.35,1)
tree('Courtyard tree',(-10,14,DECK),.83,-1)
tube('Right tree | sweeping high branch',[(9.5,-.3,7.1),(10,.1,11.3),(8.2,1.1,14.8),(5.0,2.4,17.2),(1.5,4.4,18.65)],.30,bark,TREES,[1,.87,.60,.32,.03],4)
for cx,cy,cz in [(8.4,1,14.9),(6.4,1.9,16.4),(4.4,2.9,17.7),(2.2,4,18.5)]:
    for j in range(3):
        a=j*2.4;tip=(cx+cos(a)*1.3,cy+sin(a),cz+random.uniform(-.4,.5))
        tube('High canopy twig',[(cx,cy,cz),tip],.035,bark,TREES,[1,.05],2)
        leaf_cluster(tip,.9,70)
leaves.finish()

# Ivy clings to piers and retaining stones without filling the doorway.
ivy=LeafBatch('Ivy on ancient masonry',leafmats,PLANTS)
for side in [-1,1]:
    for j in range(6):
        x=side*(4.25+random.uniform(-.3,.5));z0=BASE+random.uniform(-.1,1);length=random.uniform(2,5.6)
        pts=[]
        for k in range(16):
            z=z0+k/15*length;xx=x+.13*sin(k*.9+j);pts.append((xx,FY-.24,z))
            a=Vector((xx,FY-.3,z));b=a+Vector((side*random.uniform(-.4,.4),-.08,random.uniform(.10,.26)))
            ivy.leaf(a,b,.11,random.randrange(5),.01)
        tube('Climbing ivy stem',pts,.013,bark,PLANTS,res=1)
ivy.finish()

fern=LeafBatch('Fern pinnae | individual geometry',leafmats,PLANTS)
def make_fern(x,y,z,s):
    for j in range(7):
        a=j*tau/7+random.random()*.3;length=s*random.uniform(.75,1.2);pts=[]
        for k in range(9):
            t=k/8;pts.append((x+cos(a)*length*t,y+sin(a)*length*t,z+s*(.2*t+.65*sin(t*pi*.8))))
        tube('Fern rachis',pts,.012*s,leafmats[2],PLANTS,res=1)
        for k in range(1,14):
            t=k/14;c=Vector((x+cos(a)*length*t,y+sin(a)*length*t,z+s*(.2*t+.65*sin(t*pi*.8))))
            for side in [-1,1]:
                l=.25*s*sin(pi*t)**.7;d=Vector((cos(a+side*1.05)*l,sin(a+side*1.05)*l,.035*s))
                fern.leaf(c,c+d,l*.19,random.choice([1,2,3]),.025*s)
for _ in range(95):
    y=random.uniform(-17,5);x=random.choice([-1,1])*random.uniform(3.4,10.5)
    if -4<y<5 and abs(x)<4.1:continue
    make_fern(x,y,ground_z(x,y),random.uniform(.40,1.03))
for x,y in [(4.5,5.7),(-5.3,5.2),(5,7.1)]:make_fern(x,y,DECK,1.1)
fern.finish()

blades=LeafBatch('Wind-bent sedge | ground cover',grassmats,PLANTS)
for _ in range(1700):
    y=random.uniform(-21,12);x=random.uniform(-15,15)
    if abs(x)<2.3 and y<-3.8:continue
    if y>-4.6 and abs(x)<4:continue
    if y>3.8 and abs(x)<10:continue
    z=ground_z(x,y)
    for j in range(random.randint(5,10)):
        a=random.random()*tau;l=random.uniform(.28,.95);b=Vector((x+random.uniform(-.1,.1),y+random.uniform(-.1,.1),z))
        blades.leaf(b,b+Vector((cos(a)*l*.53,sin(a)*l*.53,l*.69)),random.uniform(.018,.04),random.randrange(4),l*.15)
blades.finish()
for i in range(130):
    y=random.uniform(-18,7);x=random.choice([-1,1])*random.uniform(3.8,14);s=random.uniform(.2,1.3)
    o=ell('Mossy roadside boulder',(x,y,ground_z(x,y)+s*.23),(s,s*.73,s*.48),stone,GROUND,2)
    o.rotation_euler.z=random.random()*tau
    if i%2==0:ell('Rock moss cushion',(x-.1,y,ground_z(x,y)+s*.61),(s*.76,s*.52,.065),mossmat,PLANTS,2)

print('VEGETATION_READY',flush=True)
# Stone lanterns: hexagonal windows, miniature upturned roofs and lotus finials.
warm=simple('Lantern | dim amber',(.48,.21,.05),.5)
bs=warm.node_tree.nodes.get('Principled BSDF');bs.inputs['Emission Color'].default_value=(1,.40,.10,1);bs.inputs['Emission Strength'].default_value=.8
def lantern(x,y,z,s=1):
    for r,h,zz in [(.56,.20,.10),(.41,.13,.26),(.25,1.1,.84),(.40,.14,1.43),(.51,.13,1.56)]:cylinder('Stone lantern pedestal',(x,y,z+zz*s),r*s,h*s,stone,PROPS,8)
    cylinder('Lantern chamber darkness',(x,y,z+1.98*s),.30*s,.72*s,ink,PROPS,6)
    for i in range(6):
        a=i*tau/6
        beam('Lantern stone window mullion',(x+.34*s*cos(a),y+.34*s*sin(a),z+1.62*s),(x+.34*s*cos(a),y+.34*s*sin(a),z+2.32*s),.075*s,.075*s,lightstone,PROPS)
    cylinder('Lantern ember',(x,y,z+1.96*s),.14*s,.4*s,warm,PROPS,8)
    # Radially swept hexagonal cap has a double cornice.
    vv=[];ff=[];count=48
    for r,zz in [(.14,2.83),(.36,2.56),(.68,2.40),(.77,2.49),(.75,2.36)]:
        for i in range(count):a=i*tau/count;rr=r/(max(abs(cos((a+pi/6)%(pi/3)-pi/6)),.8));vv.append((x+rr*s*cos(a),y+rr*s*sin(a),z+zz*s))
    for j in range(4):
        for i in range(count):a=j*count+i;b=j*count+(i+1)%count;ff.append((a,b,b+count,a+count))
    mesh('Lantern swept stone roof',vv,ff,stone,PROPS,True)
    finial(x,y,z+2.83*s,s*.8,PROPS)
    for i in range(4):
        a=random.random()*tau;ell('Lantern moss',(x+.48*s*cos(a),y+.48*s*sin(a),z+2.45*s),(.21*s,.15*s,.04*s),mossmat,PROPS,2)
for x,y,z,s in [(-5.3,-5.1,0,1.2),(5.6,-1.3,0,1.12),(-4.25,5.2,DECK,.82),(4.3,5.2,DECK,.82),(-7.2,-12,0,.65)]:lantern(x,y,z,s)

# Two original scale figures. The front traveller is seen mostly from behind.
def robe(name,cx,cy,z,h,rx,ry,m,c=FIGURE,twist=0):
    vv=[];ff=[];N=64;R=20
    for j in range(R):
        t=j/(R-1);zz=z+h*t
        for i in range(N):
            a=i*tau/N+twist*t;fold=(.05*sin(a*14+t*1.7)+.023*sin(a*23-t))*sin(pi*t*.8+.2)
            factor=1-.52*t+.05*sin(t*pi);xx=(rx*factor+fold)*cos(a);yy=(ry*factor+fold*.6)*sin(a)
            hem=.055*sin(a*7)+.03*sin(a*13) if j==0 else 0
            vv.append((cx+xx,cy+yy,zz+hem))
    for j in range(R-1):
        for i in range(N):a=j*N+i;b=j*N+(i+1)%N;ff.append((a,b,b+N,a+N))
    o=mesh(name,vv,ff,m,c,True);sol=o.modifiers.new('Cloth thickness','SOLIDIFY');sol.thickness=.025;return o
def traveller(x,y,z,s=1,detailed=True):
    def p(a,b,c):return (x+a*s,y+b*s,z+c*s)
    for side in [-1,1]:
        ell('Traveller boot',p(side*.17,.025,.19),(.12*s,.23*s,.19*s),leather,FIGURE,2)
        beam('Traveller lower leg',p(side*.17,0,.3),p(side*.15,.02,.9),.16*s,.18*s,cloth,FIGURE)
    robe('Traveller long pleated coat',x,y,z+.45*s,1.12*s,.49*s,.32*s,cloth)
    ell('Traveller torso',p(0,0,1.65),(.34*s,.22*s,.42*s),cloth,FIGURE,3)
    for side in [-1,1]:
        a=p(side*.29,0,1.87);b=p(side*.43,-.03,1.40);c=p(side*.45,.03,1.05)
        tube('Traveller linen sleeve',[a,b,c],.14*s,ivorycloth if detailed else cloth,FIGURE,[1.25,.94,.67],4)
        ell('Traveller gloved hand',p(side*.45,.025,1.01),(.082*s,.081*s,.12*s),leather,FIGURE,2)
        for k in range(4):tube('Sleeve cuff wrapping',[p(side*.43-.08,.03,1.2+k*.038),p(side*.43,-.1,1.2+k*.038),p(side*.43+.08,.03,1.2+k*.038)],.013*s,leather,FIGURE,res=1)
    cylinder('Traveller neck',p(0,0,2.03),.095*s,.18*s,ivorycloth,FIGURE)
    ell('Traveller head',p(0,.012,2.22),(.16*s,.17*s,.215*s),ivorycloth,FIGURE,3)
    ell('Traveller hair mass',p(0,-.016,2.30),(.185*s,.18*s,.18*s),hair if detailed else cloth,FIGURE,2)
    if detailed:
        for j in range(33):
            a=j*2.40;t=random.uniform(.25,1);root=Vector(p(.10*cos(a),.085*sin(a),2.43))
            end=Vector(p(.20*cos(a),.18*sin(a)-.04,2.24-random.random()*.08))
            mid=(root+end)/2+Vector((.04*cos(a)*s,.02*sin(a)*s,.06*s))
            tube('Silver hair sculpted lock',[root,mid,end],.028*s,hair,FIGURE,[1,.85,.02],2)
    # Belt, a diagonal baldric and the dark shoulder mantle establish the silhouette.
    tube('Traveller waist belt',[(x+.32*s*cos(i*tau/40),y+.225*s*sin(i*tau/40),z+1.45*s) for i in range(41)],.05*s,leather,FIGURE,res=2)
    tube('Traveller diagonal baldric',[p(-.24,-.19,1.93),p(.04,-.25,1.70),p(.29,-.17,1.47)],.045*s,leather,FIGURE,res=2)
    ell('Traveller right shoulder mantle',p(.20,-.045,1.95),(.27*s,.25*s,.14*s),cloth,FIGURE,2)
    for side in [-1,1]:
        box('Traveller belt pouch',p(side*.31,-.02,1.31),(.14*s,.15*s,.19*s),leather,FIGURE,.03*s)
    # A sheathed sword hangs obliquely from the right hand.
    a=Vector(p(.49,.04,1.03));b=Vector(p(.98,-.39,.24))
    beam('Traveller sword scabbard',a,b,.065*s,.045*s,wood,FIGURE)
    tube('Traveller sword steel edge',[a,b],.009*s,steel,FIGURE,res=1)
    handle=a+(a-b).normalized()*.21*s;beam('Traveller wrapped sword grip',a,handle,.054*s,.05*s,leather,FIGURE)
    guard=Vector((.11*s,.025*s,.055*s));beam('Traveller sword guard',a-guard,a+guard,.025*s,.025*s,bronze,FIGURE)
traveller(2.1,-9.3,ground_z(2.1,-9.3)+.10,1.20,True)
traveller(-.38,5.4,DECK+.1,.81,False)

print('PROPS_AND_TRAVELLERS_READY',flush=True)
# Forest silhouettes recede through volume; no billboard backgrounds.
backleaves=LeafBatch('Distant forest foliage',leafmats,BG)
for j in range(40):
    x=random.uniform(-30,30);y=random.uniform(22,39);h=random.uniform(12,22);r=random.uniform(.15,.36)
    tube('Distant tree trunk',[(x,y,-.1),(x+.3,y,h*.55),(x-.2,y,h)],r,bark,BG,[1,.6,.03],2)
    for k in range(6):
        zz=h*(.4+.085*k);a=k*2.4;length=(1-k*.11)*random.uniform(2,3.8)
        tip=(x+cos(a)*length,y+sin(a)*length,zz+1)
        tube('Distant forest branch',[(x,y,zz),tip],r*.32,bark,BG,[1,.05],1)
        for n in range(100):
            b=Vector(tip)+Vector((random.uniform(-1.4,1.4),random.uniform(-1.4,1.4),random.uniform(-.3,.4)))
            backleaves.leaf(b,b+Vector((random.uniform(-.8,.8),random.uniform(-.8,.8),.25)),.17,random.randrange(5),.08)
backleaves.finish()

# Color-managed overcast daylight, volumetric depth and low drifting ground mist.
scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.samples=40 if PREVIEW else 128;scene.cycles.use_denoising=True;scene.cycles.max_bounces=8;scene.cycles.volume_bounces=2
try:
    prefs=bpy.context.preferences.addons['cycles'].preferences;prefs.compute_device_type='OPTIX';prefs.get_devices()
    for d in prefs.devices:d.use=d.type=='OPTIX'
    if any(d.use for d in prefs.devices):scene.cycles.device='GPU'
except Exception as e:print('GPU fallback',e)
world=bpy.data.worlds.new('Pale clouded sky');world.use_nodes=True;scene.world=world
world.node_tree.nodes['Background'].inputs[0].default_value=(.54,.61,.52,1);world.node_tree.nodes['Background'].inputs[1].default_value=.46
wn=world.node_tree.nodes;wl=world.node_tree.links;wtc=wn.new('ShaderNodeTexCoord');wnoise=wn.new('ShaderNodeTexNoise');wnoise.inputs['Scale'].default_value=4.2;wnoise.inputs['Detail'].default_value=5;wnoise.inputs['Roughness'].default_value=.72;wl.new(wtc.outputs['Normal'],wnoise.inputs['Vector']);wr=wn.new('ShaderNodeValToRGB');wr.color_ramp.elements[0].position=.23;wr.color_ramp.elements[0].color=(.22,.28,.24,1);wr.color_ramp.elements[1].position=.75;wr.color_ramp.elements[1].color=(.73,.79,.71,1);wl.new(wnoise.outputs['Fac'],wr.inputs[0]);wl.new(wr.outputs[0],wn['Background'].inputs[0])
def light(name,kind,loc,target,energy,color,size=8):
    d=bpy.data.lights.new(name,kind);d.energy=energy;d.color=color
    if kind=='AREA':d.shape='DISK';d.size=size
    o=bpy.data.objects.new(name,d);ENV.objects.link(o);o.location=loc;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler();return o
light('Cloudbreak | left soft key','AREA',(-10,-4,25),(0,6,8),6500,(.84,.89,.72),9)
light('Open sky | broad front fill','AREA',(0,-14,16),(0,8,9),1300,(.66,.77,.72),15)
sun=light('Hazy sun','SUN',(-14,-5,24),(0,7,0),1.15,(.91,.93,.75));sun.data.angle=.20
light('Doorway reflected skylight','AREA',(0,5.8,8.8),(0,8.2,8),15,(.73,.83,.71),3)
volume=bpy.data.materials.new('Air | olive silver haze');volume.use_nodes=True;n=volume.node_tree.nodes;n.clear();out=n.new('ShaderNodeOutputMaterial');pv=n.new('ShaderNodeVolumePrincipled');pv.inputs['Density'].default_value=.009;pv.inputs['Color'].default_value=(.59,.67,.55,1);pv.inputs['Anisotropy'].default_value=.27;volume.node_tree.links.new(pv.outputs['Volume'],out.inputs['Volume'])
box('Atmospheric volume',(0,12,13),(76,76,38),volume,ENV,0)
mist=bpy.data.materials.new('Low mist | irregular ground wisps');mist.use_nodes=True;n=mist.node_tree.nodes;n.clear();l=mist.node_tree.links;out=n.new('ShaderNodeOutputMaterial');vol=n.new('ShaderNodeVolumePrincipled');vol.inputs['Color'].default_value=(.65,.71,.61,1);vol.inputs['Anisotropy'].default_value=.12
tc=n.new('ShaderNodeTexCoord');sep=n.new('ShaderNodeSeparateXYZ');l.new(tc.outputs['Generated'],sep.inputs[0]);r=n.new('ShaderNodeMapRange');r.inputs['From Min'].default_value=0;r.inputs['From Max'].default_value=1;r.inputs['To Min'].default_value=.095;r.inputs['To Max'].default_value=0;l.new(sep.outputs['Z'],r.inputs[0]);noise=n.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=.38;noise.inputs['Detail'].default_value=2;l.new(tc.outputs['Object'],noise.inputs['Vector']);mul=n.new('ShaderNodeMath');mul.operation='MULTIPLY';l.new(r.outputs[0],mul.inputs[0]);l.new(noise.outputs['Fac'],mul.inputs[1]);l.new(mul.outputs[0],vol.inputs['Density']);l.new(vol.outputs[0],out.inputs['Volume']);box('Ground mist volume',(0,5,1.0),(55,65,3),mist,ENV,0)

def camera(name,loc,target,lens):
    d=bpy.data.cameras.new(name);o=bpy.data.objects.new(name,d);ENV.objects.link(o);o.location=loc;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler();d.lens=lens;d.clip_end=250;return o
for name in ['Atmospheric volume','Ground mist volume']:
    bpy.data.objects[name].display_type='WIRE';bpy.data.objects[name].hide_select=True
hero=camera('01 | Pilgrim approach',(4.5,-28.0,5.8),(-.1,7.2,8.2),39)
detail=camera('02 | Carved portal',(5,-7.5,9.0),(0,7.2,10.1),47)
scene.camera=hero;scene.render.resolution_x=1200;scene.render.resolution_y=1800;scene.render.resolution_percentage=55 if PREVIEW else 100
scene.render.image_settings.file_format='PNG';scene.render.film_transparent=False
scene.view_settings.view_transform='AgX';scene.view_settings.look='AgX - Medium High Contrast';scene.view_settings.exposure=.35
scene.render.filepath=str(OUT/('approach_preview.png' if PREVIEW else 'mistbound_gate.png'))
scene['Title']='隱松觀 · Mistbound Gate';scene['Reference']='User supplied architectural painting (second reference), interpreted as a three-dimensional scene.';scene['Model notes']='Original modeled architecture, roofs, reliefs, plants and scale figures. Static scene; figures are unrigged.'
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            area.spaces.active.region_3d.view_perspective='CAMERA';area.spaces.active.shading.type='MATERIAL';area.spaces.active.overlay.show_overlays=False
# Cache previews as well, so cameras and lighting can be refined without rebuilding.
bpy.ops.file.pack_all();bpy.ops.wm.save_as_mainfile(filepath=str(OUT/('preview.blend' if PREVIEW else 'mistbound_gate.blend')))
report={'title':scene['Title'],'seed':SEED,'objects':len(scene.objects),'mesh_objects':sum(o.type=='MESH' for o in scene.objects),'base_mesh_polygons':sum(len(o.data.polygons) for o in scene.objects if o.type=='MESH'),'materials':len(bpy.data.materials),'blender':bpy.app.version_string,'preview':PREVIEW,'reference_image_embedded':False,'external_model_assets':False}
(OUT/('preview_report.json' if PREVIEW else 'scene_report.json')).write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8');print('SCENE_READY',report,flush=True)
bpy.ops.render.render(write_still=True)
if not PREVIEW and os.environ.get('TEMPLE_DETAIL','1')=='1':
    scene.camera=detail;scene.render.resolution_x=1440;scene.render.resolution_y=1440;scene.render.filepath=str(OUT/'carved_portal.png');bpy.ops.render.render(write_still=True)
print('TEMPLE_RENDER_COMPLETE',flush=True)
