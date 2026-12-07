"""Analytic ribbons, concentric shock fronts, spark showers and animated silk."""

import math
import random
from array import array

import bpy

from geometry import TAU, V, mesh, morph
from motion import pose

HITS = [
    (14, (0.56, -0.17, 2.04)),
    (26, (-0.80, -0.36, 1.28)),
    (38, (0.71, -0.16, 1.91)),
    (68, (0.05, -0.13, 1.08)),
]


def light_ink(name, rgb, energy):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    mat.surface_render_method = "BLENDED"
    t = mat.node_tree
    t.nodes.clear()
    attr = t.nodes.new("ShaderNodeAttribute")
    attr.attribute_name = "flux"
    strength = t.nodes.new("ShaderNodeMath")
    strength.operation = "MULTIPLY"
    strength.inputs[1].default_value = energy
    t.links.new(attr.outputs["Fac"], strength.inputs[0])
    emit = t.nodes.new("ShaderNodeEmission")
    emit.inputs[0].default_value = (*rgb, 1)
    t.links.new(strength.outputs[0], emit.inputs[1])
    add = t.nodes.new("ShaderNodeAddShader")
    t.links.new(t.nodes.new("ShaderNodeBsdfTransparent").outputs[0], add.inputs[0])
    t.links.new(emit.outputs[0], add.inputs[1])
    t.links.new(add.outputs[0], t.nodes.new("ShaderNodeOutputMaterial").inputs["Surface"])
    return mat


class Strips:
    def __init__(self):
        self.coords = array("f")
        self.faces, self.flux, self.ids = [], [], []

    def strip(self, edge_a, edge_b, mat, intensity=1):
        base = len(self.coords) // 3
        for i, (a, b) in enumerate(zip(edge_a, edge_b)):
            for v in (a, (a + b) * 0.5, b):
                self.coords.extend(v)
            self.flux.extend((0, intensity, 0))
            if i:
                n = base + i * 3
                self.faces.extend([(n - 3, n, n + 1, n - 2), (n - 2, n + 1, n + 2, n - 1)])
                self.ids.extend((mat, mat))

    def line(self, pts, width, mat, fade=None, intensity=1):
        a, b = [], []
        for i, p in enumerate(pts):
            tangent = pts[min(i + 1, len(pts) - 1)] - pts[max(0, i - 1)]
            side = V((tangent.z, 0, -tangent.x))
            if side.length_squared > 1e-12:
                side.normalize()
            w = width * (fade(i / (len(pts) - 1)) if fade else 1)
            a.append(p - side * w)
            b.append(p + side * w)
        self.strip(a, b, mat, intensity)

    def object(self, name, mats):
        coords = self.coords
        obj = mesh(name, list(zip(coords[::3], coords[1::3], coords[2::3])), self.faces, mats, self.ids)
        attr = obj.data.attributes.new("flux", "FLOAT", "POINT")
        attr.data.foreach_set("value", self.flux)
        return obj


def clamp(x):
    return max(0, min(1, x))


