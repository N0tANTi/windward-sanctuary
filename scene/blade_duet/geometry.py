"""Small mesh and animation primitives for the blade graveyard shot."""

import math

import bpy
from mathutils import Vector

TAU = math.tau
V = Vector


def mesh(name, vertices, faces, materials, indices=None, smooth=False):
    data = bpy.data.meshes.new(name)
    data.from_pydata(vertices, [], faces)
    data.update()
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    for mat in materials:
        data.materials.append(mat)
    if indices is not None:
        data.polygons.foreach_set("material_index", indices)
    if smooth:
        for face in data.polygons:
            face.use_smooth = True
    return obj


def surface(name, rgb, metal=0, rough=0.45, glow=0, texture=0):
    m = bpy.data.materials.new(name)
    m.diffuse_color = (*rgb, 1)
    m.use_nodes = True
    tree = m.node_tree
    bs = tree.nodes.get("Principled BSDF")
    for key, value in [
        ("Base Color", (*rgb, 1)),
        ("Metallic", metal),
        ("Roughness", rough),
        ("Emission Color", (*rgb, 1)),
        ("Emission Strength", glow),
    ]:
        bs.inputs[key].default_value = value
    if texture:
        noise = tree.nodes.new("ShaderNodeTexNoise")
        noise.inputs["Scale"].default_value = texture
        noise.inputs["Detail"].default_value = 4
        bump = tree.nodes.new("ShaderNodeBump")
        bump.inputs["Strength"].default_value = 0.22
        bump.inputs["Distance"].default_value = 0.025
        tree.links.new(noise.outputs["Fac"], bump.inputs["Height"])
        tree.links.new(bump.outputs[0], bs.inputs["Normal"])
    return m


def empty(name, parent=None):
    obj = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(obj)
    obj.parent = parent
    obj.empty_display_size = 0.1
    return obj


def lathe(name, rings, mat, sides=24, smooth=True):
    verts = [
        (r * math.cos(TAU * j / sides), r * math.sin(TAU * j / sides), z)
        for z, r in rings
        for j in range(sides)
    ]
    faces = [tuple(reversed(range(sides)))]
    for i in range(len(rings) - 1):
        for j in range(sides):
            a = i * sides + j
            b = i * sides + (j + 1) % sides
            faces.append((a, b, b + sides, a + sides))
    faces.append(tuple(range(len(verts) - sides, len(verts))))
    return mesh(name, verts, faces, [mat], smooth=smooth)


def oval(name, mat, parent, pos, size):
    rings = [
        (math.sin(math.pi * (i / 18 - 0.5)), max(0.001, math.cos(math.pi * (i / 18 - 0.5))))
        for i in range(19)
    ]
    obj = lathe(name, rings, mat, 36)
    obj.parent, obj.location, obj.scale = parent, pos, size
    return obj


def plate(name, profile, depth, mat, bevel=0):
    n = len(profile)
    verts = [(x, y, z) for y in (-depth / 2, depth / 2) for x, z in profile]
    faces = [tuple(range(n)), tuple(reversed(range(n, 2 * n)))]
    faces.extend((i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n))
    obj = mesh(name, verts, faces, [mat])
    if bevel:
        mod = obj.modifiers.new("Fine bevel catches the rim light", "BEVEL")
        mod.width, mod.segments = bevel, 2
    return obj


def torus(name, parent, pos, radius, tube, mat, squash=1):
    seg, cross = 56, 12
    verts, faces = [], []
    for i in range(seg):
        a = TAU * i / seg
        for j in range(cross):
            b = TAU * j / cross
            r = radius + tube * math.cos(b)
            verts.append((r * math.cos(a) * squash, tube * math.sin(b), r * math.sin(a)))
            faces.append(
                (
                    i * cross + j,
                    i * cross + (j + 1) % cross,
                    ((i + 1) % seg) * cross + (j + 1) % cross,
                    ((i + 1) % seg) * cross + j,
                )
            )
    obj = mesh(name, verts, faces, [mat], smooth=True)
    obj.parent, obj.location = parent, pos
    return obj


def child(obj, parent, pos=(0, 0, 0)):
    obj.parent, obj.location = parent, pos
    return obj


def key(obj, path, frame):
    obj.keyframe_insert(data_path=path, frame=frame)


def move(obj, pos, frame):
    obj.location = pos
    key(obj, "location", frame)


def orient_segment(obj, a, b, frame):
    delta = b - a
    quat = delta.to_track_quat("Z", "Y")
    quat.make_compatible(obj.rotation_quaternion)
    obj.rotation_mode = "QUATERNION"
    obj.rotation_quaternion = quat
    obj.scale.z = delta.length
    move(obj, a, frame)
    key(obj, "rotation_quaternion", frame)
    key(obj, "scale", frame)


def morph(obj, coordinates, frame):
    """Absolute keys keep a topology-stable effect editable in the .blend."""
    shape = obj.shape_key_add(name=f"Exposure {frame:02}", from_mix=False)
    keys = obj.data.shape_keys
    keys.use_relative = False
    shape.interpolation = "KEY_LINEAR"
    shape.data.foreach_set("co", coordinates)
    keys.eval_time = shape.frame
    key(keys, "eval_time", frame)
