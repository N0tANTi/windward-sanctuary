"""A left-facing profile with a connected neck, planted elbows and delayed hair motion."""

import cv2
import numpy as np
from plates import ORIGIN, S, paste
from sheet import blink_map, sheet_portrait

HEAD_ORIGIN = np.array([488.0, 229.5])
UNIT = 0.56


def ease(a, b, v):
    t = np.clip((v - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def settle(targets, stiffness, damping):
    """Damped, causal response in frames, initialised at the first observed pose."""
    state = targets[0].copy()
    speed = np.zeros_like(state)
    result = np.empty_like(targets)
    for i, target in enumerate(targets):
        speed = (speed + (target - state) * stiffness) * damping
        state = state + speed
        result[i] = state
    return result


def secondary_motion(poses):
    hand = np.asarray(poses[:, 2:4], dtype=np.float32)
    shoulder = settle(hand, 0.30, 0.60)
    skull = settle(shoulder, 0.27, 0.64)
    hair = settle(skull, 0.21, 0.73)
    # World coordinates have y down. The figure reaches from planted elbows;
    # horizontal motion is absorbed before it reaches the waist.
    dx, dy = (shoulder - [-7, 1]).T
    sx = 0.32 * dx + 0.045 * dy
    sy = 0.27 * dy + 0.058 * dx
    hx, hy = (skull - [-7, 1]).T
    tilt = np.deg2rad(-0.19 * hx + 0.095 * hy)
    drag = hair - skull
    ends = np.clip(0.78 * drag[:, 0] + 0.46 * drag[:, 1] + 0.06 * hx, -4.3, 4.3)
    lift = np.clip(0.37 * drag[:, 1] - 0.14 * drag[:, 0], -1.7, 1.7)
    return np.column_stack([sx, sy, hx * 0.075, hy * 0.07, tilt, ends, lift])


class Watching:
    def __init__(self, sheet, rain, poses):
        self.motion = secondary_motion(poses)
        self.art = sheet_portrait(sheet, rain)
        self.y, self.x = np.mgrid[:530, :482].astype("f")
        self.lids = [blink_map(self.x, self.y, 1 - i / 8) for i in range(9)]
        self.x0, self.y0 = np.rint((HEAD_ORIGIN - ORIGIN) * S).astype(int)
        self.native = tuple(np.rint(np.array([241, 265]) * S * UNIT).astype(int))
        self.shadow_offset = self.x0 + 4, self.y0 + 8
        rows, cols = np.mgrid[: self.native[1], : self.native[0]].astype("f")
        self.collar_mask = ease(336, 350, (rows + self.shadow_offset[1]) / S + ORIGIN[1]) * ease(
            520, 536, (cols + self.shadow_offset[0]) / S + ORIGIN[0]
        )
        # Neck and choker tuck under the existing shirt collar; the long locks
        # pass in front of it. This mask moves with the hair roots and shoulder.
        neck = ease(358, 387, self.y) * ease(158, 180, self.x) * (1 - ease(284, 302, self.x))
        self.under_collar = cv2.resize(neck, self.native, interpolation=cv2.INTER_AREA)
        nape = ease(318, 465, self.y) * ease(275, 314, self.x)
        coil = ease(289, 367, self.x) * ease(244, 295, self.y) * (1 - ease(348, 381, self.y))
        side = (
            np.exp(-(((self.x - (201 - (self.y - 326) * 0.31)) / 32) ** 2))
            * ease(253, 413, self.y)
            * (1 - ease(425, 451, self.y))
        )
        fore = (
            np.exp(-(((self.x - (89 + (self.y - 219) * 0.26)) / 15) ** 2))
            * ease(249, 324, self.y)
            * (1 - ease(331, 356, self.y))
        )
        self.hair_weight = np.maximum.reduce([nape, 0.2 * coil, 0.79 * side, 0.38 * fore]).astype("f")
        self.curl = self.hair_weight * np.clip((self.x - 285) / 115, -1, 1)
        # A shared skin deformation covers the head, neck, shoulders, shirt and
        # upper arms. The weights vanish at the wrists, elbows and waistband.
        lo, hi = np.rint((np.array([[447, 201], [689, 484]]) - ORIGIN) * S).astype(int)
        self.region = lo, hi
        y, x = np.mgrid[lo[1] : hi[1], lo[0] : hi[0]].astype("f")
        wx, wy = x / S + ORIGIN[0], y / S + ORIGIN[1]
        self.gx = x - lo[0]
        self.gy = y - lo[1]
        self.chest = (1 - ease(365, 476, wy)) * (1 - ease(583, 678, wx)) * ease(451, 491, wx)
        self.skull = (1 - ease(329, 362, wy)) * self.chest
        self.lever = (wx - 550, wy - 357)

    def finish(self, out, index, blink):
        sx, sy, hx, hy, angle, drag, lift = self.motion[index]
        # Resting pose from the original shot: weight forward, chin near the
        # game case, the support shoulder slightly below the upright study.
        sx -= 2.5
        sy += 7.3
        hy += 2.2
        angle -= 0.031
        drag = np.float32(drag * 2 / UNIT)
        lift = np.float32(lift * 2 / UNIT)
        mx = self.x - self.hair_weight * drag - self.curl * lift * 0.18
        my = self.y - self.hair_weight * lift + self.curl * drag * 0.18 + self.lids[round(blink * 8)]
        head = cv2.remap(self.art, mx, my, cv2.INTER_LINEAR)
        picture = cv2.resize(head, self.native, interpolation=cv2.INTER_AREA)
        px, py = self.x0, self.y0
        # The knot and jaw cast one soft shadow across the collar. The mask
        # follows the swinging locks and only lands on the painted performer.
        h, w = picture.shape[:2]
        ox, oy = self.shadow_offset
        underneath = out[oy : oy + h, ox : ox + w]
        shadow = cv2.GaussianBlur(picture[:, :, 3], (0, 0), 2.3) * self.collar_mask * 0.26
        underneath[:, :, :3] *= 1 - shadow[:, :, None] * np.float32([0.52, 0.78, 0.72])
        body = out[py : py + h, px : px + w, 3]
        picture *= 1 - (self.under_collar * body)[:, :, None]
        paste(out, picture, px, py)
        lo, hi = self.region
        roi = out[lo[1] : hi[1], lo[0] : hi[0]]
        lx, ly = self.lever
        mx = self.gx - S * (sx * self.chest + (hx - angle * ly) * self.skull)
        my = self.gy - S * (sy * self.chest + (hy + angle * lx) * self.skull)
        roi[:] = cv2.remap(roi, mx.astype("f"), my.astype("f"), cv2.INTER_LINEAR)


def clear_profile_silhouette(room):
    """Set the blue game case farther down the rug so its edge clears the nose."""
    # Coordinates in the local prop study; the source plate is native 1440p.
    x0, y0 = 855, 520
    h, w = 322, 480
    scene = room[y0 : y0 + h, x0 : x0 + w].copy()
    y, x = np.mgrid[:h, :w].astype("f") * 1.5
    edge = lambda yy: 479 - 0.977 * yy
    offsets = np.arange(-28, 81, dtype="f")

    def border(rows):
        values = []
        for yy in rows:
            xx = np.rint((edge(yy) + offsets) / 1.5).astype(int)
            values.append(scene[round(yy / 1.5), xx])
        return np.median(values, axis=0)

    top = border(range(178, 189, 2))
    bottom = border(range(378, 391, 2))
    dist = x - edge(y)
    mix = np.clip((y - 182) / 200, 0, 1)
    background = np.stack(
        [
            np.interp(dist, offsets, top[:, c]) * (1 - mix)
            + np.interp(dist, offsets, bottom[:, c]) * mix
            for c in range(3)
        ],
        axis=2,
    )
    # Continue the single floorboard seam up to the existing rug binding.
    plank = np.exp(-(((y - (225 + 0.044 * x)) / 1.7) ** 2)) * (1 - ease(-6, 0, dist))
    background = background * (1 - 0.84 * plank[:, :, None])
    # Recover the case and its original contact shadow from the local clean plate.
    poly = np.array(
        [
            (94, 248),
            (132, 245),
            (133, 220),
            (414, 185),
            (494, 263),
            (494, 322),
            (451, 336),
            (460, 350),
            (235, 379),
            (209, 373),
            (173, 345),
            (161, 331),
            (141, 314),
            (122, 297),
            (120, 280),
        ]
    )
    zone = np.zeros((h, w), "u1")
    cv2.fillPoly(zone, [np.rint(poly / 1.5).astype("i4")], 255)
    diff = np.max(np.abs(scene - background), axis=2)
    evidence = np.uint8((diff > 43) & (zone > 0)) * 255
    evidence = cv2.morphologyEx(evidence, cv2.MORPH_CLOSE, np.ones((3, 3), "u1"))
    outlines, _ = cv2.findContours(evidence, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    matte = np.zeros_like(zone)
    cv2.drawContours(matte, [max(outlines, key=cv2.contourArea)], -1, 255, cv2.FILLED)
    matte = cv2.GaussianBlur(matte, (3, 3), 0.61).astype("f")[:, :, None] / 255
    restore = cv2.GaussianBlur(zone, (5, 5), 0.8).astype("f")[:, :, None] / 255
    room[y0 : y0 + h, x0 : x0 + w] = np.uint8(
        np.clip(scene * (1 - restore) + background * restore + 0.5, 0, 255)
    )
    ox = x0 - round(38 * S)
    oy = y0 + round(44 * S)
    section = room[oy : oy + h, ox : ox + w]
    section[:] = np.uint8(section * (1 - matte) + scene * matte + 0.5)
