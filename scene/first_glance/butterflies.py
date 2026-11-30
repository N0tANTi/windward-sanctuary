"""Staged paper-butterfly flight for the 1280 x 720 First Glance cut."""

from bisect import bisect_right
from math import cos, pi, sin

import cv2
import numpy as np


# Each knot marks an original frame, centre x/y, open wingspan, and roll.
# Shot boundaries are separate so motion never interpolates through a cut.
FLIGHTS = (
    ((596, 405, 282, 8, -17), (601, 395, 261, 31, -32),
     (611, 339, 233, 74, -52), (619, 322, 199, 93, -14),
     (625, 411, 192, 96, 44), (633, 729, 242, 144, 77),
     (641, 1237, 315, 209, 82)),
    ((642, 1260, 289, 65, -75), (659, 1048, 251, 47, -38),
     (679, 876, 291, 35, -63), (699, 728, 304, 41, -66),
     (710, 546, 272, 56, -70), (719, 323, 255, 78, -85)),
    ((720, 1246, 382, 85, -67), (732, 1098, 356, 89, -53),
     (745, 877, 393, 106, -82), (761, 555, 315, 114, -54),
     (773, 76, 258, 127, -81)),
    ((774, 1133, 235, 39, -61), (808, 831, 261, 39, -77),
     (835, 572, 285, 34, -59), (857, 430, 252, 40, -53),
     (881, 183, 255, 46, -78)),
    ((882, 822, 240, 26, -52), (905, 735, 249, 34, -60),
     (930, 663, 247, 46, -63), (951, 545, 313, 62, -90),
     (966, 459, 367, 79, -70), (989, 132, 470, 125, -115)),
    ((990, 1071, 319, 48, -74), (1008, 870, 316, 49, -69),
     (1026, 689, 350, 45, -78), (1043, 455, 292, 61, -55),
     (1061, 183, 268, 77, -72)),
    ((1062, 85, 425, 137, 69), (1084, 349, 331, 104, 57),
     (1101, 464, 362, 75, 78), (1125, 538, 324, 46, 34),
     (1150, 565, 286, 33, 15), (1175, 581, 275, 27, 25)),
    ((1176, 289, 320, 60, 31), (1194, 375, 279, 64, 49),
     (1210, 418, 292, 53, -8), (1225, 381, 282, 52, -43),
     (1235, 346, 260, 51, -45)),
    ((1236, 439, 282, 55, 25), (1261, 478, 247, 48, 47),
     (1287, 533, 275, 41, 47), (1310, 571, 238, 44, 22),
     (1329, 617, 210, 49, 46), (1349, 701, 207, 70, 58),
     (1367, 803, 248, 89, 72), (1385, 870, 251, 100, 27),
     (1406, 813, 223, 90, -37), (1425, 724, 239, 79, -65),
     (1445, 621, 269, 72, -57), (1464, 492, 295, 62, -68),
     (1478, 352, 302, 51, -74), (1490, 275, 342, 40, -24),
     (1498, 266, 353, 34, -17), (1511, 263, 355, 34, -17),
     (1521, 261, 357, 34, -17)),
)
FLIGHT_STARTS = tuple(knots[0][0] for knots in FLIGHTS)


def _pose(knots, frame):
    """Cubic Hermite interpolation retains direction/velocity at the staging marks."""
    k = min(bisect_right(knots, (frame, float("inf"))) - 1, len(knots) - 2)
    a, b = knots[k], knots[k + 1]
    prev, after = knots[max(0, k - 1)], knots[min(len(knots) - 1, k + 2)]
    duration = b[0] - a[0]
    t = (frame - a[0]) / duration
    t2, t3 = t * t, t * t * t
    result = []
    for i in range(1, 5):
        v0 = (b[i] - prev[i]) * duration / (b[0] - prev[0])
        v1 = (after[i] - a[i]) * duration / (after[0] - a[0])
        result.append(
            (2*t3 - 3*t2 + 1)*a[i] + (t3 - 2*t2 + t)*v0
            + (-2*t3 + 3*t2)*b[i] + (t3 - t2)*v1
        )
    return result


def _ease(t):
    t = min(1.0, max(0.0, t))
    return t*t*(3 - 2*t)


def _bgr(rgb, light=1.0):
    return tuple(int(min(255, v * light)) for v in rgb[::-1])


