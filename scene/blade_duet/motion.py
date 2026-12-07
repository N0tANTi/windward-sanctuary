"""Hand-authored poses, virtual two-link joints and the four camera setups."""

import math
from mathutils import Vector

from geometry import V, key, move


def sample(keys, f):
    if f <= keys[0][0]:
        return keys[0][1:]
    for a, b in zip(keys, keys[1:]):
        if f <= b[0]:
            t = (f - a[0]) / (b[0] - a[0])
            t = t * t * (3 - 2 * t)
            return tuple(x + (y - x) * t for x, y in zip(a[1:], b[1:]))
    return keys[-1][1:]


# Frame, pelvis X/Z, torso tilt, main hand X/Z relative to pelvis,
# prop angle in the screen plane, near/far ankle X offsets.
PEARL = [
    (1, -1.18, 0.89, 7, 0.41, 0.31, 60, 0.39, -0.42),
    (5, -1.17, 0.84, -10, 0.28, 0.49, 85, 0.42, -0.47),
    (9, -1.19, 0.86, -15, 0.08, 0.72, 114, 0.45, -0.43),
    (12, -1.02, 0.82, 21, 0.63, 0.83, 44, 0.50, -0.58),
    (15, -0.91, 0.79, 25, 0.66, 0.84, 32, 0.52, -0.70),
    (19, -0.99, 0.85, 7, 0.44, 0.60, 63, 0.54, -0.60),
    (23, -1.09, 0.92, -16, 0.15, 0.58, -69, 0.51, -0.51),
    (27, -1.12, 0.83, -18, 0.17, 0.52, -78, 0.49, -0.51),
    (31, -1.15, 0.80, -21, 0.18, 0.46, -55, 0.48, -0.47),
    (35, -0.98, 0.79, 17, 0.55, 0.48, 34, 0.47, -0.65),
    (38, -0.83, 0.83, 23, 0.65, 0.59, 30, 0.45, -0.72),
    (43, -0.82, 0.87, 13, 0.56, 0.54, 37, 0.40, -0.61),
    (49, -0.92, 0.91, -3, 0.38, 0.51, 44, 0.39, -0.50),
    (53, -0.97, 0.87, -7, 0.21, 0.48, 80, 0.38, -0.49),
    (58, -1.03, 0.82, 1, 0.06, 0.32, 164, 0.40, -0.50),
    (61, -1.10, 0.72, -13, -0.04, 0.20, 190, 0.47, -0.44),
    (64, -0.98, 0.74, 18, 0.28, 0.21, 154, 0.53, -0.55),
    (68, -0.68, 0.77, 26, 0.56, 0.27, 9, 0.45, -0.76),
    (72, -0.55, 0.81, 17, 0.57, 0.37, -7, 0.37, -0.69),
]
AZURE = [
    (1, 1.02, 1.12, 4, -0.35, 0.34, -125, 0.24, -0.24),
    (5, 1.05, 1.10, 6, -0.40, 0.35, 119, 0.24, -0.25),
    (9, 1.09, 1.16, 12, -0.31, 0.56, 106, 0.26, -0.28),
    (14, 1.13, 1.10, 16, -0.45, 0.53, 102, 0.34, -0.36),
    (18, 1.24, 1.01, 22, -0.30, 0.48, 118, 0.44, -0.34),
    (23, 1.17, 1.13, -4, -0.55, 0.28, 178, 0.34, -0.36),
    (27, 1.00, 1.06, -18, -0.63, 0.25, 182, 0.34, -0.44),
    (31, 1.05, 1.10, -8, -0.59, 0.31, 154, 0.39, -0.46),
    (37, 1.14, 1.16, 8, -0.43, 0.55, -117, 0.34, -0.47),
    (41, 1.28, 1.14, 24, -0.30, 0.50, -112, 0.39, -0.38),
    (46, 1.26, 1.04, 12, -0.35, 0.47, -134, 0.42, -0.33),
    (52, 1.20, 1.17, 2, -0.40, 0.43, -138, 0.32, -0.27),
    (57, 1.10, 1.13, -8, -0.46, 0.49, 147, 0.35, -0.28),
    (60, 1.06, 1.13, -13, -0.50, 0.61, 110, 0.32, -0.32),
    (63, 1.10, 1.27, 1, -0.37, 0.65, 94, 0.30, -0.22),
    (67, 1.45, 1.78, 15, -0.23, 0.60, 107, 0.29, -0.20),
    (72, 2.23, 1.80, 18, -0.23, 0.55, 114, 0.31, -0.20),
]


def solve(a, b, hint, l1, l2):
    axis = b - a
    length = max(0.001, min(axis.length, l1 + l2 - 0.001))
    axis.normalize()
    side = hint - axis * hint.dot(axis)
    side.normalize()
    along = (l1 * l1 - l2 * l2 + length * length) / (2 * length)
    return a + axis * along + side * math.sqrt(max(0.0001, l1 * l1 - along * along))


