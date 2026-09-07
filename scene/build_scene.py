"""Rebuild Windward Sanctuary in Blender. No external assets required."""
import bpy, math, random, os, json
from mathutils import Vector
from pathlib import Path

random.seed(29)
ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'output'
OUT.mkdir(exist_ok=True)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
for block in list(bpy.data.collections):
    if block.name != 'Collection': bpy.data.collections.remove(block)

def collection(name):
    c = bpy.data.collections.new(name); bpy.context.scene.collection.children.link(c); return c
LAND=collection('01 • Meadow & cliffs'); RUIN=collection('02 • Wind gate'); FLORA=collection('03 • Plants'); WATER=collection('04 • Water & magic'); DIST=collection('05 • Distant landscape'); LIGHT=collection('06 • Cameras & lighting')
def move(o,c):
    for old in list(o.users_collection): old.objects.unlink(o)
    c.objects.link(o); return o
def mat(name, color, rough=.75, metal=0, emission=0):
    m=bpy.data.materials.new(name); m.diffuse_color=(*color,1); m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF'); p.inputs['Base Color'].default_value=(*color,1); p.inputs['Roughness'].default_value=rough; p.inputs['Metallic'].default_value=metal
    if emission: p.inputs['Emission Color'].default_value=(*color,1); p.inputs['Emission Strength'].default_value=emission
    return m
grass=[mat('Meadow • '+str(i),c) for i,c in enumerate([(0.20,.40,.10),(.30,.51,.13),(.38,.57,.17),(.46,.63,.22),(.28,.46,.12)])]
stone=[mat('Weathered limestone • '+str(i),c) for i,c in enumerate([(.42,.46,.39),(.55,.58,.48),(.63,.65,.52),(.35,.40,.36)])]
cliffs=[mat('Cliff strata • '+str(i),c) for i,c in enumerate([(.20,.29,.28),(.26,.35,.31),(.32,.40,.34),(.40,.45,.35)])]
moss=mat('Soft moss',(.28,.43,.12)); gold=mat('Old bronze',(.63,.36,.10),.33,.65)
cyan=mat('Ancient turquoise light',(.05,.85,.72),.25,.2,3)
bark=mat('Warm cedar bark',(.23,.16,.075))
leaves=[mat('Sunlit foliage '+str(i),c) for i,c in enumerate([(.23,.39,.075),(.40,.56,.10),(.59,.68,.16),(.31,.49,.095)])]
pathmat=mat('Pale path',(.66,.61,.40)); white=mat('Ivory petals',(.95,.87,.59)); blue=mat('Blue meadow flowers',(.23,.48,.83)); orange=mat('Golden petals',(.95,.60,.10))
watermat=mat('Jade water',(.065,.38,.39),.19,.3); foam=mat('Water highlights',(.51,.90,.82),.25,0,.5)
def mesh(name,v,f,m,c):
    me=bpy.data.meshes.new(name); me.from_pydata(v,[],f); me.update(); o=bpy.data.objects.new(name,me); c.objects.link(o)
    for x in (m if isinstance(m,list) else [m]): me.materials.append(x)
    return o
def cube(name,loc,scale,m,c=RUIN,bevel=.08):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc); o=bpy.context.object; o.name=name; o.scale=scale; bpy.ops.object.transform_apply(location=False,rotation=False,scale=True); o.data.materials.append(m); move(o,c)
    if bevel: mod=o.modifiers.new('Worn edges','BEVEL'); mod.width=bevel; mod.segments=2; o.modifiers.new('Weighted normals','WEIGHTED_NORMAL')
    return o
def ico(name,loc,scale,m,c=LAND,sub=1):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub,radius=1,location=loc); o=bpy.context.object; o.name=name; o.scale=scale; o.data.materials.append(m); move(o,c); return o
def cyl(name,loc,r,depth,m,c=RUIN,vertices=12):
    bpy.ops.mesh.primitive_cylinder_add(vertices=vertices,radius=r,depth=depth,location=loc); o=bpy.context.object; o.name=name; o.data.materials.append(m); move(o,c); return o
