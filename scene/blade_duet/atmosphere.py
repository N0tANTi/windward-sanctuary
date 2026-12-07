"""Wind-advected dust, tumbling chips, and the briefly exposed plasma cores."""

from array import array
import math
import random

import bpy

from effects import HITS, clamp, contact_center, path_point
from geometry import TAU, V, key, mesh, morph, move, oval, surface
from motion import pose


def dust_material():
    mat = bpy.data.materials.new("Ash | light through a rolling cloud")
    mat.use_nodes = True
    mat.surface_render_method = "BLENDED"
    tree = mat.node_tree
    n, link = tree.nodes, tree.links.new
    n.clear()
    uv = n.new("ShaderNodeTexCoord").outputs["UV"]
    obj = n.new("ShaderNodeObjectInfo")
    seed = n.new("ShaderNodeMath")
    seed.operation = "MULTIPLY_ADD"
    link(obj.outputs["Random"], seed.inputs[0])
    seed.inputs[1].default_value = 17
    for f in (1, 72):
        seed.inputs[2].default_value = f * 0.016
        key(seed.inputs[2], "default_value", f)
    noise = n.new("ShaderNodeTexNoise")
    noise.noise_dimensions = "4D"
    noise.inputs["Scale"].default_value = 3.8
    noise.inputs["Detail"].default_value = 5.2
    noise.inputs["Roughness"].default_value = 0.64
    noise.inputs["Distortion"].default_value = 0.48
    link(uv, noise.inputs["Vector"])
    link(seed.outputs[0], noise.inputs["W"])
    dist = n.new("ShaderNodeVectorMath")
    dist.operation = "DISTANCE"
    dist.inputs[1].default_value = (0.5, 0.5, 0)
    link(uv, dist.inputs[0])
    edge = n.new("ShaderNodeMath")
    edge.operation = "MULTIPLY_ADD"
    link(noise.outputs["Fac"], edge.inputs[0])
    edge.inputs[1].default_value = -0.46
    link(dist.outputs["Value"], edge.inputs[2])
    coverage = n.new("ShaderNodeMapRange")
    coverage.interpolation_type = "SMOOTHERSTEP"
    coverage.inputs["From Min"].default_value = -0.16
    coverage.inputs["From Max"].default_value = 0.21
    coverage.inputs["To Min"].default_value = 0.88
    coverage.inputs["To Max"].default_value = 0
    link(edge.outputs[0], coverage.inputs[0])
    fade = n.new("ShaderNodeMath")
    fade.operation = "MULTIPLY"
    link(coverage.outputs[0], fade.inputs[0])
    link(obj.outputs["Alpha"], fade.inputs[1])
    shades = n.new("ShaderNodeValToRGB")
    lo, hi = shades.color_ramp.elements
    lo.position, lo.color = 0.27, (0.065, 0.047, 0.106, 1)
    mid = shades.color_ramp.elements.new(0.53)
    mid.color = (0.33, 0.22, 0.49, 1)
    hi.position, hi.color = 0.75, (0.78, 0.61, 1.18, 1)
    link(noise.outputs["Fac"], shades.inputs[0])
    glow = n.new("ShaderNodeEmission")
    link(shades.outputs[0], glow.inputs[0])
    mix = n.new("ShaderNodeMixShader")
    link(fade.outputs[0], mix.inputs[0])
    link(n.new("ShaderNodeBsdfTransparent").outputs[0], mix.inputs[1])
    link(glow.outputs[0], mix.inputs[2])
    link(mix.outputs[0], n.new("ShaderNodeOutputMaterial").inputs["Surface"])
    return mat