def pose(f, guard):
    hipx, h, lean, gx, gz, angle, near, far = sample(AZURE if guard else PEARL, f)
    if not guard:
        extension = sample(
            [(1, 0), (9, 0), (13, 1), (17, 1), (21, 0), (31, 0), (36, 1), (42, 1), (48, 0), (72, 0)], f
        )[0]
        gx += 0.18 * extension
        gz -= 0.10 * extension
        lean -= 8 * extension
        angle += (6 if f < 30 else 12) * extension
    # Carry the polearm past the camera-side shoulder instead of rotating a
    # full turn between adjacent negative and positive bearings.
    if guard and 1 < f < 5:
        angle = sample([(1, 235), (5, 119)], f)[0]
    if guard and 31 < f < 37:
        angle = sample([(31, 154), (37, 243)], f)[0]
    if guard and 52 < f < 57:
        angle = sample([(52, 222), (57, 147)], f)[0]
    flip = sample([(1, 0), (63, 0), (65, 12), (68, 71), (72, 111)], f)[0] if guard else 0
    ca, sa = math.cos(math.radians(flip)), math.sin(math.radians(flip))
    root = V((hipx, 0.20 if guard else -0.16, h))

    def world(p):
        x, y, z = p
        return root + V((ca * x + sa * z, y, -sa * x + ca * z))

    tilt = math.radians(lean)
    upper = V((math.sin(tilt), 0, math.cos(tilt)))
    shoulder = upper * (0.87 if guard else 0.72)
    head = shoulder + upper * (0.31 if guard else 0.27)
    direction = 1 if not guard else -1
    main = V((gx, -0.20, gz))
    rad = math.radians(angle)
    blade = V((math.cos(rad), 0.03, math.sin(rad))).normalized()
    if guard:
        off = shoulder + V((0.04, -0.035, 0.075))
    else:
        off = main - blade * 0.17 + V((-0.018, 0.13, 0.018))
    points = {
        "pelvis": world((0, 0, 0)),
        "chest": world(shoulder),
        "head": world(head),
        "grip": world(main),
        "tipdir": world(main + blade) - world(main),
        "angle": angle - flip,
        "tilt": lean + flip,
        "flip": flip,
    }
    tuck = sample([(1, 0), (62, 0), (68, 0.42), (72, 0.46)], f)[0] if guard else 0
    for i, side in enumerate((-1, 1)):
        start = shoulder + V((side * 0.102 * direction, side * 0.143, -0.035))
        hand = main if i == 0 else off
        elbow = solve(
            start,
            hand,
            V((-0.24 * direction, side * 0.45, -0.60)) if not (guard and i == 1) else V((0.65, 0.05, -0.29)),
            0.405 if guard else 0.37,
            0.39 if guard else 0.355,
        )
        thigh = V((side * 0.063 * direction, side * 0.09, 0.015))
        ankle = V(
            (
                (near if i == 0 else far) + (tuck * 0.35 if i == 0 else -tuck * 0.45),
                side * 0.13,
                (0.13 if guard else 0.095) - min(h, 1.12 if guard else h) + tuck * (1 if i == 0 else 0.5),
            )
        )
        knee = solve(
            thigh,
            ankle,
            V((direction * 0.87, side * 0.25, 0.08)),
            0.58 if guard else 0.53,
            0.58 if guard else 0.52,
        )
        points.update(
            {
                (part, i): world(v)
                for part, v in [
                    ("shoulder", start),
                    ("elbow", elbow),
                    ("hand", hand),
                    ("hip", thigh),
                    ("knee", knee),
                    ("ankle", ankle),
                ]
            }
        )
    return points


CAMERAS = [
    (1, 4, [(1, -2.91, -2.49, 2.53, 0.84, 0.13, 1.60, 39), (4, -2.83, -2.57, 2.49, 0.81, 0.13, 1.59, 39)]),
    (
        5,
        18,
        [
            (5, -0.26, -5.40, 1.38, 0.01, 0.10, 1.36, 39),
            (13, -0.15, -5.04, 1.31, 0.08, 0.08, 1.38, 40),
            (18, -0.04, -4.80, 1.39, 0.12, 0.10, 1.44, 40),
        ],
    ),
    (
        19,
        30,
        [
            (19, 0.12, -4.01, 1.46, -0.26, -0.02, 1.45, 43),
            (22, -0.32, -3.55, 1.42, -0.70, -0.05, 1.41, 45),
            (29, -0.37, -3.66, 1.39, -0.63, -0.04, 1.39, 44),
            (30, -0.24, -4.14, 1.36, -0.45, 0, 1.38, 40),
        ],
    ),
    (
        31,
        48,
        [
            (31, -0.15, -5.42, 1.27, -0.01, 0.03, 1.37, 39),
            (38, -0.23, -4.95, 1.28, 0.10, 0.04, 1.40, 39),
            (48, -0.21, -4.57, 1.26, 0.12, 0.04, 1.44, 41),
        ],
    ),
    (
        49,
        62,
        [
            (49, -0.52, -4.38, 0.92, -0.18, 0.05, 1.31, 43),
            (57, -0.58, -3.72, 1.0, -0.35, 0.04, 1.34, 45),
            (62, -0.66, -3.15, 1.10, -0.48, 0.02, 1.36, 46),
        ],
    ),
    (
        63,
        72,
        [(63, -0.46, -11.75, 0.74, 0.24, 0.18, 1.64, 33), (72, -0.77, -12.15, 0.80, 0.35, 0.16, 1.62, 33)],
    ),
]


def camera_at(camera, f):
    shot = next(keys for a, b, keys in CAMERAS if a <= f <= b)
    x, y, z, tx, ty, tz, lens = sample(shot, f)
    if 5 <= f <= 18 or 31 <= f <= 48:
        lens *= 0.925
        tz += 0.095
    shock = sum(max(0, 1 - (f - p) / 5) for p in (14, 26, 38, 68) if p <= f < p + 5)
    x += 0.043 * shock * math.sin(f * 2.37)
    z += 0.047 * shock * math.sin(f * 2.78)
    move(camera, (x, y, z), f)
    aim = (Vector((tx, ty, tz)) - camera.location).to_track_quat("-Z", "Y").to_euler()
    aim.rotate_axis("Z", 0.012 * shock * math.cos(f * 2.3))
    camera.rotation_euler = aim
    key(camera, "rotation_euler", f)
    camera.data.lens = lens
    key(camera.data, "lens", f)
    camera.data.dof.focus_distance = (Vector((tx, ty, tz)) - camera.location).length
    key(camera.data.dof, "focus_distance", f)