def branch(a,b,r1,r2,m=bark,c=FLORA):
    d=Vector(b)-Vector(a); mid=(Vector(a)+Vector(b))/2
    bpy.ops.mesh.primitive_cone_add(vertices=9,radius1=r1,radius2=r2,depth=d.length,location=mid); o=bpy.context.object; o.name='Tapered branch'; o.rotation_euler=d.to_track_quat('Z','Y').to_euler(); o.data.materials.append(m); move(o,c); return o
def curve(name,pts,r,m,c=WATER):
    cu=bpy.data.curves.new(name,'CURVE'); cu.dimensions='3D'; cu.bevel_depth=r; cu.bevel_resolution=2
    sp=cu.splines.new('POLY'); sp.points.add(len(pts)-1)
    for p,co in zip(sp.points,pts): p.co=(*co,1)
    ob=bpy.data.objects.new(name,cu); c.objects.link(ob); ob.data.materials.append(m); return ob
def height(x,y): return 1.8+.35*math.sin(x*.30)+.26*math.cos(y*.40)+.23*math.sin(x*.6+y*.3)

# A radial, triangulated meadow above a deeply layered rock escarpment.
N=88; rings=15; verts=[(0,0,height(0,0))]
edge=[1+.05*math.sin(i*.53)+.035*math.cos(i*.93) for i in range(N)]
for j in range(1,rings+1):
    for i in range(N):
        a=i*math.tau/N; r=j/rings; x=12*r*math.cos(a)*edge[i]; y=8.7*r*math.sin(a)*edge[i]; verts.append((x,y,height(x,y)))
faces=[]
for i in range(N): faces.append((0,1+i,1+(i+1)%N))
for j in range(rings-1):
    for i in range(N):
        a=1+j*N+i; b=1+j*N+(i+1)%N; c=a+N; d=b+N; faces.extend([(a,c,d),(a,d,b)])
o=mesh('Living meadow',verts,faces,grass,LAND)
for p in o.data.polygons: p.material_index=random.choices(range(5),[2,4,4,1,2])[0]
for k in range(4):
    v=[]
    for level in range(2):
        for i in range(N):
            a=i*math.tau/N; fac=edge[i]*(1.0-(k+level)*.025); x=12*math.cos(a)*fac; y=8.7*math.sin(a)*fac
            z=height(x,y) if k+level==0 else 1.65-(k+level)*1.55+.25*math.sin(i*.7)
            v.append((x,y,z))
    o=mesh('Layered cliff '+str(k),v,[(i,(i+1)%N,(i+1)%N+N,i+N) for i in range(N)],cliffs,LAND)
    for p in o.data.polygons:p.material_index=random.randrange(4)
for i in range(60):
    a=random.uniform(0,math.tau); x=11.4*math.cos(a); y=8.2*math.sin(a)
    ico('Escarpment outcrop',(x,y,random.uniform(-2,.6)),(random.uniform(.5,1.5),random.uniform(.5,1.1),random.uniform(.7,2)),random.choice(cliffs),sub=1)

# Winding stepping stones lead toward the gate.
for j in range(23):
    t=j/22; y=-7.7+10.1*t; x=-1.2+1.2*math.sin(t*5)
    for side in [-1,1]:
        xx=x+side*.43; yy=y+random.uniform(-.1,.1)
        o=cube('Pilgrim stepping stone',(xx,yy,height(xx,yy)+.05),(.82+random.random()*.2,.46,.14),random.choice(stone[1:3]),LAND,.07); o.rotation_euler.z=random.uniform(-.18,.18)

# Monument: genuine segmented arch with inset bronze bands and turquoise glyphs.
gx,gy=-1.8,2.2; base=height(gx,gy)
for s in [-1,1]:
    x=gx+s*2.35
    cube('Gate foot',(x,gy,base+.15),(1.5,1.7,.45),stone[1])
    for j in range(4):
        cube('Stacked gate pier',(x,gy,base+.65+j*.83),(1.03,1.07,.78),stone[j%3])
        if j in [0,3]: cube('Bronze collar',(x,gy,base+.35+j*.83),(1.10,1.14,.09),gold,bevel=.02)
        # Tiny non-linguistic angular engraved signs.
        z=base+.65+j*.83
        curve('Luminous gate glyph',[(x-.15,gy-.552,z+.18),(x+.12,gy-.552,z+.05),(x-.10,gy-.552,z-.17),(x+.16,gy-.552,z-.12)],.022,cyan,RUIN)
    ico('Moss at pier',(x-.15,gy-.1,base+3.53),(.65,.66,.12),moss,RUIN,2)
