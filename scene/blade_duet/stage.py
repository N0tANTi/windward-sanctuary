"""Seeded slate pavement, suspended basalt, grave markers, and overcast sky."""

import math
import random

import bpy
from mathutils import Vector

from geometry import TAU, mesh, surface


class Batch:
    def __init__(self):
        self.v, self.f, self.mi = [], [], []

    def face(self, points, mat):
        start = len(self.v)
        self.v.extend(points)
        self.f.append(tuple(range(start, len(self.v))))
        self.mi.append(mat)

    def join(self, name, mats):
        return mesh(name, self.v, self.f, mats, self.mi)


def height(x, y):
    radius = math.hypot((x - 2.2) / 2.25, (y - 1.95) / 1.55)
    rim = 0.36 * math.exp(-(((radius - 1) / 0.24) ** 2))
    basin = -0.38 * math.exp(-((radius / 0.79) ** 4))
    return -0.062 + rim + basin + 0.035 * math.sin(1.7 * x + 0.7 * y) * math.sin(1.4 * y)


def mineral(mat, frequency):
    tree = mat.node_tree
    shader = tree.nodes.get("Principled BSDF")
    p = tree.nodes.new("ShaderNodeNewGeometry").outputs["Position"]
    noise = tree.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = frequency
    noise.inputs["Detail"].default_value = 5.0
    tree.links.new(p, noise.inputs["Vector"])
    ramp = tree.nodes.new("ShaderNodeValToRGB")
    color = tuple(shader.inputs["Base Color"].default_value)[:3]
    for elem, factor, pos in zip(ramp.color_ramp.elements, (0.32, 1.38), (0.22, 0.78)):
        elem.position = pos
        elem.color = (*[x * factor for x in color], 1)
    tree.links.new(noise.outputs["Fac"], ramp.inputs[0])
    tree.links.new(ramp.outputs[0], shader.inputs["Base Color"])
    for node in tree.nodes:
        if node.bl_idname == "ShaderNodeTexNoise" and node != noise:
            tree.links.new(p, node.inputs["Vector"])


def aerial_perspective(mats):
    # Beer-Lambert extinction on scenery retains the clear air of the close-ups.
    for mat in mats:
        tree = mat.node_tree
        distance = tree.nodes.new("ShaderNodeCameraData")
        clear = tree.nodes.new("ShaderNodeMath")
        clear.operation = "SUBTRACT"
        clear.inputs[1].default_value = 9.5
        tree.links.new(distance.outputs["View Distance"], clear.inputs[0])
        density = tree.nodes.new("ShaderNodeMath")
        density.operation = "MULTIPLY"
        density.inputs[1].default_value = -0.032
        tree.links.new(clear.outputs[0], density.inputs[0])
        trans = tree.nodes.new("ShaderNodeMath")
        trans.operation = "EXPONENT"
        tree.links.new(density.outputs[0], trans.inputs[0])
        scatter = tree.nodes.new("ShaderNodeEmission")
        scatter.inputs[0].default_value = (0.43, 0.414, 0.425, 1)
        mix = tree.nodes.new("ShaderNodeMixShader")
        tree.links.new(trans.outputs[0], mix.inputs[0])
        tree.links.new(scatter.outputs[0], mix.inputs[1])
        tree.links.new(tree.nodes["Principled BSDF"].outputs[0], mix.inputs[2])
        tree.links.new(mix.outputs[0], tree.nodes.get("Material Output").inputs["Surface"])


def clip(poly, dx, dy, limit):
    out = []
    for a, b in zip(poly, poly[1:] + poly[:1]):
        va, vb = a[0] * dx + a[1] * dy - limit, b[0] * dx + b[1] * dy - limit
        if va <= 0:
            out.append(a)
        if (va < 0) != (vb < 0):
            t = va / (va - vb)
            out.append((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t))
    return out


def basalt(batch, rng, x, y, z, radius, tall, mat, hanging=False):
    n = rng.randrange(5, 9)
    angles = [(i + rng.uniform(-0.19, 0.19)) * TAU / n for i in range(n)]
    widths = [rng.uniform(0.73, 1.22) for _ in angles]
    rings = []
    levels = (
        [(-0.95, 0.19), (-0.54, 0.63), (-0.12, 0.99), (0.22, 0.87), (0.38, 0.45)]
        if hanging
        else [(0, 0.8), (0.32, 1), (0.78, 0.69), (1, 0.24)]
    )
    for level, factor in levels:
        rings.append(
            [
                (
                    x + radius * w * factor * math.cos(a) + level * radius * 0.13,
                    y + 0.76 * radius * w * factor * math.sin(a),
                    z + tall * (level + rng.uniform(-0.09, 0.09)),
                )
                for a, w in zip(angles, widths)
            ]
        )
    batch.face(rings[-1], mat)
    for low, high in zip(rings, rings[1:]):
        for i in range(n):
            j = (i + 1) % n
            batch.face([low[i], low[j], high[i]], mat)
            batch.face([high[i], low[j], high[j]], mat)