def drifting_dust():
    rng = random.Random(884)
    mat = dust_material()
    # Start, x, z, drift, radius, count. The low close-up looks through the
    # leading edge of the plume while its denser body stays behind both faces.
    events = [
        (-5, 0.82, 0.12, 0.024, 0.59, 7),
        (13, 0.54, 0.19, 0.036, 0.77, 8),
        (24, -0.65, 0.19, -0.044, 0.72, 7),
        (36, 0.75, 0.18, 0.038, 0.86, 9),
        (46, 0.90, 0.48, -0.022, 1.06, 12),
        (55, 0.84, 0.53, 0.026, 0.98, 9),
        (65, -0.53, 0.11, 0.048, 0.80, 9),
    ]
    for onset, x, z, wind, radius, count in events:
        for j in range(count):
            start = onset + rng.uniform(-1.6, 3.0)
            pos = V((x + rng.uniform(-0.40, 0.4), rng.uniform(0.14, 0.98), z + rng.uniform(-0.11, 0.16)))
            if j % 5 == 0:
                pos.y = -0.37
            velocity = V(
                (wind + rng.uniform(-0.016, 0.016), rng.uniform(-0.014, 0.014), rng.uniform(0.013, 0.044))
            )
            life = rng.uniform(13, 25)
            aspect = rng.uniform(1.05, 1.57)
            phase = rng.uniform(0, TAU)
            size = radius * rng.uniform(0.56, 1.18)
            card = mesh(
                "Suspended dust", [(-1, 0, -1), (1, 0, -1), (1, 0, 1), (-1, 0, 1)], [(0, 1, 2, 3)], [mat]
            )
            uv = card.data.uv_layers.new()
            for loop, co in zip(uv.data, [(0, 0), (1, 0), (1, 1), (0, 1)]):
                loop.uv = co
            card.rotation_euler.z = rng.uniform(-0.27, 0.27)
            for f in range(1, 73):
                age = max(0, f - start)
                t = clamp(age / life)
                envelope = math.sin(math.pi * t) ** 0.82 if 0 < t < 1 else 0
                spread = size * (0.18 + 0.99 * t**0.72) if envelope else 0
                card.scale = (aspect * spread, 1, spread)
                card.color = (1, 1, 1, envelope * (0.72 if pos.y > 0 else 0.40))
                card.rotation_euler.y = 0.12 * math.sin(phase + t * 2.4)
                move(card, pos + age * velocity + V((0.094 * t * math.sin(phase + 3 * t), 0, 0)), f)
                for path in ("scale", "color", "rotation_euler"):
                    key(card, path, f)


