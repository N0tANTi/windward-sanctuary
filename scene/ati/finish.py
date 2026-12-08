"""Build the courier and render two stills on Windows with Blender 5.2.

From the project root, run these commands with the Ink Studio checkout used in
docs/runbooks/greenway.md (8e4b878322fce7d377a208d7ca31574eac72cea9).

    node scene/ati/model.cjs <path-to-ink-studio>
    blender -b --factory-startup --python-exit-code 1 -P scene/ati/finish.py

The local output/ati directory holds the portable static model and both PNGs.
The Chinese label is converted to geometry using the Windows SimHei font.
"""
import json
import math
from pathlib import Path

import bpy
from mathutils import Vector

dest = Path(__file__).resolve().parents[2] / "output" / "ati"
model = json.loads((dest / "ink-meshes.json").read_text(encoding="utf-8"))
if not bpy.app.background:
    raise RuntimeError("Run this scene in a separate background Blender process.")
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene


def linear(hex_string):
    def channel(v):
        unit = int(v, 16) / 255
        return unit / 12.92 if unit <= .04045 else ((unit + .055) / 1.055) ** 2.4
    return [channel(hex_string[k:k+2]) for k in (0, 2, 4)] + [1]


def make_material(name, swatch):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = linear(swatch)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = mat.diffuse_color
    bsdf.inputs["Roughness"].default_value = .81
    bsdf.inputs["Specular IOR Level"].default_value = .20
    return mat


palette = {name: make_material(name, swatch) for name, swatch in model["pigments"].items()}
for part in model["meshes"]:
    verts, indices = part["positions"], part["triangles"]
    mesh = bpy.data.meshes.new(part["name"])
    mesh.from_pydata(list(zip(*[iter(verts)]*3)), [], list(zip(*[iter(indices)]*3)))
    mesh.materials.append(palette[part["material"]])
    mesh.polygons.foreach_set("use_smooth", [True]*len(mesh.polygons))
    obj = bpy.data.objects.new(part["name"], mesh)
    scene.collection.objects.link(obj)


def finish_object(name, material):
    obj = bpy.context.object
    obj.name = name
    obj.data.materials.append(palette[material])
    return obj


def rounded_box(name, position, dimensions, bevel, mat):
    bpy.ops.mesh.primitive_cube_add(size=1, location=position)
    obj = finish_object(name, mat)
    obj.dimensions = dimensions
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    edge = obj.modifiers.new("Rounded corners", "BEVEL")
    edge.width = bevel
    edge.segments = 5
    obj.modifiers.new("Face normals", "WEIGHTED_NORMAL")
    return obj


def cord(name, points, radius, mat, tips=None):
    path = bpy.data.curves.new(name, "CURVE")
    path.dimensions = "3D"
    path.resolution_u = 8
    path.bevel_depth, path.bevel_resolution = radius, 3
    path.use_fill_caps = True
    spline = path.splines.new("BEZIER")
    spline.bezier_points.add(len(points)-1)
    for i, (point, coords) in enumerate(zip(spline.bezier_points, points)):
        point.co = coords
        point.handle_left_type = point.handle_right_type = "AUTO"
        if tips:
            point.radius = tips[i]
    obj = bpy.data.objects.new(name, path)
    scene.collection.objects.link(obj)
    path.materials.append(palette[mat])
    return obj


def ribbon(name, pairs, mat, thickness=.018):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata([p for pair in pairs for p in pair], [],
                     [(i,i+1,i+3,i+2) for i in range(0,2*len(pairs)-2,2)])
    obj = bpy.data.objects.new(name, mesh)
    scene.collection.objects.link(obj)
    mesh.materials.append(palette[mat])
    for face in mesh.polygons:
        face.use_smooth = True
    sub = obj.modifiers.new("Cloth folds", "SUBSURF")
    sub.levels = 2
    solid = obj.modifiers.new("Fabric edge", "SOLIDIFY")
    solid.thickness = thickness
    return obj