cz=base+3.3
for i in range(13):
    a0=i*math.pi/13+.012; a1=(i+1)*math.pi/13-.012; v=[]
    for y in [gy-.59,gy+.59]:
        for r,a in [(1.82,a0),(2.88,a0),(2.88,a1),(1.82,a1)]:v.append((gx+r*math.cos(a),y,cz+r*math.sin(a)))
    ob=mesh('Arch voussoir %02d'%i,v,[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],stone[i%3],RUIN)
    mod=ob.modifiers.new('Chipped silhouette','BEVEL');mod.width=.065;mod.segments=2; ob.modifiers.new('Stone normals','WEIGHTED_NORMAL')
curve('Inner arch luminous inlay',[(gx+1.86*math.cos(a),gy-.615,cz+1.86*math.sin(a)) for a in [i*math.pi/80 for i in range(81)]],.027,cyan,RUIN)
keystone=ico('Floating wind crystal',(gx,gy,base+3.05),(.43,.32,.91),cyan,RUIN,1)
keystone.rotation_euler.y=.2
for r in [.72,.98]:
    ob=curve('Crystal orbit',[(gx+r*math.cos(i*math.tau/90),gy-.02,base+3.05+r*math.sin(i*math.tau/90)) for i in range(91)],.019,gold,RUIN)
for j in range(3):cyl('Altar terrace',(gx,gy,base+.13+j*.17),1.25-j*.15,.18,stone[2],vertices=12)

# Collapsed colonnade to the right.
for x,y,h in [(5,2.8,2.3),(7.5,4.2,3.5),(4.9,5.8,1.4)]:
    z=height(x,y); cube('Broken column plinth',(x,y,z+.1),(1.4,1.3,.35),stone[1])
    for j in range(int(h/.55)):
        ob=cube('Ruined column block',(x,y,z+.5+j*.53),(.9,.95,.49),stone[j%3]);ob.rotation_euler.z=random.uniform(-.04,.04)
    ico('Overgrown capital',(x,y,z+h+.1),(.68,.72,.16),moss,RUIN,2)
for i in range(18):
    x=random.uniform(3,8.5); y=random.uniform(1.5,6)
    o=cube('Fallen ruin fragment',(x,y,height(x,y)+.2),(random.uniform(.3,.9),random.uniform(.4,1),.4),random.choice(stone),RUIN);o.rotation_euler=(.1,random.uniform(-.3,.3),random.random()*3)

# Broad, sculpted trees, with visible branching and rounded faceted crowns.
def tree(x,y,s):
    z=height(x,y); root=(x,y,z); fork=(x+.25*s,y,z+2.5*s)
    branch(root,fork,.40*s,.21*s)
    for i in range(7):
        a=i*2.4; tip=(x+math.cos(a)*1.8*s,y+math.sin(a)*1.35*s,z+(3.5+random.random()*1.1)*s)
        branch(fork,tip,.19*s,.045*s)
        ico('Sculpted cedar crown',tip,(1.7*s,1.4*s,.92*s),leaves[i%4],FLORA,2)
    for i in range(4):
        a=i*math.tau/4; branch((x+math.cos(a)*.8*s,y+math.sin(a)*.8*s,z-.05),(x,y,z+.45*s),.07*s,.22*s)
tree(-8.7,3.8,1.1); tree(8,5,.82); tree(-8,-3,.56)

