"""A small original canal set for the two character views. Run through finish.py."""
import random
import numpy as np
from math import sin, cos, pi
from mathutils import Vector

rng=random.Random(327)


def set_material(name,color,flat=.80):
    mat=make_material(name,color)
    nodes,links=mat.node_tree.nodes,mat.node_tree.links
    lit=nodes.get("Principled BSDF")
    emission=nodes.new("ShaderNodeEmission")
    emission.inputs[0].default_value=mat.diffuse_color
    blend=nodes.new("ShaderNodeMixShader")
    blend.inputs[0].default_value=flat
    links.new(lit.outputs[0],blend.inputs[1])
    links.new(emission.outputs[0],blend.inputs[2])
    links.new(blend.outputs[0],nodes.get("Material Output").inputs["Surface"])
    palette[name]=mat


swatches={"apricot":"e6b39a","sand":"f7d8ae","sunstone":"ffdfbb","rosewall":"d49385",
          "courses":"b88d81","water":"a0c7bd","ripple":"d1e2c9","shadeWater":"94b8b0",
          "sky":"abc2e2","air":"f7dcbe","cloud":"fff1d5","sun":"ed7959","ridge":"d1b1bd",
          "far":"e1c7c4","field":"b9b9a7","brass":"be9163","patina":"83a6a1",
          "weeds":"a7809f","leaves":"bd95aa","dust":"cf9d87","shadow":"c69d91"}
for name,value in swatches.items():
    set_material(name,value,.22 if name in {"sand","apricot","sunstone","rosewall"} else .95)

# Gradual warm haze at the horizon and clear reflections around the piers.
sky_tree=palette["sky"].node_tree
tex=sky_tree.nodes.new("ShaderNodeTexCoord")
split=sky_tree.nodes.new("ShaderNodeSeparateXYZ")
sky_ramp=sky_tree.nodes.new("ShaderNodeValToRGB")
sky_ramp.color_ramp.elements[0].position=.13
sky_ramp.color_ramp.elements[0].color=linear("f2dfc9")
sky_ramp.color_ramp.elements[1].position=.33
sky_ramp.color_ramp.elements[1].color=linear("92afe4")
sky_tree.links.new(tex.outputs["Generated"],split.inputs[0])
sky_tree.links.new(split.outputs["Z"],sky_ramp.inputs[0])
sky_tree.links.new(sky_ramp.outputs[0],sky_tree.nodes.get("Emission").inputs[0])
water_tree=palette["water"].node_tree
gloss=water_tree.nodes.new("ShaderNodeBsdfGlossy")
gloss.inputs["Roughness"].default_value=.044
water_mix=water_tree.nodes.new("ShaderNodeMixShader")
water_mix.inputs[0].default_value=.41
water_tree.links.new(water_tree.nodes.get("Mix Shader").outputs[0],water_mix.inputs[1])
water_tree.links.new(gloss.outputs[0],water_mix.inputs[2])
water_tree.links.new(water_mix.outputs[0],water_tree.nodes.get("Material Output").inputs["Surface"])

def box(name,loc,dims,mat):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc)
    obj=finish_object(name,mat)
    obj.dimensions=dims
    return obj


def poly(name,points,mat):
    return polygon(name,points,mat)


def extrude_xz(name,outline,y,depth,mat):
    verts=[(x,level,z) for level in (y,y+depth) for x,z in outline]
    n=len(outline)
    faces=[tuple(range(n)),tuple(reversed(range(n,2*n)))]
    faces += [(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)]
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(verts,[],faces)
    mesh.materials.append(palette[mat])
    obj=bpy.data.objects.new(name,mesh)
    scene.collection.objects.link(obj)
    return obj


def arch(x,y,r,spring,width,depth,base):
    outer=r+width
    for s in (-1,1):
        xx=x+s*(r+width*.5)
        box("Pier",(xx,y+depth*.5,(spring+base)*.5),(width,depth,spring-base),"apricot")
        box("Footing",(xx,y+depth*.5,base+.12),(width+.20,depth+.14,.24),"rosewall")
        box("Spring course",(xx,y+depth*.5,spring-.06),(width+.19,depth+.11,.15),"sunstone")
        for i in range(1,4):
            z=base+i*(spring-base)/4.2
            box("Masonry joint",(xx,y-.005,z),(width,.007,.014),"courses")
    for i in range(15):
        angles=[pi*(i+t/4)/15 for t in range(5)]
        edge=[(x+outer*cos(a),spring+outer*sin(a)) for a in angles]
        edge += [(x+r*cos(a),spring+r*sin(a)) for a in reversed(angles)]
        extrude_xz("Arch stone",edge,y,depth,"sand" if i%4 else "sunstone")
        if i%2==0:
            a=angles[0]
            cord("Radial joint",[(x+r*cos(a),y-.008,spring+r*sin(a)),
                 (x+outer*cos(a),y-.008,spring+outer*sin(a))],.008,"courses")
    a=[pi*i/64 for i in range(65)]
    cord("Arch rim",[(x+(outer+.02)*cos(v),y-.025,spring+(outer+.02)*sin(v)) for v in a],
         .029,"sunstone")