def animation_paint(mat):
    tree = mat.node_tree
    surface = tree.nodes.get("Material Output").inputs["Surface"]
    base = tuple(mat.diffuse_color[:3])
    nodes, links = tree.nodes, tree.links
    direction = nodes.new("ShaderNodeVectorMath")
    direction.operation = "DOT_PRODUCT"
    links.new(nodes.new("ShaderNodeNewGeometry").outputs["Normal"],direction.inputs[0])
    direction.inputs[1].default_value = Vector((-.68,-.85,.95)).normalized()
    remap = nodes.new("ShaderNodeMath")
    remap.operation = "MULTIPLY_ADD"
    links.new(direction.outputs["Value"],remap.inputs[0])
    remap.inputs[1].default_value, remap.inputs[2].default_value = .5,.5
    ramp = nodes.new("ShaderNodeValToRGB")
    links.new(remap.outputs[0],ramp.inputs[0])
    ramp.color_ramp.interpolation = "EASE"
    darkest = [base[0]*.58+.016,base[1]*.56+.012,base[2]*.68+.024,1]
    middle = [base[0]*.80+.011,base[1]*.79+.009,base[2]*.81+.012,1]
    lit = [min(1,base[0]*1.03+.018),min(1,base[1]*1.01+.009),min(1,base[2]*.98+.009),1]
    stops = [(0,darkest),(.39,darkest),(.425,middle),(.635,middle),(.67,lit),(1,lit)]
    for i,(at,color) in enumerate(stops):
        e = ramp.color_ramp.elements[i] if i == 0 else (
            ramp.color_ramp.elements[-1] if at == 1 else ramp.color_ramp.elements.new(at))
        e.position,e.color = at,color
    emission = nodes.new("ShaderNodeEmission")
    links.new(ramp.outputs["Color"],emission.inputs[0])
    mix = nodes.new("ShaderNodeMixShader")
    mix.inputs[0].default_value = .85
    links.new(nodes.get("Principled BSDF").outputs[0],mix.inputs[1])
    links.new(emission.outputs[0],mix.inputs[2])
    links.new(mix.outputs[0],surface)


def polygon(name, verts, mat):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], [tuple(range(len(verts)))])
    mesh.materials.append(palette[mat])
    obj = bpy.data.objects.new(name, mesh)
    scene.collection.objects.link(obj)
    return obj


# Fit the eyelids to the sculpt, using a front ray for each corner so they
# stay on the fur around the curved cheekbones.
head = bpy.data.objects["Head"]
bpy.context.view_layer.update()


def skin(x,z,depth=.003):
    hit, location, _, _ = head.ray_cast((x,-1,z),(0,1,0))
    if not hit:
        raise ValueError((x,z))
    return x,location.y-depth,z


def face_curve(name, points, mat, width, sizes=None):
    cord(name,[skin(x,z,.005) for x,z in points],width,mat,sizes)


for s in (-1,1):
    eyelid = [(s*x,z) for x,z in [(.114,2.638),(.133,2.657),(.159,2.669),(.188,2.669),
              (.219,2.678),(.206,2.659),(.183,2.656),(.15,2.647)]]
    polygon("Upper eyelid",[skin(x,z,.006) for x,z in eyelid],"ink")
    iris = [skin(s*(.166+.023*math.cos(a)),2.638+.028*math.sin(a),.004) for a in
            [2*math.pi*i/24 for i in range(24)]]
    polygon("Dark iris",iris,"ink")
    polygon("Eye glint",[skin(s*(.158+.006*math.cos(i*.52)),2.648+.006*math.sin(i*.52),.009)
                         for i in range(12)],"bright")
    face_curve("Brow",[(s*.122,2.708),(s*.157,2.72),(s*.200,2.715)],"edge",.005,[.3,1,.23])
    for i in range(3):
        x=s*(.184+i*.018)
        face_curve("Fur mark",[(x,2.563),(x+s*.013,2.574)],"cheek",.003,[.85,.2])
    face_curve("Mouth",[(0,2.472),(s*.022,2.463),(s*.044,2.462),(s*.065,2.472)],
               "edge",.0033,[1,.9,.70,.12])
    polygon("Cheek tuft",[(s*.249,-.073,2.588),(s*.332,-.015,2.551),(s*.288,-.093,2.549),
                         (s*.314,-.063,2.518),(s*.26,-.118,2.527)],"fur")
