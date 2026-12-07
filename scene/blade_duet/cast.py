"""Two articulated designs built from turned shells, cut metal and crystal."""

import math
from array import array

from geometry import TAU, V, child, empty, key, lathe, mesh, morph, move, oval, plate, surface, torus


def palette():
    mats = {
        "pearl": surface("01 / twilight lacquer", (0.119, 0.072, 0.46), 0.47, 0.28, 0.13),
        "pearlLight": surface("02 / pearl ceramic", (0.24, 0.19, 0.70), 0.41, 0.27, 0.11),
        "cobalt": surface("03 / anodized ultramarine", (0.021, 0.025, 0.19), 0.70, 0.25, 0.11),
        "facet": surface("04 / blade-blue facets", (0.043, 0.067, 0.38), 0.53, 0.27, 0.13),
        "dark": surface("05 / manganese joints", (0.022, 0.017, 0.067), 0.59, 0.27),
        "silver": surface("06 / polished edge", (0.54, 0.70, 0.98), 0.77, 0.19, 0.15),
        "ice": surface("07 / glacial edge", (0.31, 0.64, 1), 0.22, 0.26, 2.4),
        "lilac": surface("08 / lilac inner line", (0.56, 0.24, 1), 0.27, 0.24, 1.8),
        "silk": surface("09 / glacier silk", (0.021, 0.17, 0.46), 0.23, 0.39, 0.14),
        "gold": surface("10 / pale brass bindings", (0.64, 0.32, 0.115), 0.70, 0.28),
    }
    for name, tint in [("pearl", (0.55, 0.28, 1)), ("cobalt", (0.16, 0.34, 1)), ("facet", (0.26, 0.35, 1))]:
        tree = mats[name].node_tree
        facing = tree.nodes.new("ShaderNodeLayerWeight")
        rim = tree.nodes.new("ShaderNodeValToRGB")
        rim.color_ramp.interpolation = "EASE"
        rim.color_ramp.elements[0].position = 0.55
        rim.color_ramp.elements[0].color = (0.02, 0.02, 0.02, 1)
        rim.color_ramp.elements[1].position = 0.97
        rim.color_ramp.elements[1].color = (0.95, 0.95, 0.95, 1)
        tree.links.new(facing.outputs["Facing"], rim.inputs[0])
        shader = tree.nodes["Principled BSDF"]
        shader.inputs["Emission Color"].default_value = (*tint, 1)
        tree.links.new(rim.outputs[0], shader.inputs["Emission Strength"])
    mask = mats["pearl"].copy()
    mask.name = "Violet glass / illuminated chin"
    tree = mask.node_tree
    shader = tree.nodes["Principled BSDF"]
    normal = tree.nodes.new("ShaderNodeSeparateXYZ")
    tree.links.new(tree.nodes.new("ShaderNodeNewGeometry").outputs["Normal"], normal.inputs[0])
    under = tree.nodes.new("ShaderNodeMapRange")
    under.inputs["From Min"].default_value = -0.90
    under.inputs["From Max"].default_value = 0.18
    under.inputs["To Min"].default_value = 1.38
    under.inputs["To Max"].default_value = 0
    tree.links.new(normal.outputs["Z"], under.inputs[0])
    glow = tree.nodes.new("ShaderNodeMath")
    glow.operation = "ADD"
    tree.links.new(shader.inputs["Emission Strength"].links[0].from_socket, glow.inputs[0])
    tree.links.new(under.outputs[0], glow.inputs[1])
    tree.links.new(glow.outputs[0], shader.inputs["Emission Strength"])
    mats["mask"] = mask
    return mats


def local_plate(parent, name, outline, depth, mat, y=0, bevel=0.008):
    return child(plate(name, outline, depth, mat, bevel), parent, (0, y, 0))


def jewel(parent, name, start, end, width, mat, sides=5):
    tip = V(end) - V(start)
    obj = lathe(name, [(0, width * 0.45), (0.20, width), (0.59, width * 0.70), (1, 0.002)], mat, sides, False)
    child(obj, parent, start)
    obj.scale.z = tip.length
    obj.rotation_euler = tip.to_track_quat("Z", "Y").to_euler()
    return obj