def disk(name,x,y,z,r,mat):
    return poly(name,[(x+r*cos(2*pi*i/96),y,z+r*sin(2*pi*i/96)) for i in range(96)],mat)


# A distant hand-drawn skyline. Vary contour scale and line weight with depth.
poly("Sky",[(-150,62,-12),(150,62,-12),(150,62,90),(-150,62,90)],"sky")
for j in range(2):
    yy=53-j*5
    points=[(-115,yy,-4),(115,yy,-4)]
    for i in reversed(range(301)):
        x=-115+230*i/300
        z=2.9+1.7*sin(.19*x+.4+j)**4+.6*sin(.52*x+2*j)**4 +j*.6
        points.append((x,yy,z))
    poly("Hills",points,"far" if j==0 else "ridge")
for x,z,r in [(-37,10,1.50),(9,11,1.8)]:
    disk("Distant sun",x,57,z,r,"sun" if x<0 else "air")
for i in range(36):
    x=rng.uniform(-90,65); z=rng.uniform(5.5,23); w=rng.uniform(1.4,6.8)
    points=[(x-w,55,z)]
    for j in range(1,46):
        u=j/46
        points.append((x+w*(2*u-1),55,z+.04+w*.12*sin(pi*u)**1.1*
                       (.35+.25*abs(sin(9*u+i))+.45*abs(sin(18*u+i)))+rng.uniform(-.055,.055)))
    points.extend([(x+w,55,z+.04),(x+w*.15,55,z-.025),(x-w*.63,55,z-.017)])
    poly("Cloud",points,"cloud")
box("Canal",(0,9,-.67),(200,90,.24),"water")
for i in range(350):
    x=rng.uniform(-38,32); y=rng.uniform(-5,29)
    length=rng.uniform(.14,2.6)
    poly("Reflected light",[(x,y,-.544),(x+length*.76,y+.035,-.544),
                            (x+length,y+.05,-.544),(x+length*.36,y+.082,-.544)],
         "ripple" if i%3 else "shadeWater")
for i in range(6):
    x=-27+i*8.3
    extrude_xz("Salt terrace",[(x-4.6,-.57),(x-4.6,-.16),(x-3.2,.09),(x-2,.33),
               (x-.8,.64),(x+2.1,.72),(x+4.6,.31),(x+4.6,-.57)],22,4,"far")
    if i%2:
        box("Water stair",(x,22.4,1.10),(4.4,2.2,1.0),"rosewall")
    arch(x,21,1.85,1.7,.37,.69,.45)

# Broken rhythm of the sluices: two tall gatehouses and a lower arcade.
for x,y,r,spring,width in [(-9.6,9.4,2.4,2.30,.49),(-3.15,11.2,2.63,2.62,.51),
                            (6.5,12.1,2.12,2.04,.41),(12.1,12.1,2.12,2.04,.41)]:
    box("Gate island",(x,y+.05,-.27),(2*r+2.7,2.15,.65),"rosewall")
    box("Island coping",(x,y+.05,.087),(2*r+2.8,2.25,.105),"sand")
    arch(x,y,r,spring,width,.86,.13)
    # A horizon course, small inset marks and a flight of steps down to the water.
    for s in (-1,1):
        px=x+s*(r+width*.5)
        box("Pier inlay",(px,y-.014,spring*.62),(.028,.012,spring*.45),"brass")
        box("Inset plaque",(px,y-.016,spring*.78),(.084,.013,.13),"brass")
        box("Inset enamel",(px,y-.026,spring*.78),(.051,.012,.083),"patina")
    for k in range(4):
        box("Landing step",(x+r+.37,y-1.05-k*.24,.012-.071*k),(.78,.29,.11),"sunstone")

for x,y,h in [(-13,12,5.1),(1.25,16,4.25),(16,16,5.2)]:
    box("Marker pier",(x,y,h*.5-.38),(.63,.68,h),"apricot")
    for z in (h-.65,h-.33,h-.08):
        box("Gate cap",(x,y,z),(.83,.84,.081),"sunstone")
    cord("Survey mast",[(x,y,h-.10),(x,y,h+1.25)],.026,"brass")
    for slant in (-1,1):
        ring=[(x+.46*cos(a),y+.32*sin(a),h+.66+slant*.22*sin(a)) for a in [2*pi*i/72 for i in range(73)]]
        cord("Survey dial",ring,.015,"brass")

