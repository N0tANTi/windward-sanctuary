"""Two articulated designs built from turned shells, cut metal and crystal."""

import math

from geometry import V, child, empty, key, lathe, move, orient_segment, oval, plate, surface, torus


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


class Actor:
    def __init__(self, guard, m):
        self.guard = guard
        name = "Rime" if guard else "Pearl"
        self.head = empty(name + " / mask axis")
        self.spine = empty(name + " / trunk axis")
        self.prop = empty(name + " / prop axis")
        self.hands, self.feet, self.segments, self.knuckles = [], [], {}, {}
        body = m["cobalt" if guard else "pearl"]
        light = m["facet" if guard else "pearlLight"]
        trunk = lathe(
            name + " / sculpted cuirass",
            [
                (0, 0.095),
                (0.12, 0.134),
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
        trunk.scale.x = 1.04
        trunk.scale.y = 0.73
        oval("Hip shell", body, self.spine, (0, 0, 0.045), (0.148, 0.116, 0.158))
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
            oval("Polished violet orb", body, self.head, (0, 0, 0), (0.278, 0.254, 0.279))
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
            for part, r in [("upper arm", 0.095), ("forearm", 0.085), ("thigh", 0.112), ("shin", 0.097)]:
                if guard:
                    r *= 1.13
                rings = [
                    (0, r * 0.55),
                    (0.10, r * 0.92),
                    (0.27, r),
                    (0.64, r * 0.81),
                    (0.89, r * 0.63),
                    (1, r * 0.53),
                ]
                if part == "shin" and guard:
                    rings = [
                        (0, r * 0.87),
                        (0.15, r * 1.36),
                        (0.56, r * 1.13),
                        (0.88, r * 0.75),
                        (1, r * 0.66),
                    ]
                limb = lathe(
                    name + " / " + part,
                    rings,
                    light if part == "forearm" else body,
                    12 if guard else 24,
                    not guard or part in ("upper arm", "thigh"),
                )
                self.segments[part, i] = limb
                if guard and part in ("shin", "forearm", "upper arm"):
                    jewel(
                        limb,
                        "Angular vambrace",
                        (-0.01, -r * 0.61, 0.12),
                        (-0.038, -r * 0.47, 0.97),
                        r * 0.84,
                        m["facet"],
                    )
                    jewel(
                        limb,
                        "Inlaid silver seam",
                        (0, -r * 0.96, 0.18),
                        (-0.025, -r * 0.60, 0.78),
                        0.014,
                        m["silver"],
                    )
                if not guard and part in ("forearm", "shin"):
                    for j in range(4 if part == "forearm" else 2):
                        z = 0.54 + 0.083 * j
                        child(
                            lathe(
                                "Woven joint binding",
                                [(0, r * (0.83 - 0.038 * j)), (0.041, r * (0.83 - 0.038 * j))],
                                m["dark"],
                                14,
                            ),
                            limb,
                            (0, 0, z),
                        )
            for joint, r in [("shoulder", 0.107), ("elbow", 0.072), ("knee", 0.093)]:
                self.knuckles[joint, i] = oval(
                    name + " / " + joint,
                    m["facet" if guard else "pearlLight"],
                    None,
                    (0, 0, 0),
                    (r, r * 0.93, r),
                )
            self.hands.append(oval(name + " / glove", light, None, (0, 0, 0), (0.078, 0.075, 0.092)))
            foot = empty(name + " / sabaton")
            sign = -1 if guard else 1
            oval("Pointed foot", body, foot, (sign * 0.060, -0.019, -0.038), (0.141, 0.085, 0.068))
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
            math.radians(p["tilt"] * 0.81),
            -0.44 if self.guard else 0.52,
        )
        key(self.head, "rotation_euler", f)
        move(self.prop, p["grip"], f)
        self.prop.rotation_euler = (0, math.radians(90 - p["angle"]), 0)
        key(self.prop, "rotation_euler", f)
        for i in range(2):
            for part, a, b in [
                ("upper arm", "shoulder", "elbow"),
                ("forearm", "elbow", "hand"),
                ("thigh", "hip", "knee"),
                ("shin", "knee", "ankle"),
            ]:
                orient_segment(self.segments[part, i], p[a, i], p[b, i], f)
            for joint in ("shoulder", "elbow", "knee"):
                move(self.knuckles[joint, i], p[joint, i], f)
            move(self.hands[i], p["hand", i], f)
            move(self.feet[i], p["ankle", i], f)
            self.feet[i].rotation_euler.y = math.radians(p["flip"])
            key(self.feet[i], "rotation_euler", f)
