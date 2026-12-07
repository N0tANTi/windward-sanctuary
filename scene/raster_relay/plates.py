"""Render twelve photographic inserts in a clean background Blender process."""
import math
import random
from pathlib import Path

import bpy
from mathutils import Vector


OUT = Path(__file__).resolve().parents[2] / "output/raster_relay/plates"
TAU = math.tau


def material(name, shade, rough=.65, metal=0, texture=0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    tree = mat.node_tree
    bsdf = tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (shade, shade, shade, 1)
    bsdf.inputs["Roughness"].default_value = rough
    bsdf.inputs["Metallic"].default_value = metal
    if texture:
        tex = tree.nodes.new("ShaderNodeTexNoise")
        tex.inputs["Scale"].default_value = texture
        tex.inputs["Detail"].default_value = 4
        coords = tree.nodes.new("ShaderNodeTexCoord")
        tree.links.new(coords.outputs["Object"], tex.inputs["Vector"])
        ramp = tree.nodes.new("ShaderNodeValToRGB")
        for stop, factor in zip(ramp.color_ramp.elements, (.37, 1.5)):
            stop.color = (shade * factor,) * 3 + (1,)
        tree.links.new(tex.outputs["Fac"], ramp.inputs[0])
        tree.links.new(ramp.outputs[0], bsdf.inputs["Base Color"])
        bump = tree.nodes.new("ShaderNodeBump")
        bump.inputs["Strength"].default_value = .19
        bump.inputs["Distance"].default_value = .09
        tree.links.new(tex.outputs["Fac"], bump.inputs["Height"])
        tree.links.new(bump.outputs[0], bsdf.inputs["Normal"])
    return mat


class Geometry:
    """Batch disconnected solids into one mesh with per-face materials."""
    def __init__(self):
        self.vertices, self.faces, self.indices = [], [], []

    def face(self, indices, mat):
        self.faces.append(indices)
        self.indices.append(mat)

    def box(self, mid, size, mat):
        i = len(self.vertices)
        for z in (-1, 1):
            for x, y in ((-1,-1), (1,-1), (1,1), (-1,1)):
                self.vertices.append(tuple(a + b * s / 2 for a, b, s in zip(mid, (x,y,z), size)))
        for face in ((3,2,1,0), (4,5,6,7), (0,1,5,4), (1,2,6,5), (2,3,7,6), (3,0,4,7)):
            self.face(tuple(i + v for v in face), mat)

    def rod(self, a, b, r, mat, end=None, sides=6):
        a, b = Vector(a), Vector(b)
        direction = (b - a).normalized()
        u = direction.orthogonal().normalized()
        v = direction.cross(u)
        n = len(self.vertices)
        for origin, radius in ((a, r), (b, r if end is None else end)):
            for j in range(sides):
                theta = TAU * j / sides
                self.vertices.append(tuple(origin + radius * (math.cos(theta)*u + math.sin(theta)*v)))
        for j in range(sides):
            k = (j + 1) % sides
            self.face((n+j, n+k, n+sides+k, n+sides+j), mat)
        self.face(tuple(n+j for j in reversed(range(sides))), mat)
        self.face(tuple(n+sides+j for j in range(sides)), mat)

    def surface(self, verts, faces, mat):
        n = len(self.vertices)
        self.vertices.extend(verts)
        for face in faces:
            self.face(tuple(n + j for j in face), mat)

    def finish(self, mats):
        mesh = bpy.data.meshes.new("Location mesh")
        mesh.from_pydata(self.vertices, [], self.faces)
        mesh.update()
        obj = bpy.data.objects.new("Location", mesh)
        bpy.context.collection.objects.link(obj)
        for mat in mats:
            mesh.materials.append(mat)
        mesh.polygons.foreach_set("material_index", self.indices)


# Material slots shared by the location builders.
CONCRETE, GLASS, STEEL, WHITE, EARTH, BLACK, SILVER, LEAF = range(8)


def street(g, rng):
    g.box((0,20,-.21), (260,270,.4), EARTH)
    for side in (-1, 1):
        for row in range(12):
            w, d, h = rng.uniform(7,12), rng.uniform(6,9), rng.uniform(13,44)
            x, y = side * (7 + w/2), row*10 - 20
            g.box((x,y,h/2), (w,d,h), GLASS)
            for j in range(int(h/1.6)+1):
                g.box((x,y,j*1.6), (w+.23,d+.25,.25), CONCRETE)
            for j in range(1, int(w)):
                g.box((x-w/2+j,y,h/2), (.13,d+.12,h), SILVER)
            for j in range(int(d)):
                g.box((x,y-d/2+j,h/2), (w+.15,.14,h), SILVER)
            g.box((x,y,h+.75), (w*.45,d*.55,1.5), STEEL)
            g.box((side*7,y,.12), (1.8,10,.25), CONCRETE)
            if row % 2 == 0:
                g.rod((side*6.6,y,.2),(side*6.6,y,6),.09,STEEL)
                g.rod((side*6.6,y,6),(side*4.5,y,6.5),.08,STEEL)
                g.box((side*4.5,y,6.45),(.7,.35,.13),WHITE)
        for j in range(27):
            g.box((side*2,-26+j*5,.011),(.10,2.2,.018),WHITE)
    for i in range(13):
        g.box((-5.6+i*.93,-2,.018),(.46,3.2,.02),WHITE)
    return [((.4,-12,1.4),(-.2,20,5),24), ((-3,-6,1.8),(15,14,23),22)]


def dune(x,y):
    return 1.2*math.sin(x*.069+y*.035)+.65*math.sin(y*.14)+.6*math.cos(x*.13-y*.07)


def turbines(g, rng):
    verts = [(x*2,y*2,dune(x*2,y*2)) for y in range(-21,65) for x in range(-50,51)]
    g.surface(verts, [(i,i+1,i+102,i+101) for i in range(len(verts)-102) if i%101<100], EARTH)
    for i in range(18000):
        x,y = rng.uniform(-58,58),rng.uniform(-16,74)
        z = dune(x,y)
        w,h = rng.uniform(.025,.085),rng.uniform(.16,.68)
        g.surface([(x-w,y,z),(x+w,y,z),(x+w+.15,y+.04,z+h)],[(0,1,2)],LEAF if i%3 else WHITE)
    for x,y,h in [(-12,14,19),(5,26,16),(28,32,20),(-30,42,19),(15,56,15),(-6,64,14)]:
        z=dune(x,y)
        g.rod((x,y,z),(x,y,z+h),.32,WHITE,.16,12)
        g.box((x,y,z+h),(.7,1.4,.68),WHITE)
        g.rod((x,y-.82,z+h),(x,y-1.2,z+h),.3,STEEL,.16)
        phase=rng.random()*TAU
        for blade in range(3):
            ang=phase+TAU*blade/3
            def at(r,w):
                return (x+r*math.cos(ang)-w*math.sin(ang),y-1,z+h+r*math.sin(ang)+w*math.cos(ang))
            g.surface([at(.16,-.08),at(1.45,-.37),at(h*.47,-.06),at(2,.32),at(.16,.08)],[(0,1,2,3,4)],WHITE)
    return [((8,-16,3),(-3,24,10),33), ((-17,1,2.5),(-10,18,17),23)]


def wheel(g, rng):
    g.box((0,0,-.2),(200,210,.4),CONCRETE)
    height, radius, count = 16, 14, 64
    def at(i, r, y):
        a = TAU*i/count
        return (r*math.cos(a),y,height+r*math.sin(a))
    for side in (-1,1):
        for foot in (-7,7):
            g.rod((foot,side*5,0),(0,side*1.55,height),.43,WHITE,.29)
        for i in range(count):
            for r in (radius,radius-1.15):
                g.rod(at(i,r,side*1.1),at(i+1,r,side*1.1),.085,WHITE)
            g.rod(at(i,radius,side*1.1),at(i+1,radius-1.15,side*1.1),.06,STEEL)
            g.rod(at(i,radius,side*1.1),at(i,radius-1.15,side*1.1),.065,WHITE)
            if i%2==0:
                g.rod((0,side*.95,height),at(i,radius-.7,side*1.1),.044,SILVER)
                g.rod(at(i,radius,-1.1),at(i,radius,1.1),.069,STEEL)
    for i in range(0,count,4):
        x,y,z=at(i,radius,0)
        for y in (-.82,.82):
            g.rod((x,y,z),(x+.58,y,z-1.5),.055,STEEL)
            g.rod((x,y,z),(x-.58,y,z-1.5),.055,STEEL)
        g.box((x,0,z-1.55),(1.55,2.25,.23),WHITE)
        g.box((x,0,z-2),(1.41,2.08,.82),GLASS)
        g.box((x,0,z-2.5),(1.5,2.18,.27),STEEL)
    return [((-8,-20,1.8),(0,0,17),27), ((2,-5,2),(-3,0,21),20)]


def gantry(g, rng):
    g.box((0,0,-.3),(200,200,.55),EARTH)
    centers=[(0,0),(3,26),(-1,57)]
    for cx,cy in centers:
        def leg(side,depth,level):
            width=3.4*(1-level/17)+.64
            return (cx+side*width,cy+depth*width*.65,level*1.52)
        for j in range(17):
            for a,b in ((-1,-1),(-1,1),(1,-1),(1,1)):
                g.rod(leg(a,b,j),leg(a,b,j+1),.112,STEEL)
                g.rod(leg(a,b,j),leg(-a,b,j+1),.049,SILVER)
                g.rod(leg(a,b,j),leg(a,-b,j+1),.049,SILVER)
        for level in (10,13,16):
            for side in (-1,1):
                end=(cx+side*6.1,cy,level*1.52)
                for depth in (-1,1):
                    for j in (level-1,level+1):
                        g.rod(leg(side,depth,j),end,.095,STEEL)
                for k in range(6):
                    z=level*1.52-.19*k
                    g.rod((end[0],cy,z),(end[0],cy,z+.09),.24,GLASS)
    for (cx,cy),(nx,ny) in zip(centers,centers[1:]):
        for side in (-1,1):
            for level in (10,13,16):
                def wire(t):
                    return (cx+(nx-cx)*t+side*6.1,cy+(ny-cy)*t,level*1.52-1-6*t*(1-t))
                for j in range(15):
                    g.rod(wire(j/15),wire((j+1)/15),.029,BLACK)
    return [((-3,-5,.8),(1,3,17),20), ((-9,-10,3),(1,19,17),30)]


def tunnel(g, rng):
    g.box((0,18,-.25),(19,90,.5),EARTH)
    for j in range(28):
        y=j*2.7-13
        for side in (-1,1):
            g.box((side*7,y,3.65),(.48,.66,7.3),CONCRETE)
            g.box((side*6.5,y,1.05),(.15,2.8,.19),SILVER)
            g.rod((side*6.9,y,6.1),(side*4.6,y,8.1),.19,STEEL)
            g.box((side*6.9,y,7.4),(.23,3,.33),STEEL)
            g.box((side*2.4,y,.015),(.10,1.5,.02),WHITE)
            if j%3==0:
                g.box((side*4.75,y,7.65),(1.1,.35,.18),WHITE)
        g.box((0,y,8.3),(14.5,.6,.6),CONCRETE)
        g.rod((-7,y,8.68),(7,y+2.7,8.68),.087,STEEL)
    return [((-.7,-14,1.7),(1.4,35,4.6),23), ((3,-2,1),(-4,16,7),20)]


def bloom(g, rng):
    # Backlit daisies with overlapping folded petals and spiral seed heads.
    g.box((0,0,-.35),(45,45,.6),EARTH)
    for i in range(1700):
        x,y=rng.uniform(-6,6),rng.uniform(-1.2,8)
        z=rng.uniform(.2,1.4)
        a=rng.uniform(0,TAU)
        u,v=Vector((math.cos(a),math.sin(a),0)),Vector((-math.sin(a),math.cos(a),0))
        c=Vector((x,y,z))
        length=rng.uniform(.40,1.05)
        up=Vector((0,0,rng.uniform(.16,.68)))
        g.surface([c,c+u*length*.45+v*.14+up*.65,c+u*length+up,
                   c+u*length*.45-v*.14+up*.65,c+u*length*.45+up*.85],
                  [(0,1,4),(1,2,4),(2,3,4),(3,0,4)],LEAF)
    for flower in range(88):
        x,y=(0,0) if flower==0 else (rng.uniform(-8,8),rng.uniform(.8,12))
        h=2.2 if flower==0 else rng.uniform(.8,2.85)
        size=.95 if flower==0 else rng.uniform(.37,1.08)
        axis=Vector((.15,-.77,.62) if flower==0 else (rng.uniform(-.7,.7),rng.uniform(-.75,.1),rng.uniform(.45,1))).normalized()
        u=axis.orthogonal().normalized()
        v=axis.cross(u)
        c=Vector((x,y,h))
        g.rod((x-.22,y+.2,0),c,.027,LEAF,.019)
        for side in (-1,1):
            base=Vector((x-.1,y,h*.45))
            g.surface([base,base+Vector((side*.32,.06,.03)),base+Vector((side*.65,.1,.43)),base+Vector((side*.27,-.02,.29))],[(0,1,2,3)],LEAF)
        for k in range(25):
            a=TAU*k/25+rng.uniform(-.04,.04)
            radial=math.cos(a)*u+math.sin(a)*v
            across=axis.cross(radial)
            length=size*rng.uniform(.79,1.02)
            verts=[]
            for j in range(7):
                t=j/6
                w=size*(.015+.13*math.sin(math.pi*t)**.65)
                mid=c+radial*(size*.10+t*length)+axis*size*(.10*math.sin(t*math.pi)-.20*t*t)
                verts.extend((mid-w*across,mid+axis*w*.27,mid+w*across))
            g.surface(verts,[(3*j+s,3*j+s+1,3*j+s+4,3*j+s+3) for j in range(6) for s in (0,1)],WHITE)
        for j in range(95 if flower==0 else 32):
            a=j*2.39996
            r=.19*size*math.sqrt((j+.4)/(95 if flower==0 else 32))
            p=c+r*(u*math.cos(a)+v*math.sin(a))+axis*(.14*size-r*.33)
            g.rod(p,p+axis*.04,.028*size,CONCRETE if j%4 else BLACK,sides=4)
    return [((.4,-3.1,3.65),(.0,0,2.15),47), ((-1.4,-4,3.03),(.45,2,1.85),34)]


def render_location(index, make_location):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene=bpy.context.scene
    scene.render.engine="CYCLES"
    prefs=bpy.context.preferences.addons["cycles"].preferences
    for compute in ("OPTIX","CUDA","HIP","METAL"):
        try:
            prefs.compute_device_type=compute
            prefs.get_devices()
            if any(d.type==compute for d in prefs.devices):
                for d in prefs.devices:
                    d.use=d.type==compute
                scene.cycles.device="GPU"
                break
        except (TypeError, RuntimeError):
            continue
    scene.cycles.samples=14
    scene.cycles.use_denoising=True
    scene.cycles.max_bounces=4
    scene.render.resolution_x,scene.render.resolution_y=1152,720
    scene.render.resolution_percentage=100
    world=bpy.data.worlds.new("Overcast")
    scene.world=world
    world.use_nodes=True
    nt=world.node_tree
    coords=nt.nodes.new("ShaderNodeTexCoord")
    noise=nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value=4.4
    noise.inputs["Detail"].default_value=6
    ramp=nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position=.35
    ramp.color_ramp.elements[0].color=(.21,.21,.21,1)
    ramp.color_ramp.elements[1].position=.64
    ramp.color_ramp.elements[1].color=(1.85,1.85,1.85,1)
    nt.links.new(coords.outputs["Normal"],noise.inputs[0])
    nt.links.new(noise.outputs[0],ramp.inputs[0])
    nt.links.new(ramp.outputs[0],nt.nodes["Background"].inputs[0])
    bpy.ops.object.light_add(type="SUN")
    sun=bpy.context.object
    sun.rotation_euler=(.81,-.63,-.44)
    sun.data.energy=3.6
    sun.data.angle=.035
    mats=[material("cement",.42,texture=2.4),material("smoked panes",.082,.16,.68),
          material("structural steel",.09,.42,.42),material("ivory paint",.85,.45),
          material("grit",.15,texture=12),material("rubber",.025),material("brushed alloy",.42,.34,.73),
          material("foliage",.13,texture=3)]
    g=Geometry()
    views=make_location(g,random.Random(index+613))
    g.finish(mats)
    bpy.ops.object.camera_add()
    scene.camera=cam=bpy.context.object
    for j,(pos,target,lens) in enumerate(views):
        cam.location=pos
        cam.rotation_euler=(Vector(target)-Vector(pos)).to_track_quat("-Z","Y").to_euler()
        cam.data.lens=lens
        cam.data.dof.use_dof=make_location==bloom
        cam.data.dof.focus_distance=(Vector(target)-Vector(pos)).length
        cam.data.dof.aperture_fstop=1.25
        scene.render.image_settings.color_mode="BW"
        scene.render.filepath=str(OUT/f"{index*2+j:02}.png")
        bpy.ops.render.render(write_still=True)


if __name__=="__main__":
    OUT.mkdir(parents=True,exist_ok=True)
    for index,location in enumerate((street,turbines,wheel,gantry,tunnel,bloom)):
        render_location(index,location)