def weapon(parent, guard, m):
    if not guard:
        local_plate(
            parent,
            "Moonsteel | swept cutting silhouette",
            [
                (-0.039, 0.03),
                (0.042, 0.03),
                (0.047, 0.72),
                (0.10, 1.17),
                (0.064, 1.30),
                (0.039, 1.21),
                (-0.017, 0.82),
            ],
            0.034,
            m["silver"],
        )
        local_plate(
            parent,
            "Pearl | luminous spine",
            [
                (0.024, 0.08),
                (0.042, 0.08),
                (0.047, 0.72),
                (0.097, 1.17),
                (0.064, 1.30),
                (0.075, 1.15),
                (0.026, 0.73),
            ],
            0.008,
            m["lilac"],
            -0.019,
            0.001,
        )
        for i in range(9):
            binding = lathe(
                "Plait on indigo hilt",
                [(0, 0.035), (0.015, 0.043), (0.026, 0.036)],
                m["dark" if i % 2 else "pearlLight"],
                12,
            )
            child(binding, parent, (0, 0, -0.269 + i * 0.03))
        oval("Tsuba", m["gold"], parent, (0, 0, 0.022), (0.12, 0.077, 0.022))
        return
    staff = lathe(
        "Rime | faceted pole", [(-0.66, 0.027), (-0.58, 0.037), (0.57, 0.035), (0.86, 0.044)], m["cobalt"], 10
    )
    child(staff, parent)
    for z in (-0.57, -0.17, 0.12, 0.56, 0.78):
        child(lathe("Silver ferrule", [(0, 0.041), (0.035, 0.042)], m["silver"], 12), parent, (0, 0, z))
    outline = [
        (-0.035, 0.64),
        (-0.20, 0.55),
        (-0.47, 0.30),
        (-0.59, 0.10),
        (-0.55, 0.44),
        (-0.40, 0.79),
        (-0.17, 0.99),
        (-0.05, 1.29),
        (0.06, 1.13),
        (0.12, 0.90),
        (0.29, 0.76),
        (0.40, 0.52),
        (0.22, 0.62),
        (0.07, 0.65),
    ]
    local_plate(parent, "Rime | bifurcated crescent", outline, 0.09, m["facet"], bevel=0.016)
    local_plate(
        parent,
        "Frosted outer edge",
        [
            (-0.59, 0.10),
            (-0.55, 0.44),
            (-0.40, 0.79),
            (-0.17, 0.99),
            (-0.05, 1.29),
            (-0.10, 0.93),
            (-0.35, 0.74),
            (-0.49, 0.43),
        ],
        0.025,
        m["ice"],
        -0.049,
    )
    local_plate(
        parent,
        "Dark inner facet",
        [(-0.49, 0.43), (-0.35, 0.73), (-0.08, 0.94), (-0.05, 0.72)],
        0.021,
        m["cobalt"],
        -0.052,
    )
    local_plate(
        parent,
        "Counterpoint cutting edge",
        [(0.07, 1.09), (0.13, 0.90), (0.29, 0.76), (0.40, 0.52), (0.27, 0.66), (0.16, 0.75)],
        0.019,
        m["ice"],
        -0.051,
    )
    oval("Polearm cabochon", m["lilac"], parent, (0, -0.065, 0.82), (0.073, 0.035, 0.093))