def sky(scene):
    world = bpy.data.worlds.new("Ash ceiling | layered stratus")
    scene.world, world.use_nodes = world, True
    t = world.node_tree
    coords = t.nodes.new("ShaderNodeTexCoord")
    scale = t.nodes.new("ShaderNodeVectorMath")
    scale.operation = "MULTIPLY"
    scale.inputs[1].default_value = (3.6, 3.6, 16)
    t.links.new(coords.outputs["Normal"], scale.inputs[0])
    noise = t.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 1.45
    noise.inputs["Detail"].default_value = 5.2
    noise.inputs["Roughness"].default_value = 0.64
    t.links.new(scale.outputs[0], noise.inputs["Vector"])
    split = t.nodes.new("ShaderNodeSeparateXYZ")
    t.links.new(coords.outputs["Normal"], split.inputs[0])
    absolute = t.nodes.new("ShaderNodeMath")
    absolute.operation = "ABSOLUTE"
    t.links.new(split.outputs["Z"], absolute.inputs[0])
    amount = t.nodes.new("ShaderNodeMapRange")
    amount.inputs["From Max"].default_value = 0.22
    t.links.new(absolute.outputs[0], amount.inputs[0])
    ramp = t.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.20
    ramp.color_ramp.elements[0].color = (0.035, 0.031, 0.052, 1)
    ramp.color_ramp.elements[1].position = 0.76
    ramp.color_ramp.elements[1].color = (0.54, 0.51, 0.51, 1)
    t.links.new(noise.outputs["Fac"], ramp.inputs[0])
    mix = t.nodes.new("ShaderNodeMixRGB")
    mix.inputs[1].default_value = (0.48, 0.465, 0.47, 1)
    t.links.new(amount.outputs[0], mix.inputs[0])
    t.links.new(ramp.outputs[0], mix.inputs[2])
    t.links.new(mix.outputs[0], t.nodes["Background"].inputs["Color"])