def _flower_cue(image, i):
    # The held bloom drops suddenly around frame 174. Track its centre through
    # that move instead of floating the fold at a fixed screen coordinate.
    knots = ((75, 679, 375), (87, 680, 375), (115, 683, 376),
             (143, 684, 377), (165, 681, 391), (177, 671, 425),
             (185, 670, 429), (209, 672, 430), (230, 674, 431))
    j = max(0, min(len(knots)-2, bisect_right(knots, (i, float("inf"))) - 1))
    a, b = knots[j:j+2]
    t = (i-a[0])/(b[0]-a[0])
    x, y = int(round(a[1]+(b[1]-a[1])*t)), int(round(a[2]+(b[2]-a[2])*t))
    # A single ivory petal catches an amber fold; its double triangle is the
    # motif that opens into a butterfly later, without obscuring the flower.
    strength = _ease((i-94)/15)*_ease((222-i)/20)
    if strength <= 0:
        return
    roi = image[y-24:y+7, x-4:x+30]
    layer = roi.copy()
    lift = round(2.1 * sin((i-90)*0.10))
    p = np.array(((5, 24), (15, 9+lift), (29, 7+lift), (16, 22)), np.int32)
    cv2.fillConvexPoly(layer, p, _bgr((243, 215, 155)), cv2.LINE_AA)
    cv2.fillConvexPoly(layer, p[[0, 1, 2]], _bgr((252, 240, 210)), cv2.LINE_AA)
    cv2.line(layer, tuple(p[0]), tuple(p[2]), _bgr((195, 147, 75)), 1, cv2.LINE_AA)
    cv2.addWeighted(layer, 0.83*strength, roi, 1-0.83*strength, 0, dst=roi)


def _cast_shadow(image, frame, cx, cy, span, opening):
    if 720 <= frame < 774:                    # wet asphalt under the feet
        sx, sy, stretch, depth, strength = cx+24, 478 + 4*sin(frame*0.07), 0.37, 0.075, 0.18
    elif 1176 <= frame < 1236:                # sunlit plaster behind her shoulder
        sx, sy, stretch, depth, strength = cx+16, cy+14, 0.31, 0.16, 0.15
    elif frame >= 1490:                       # foliage under the landing
        sx, sy, stretch, depth, strength = cx+3, cy+6, 0.29, 0.12, 0.16
    else:
        return
    w, h = max(3, span*stretch*(0.6+0.4*opening)), max(2, span*depth)
    blur = max(1.1, w*0.12)
    x0, x1 = max(0, int(sx-w-3*blur)), min(image.shape[1], int(sx+w+3*blur+1))
    y0, y1 = max(94, int(sy-h-3*blur)), min(625, int(sy+h+3*blur+1))
    if x1 <= x0 or y1 <= y0:
        return
    patch = image[y0:y1, x0:x1]
    mask = np.zeros((y1-y0, x1-x0), np.uint8)
    for side in (-1, 1):
        points = [(sx-x0, sy-y0), (sx-x0+side*w, sy-y0-h),
                  (sx-x0+side*w*0.68, sy-y0+h*0.76)]
        cv2.fillConvexPoly(mask, np.rint(points).astype(np.int32), 255, cv2.LINE_AA)
    alpha = cv2.GaussianBlur(mask, (0, 0), blur).astype(np.float32) * (strength/255)
    patch[:] = np.rint(patch * (1-alpha[..., None])).astype(np.uint8)