class FlexLimb:
    """One tapered skin through the bend, including the forearm or greave finish."""

    def __init__(self, name, leg, guard, m):
        self.leg, self.guard = leg, guard
        self.n = 16
        self.rings = [
            (0, 0.64),
            (0.05, 0.91),
            (0.17, 1),
            (0.32, 0.91),
            (0.48, 0.82),
            (0.62, 0.72),
            (0.74, 0.64),
            (0.84, 0.61),
            (0.92, 0.60),
            (1, 0.59),
            (1.08, 0.59),
            (1.16, 0.63),
            (1.25, 0.75),
            (1.37, 0.83),
            (1.51, 0.80),
            (1.66, 0.68),
            (1.80, 0.56),
            (1.92, 0.48),
            (2, 0.40),
        ]
        faces, ids = [], []
        for j, ((u, _), (v, _)) in enumerate(zip(self.rings, self.rings[1:])):
            for k in range(self.n):
                a = j * self.n + k
                b = j * self.n + (k + 1) % self.n
                faces.append((a, b, b + self.n, a + self.n))
                if guard and v > 1.17 and k in (0, 1, 2, 3, 13, 14, 15):
                    ids.append(2 if k == 1 and 1.25 < u < 1.80 else 1)
                else:
                    ids.append(0)
        faces.extend(
            [
                tuple(reversed(range(self.n))),
                tuple(range((len(self.rings) - 1) * self.n, len(self.rings) * self.n)),
            ]
        )
        ids.extend((0, 0))
        self.obj = mesh(
            name,
            [(0, 0, 0)] * (len(self.rings) * self.n),
            faces,
            [m["cobalt" if guard else "pearlLight"], m["facet"], m["silver"]],
            ids,
            smooth=True,
        )

    def animate(self, a, b, c, f):
        entry = a.lerp(b, 0.78)
        exit = b.lerp(c, 0.22)
        points = []
        for u, _ in self.rings:
            if u < 0.78:
                p = a.lerp(b, u)
            elif u > 1.22:
                p = b.lerp(c, u - 1)
            else:
                t = (u - 0.78) / 0.44
                p = entry * (1 - t) ** 2 + b * (2 * t * (1 - t)) + exit * t * t
            points.append(p)
        coords = array("f")
        for j, ((u, width), p) in enumerate(zip(self.rings, points)):
            axis = (points[min(j + 1, len(points) - 1)] - points[max(0, j - 1)]).normalized()
            side = axis.cross(V((0, 1, 0))).normalized()
            normal = axis.cross(side)
            r = (0.102 if self.leg else 0.078) * width * (1.03 if self.guard else 1)
            if self.guard and self.leg and u > 1:
                r *= 1 + 0.35 * math.sin(math.pi * (u - 1))
            for k in range(self.n):
                ang = TAU * k / self.n
                coords.extend(p + side * (r * math.cos(ang)) + normal * (r * 0.88 * math.sin(ang)))
        morph(self.obj, coords, f)