def rings(s, f):
    for j, (start, center) in enumerate(HITS):
        t = f - start
        active = 0 <= t < 12
        o = V(center)
        o.y -= 0.17
        for k, (factor, thickness, material) in enumerate(
            [(1, 0.060, 0), (1.28, 0.023, 1), (0.76, 0.018, 2), (1.36, 0.012, 2)]
        ):
            radius = (0.14 + 0.155 * max(0, t) ** 0.90) * factor * (1 if active else 0)
            pts = []
            for i in range(79):
                a = TAU * (i / 78 * (0.97 if k < 2 else 0.77)) + 0.32 * k + 0.05 * t
                w = 1 + 0.042 * math.sin(5 * a + t * 0.12) + 0.021 * math.cos(9 * a - t * 0.16)
                pts.append(
                    o
                    + V(
                        (
                            math.cos(a) * radius * w * (2.1 if j == 3 else 1),
                            math.cos(a) * radius * 0.27,
                            math.sin(a) * radius * w * (0.19 if j == 3 else 1.07),
                        )
                    )
                )
            s.line(
                pts,
                thickness * (1 - clamp(t / 12)) if active else 0,
                material,
                lambda u: min(1, u * 14, (1 - u) * 16),
            )
        # The exposed core has a torn, moving surface between the clean rims.
        for k in range(11):
            spin = k * 2.39 + t * 0.24
            pts = []
            size = (0.082 + 0.045 * max(0, t)) * (1 - clamp(t / 9)) if active else 0
            for i in range(27):
                a = TAU * i / 26 + spin
                r = size * (0.82 + 0.18 * math.cos(5 * a + spin))
                xx = r * math.cos(a)
                zz = r * math.sin(a) * math.sin(spin)
                pts.append(
                    o
                    + V(
                        (
                            xx * math.cos(spin) - zz * math.sin(spin),
                            r * 0.6 * math.sin(a),
                            xx * math.sin(spin) + zz * math.cos(spin),
                        )
                    )
                )
            s.line(pts, 0.017 * (1 - clamp(t / 9)) if active else 0, 0 if k % 3 else 2)
        for k in range(3):
            bearing = (-0.17, 0.81, 1.72)[k]
            direction = V((math.cos(bearing), -0.01, math.sin(bearing)))
            width = (0.33 if k == 0 else 0.18) * max(0, 1 - abs(t - 1) / 3) if active else 0
            s.line(
                [o - direction * width * 2.5, o, o + direction * width * 2.5],
                width * 0.14,
                0,
                lambda u: 1 if u == 0.5 else 0.001,
                2.7,
            )
        for k in range(28):
            a = k * 2.39996 + j * 0.75
            d = V((math.cos(a), 0.05 * math.sin(a * 3), math.sin(a)))
            r = 0.065 + max(0, t) * (0.065 + 0.007 * (k % 6)) if active else 0
            length = (0.16 + 0.064 * (k % 5)) * (1 - clamp(t / 9)) if active else 0
            s.line(
                [o + d * r, o + d * (r + 0.23 * length), o + d * (r + length)],
                0.012 if active else 0,
                0 if k % 5 else 3,
                lambda u: 1 if u == 0.5 else 0.025,
            )


def path_point(p, dist):
    return p["grip"] + p["tipdir"] * dist


def trails(s, f, guard):
    intervals = (
        [(4, 17), (20, 32), (34, 46), (55, 71)]
        if guard
        else [(5, 17), (21, 30), (31, 42), (49, 62), (64, 72)]
    )
    power = max([min(1, (f - a + 1) / 2, (b - f + 1) / 3) for a, b in intervals if a <= f <= b] or [0])
    for k in range(4):
        a, b = [], []
        for i in range(20):
            u = i / 19
            before = max(1, f - u * (3.9 if not guard else 3.3))
            p = pose(before, guard)
            outer = (1.25 if not guard else 1.13) - 0.049 * k
            spread = (0.035 if k else 0.51) * power * (1 - u) ** 0.72
            a.append(path_point(p, outer - spread))
            b.append(path_point(p, outer))
        s.strip(a, b, 4 if k == 0 else (0 if k == 1 else 2), 0.68 if k == 0 else 0.87)
    p = pose(f, guard)
    # Animated filaments split and rejoin around the cutting silhouette.
    for k in range(3):
        pts = []
        for i in range(28):
            u = i / 27
            axis = p["tipdir"]
            side = V((-axis.z, 0, axis.x))
            wave = math.sin(i * 1.95 + f * 1.49 + k) * 0.021 + math.sin(i * 0.72 - f * 0.92) * 0.041
            pts.append(
                path_point(p, 0.17 + u * (0.95 if guard else 1.08))
                + side * (wave + k * 0.027) * math.sin(math.pi * u) ** 0.65
            )
        s.line(pts, 0.007 + 0.005 * power, 1 if guard else 2, lambda u: 0.3 + 0.7 * math.sin(math.pi * u))


def particles(s, f):
    rng = random.Random(7120)
    for start, center in HITS:
        for j in range(50):
            delay = rng.uniform(-1.2, 2.5)
            t = f - start - delay
            dur = rng.uniform(5, 17)
            ang = rng.uniform(0, TAU)
            vel = V(
                (
                    math.cos(ang) * rng.uniform(0.065, 0.265),
                    rng.uniform(-0.115, 0.10),
                    math.sin(ang) * 0.17 + 0.072,
                )
            )
            origin = V(center) + V((rng.uniform(-0.10, 0.10), -0.13, rng.uniform(-0.07, 0.07)))
            live = 0 < t < dur
            loc = origin + vel * max(t, 0) + V((0, 0, -0.0028 * max(t, 0) ** 2))
            length = rng.uniform(0.28, 0.86) * (1 - clamp(t / dur)) if live else 0
            tail = vel - V((0, 0, 0.0056 * max(t, 0)))
            width = rng.uniform(0.005, 0.016)
            s.line(
                [loc - tail * length, loc - tail * length * 0.24, loc],
                width if live else 0,
                3 if j % 6 == 0 else (1 if j % 3 == 0 else 0),
                lambda u: 1 if u == 0.5 else 0.012,
            )
    for j in range(74):
        x, y, z = rng.uniform(-5, 5), rng.uniform(-2.25, 4), rng.uniform(0, 4.7)
        v = rng.uniform(0.009, 0.027)
        loc = V(((x + 0.015 * f + 5) % 10 - 5, y, (z + v * f) % 4.7))
        d = V((0.018 + rng.random() * 0.030, 0.012, 0.036 + rng.random() * 0.036))
        s.line(
            [loc - d, loc, loc + d * 0.5],
            0.004 + 0.006 * rng.random(),
            2 if j % 4 else 0,
            lambda u: 1 if u == 0.5 else 0,
            0.55,
        )