def _butterfly(image, frame, pose):
    cx, cy, span, roll = pose
    settling = _ease((frame - 1489)/15)
    phase = frame*0.414 + 0.32*sin(frame*0.115) + 0.19*sin(frame*0.047)
    cy += (1-settling) * min(3.4, span*0.035) * cos(phase)
    _cast_shadow(image, frame, cx, cy, span, (1-cos(phase))*0.5)
    yaw = roll * pi/180 + (1-settling)*0.055*sin(phase*0.52)
    ca, sa = cos(yaw), sin(yaw)
    half = span * 0.5
    rim = int(np.ceil(half * 1.65 + 5))
    x0, x1 = max(0, int(cx)-rim), min(image.shape[1], int(cx)+rim+1)
    y0, y1 = max(94, int(cy)-rim), min(625, int(cy)+rim+1)
    if x0 >= x1 or y0 >= y1:
        return
    scene = image[y0:y1, x0:x1]
    supersample = 3 if span < 100 else 2
    art = cv2.resize(scene, None, fx=supersample, fy=supersample, interpolation=cv2.INTER_NEAREST)
    # The ivory face picks up the local scene value: less luminous in a dark
    # alley, with warm foil folds that still separate it from the background.
    scene_light = float(np.mean(scene[::6, ::6]))
    light = 0.83 + 0.18 * min(1, scene_light/200)
    if frame >= 1320:
        light = min(1.025, light+0.023)
    outline = _bgr((100, 77, 62), light)
    line_width = max(1, round(supersample * max(0.55, span*0.008)))

    def xy(x, y):
        return (round(((x*ca-y*sa)*half + cx-x0)*supersample),
                round(((x*sa+y*ca)*half + cy-y0)*supersample))

    def polygon(points, color):
        cv2.fillConvexPoly(art, np.array(points, np.int32), color, cv2.LINE_AA)

    def stroke(points, color, width=line_width, closed=False):
        cv2.polylines(art, [np.array(points, np.int32)], closed, color, width, cv2.LINE_AA)

    for side in (-1, 1):
        angle = 0.65 + 0.50*cos(phase + 0.08*side)
        angle = (1-settling)*angle + settling*(0.65 + 0.06*sin(frame*0.19))
        open_width = cos(angle)
        foreshorten = 0.32*sin(angle) + 0.045*side*sin(yaw)

        def wing(u, v):
            return xy(side*u*open_width, v-u*foreshorten)

        root, inner = wing(0.025, 0.04), wing(0.03, 0.22)
        upper, hinge = wing(1.0, -0.68), wing(0.47, 0.08)
        elbow, shoulder = wing(0.77, -0.03), wing(0.24, -0.39)
        tip, trailing = wing(0.42, 0.68), wing(0.64, 0.36)
        under = 0.94 if side < 0 else 1.0
        reflected = light * under * (0.87+0.13*open_width)
        gold = _bgr((232, 195, 135), reflected)
        honey = _bgr((206, 161, 105), reflected)
        cream = _bgr((255, 244, 216), reflected)
        pearl = _bgr((248, 231, 194), reflected)
        # Two pairs of wings, each folded from triangular paper facets.
        polygon((root, hinge, trailing, tip, inner), gold)
        polygon((inner, trailing, tip), pearl)
        polygon((root, hinge, trailing), honey)
        stroke((root, hinge, trailing, tip, inner), outline, closed=True)
        polygon((root, shoulder, upper, elbow, hinge), cream)
        polygon((root, upper, elbow), pearl)
        polygon((root, elbow, hinge), honey)
        stroke((root, shoulder, upper, elbow, hinge), outline, closed=True)
        stroke((wing(0.09, -0.015), wing(0.91, -0.61)), _bgr((187, 147, 101), reflected),
               max(1, line_width//2))
        if span >= 84:
            # Faint parallel fibres are fixed in the paper's UV coordinates.
            # They follow foreshortening and never shimmer frame to frame.
            for u, v, length in ((0.58, -0.42, 0.12), (0.48, -0.35, 0.07),
                                 (0.37, 0.37, 0.08)):
                stroke((wing(u, v), wing(u+length, v-0.57*length)),
                       _bgr((229, 207, 166), reflected), max(1, line_width//2))
        # A vermilion postal chop is printed on one wing only. At a distance
        # it merges into a single warm mark instead of crawling into text.
        if side == -1:
            polygon((wing(0.59, -0.32), wing(0.70, -0.40), wing(0.68, -0.29),
                     wing(0.57, -0.21)), _bgr((177, 78, 60), reflected))
            if span >= 75:
                stroke((wing(0.61, -0.28), wing(0.66, -0.32)),
                       _bgr((255, 220, 171), reflected), max(1, line_width//2))
    polygon((xy(0, -0.25), xy(0.048, -0.04), xy(0.014, 0.34),
             xy(-0.028, 0.41), xy(-0.051, 0.02)), _bgr((91, 78, 65), light))
    stroke((xy(-0.013, -0.17), xy(-0.012, 0.12)), _bgr((226, 186, 120), light),
           max(1, line_width//2))
    if span > 40:
        for side in (-1, 1):
            stroke((xy(0, -0.20), xy(0.062*side, -0.35), xy(0.13*side, -0.40)),
                   outline, max(1, line_width//2))
    scene[:] = cv2.resize(art, (x1-x0, y1-y0), interpolation=cv2.INTER_AREA)


def draw_butterflies(frame_bgr, index):
    """Ink the motif directly into a native-resolution BGR working frame."""
    if 75 <= index <= 230:
        _flower_cue(frame_bgr, index)
    elif 596 <= index <= 1521:
        knots = FLIGHTS[bisect_right(FLIGHT_STARTS, index)-1]
        _butterfly(frame_bgr, index, _pose(knots, index))
    return frame_bgr