# Many individual wind-bent blades are batched into one editable mesh.
v=[];f=[];mi=[]
for i in range(5400):
    x=random.uniform(-11.5,11.5); y=random.uniform(-8,8)
    if (x/11.5)**2+(y/8)**2>.96:continue
    if y<-2.65 and abs(x-(6.8+.4*math.sin((y+2.8)/-4.5*math.tau)))<1.05:continue
    t=(y+7.7)/10.1; px=-1.2+1.2*math.sin(t*5)
    if abs(x-px)<1.15 and y<2.9:continue
    if (x-gx)**2+(y-gy)**2<2.1:continue
    z=height(x,y); h=random.uniform(.13,.48); w=random.uniform(.035,.075); a=random.uniform(0,math.tau); dx=math.cos(a)*w;dy=math.sin(a)*w
    ix=len(v);v.extend([(x-dx,y-dy,z),(x+dx,y+dy,z),(x+.14,y+.02,z+h)])
    f.append((ix,ix+1,ix+2));mi.append(random.randrange(5))
ob=mesh('Thousands of wind-swept grass blades',v,f,grass,FLORA)
for p,m in zip(ob.data.polygons,mi):p.material_index=m
for i in range(110):
    x=random.uniform(-10,10);y=random.uniform(-7,7)
    if (x/11)**2+(y/8)**2>.88 or abs(x+1)<1.3 or (y<-2.65 and 5.6<x<8):continue
    z=height(x,y); h=random.uniform(.2,.45)
    branch((x,y,z),(x+.06,y,z+h),.013,.007,moss)
    m=random.choice([white,blue,orange]);ico('Meadow blossom',(x+.06,y,z+h),(.08,.08,.045),m,FLORA,1)
for i in range(36):
    x=random.uniform(-10,10);y=random.uniform(-7,7)
    if (x/11)**2+(y/8)**2>.93:continue
    s=random.uniform(.15,.7);ico('Meadow stone',(x,y,height(x,y)+s*.15),(s,s*.7,s*.5),random.choice(stone),LAND)

# Lake and a ribbon waterfall spilling from the cliff's near edge.
cube('Endless jade lake',(0,0,-4.55),(240,240,.15),watermat,WATER,0)
for i in range(95):
    x=random.uniform(-35,35); y=random.uniform(-23,23)
    if (x/13)**2+(y/10)**2<1:continue
    length=random.uniform(.3,2.5);curve('Lake glint',[(x,y,-4.46),(x+length,y,-4.46)],random.uniform(.012,.036),foam)
wx=6.8
idx=min(range(N),key=lambda i:abs(12*math.cos(i*math.tau/N)*edge[i]-wx) if math.sin(i*math.tau/N)<0 else 1000)
wy=8.7*math.sin(idx*math.tau/N)*edge[idx]-.05; top=height(wx,wy)
for i in range(16):
    x=wx+(i/15-.5)*1.65; pts=[]
    for j in range(28):
        t=j/27;pts.append((x+.025*math.sin(t*18+i),wy-.38-.8*t-.2*math.sin(t*3),top-(top+4.43)*t))
    curve('Silken waterfall strand',pts,.065 if i%3 else .10,foam if i%4==0 else watermat)
for i in range(6):
    r=.35+i*.26;curve('Waterfall ripple',[(wx+r*math.cos(a),wy-.9+r*.42*math.sin(a),-4.40) for a in [j*math.tau/80 for j in range(81)]],.023,foam)
# Shallow feeder ribbon rests on the meadow.
sv=[]
for j in range(51):
    t=j/50; x=wx+.4*math.sin(t*math.tau);y=-2.8+t*(wy-.38+2.8)
    for side in [-1,1]:
        xx=x+side*(.40+t*.40);sv.append((xx,y,height(xx,y)+.065))
mesh('Flat meadow stream',sv,[(j*2,j*2+1,j*2+3,j*2+2) for j in range(50)],watermat,WATER)

# Distant blue silhouettes create depth without external HDRIs.
for row in range(3):
    m=mat('Atmospheric mountain '+str(row),[(.35,.52,.52),(.45,.62,.63),(.56,.70,.70)][row])
    for i in range(13):
        x=-65+i*11+random.uniform(-3,3);y=38+row*19;h=random.uniform(7,14)
        ico('Distant mountain',(x,y,-3),(random.uniform(8,14),random.uniform(6,11),h),m,DIST,1)
cloud=mat('Warm cloud',(.83,.89,.82))
for x,y,z,s in [(-24,44,22,1),(-4,57,27,1.5),(25,48,23,1.2)]:
    for i in range(5):ico('Cloud bank',(x+i*2*s,y,z+random.uniform(-.4,.4)),(3*s,1.4*s,1.1*s),cloud,DIST,2)