def discharge(s, f):
    left, right = pose(f, False), pose(f, True)
    strength = max(
        [min(1, (f - a + 1) / 2, (b - f + 1) / 2) for a, b in [(1, 5), (20, 30), (44, 54)] if a <= f <= b]
        or [0]
    )
    start = path_point(right, 1.02)
    finish = path_point(left, 0.46)
    for strand in range(3):
        points = []
        for i in range(33):
            u = i / 32
            jag = math.sin(i * 35.18 + f * 3.6 + strand) * math.sin(i * 0.83 - f * 0.97)
            drift = math.sin(10 * u + f * 0.42 + strand * 0.61)
            env = math.sin(math.pi * u)
            points.append(
                start.lerp(finish, u)
                + V((jag * 0.023, -0.08 * env, env * (0.083 * jag + 0.10 * drift + 0.034 * strand)))
            )
        s.line(points, strength * (0.014 if strand == 0 else 0.0075), 0 if strand == 0 else 1)
        for j in range(3):
            root = points[j * 6 + 4]
            side = 1 if j % 2 else -1
            branch = [
                root + V((u * 0.10, 0, side * (u * 0.13 + 0.036 * math.sin(u * 11 + f) * u)))
                for u in (0, 0.25, 0.50, 0.75, 1)
            ]
            s.line(branch, 0.006 * strength, 1, lambda u: 1 - u)


def closing_sweep(s, f):
    u = clamp((f - 66) / 6)
    for k in range(8):
        pts = []
        for i in range(35):
            t = i / 34
            width = u * (2.65 if k < 2 else 2.30 - 0.12 * k)
            a = -2.65 + t * 4.05
            pts.append(
                V(
                    (
                        -0.36 + width * math.sin(a),
                        -0.24 + u * 0.65 * math.cos(a),
                        1.14 + 0.096 * math.sin(a * 1.2) + u * 0.028 * k + 0.08 * math.cos(a),
                    )
                )
            )
        s.line(
            pts,
            u * (0.057 if k < 2 else 0.013),
            0 if k == 0 else 2,
            lambda t: min(t * 5, (1 - t) * 6, 1),
            1.4,
        )


def silk(s, f, p):
    base = p["chest"] + V((-0.045, 0.065, 0.025))
    for strand in range(2):
        a, b = [], []
        for i in range(28):
            u = i / 27
            drop = 0.60 if strand == 0 else 0.80
            drag = math.sin(f * 0.21 - u * 4.7) * (0.17 + u * 0.09)
            q = base + V(
                (
                    -(0.86 if strand == 0 else 0.64) * u,
                    0.12 * u + 0.12 * u * math.sin(f * 0.12 + u * 4 + strand),
                    -drop * u + (0.17 * math.sin(u * 4.8 + strand) + drag) * u,
                )
            )
            width = (0.079 if strand == 0 else 0.055) * (1 - 0.52 * u) * (1 - u**8)
            w = V((0.028 * u, width * 0.38 * math.sin(u * 4 + f * 0.10), width))
            a.append(q - w)
            b.append(q + w)
        s.strip(a, b, strand)


def build_effects(f, objects, mats):
    energy, cloth = Strips(), Strips()
    rings(energy, f)
    trails(energy, f, False)
    trails(energy, f, True)
    particles(energy, f)
    discharge(energy, f)
    closing_sweep(energy, f)
    silk(cloth, f, pose(f, False))
    for i, (data, name) in enumerate(
        [(energy, "Hand-drawn light in three dimensions"), (cloth, "Wind / twin scarf tails")]
    ):
        if f == 1:
            objects.append(data.object(name, mats[i]))
        morph(objects[i], data.coords, f)