polygon("Nose",[skin(x,z,.010) for x,z in [(-.038,2.513),(-.024,2.519),(.026,2.518),
                                            (.039,2.512),(0,2.487)]],"ink")
face_curve("Nose line",[(0,2.49),(0,2.473)],"edge",.0035)

# An asymmetrical collar and two fabric panels show the breeze in silhouette.
ribbon("Collar fold",[[(-.18,-.08,2.32),(.145,-.088,2.328)],
       [(-.118,-.175,2.292),(.142,-.127,2.326)],[(-.07,-.216,2.233),(.155,-.162,2.26)],
       [(.054,-.226,2.102),(.133,-.212,2.19)],[(.097,-.238,2.088),(.103,-.239,2.092)]],"coat")
tails = [
    [[(-.09,.11,2.305),(-.09,.12,2.235)],[(-.28,.32,2.28),(-.30,.32,2.14)],
     [(-.42,.54,2.30),(-.44,.55,2.12)],[(-.64,.70,2.42),(-.69,.70,2.26)],
     [(-.79,.81,2.39),(-.81,.82,2.32)],[(-.86,.87,2.35),(-.864,.871,2.346)]],
    [[(-.08,.13,2.292),(-.09,.12,2.23)],[(-.22,.36,2.26),(-.22,.34,2.14)],
     [(-.36,.54,2.23),(-.39,.54,2.09)],[(-.57,.75,2.27),(-.62,.74,2.12)],
     [(-.715,.81,2.192),(-.718,.813,2.187)]]]
for i,rows in enumerate(tails):
    ribbon("Windblown collar",rows,"cape" if i==0 else "lining",.009)
    cord("Woven edge",[tuple(a[j]*.82+b[j]*.18 for j in range(3)) for a,b in rows],
         .0045,"gold",[.1,.8,1,.95,.16]+([.12] if i==0 else []))

for s in (-1,1):
    cord("Cape edge",[(s*.014,-.241,2.035),(s*.18,-.209,2.037),(s*.31,-.122,2.042)],
         .006,"gold",[.2,1,.12])
    cord("Jacket pocket",[(s*.196,-.194,1.677),(s*.237,-.136,1.623),(s*.254,-.124,1.601)],
         .005,"seam",[.42,1,.25])
    cord("Jacket hem",[(s*.021,-.229,1.466),(s*.185,-.196,1.472),(s*.297,-.096,1.48)],
         .004,"gold",[.3,1,.18])
cord("Front placket",[(.027,-.236,1.448),(.020,-.219,1.59),(.017,-.177,1.89),(.014,-.209,2.005)],
     .006,"seam")
for z,y in [(1.675,-.213),(1.914,-.185),(1.965,-.203)]:
    rounded_box("Brass toggle",(.041,y,z),(.030,.012,.014),.005,"gold")

for name, points in [
    ("Front strap",[(-.171,-.117,2.255),(-.154,-.204,2.185),(-.054,-.241,2.055),
     (.094,-.205,1.897),(.217,-.141,1.745),(.295,-.069,1.652)]),
    ("Back strap",[(-.171,-.117,2.255),(-.185,.065,2.269),(-.134,.205,2.196),(.014,.269,2.04),
     (.155,.181,1.869),(.278,.061,1.71),(.295,-.069,1.652)])]:
    ribbon(name,[[(x-.014,y,z-.014),(x+.014,y,z+.014)] for x,y,z in points],"harness",.009)
rounded_box("Strap buckle",(-.061,-.253,2.065),(.061,.013,.048),.006,"gold").rotation_euler.y=.78
rounded_box("Buckle opening",(-.061,-.262,2.065),(.039,.007,.025),.003,"harness").rotation_euler.y=.78