for i in range(9):
    x=8+i*.8;y=21+random.random()*5;z=11+random.random()*3
    curve('Distant bird',[(x-.22,y,z+.10),(x,y,z),(x+.24,y,z+.12)],.025,cliffs[0],DIST)
# Turquoise motes around the shrine.
for i in range(25):
    a=random.random()*math.tau;r=random.uniform(.5,1.9)
    ico('Wind spirit mote',(gx+r*math.cos(a),gy+r*math.sin(a),base+random.uniform(.7,4.5)),(.025,.025,.025),cyan,WATER)

scene=bpy.context.scene
world=bpy.data.worlds.new('Clear celadon sky');scene.world=world;world.use_nodes=True;world.node_tree.nodes['Background'].inputs[0].default_value=(.40,.65,.73,1);world.node_tree.nodes['Background'].inputs[1].default_value=.65
def light(name,kind,loc,power,color,size=5):
    d=bpy.data.lights.new(name,kind);d.energy=power;d.color=color
    if kind=='AREA':d.shape='DISK';d.size=size
    ob=bpy.data.objects.new(name,d);LIGHT.objects.link(ob);ob.location=loc;ob.rotation_euler=(Vector((0,0,2))-ob.location).to_track_quat('-Z','Y').to_euler();return ob
sun=light('Late afternoon sun','SUN',(-18,-12,25),3,(1,.84,.59));sun.data.angle=.14
light('Sky fill','AREA',(2,-5,20),1500,(.64,.83,1),18)
light('Shrine turquoise bounce','POINT',(gx,gy-.4,base+3),60,(.12,1,.82))
bpy.ops.object.camera_add(location=(25,-38,23));cam=bpy.context.object;cam.name='01 • Hero view';move(cam,LIGHT);cam.rotation_euler=(Vector((0,1.2,2.8))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.type='ORTHO';cam.data.ortho_scale=38;scene.camera=cam
bpy.ops.object.camera_add(location=(12,-22,14));detail=bpy.context.object;detail.name='02 • Gate detail';move(detail,LIGHT);detail.rotation_euler=(Vector((-1,1,4.3))-detail.location).to_track_quat('-Z','Y').to_euler();detail.data.type='ORTHO';detail.data.ortho_scale=20
scene.render.engine='CYCLES';scene.cycles.samples=48;scene.cycles.use_denoising=True
try:
    prefs=bpy.context.preferences.addons['cycles'].preferences;prefs.compute_device_type='OPTIX';prefs.get_devices()
    for d in prefs.devices:d.use=d.type=='OPTIX'
    if any(d.use for d in prefs.devices):scene.cycles.device='GPU'
except Exception as e:print('CPU fallback:',e)
scene.render.resolution_x=1600;scene.render.resolution_y=1100;scene.render.resolution_percentage=int(os.environ.get('SCENE_RES_PERCENT','100'));scene.render.image_settings.file_format='PNG'
scene.view_settings.view_transform='AgX'
scene.render.film_transparent=False
# Set a pleasant, immediately usable camera view in the saved project.
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            area.spaces.active.region_3d.view_perspective='CAMERA';area.spaces.active.shading.type='MATERIAL'
scene['title']='Windward Sanctuary / 风之遗迹';scene['description']='Original stylized adventure landscape inspired by the natural exploration atmosphere of Zelda. Procedurally modeled, no extracted game assets.'
scene.render.filepath=str(OUT/'windward_sanctuary.png')
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'windward_sanctuary.blend'))
report={'objects':len(scene.objects),'mesh_objects':sum(o.type=='MESH' for o in scene.objects),'materials':len(bpy.data.materials),'blender':bpy.app.version_string,'external_assets':False}
(OUT/'scene_report.json').write_text(json.dumps(report,indent=2),encoding='utf-8');print('SCENE_READY',report)
bpy.ops.render.render(write_still=True)
if os.environ.get('SCENE_DETAIL','1')=='1':
    scene.camera=detail;scene.render.filepath=str(OUT/'gate_detail.png');bpy.ops.render.render(write_still=True)
print('RENDER_COMPLETE')