class Actor:
    def __init__(self, guard, m):
        self.guard = guard
        name = "Rime" if guard else "Pearl"
        self.head = empty(name + " / mask axis")
        self.spine = empty(name + " / trunk axis")
        self.prop = empty(name + " / prop axis")
        self.hands, self.feet, self.limbs = [], [], {}
        body = m["cobalt" if guard else "pearl"]
        light = m["facet" if guard else "pearlLight"]
        trunk = lathe(
            name + " / sculpted cuirass",
            [
                (-0.15, 0.050),
                (-0.09, 0.104),
                (0, 0.135),
                (0.12, 0.128),
                (0.41, 0.125),
                (0.64, 0.171),
                (0.79, 0.189),
                (0.91, 0.153),
                (1, 0.089),
            ],
            body,
            10 if guard else 28,
            not guard,
        )
        child(trunk, self.spine)
        trunk.scale.x = 0.93
        trunk.scale.y = 0.73
        oval("Gorget", m["dark" if guard else "silk"], self.spine, (0, 0, 1.014), (0.118, 0.102, 0.078))
        if guard:
            for side in (-1, 1):
                jewel(
                    self.spine,
                    "Breastplate prism",
                    (side * 0.115, -0.070, 0.69),
                    (side * 0.024, -0.14, 0.33),
                    0.076,
                    light,
                )
                jewel(
                    self.spine,
                    "Floating tasset",
                    (side * 0.113, 0, 0.22),
                    (side * 0.24, 0.037, -0.20),
                    0.076,
                    light,
                )
            torus("Hollow face | indigo casting", self.head, (0, 0, 0), 0.223, 0.085, body, 0.86)
            torus("Inset polished rim", self.head, (0, -0.064, 0), 0.185, 0.023, m["silver"], 0.86)
            torus("Inner filament", self.head, (0, -0.071, 0), 0.162, 0.009, m["lilac"], 0.86)
            for j, (x, y, z, h) in enumerate(
                [
                    (-0.18, 0.03, 0.09, 0.30),
                    (-0.13, 0.08, 0.16, 0.36),
                    (-0.065, 0.07, 0.18, 0.41),
                    (0.024, 0.10, 0.21, 0.49),
                    (0.12, 0.06, 0.16, 0.43),
                    (0.18, 0.03, 0.11, 0.32),
                    (0.21, 0, 0.03, 0.22),
                ]
            ):
                jewel(
                    self.head,
                    "Seven cut-glass tines",
                    (x, y, z),
                    (x * 1.55 + 0.023, y + 0.046, z + h),
                    0.070,
                    m["ice" if j in (0, 3, 5) else "facet"],
                )
        else:
            self.head.scale = (0.92, 0.92, 0.92)
            oval("Polished violet orb", m["mask"], self.head, (0, 0, 0), (0.278, 0.254, 0.279))
            for side in (-1, 1):
                eye = oval(
                    "Short enamel eye",
                    m["ice"],
                    self.head,
                    (side * 0.091, -0.241, 0.009),
                    (0.043, 0.009, 0.011),
                )
                eye.rotation_euler.y = side * -0.19
            for x, y, z in [(-0.20, 0.045, 0.09), (-0.13, 0.13, 0.16), (0.13, 0.08, 0.17)]:
                jewel(
                    self.head,
                    "Amethyst quill",
                    (x, y, z),
                    (x - 0.074, y + 0.056, z + 0.19),
                    0.049,
                    m["lilac"],
                )
            oval("Scarf knot", m["silk"], self.spine, (-0.102, 0.065, 0.94), (0.12, 0.10, 0.09))
        for i in range(2):
            for kind in ("arm", "leg"):
                self.limbs[kind, i] = FlexLimb(f"{name} / {kind} {i + 1}", kind == "leg", guard, m)
            glove = oval(name + " / fitted glove", body, None, (0, 0, 0), (0.058, 0.060, 0.081))
            self.hands.append(glove)
            foot = empty(name + " / sabaton")
            sign = -1 if guard else 1
            toe = oval(
                "Pointed foot",
                body,
                foot,
                (sign * 0.048, -0.019, -0.042),
                (0.116 if guard else 0.129, 0.062, 0.048),
            )
            if guard:
                toe.rotation_euler.y = -0.23
            self.feet.append(foot)
        weapon(self.prop, guard, m)

    def set_pose(self, p, f):
        move(self.spine, p["pelvis"], f)
        self.spine.scale.z = (p["chest"] - p["pelvis"]).length
        self.spine.rotation_euler = (0, math.radians(p["tilt"]), 0)
        key(self.spine, "scale", f)
        key(self.spine, "rotation_euler", f)
        move(self.head, p["head"], f)
        self.head.rotation_euler = (
            0.045 * math.sin(f * 0.16),
            math.radians(p["head_tilt"]),
            (-0.50 if self.guard else 0.76) + p["sway"] * 0.095,
        )
        key(self.head, "rotation_euler", f)
        move(self.prop, p["grip"], f)
        self.prop.rotation_mode = "QUATERNION"
        rotation = p["prop_rotation"].copy()
        rotation.make_compatible(self.prop.rotation_quaternion)
        self.prop.rotation_quaternion = rotation
        key(self.prop, "rotation_quaternion", f)
        for i in range(2):
            self.limbs["arm", i].animate(p["shoulder", i], p["elbow", i], p["hand", i], f)
            self.limbs["leg", i].animate(p["hip", i], p["knee", i], p["ankle", i], f)
            self.hands[i].rotation_mode = "QUATERNION"
            self.hands[i].rotation_quaternion = (p["hand", i] - p["elbow", i]).to_track_quat("Z", "Y")
            key(self.hands[i], "rotation_quaternion", f)
            move(self.hands[i], p["hand", i], f)
            move(self.feet[i], p["ankle", i], f)
            self.feet[i].rotation_euler.y = math.radians(p["flip"])
            key(self.feet[i], "rotation_euler", f)