def build(scene):
    rng = random.Random(8314)
    sky(scene)
    slates = [
        surface("Shale / %02d" % i, (v, v * 0.96, v * 1.12), 0.16, 0.58, texture=43)
        for i, v in enumerate((0.053, 0.067, 0.076, 0.088, 0.096, 0.108))
    ]
    seam = surface("Split faces", (0.055, 0.051, 0.068), 0.1, 0.71)
    for mat in slates:
        mineral(mat, 2.2)
    basin = surface("Obsidian floor of the basin", (0.016, 0.013, 0.029), 0.32, 0.28, texture=31)
    mineral(basin, 3.6)
    aerial_perspective(slates + [seam, basin])
    flat = Batch()
    sites = {
        (i, j): ((i + rng.uniform(0.13, 0.88)) * 0.95, (j + rng.uniform(0.13, 0.88)) * 0.95)
        for i in range(-17, 18)
        for j in range(-9, 22)
    }
    for (i, j), (x, y) in sites.items():
        poly = [(-1.6, -1.6), (1.6, -1.6), (1.6, 1.6), (-1.6, 1.6)]
        for k in range(i - 2, i + 3):
            for l in range(j - 2, j + 3):
                if (k, l) not in sites or (k, l) == (i, j):
                    continue
                a, b = sites[k, l]
                dx, dy = a - x, b - y
                poly = clip(poly, dx, dy, (dx * dx + dy * dy) / 2)
        inset = rng.uniform(0.990, 0.998)
        jitter = rng.uniform(-0.012, 0.012)
        verts = [(x + a * inset, y + b * inset, height(x + a, y + b) + jitter) for a, b in poly]
        idx = rng.choices(range(6), weights=[1, 2, 4, 5, 3, 1])[0]
        if math.hypot((x - 2.2) / 2.25, (y - 1.95) / 1.55) < 0.89:
            idx = 7
        center = (x, y, height(x, y) + jitter + 0.012)
        for a, b in zip(verts, verts[1:] + verts[:1]):
            flat.face([a, b, center], idx)
            flat.face([a, (a[0], a[1], a[2] - 0.055), (b[0], b[1], b[2] - 0.055), b], 6)
    flat.face([(-120, -80, -0.47), (120, -80, -0.47), (120, 140, -0.47), (-120, 140, -0.47)], 3)
    flat.join("01 | cleft slate plates", slates + [seam, basin])
    rock = Batch()
    stone = [
        surface("Basalt / %d" % i, (v * 0.95, v * 0.93, v), 0.12, 0.72, texture=19)
        for i, v in enumerate((0.06, 0.095, 0.13, 0.23, 0.31, 0.39))
    ]
    for mat in stone:
        mineral(mat, 1.9)
    aerial_perspective(stone)
    for _ in range(510):
        x, y = rng.uniform(-17, 17), rng.uniform(-6, 22)
        if -2.2 < x < 2.5 and -1 < y < 1:
            continue
        r = 0.025 + rng.random() ** 4 * 0.36
        basalt(rock, rng, x, y, height(x, y), r, r * rng.uniform(0.5, 1.4), rng.randrange(3))
    for x, y, z, r in [
        (-7, 18, 5.1, 1.47),
        (-5.6, 23, 6.3, 1.8),
        (0.3, 26, 6.5, 0.81),
        (8.7, 21, 6.4, 1.53),
        (12, 25, 7.6, 1.72),
        (-13, 25, 6.8, 2.2),
        (-2.8, 16, 5.7, 0.40),
    ]:
        basalt(rock, rng, x, y, z, r, r * 1.32, 3, True)
        for _ in range(8):
            a = rng.uniform(0, TAU)
            rr = r * rng.uniform(0.21, 0.56)
            basalt(
                rock,
                rng,
                x + 0.67 * r * math.cos(a),
                y + 0.54 * r * math.sin(a),
                z + r * rng.uniform(-0.45, 0.32),
                rr,
                rr * rng.uniform(1.2, 2.7),
                rng.choice([3, 4]),
                True,
            )
    for _ in range(44):
        x, y = rng.uniform(-90, 90), rng.uniform(32, 78)
        basalt(rock, rng, x, y, -0.7, rng.uniform(0.38, 1.35), rng.uniform(1, 7.6), 5)
    # Low, slanting outcrops around the basin break up the plane behind the figures.
    for j in range(15):
        a = j * 0.24 - 0.32
        x, y = 2.2 + 2.4 * math.cos(a), 1.95 + 1.64 * math.sin(a)
        basalt(
            rock,
            rng,
            x,
            y,
            height(x, y) - 0.12,
            rng.uniform(0.47, 0.90),
            rng.uniform(0.22, 0.54),
            rng.randrange(3),
        )
    rock.join("02 | suspended basalt and distant monoliths", stone)
    markers = Batch()
    mats = [
        surface("Weathered iron", (0.095, 0.087, 0.106), 0.49, 0.54),
        surface("Old hilts", (0.045, 0.038, 0.048), 0.26, 0.68),
        surface("Wind-torn standards", (0.043, 0.036, 0.071), 0.03, 0.82),
        surface("Fold of cloth", (0.082, 0.068, 0.112), 0.03, 0.76),
    ]
    aerial_perspective(mats)

    def bar(a, b, w, material):
        x, y, z = a
        dx, dy, dz = b
        markers.face([(x - w, y, z), (x + w, y, z), (dx + w, dy, dz), (dx - w, dy, dz)], material)
        markers.face([(x, y - w, z), (x, y + w, z), (dx, dy + w, dz), (dx, dy - w, dz)], material)

    for _ in range(190):
        x, y = rng.uniform(-30, 30), rng.uniform(2.7, 33)
        h = rng.uniform(0.48, 1.5)
        lean = rng.uniform(-0.27, 0.24)
        bar((x, y, -0.2), (x + lean, y, h * 0.72), 0.024, 0)
        bar((x + lean, y, h * 0.72), (x + lean + 0.045, y, h), 0.014, 1)
        bar((x + lean - 0.12, y, h * 0.71), (x + lean + 0.12, y, h * 0.72), 0.012, 0)
    for x, y, h in [
        (-4.3, 5.8, 2.5),
        (-7.5, 12, 3.1),
        (4.8, 7.6, 2.25),
        (9.2, 15, 3.1),
        (-1.1, 14, 2.5),
        (2.8, 21, 2.8),
        (-11, 19, 3.3),
        (-17, 26, 3.5),
    ]:
        bar((x, y, -0.12), (x - 0.10, y, h + 0.10), 0.023, 0)
        for k in range(6):
            length = rng.uniform(0.78, 1.14) * h * 0.34
            last = None
            for i in range(10):
                u = i / 9
                xx = x - 0.1 + length * u
                yy = y + 0.1 * math.sin(7 * u) + u * 0.18
                zz = h - 0.065 * k - 0.10 * u + 0.064 * math.sin(8 * u + 0.15 * k)
                edge = [(xx, yy, zz), (xx, yy, zz - 0.088 * (1 - 0.73 * u**6))]
                if last:
                    markers.face([last[0], last[1], edge[1], edge[0]], 2 + (i in (3, 4)))
                last = edge
    markers.join("03 | grave markers and frayed standards", mats)


def lamp(name, kind, pos, color, power, size=1, target=None):
    data = bpy.data.lights.new(name, kind)
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    obj.location = pos
    data.color, data.energy = color, power
    if kind == "AREA":
        data.shape, data.size = "DISK", size
    elif kind == "POINT":
        data.shadow_soft_size = size
        data.use_shadow = False
    if target is not None:
        obj.rotation_euler = (Vector(target) - obj.location).to_track_quat("-Z", "Y").to_euler()
    return obj