def flying_chips():
    rng = random.Random(29105)
    flecks = []
    for i in range(425):
        if i < 120:
            hit, location = HITS[i % 4]
            birth = hit + rng.uniform(-1.4, 3.1)
            pos = V(location)
            direction = rng.uniform(0, TAU)
            vel = V(
                (
                    math.cos(direction) * rng.uniform(0.05, 0.19),
                    rng.uniform(-0.09, 0.13),
                    math.sin(direction) * 0.12 + rng.uniform(0.045, 0.12),
                )
            )
        elif i < 260:
            birth = rng.uniform(-15, 70)
            guard = i % 3 != 0
            p = pose(max(1, birth), guard)
            pos = path_point(p, rng.uniform(0.18, 1.23)) if i % 4 else p["head"].copy()
            vel = V((rng.uniform(-0.072, 0.065), rng.uniform(-0.054, 0.058), rng.uniform(0.041, 0.14)))
        elif i < 320:
            birth = rng.choice((12, 24, 37, 49, 66)) + rng.uniform(-1, 3)
            pos = V((rng.uniform(-1.0, 1.6), rng.uniform(-0.65, 0.85), 0.055))
            vel = V((rng.uniform(-0.12, 0.13), rng.uniform(-0.12, 0.13), rng.uniform(0.057, 0.16)))
        else:
            birth = rng.uniform(39, 65)
            p = pose(birth, i % 3 == 0)
            pos = p["head"].lerp(path_point(p, 0.81), rng.random())
            pos.y -= rng.uniform(0.05, 0.76)
            vel = V((rng.uniform(-0.085, 0.072), rng.uniform(-0.058, 0.079), rng.uniform(0.055, 0.18)))
        pos += V((rng.uniform(-0.13, 0.13), rng.uniform(-0.17, 0.17), rng.uniform(-0.09, 0.09)))
        size = rng.uniform(0.012, 0.065) * (1.36 if i % 14 == 0 else 1)
        kind = 3 if 260 <= i < 320 else (2 if i % 9 == 0 else i % 2)
        flecks.append(
            (
                birth,
                pos,
                vel,
                size,
                rng.uniform(11, 26),
                rng.uniform(0, TAU),
                rng.uniform(-0.38, 0.36),
                rng.uniform(0.28, 0.77),
                kind,
            )
        )
    mats = [
        surface("Pearl splinters", (0.62, 0.73, 1), 0.34, 0.28, 1.7),
        surface("Iridescent chips", (0.34, 0.23, 0.80), 0.52, 0.22, 0.72),
        surface("Copper sparks", (1, 0.39, 0.12), 0.31, 0.21, 1.35),
        surface("Basalt spall", (0.067, 0.048, 0.096), 0.24, 0.47),
    ]
    faces = []
    ids = []
    for i, flake in enumerate(flecks):
        a = 4 * i
        faces.extend([(a, a + 1, a + 2), (a, a + 2, a + 3)])
        ids.extend([flake[-1]] * 2)
    obj = mesh("Silver flakes and spalled slate", [(0, 0, 0)] * (4 * len(flecks)), faces, mats, ids)
    for f in range(1, 73):
        coords = array("f")
        for birth, origin, vel, size, life, phase, spin, aspect, kind in flecks:
            t = max(0, f - birth)
            u = clamp(t / life)
            scale = size * min(1, t * 1.6, (1 - u) * 3.2) if 0 < t < life else 0
            pos = (
                origin
                + vel * t
                + V((0.021 * t * math.sin(phase + t * 0.18), 0, -(0.0042 if kind == 3 else 0.0025) * t * t))
            )
            if kind == 3:
                pos.z = max(0.025, pos.z)
            angle = phase + spin * t
            d = V((math.cos(angle), 0.33 * math.sin(angle * 0.7), math.sin(angle))).normalized() * scale
            side = V(
                (
                    -math.sin(angle) * math.cos(phase + t * 0.28),
                    math.sin(phase + t * 0.28),
                    math.cos(angle) * math.cos(phase + t * 0.28),
                )
            ) * (aspect * scale)
            for point in (pos + d * 1.35, pos + side * 0.70, pos - d * 0.76, pos - side * 0.65 + d * 0.17):
                coords.extend(point)
        morph(obj, coords, f)


def plasma_cores():
    mat = surface("Ionized glass", (0.12, 0.075, 0.56), 0.54, 0.24)
    tree = mat.node_tree
    noise = tree.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 4.3
    noise.inputs["Detail"].default_value = 3.8
    noise.inputs["Distortion"].default_value = 1.4
    tex = tree.nodes.new("ShaderNodeTexCoord")
    tree.links.new(tex.outputs["Generated"], noise.inputs["Vector"])
    ramp = tree.nodes.new("ShaderNodeValToRGB")
    for element, pos, c in zip(
        ramp.color_ramp.elements, (0.31, 0.71), [(0.030, 0.022, 0.32, 1), (0.83, 0.81, 1, 1)]
    ):
        element.position, element.color = pos, c
    mid = ramp.color_ramp.elements.new(0.54)
    mid.color = (0.22, 0.10, 0.78, 1)
    tree.links.new(noise.outputs["Fac"], ramp.inputs[0])
    shader = tree.nodes["Principled BSDF"]
    for channel in ("Emission Color", "Base Color"):
        tree.links.new(ramp.outputs[0], shader.inputs[channel])
    shader.inputs["Emission Strength"].default_value = 2.6
    for j, (start, center) in enumerate(HITS[:3]):
        core = oval("Shock front nucleus", mat, None, center, (1, 1, 1))
        for f in range(1, 73):
            t = f - start
            radius = (0.13 + 0.19 * math.sin(math.pi * (t + 1) / 10)) if 0 <= t <= 8 else 0
            radius *= min(1, (9 - t) / 2) if 0 <= t <= 8 else 0
            move(core, contact_center(j, t), f)
            core.scale = (radius, radius * 0.82, radius * 1.04)
            core.rotation_euler = (t * 0.16, t * 0.26, t * 0.12)
            key(core, "rotation_euler", f)
            key(core, "scale", f)