# Sandstone blocks and a few salt cracks put the character's feet in the scene.
box("Quay foundation",(0,-.10,-.245),(68,2.58,.48),"rosewall")
for i in range(-20,21):
    x=i*1.70
    box("Paving block",(x,-.10,-.027),(1.696,2.64,.137),"sand" if i%5 else "sunstone")
    box("Quay fascia",(x,-1.427,-.117),(1.68,.018,.068),"apricot")
for i in range(42):
    x=rng.uniform(-9,10); y=rng.uniform(-1.37,1.19)
    if abs(x)<.65 and abs(y)<.65:
        continue
    cord("Stone hairline",[(x,y,.043),(x+.09,y+.04,.043),(x+.13,y+.095,.043),
                            (x+.23,y+.11,.043)],.0026,"dust",[.15,1,.8,.1])
for x,y in [(-2.03,.91),(-3.10,-.92),(2.65,.83),(4.25,-.85),(-5,.98),(7,.78)]:
    for i in range(25):
        xx=x+rng.uniform(-.26,.26); yy=y+rng.uniform(-.10,.1)
        h=rng.uniform(.08,.30); bend=rng.uniform(-.15,.16)
        poly("Salt grass",[(xx-.009,yy,.042),(xx+.007,yy,.042),
             (xx+bend*.72+.01,yy,.042+h*.7),(xx+bend,yy,.042+h),
             (xx+bend*.61-.009,yy,.042+h*.61)],"weeds" if i%3 else "leaves")

def aim(obj,target):
    obj.rotation_euler=(Vector(target)-obj.location).to_track_quat("-Z","Y").to_euler()


scene.world=bpy.data.worlds.new("Daylight")
scene.world.use_nodes=True
scene.world.node_tree.nodes["Background"].inputs[0].default_value=(.82,.83,.90,1)
scene.world.node_tree.nodes["Background"].inputs[1].default_value=.60
sun=bpy.data.lights.new("Low afternoon sun","SUN")
sun.energy,sun.angle,sun.color=2.5,.065,(1,.85,.74)
lamp=bpy.data.objects.new("Sunlight",sun)
scene.collection.objects.link(lamp)
lamp.location=(-6,-5,8)
aim(lamp,(0,0,0))
scene.render.engine="CYCLES"
scene.cycles.samples,scene.cycles.use_denoising=14,True
try:
    prefs=bpy.context.preferences.addons["cycles"].preferences
    prefs.compute_device_type="OPTIX"
    prefs.get_devices()
    if any(d.type=="OPTIX" for d in prefs.devices):
        for d in prefs.devices:
            d.use=d.type=="OPTIX"
        scene.cycles.device="GPU"
except (RuntimeError,TypeError):
    pass
scene.render.use_freestyle=True
line_set=bpy.context.view_layer.freestyle_settings.linesets[0]
line_set.select_crease=False
line_set.select_border=False
line_set.linestyle=bpy.data.linestyles.new("Fine sepia ink")
line_set.linestyle.color=(.18,.125,.17)
line_set.linestyle.alpha=.68
line_set.linestyle.thickness=.82
scene.view_settings.view_transform="Standard"
scene.render.resolution_percentage=100
scene.render.image_settings.file_format="PNG"
bpy.ops.object.camera_add()
camera=bpy.context.object
scene.camera=camera
for filename,location,target,lens,size in [
    ("ati.png",(1.93,-6.55,2.23),(-.13,.04,1.84),53,(950,1060)),
     ("canal.png",(3.75,-15.7,3.13),(-2.0,1.3,1.93),32,(1440,810))]:
    camera.location=location
    aim(camera,target)
    camera.data.lens=lens
    scene.render.resolution_x,scene.render.resolution_y=size
    scene.render.filepath=str(dest/filename)
    bpy.ops.render.render(write_still=True)
    # Very fine correlated grain breaks up the large areas of printed color.
    image=bpy.data.images.load(str(dest/filename),check_existing=False)
    width,height=image.size
    pixels=np.empty(width*height*4,dtype=np.float32)
    image.pixels.foreach_get(pixels)
    rgba=pixels.reshape(height,width,4)
    grain=np.random.default_rng(81).normal(0,.007,(height,width,1)).astype(np.float32)
    rgba[:,:,:3]=np.clip(rgba[:,:,:3]+grain*np.sqrt(np.maximum(.02,rgba[:,:,:3])),0,1)
    image.pixels.foreach_set(pixels)
    image.save()
    bpy.data.images.remove(image)