# The face of the pouch turns slightly toward the character's outside hip.
pouch = bpy.data.objects.new("Courier pouch",None)
scene.collection.objects.link(pouch)
pouch.location = (.315,-.142,1.554)
pouch.rotation_euler = (0,-.105,-.10)


def bagpiece(name,local,dims,bevel,material):
    obj=rounded_box(name,local,dims,bevel,material)
    obj.parent=pouch
    return obj


bagpiece("Accordion gusset",(0,0,0),(.375,.155,.272),.035,"edge")
bagpiece("Pouch front",(0,-.059,.001),(.367,.076,.257),.032,"bag")
bagpiece("Pouch flap",(0,-.105,.036),(.366,.031,.148),.013,"bag")
bagpiece("Linen label",(0,-.126,.042),(.220,.013,.086),.005,"paper")
for x in (-.136,.136):
    bagpiece("Tab",(x,-.118,-.040),(.029,.02,.076),.006,"edge")
    bagpiece("Stud",(x,-.13,-.043),(.020,.007,.018),.005,"gold")
label=bpy.data.curves.new("阿提","FONT")
label.font=bpy.data.fonts.load("C:/Windows/Fonts/simhei.ttf")
label.body,label.size,label.align_x,label.align_y="阿提",.079,"CENTER","CENTER"
embroidery=bpy.data.objects.new("阿提 · stitched name",label)
scene.collection.objects.link(embroidery)
embroidery.parent=pouch
embroidery.location,embroidery.rotation_euler.x=(0,-.135,.042),math.pi/2
label.materials.append(palette["ink"])
bpy.context.view_layer.objects.active=embroidery
bpy.ops.object.select_all(action="DESELECT")
embroidery.select_set(True)
bpy.ops.object.convert(target="MESH")
assert len(embroidery.data.polygons)>30

for s,kx,ky,lift in [(1,.285,-.185,0),(-1,-.277,.157,.13)]:
    cord("Trouser fold",[(kx-.078,ky-.082,1.037+lift),(kx+.009,ky-.12,1.020+lift),
                         (kx+.071,ky-.103,1.034+lift)],.004,"bag",[.1,1,.15])
    gaiter=bpy.data.objects["Gaiter.R" if s==1 else "Gaiter.L"]
    stitches=[]
    for step in range(13):
        t=step/12
        x,z=kx+.035+s*.032*t,.89+lift-.37*t
        hit,pt,_,_=gaiter.ray_cast((x,-1,z),(0,1,0))
        if hit:
            stitches.append((x,pt.y-.002,z))
    cord("Gaiter seam",stitches,.0035,"cuffs")

# Save the neutral game mesh before adding local lighting and the set.
letter=rounded_box("Folded tide chart",(.201,-.253,2.131),(.137,.024,.150),.006,"paper")
letter.rotation_euler.y=-.27
cord("Chart crease",[(.145,-.269,2.162),(.189,-.269,2.150),(.22,-.269,2.179),(.254,-.269,2.177)],
     .003,"teal",[.2,1,.8,.2])
cord("Chart print",[(.157,-.269,2.182),(.202,-.269,2.193)],.0035,"bag")
for k in range(2):
    cord("Paw digits",[(.21+k*.022,-.304,2.088),(.22+k*.022,-.317,2.074),
                       (.226+k*.022,-.310,2.067)],.0032,"cheek",[.2,1,.2])
for x in (-.245,.245):
    rounded_box("Belt loop",(x,-.086,1.795),(.024,.034,.077),.005,"seam")
bpy.ops.export_scene.gltf(filepath=str(dest/"ati.glb"),export_format="GLB",export_apply=True)
import runpy
runpy.run_path(str(Path(__file__).with_name("portable.py")),init_globals={"glb":dest/"ati.glb"})
walker=bpy.data.objects.new("Walking over the lock",None)
for item in list(scene.objects):
    if item.parent is None:
        item.parent=walker
scene.collection.objects.link(walker)
walker.rotation_euler.z=.85
for material in palette.values():
    animation_paint(material)

runpy.run_path(str(Path(__file__).with_name("canal.py")),init_globals=globals())
