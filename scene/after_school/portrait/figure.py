"""Combine registered costume art with the original hands and leg performance."""

from math import pi, sin
from pathlib import Path

import cv2
import numpy as np
from face import ANCHOR, K, glance, hd_portrait, overlay
from plates import ORIGIN, SIZE, S, affine_plate, mapped, paste, texture


def mask_parts(binary, minimum):
    _, labels, stats, _ = cv2.connectedComponentsWithStats(np.uint8(binary), 8)
    valid = (stats[:, cv2.CC_STAT_AREA] >= minimum).astype("u1") * 255
    valid[0] = 0
    return valid[labels]


def bounds(x, y, u, v):
    q, r = np.rint((np.array([x, y]) - ORIGIN) * S).astype(int)
    s, t = np.rint((np.array([u, v]) - ORIGIN) * S).astype(int)
    return q, r, s, t


def ink(d, c, width):
    return f'<path d="{d}" fill="none" stroke="{c}" stroke-width="{width}"/>'


def shape(d, c, stroke="#483b48", w=1.05):
    return f'<path d="{d}" fill="{c}" stroke="{stroke}" stroke-width="{w}"/>'


def vector(markup, region):
    left, top, right, bottom = region
    x, y, u, v = bounds(*region)
    return overlay(markup, f"{left} {top} {right - left} {bottom - top}", u - x, v - y), x, y


def real_legs(img):
    x, y, u, v = bounds(738, 227, 1044, 514)
    src = img[y:v, x:u]
    b, g, r, a = cv2.split(src.astype("i2"))
    seed = (
        (a > 150)
        & (r > 144)
        & (g > 109)
        & (b > 126)
        & (r - g > 5)
        & (r - g < 54)
        & (b - g > 0)
        & (b - g < 44)
        & (r - b < 40)
    )
    k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))
    mass = mask_parts(cv2.morphologyEx(np.uint8(seed) * 255, cv2.MORPH_CLOSE, k), 360)
    # Enclosed knee and ankle lines are part of the silhouette. Keep the gap
    # between crossing feet, which can be much larger than an internal crease.
    cs, tree = cv2.findContours(mass, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_SIMPLE)
    if tree is not None:
        for j, c in enumerate(cs):
            if tree[0, j, 3] >= 0 and cv2.contourArea(c) < 290:
                cv2.drawContours(mass, [c], -1, 255, cv2.FILLED)
    # Socks enclose the toes. Round the filmed bare-foot contour at yarn scale.
    round_tip = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (13, 13))
    mass = cv2.morphologyEx(mass, cv2.MORPH_CLOSE, round_tip)
    edge = cv2.GaussianBlur(cv2.dilate(mass, k), (0, 0), 3.1).astype("f") / 255
    alpha = np.clip((edge - 0.42) * 4.5, 0, 1)
    dist = cv2.distanceTransform(mass, cv2.DIST_L2, 3)
    yy, xx = np.mgrid[y:v, x:u].astype("f")
    wx, wy = xx / S + ORIGIN[0], yy / S + ORIGIN[1]
    shade = np.clip((r.astype("f") - 217) / 78, -1, 1)
    # A fine contour around the toe box and a soft side-light preserve foot
    # flexion without outlining individual toes through the knit.
    rim = np.exp(-(((dist - 7) / 8) ** 2)) * 3.5
    wool = np.clip((490 - wy) / 155, 0, 1) * 3 + rim
    line = np.clip(dist / 3.4, 0, 1)
    sock = (np.float32([55, 47, 45]) + wool[:, :, None] + shade[:, :, None] * 9) * line[
        :, :, None
    ] + np.float32([40, 33, 34]) * (1 - line[:, :, None])
    gx = cv2.Sobel(dist, cv2.CV_32F, 1, 0, ksize=3) / 8
    side = np.clip(gx, -1, 1) * np.exp(-(((dist - 13) / 15) ** 2))
    sock += side[:, :, None] * np.float32([9, 6, 6])
    band = 807 + (wy - 450) * 0.16
    bare = np.clip((band - wx) * 0.9, 0, 1) * np.clip((wy - 409) / 4, 0, 1)
    sock += np.exp(-(((wx - band - 4) / 2.5) ** 2))[:, :, None] * np.float32([10, 8, 8])
    flesh = np.empty_like(sock)
    flesh[:] = np.float32([202, 207, 240])
    # Discard the skirt ink exposed by the shorter hem. The remaining line
    # belongs to the overlap between the two real thighs.
    seam = np.clip((185 - r.astype("f")) / 85, 0, 1) * np.clip((wx - 787) / 12, 0, 1)
    seam *= np.clip((wy - 448) / 4, 0, 1) * np.clip((466 - wy) / 5, 0, 1)
    flesh -= seam[:, :, None] * np.float32([94, 106, 121])
    rgb = sock * (1 - bare[:, :, None]) + flesh * bare[:, :, None]
    out = np.empty(src.shape, np.float32)
    out[:, :, 3] = alpha
    out[:, :, :3] = rgb / 255 * alpha[:, :, None]
    return out, x, y


def hands(img, dx):
    cut = 492 + dx
    x, y, u, v = bounds(396.5, 426, cut + 0.6, 518)
    src = img[y:v, x:u]
    b, g, r, a = cv2.split(src.astype("i2"))
    bright = (r > 126) & (g > 103) & (b > 107) & (abs(r - g) < 66) & (b > g - 23) & (a > 103)
    k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))
    mass = mask_parts(cv2.morphologyEx(np.uint8(bright) * 255, cv2.MORPH_CLOSE, k), 110)
    # The gamepad's buttons and spaces between fingers must retain their ink.
    cs, _ = cv2.findContours(mass, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    filled = mass.copy()
    cv2.drawContours(filled, cs, -1, 255, cv2.FILLED)
    # The dark D-pad meets a notch between the thumb and the plastic shell.
    # Close that notch along each column of the controller, beneath its cap.
    shell = filled.copy()
    left_limit = int((449 + dx - 396.5) * S)
    for col in range(min(shell.shape[1], left_limit)):
        rows = np.flatnonzero(filled[:, col])
        if len(rows) and rows[-1] - rows[0] < 150:
            shell[rows[0] : rows[-1] + 1, col] = 255
    carpet = (r > g * 1.40) & (r > b * 1.40) & (r > 115)
    shell[(filled == 0) & carpet] = 0
    alpha = np.minimum(cv2.dilate(shell, k), src[:, :, 3]).astype("f") / 255
    alpha[carpet] = 0
    alpha = cv2.GaussianBlur(alpha, (3, 3), 0.61)

    def wrists(col):
        line = alpha[:, col] > 0.48
        runs = np.where(np.diff(np.r_[False, line, False]))[0].reshape(-1, 2)
        runs = [(ORIGIN[1] + (y + a) / S, ORIGIN[1] + (y + b) / S) for a, b in runs if b - a > 7]
        return (
            np.array([runs[0], runs[-1]])
            if len(runs) >= 2
            else np.array([[452.0, 466.0], [486.0, 503.0]])
        )

    end = wrists(-2)
    slope = np.clip((end - wrists(-14)) / (12 / S), -0.65, 0.65)
    at = ORIGIN[0] + (u - 2) / S
    alpha[:, -3:] *= np.array([1, 0.7, 0.26], dtype="f")
    warm = np.clip((b.astype("f") - g + 7) / 20, 0, 1) * np.clip((r.astype("f") - 117) / 75, 0, 1)
    rgb = np.clip(src[:, :, :3].astype("f") + warm[:, :, None] * np.float32([-3, 16, 19]), 0, 255)
    # Measure both filmed wrists on every frame. Cool game flashes may still
    # reach the fingers, but their colour must meet the painted arm at the join.
    middle = np.rint((end.mean(axis=1) - ORIGIN[1]) * S - y).astype(int)
    targets = np.float32([[195, 200, 236], [202, 209, 243]])
    for j, row in enumerate(middle):
        sample = rgb[row - 2 : row + 3, -10:-3]
        targets[j] -= np.median(sample, axis=(0, 1))
    between = np.clip((np.arange(rgb.shape[0]) - middle[0]) / max(1, middle[1] - middle[0]), 0, 1)
    correction = targets[0] + between[:, None] * (targets[1] - targets[0])
    reach = np.clip((np.arange(rgb.shape[1]) - 38 * S) / max(1, rgb.shape[1] - 46 * S), 0, 1)
    skin = np.clip((np.min(rgb, axis=2) - 105) / 65, 0, 1)
    rgb = np.clip(rgb + correction[:, None] * ((0.52 + 0.48 * reach) * skin)[:, :, None], 0, 255)
    out = np.dstack((rgb / 255 * alpha[:, :, None], alpha))
    return (out, x, y), (at, end, slope)


def upper_arm(standing):
    raw = np.array(standing.convert("RGBA")).astype("i2")
    r, g, b, a = raw.transpose(2, 0, 1)
    skin = (r > 150) & (r - g > 9) & (r - g < 105) & (r > b + 4) & (a > 170)
    ys = [69, 72, 77, 84, 92, 101, 112, 124, 133, 141]
    sides = [
        ((573, 365), (581, 366)),
        ((568, 367), (588, 370)),
        ((563, 374), (593, 379)),
        ((558, 383), (593, 391)),
        ((555, 394), (590, 406)),
        ((551, 409), (584, 422)),
        ((547, 428), (578, 441)),
        ((540, 449), (570, 462)),
        ((535, 464), (563, 478)),
        ((531, 483), (556, 495)),
    ]
    sp = []
    dp = []
    for sy, (a, b) in zip(ys, sides):
        row = skin[sy, 103:162]
        runs = np.where(np.diff(np.r_[False, row, False]))[0].reshape(-1, 2)
        runs = [z for z in runs if z[1] - z[0] >= 2]
        left, right = runs[-1] + 103
        sp.append([(left - 0.65, sy), ((left + right) / 2, sy), (right + 0.35, sy)])
        dp.append([a, tuple((np.asarray(a) + b) / 2), b])
    layer, x, y = mapped(texture(standing), sp, dp)
    wy = (np.arange(layer.shape[0]) + y) / S + ORIGIN[1]
    fade = np.clip((480 - wy) / 22, 0, 1)
    inside = cv2.distanceTransform(np.uint8(layer[:, :, 3] > 0.8), cv2.DIST_L2, 3)
    layer *= fade[:, None, None] * np.clip((inside - 2.3) / 8, 0, 0.39)[:, :, None]
    return layer, x, y


def arms(join):
    cut, end, slope = join
    x = cut - 1
    (fy, fb), (ny, nb) = end - slope
    (ft, fs), (nt, ns) = slope
    # Start the elbow paths tangent to both filmed wrist edges. Only the two
    # outer contours carry ink at the join, never the line across the wrist.
    far_path = (
        f"M{x} {fy}C{x + 5} {fy + ft * 5} 511 449 517 436Q522 425 528 404"
        f"Q533 382 550 373Q563 370 561 384Q555 404 544 426Q537 449 526 457"
        f"C518 462 {x + 5} {fb + fs * 5} {x} {fb}"
    )
    far = shape(far_path + "Z", "#ecc8c3", "none") + ink(far_path, "#493c49", 1.0)
    far += shape("M510 460Q523 454 532 441L540 432Q534 450 525 457Q517 462 510 460Z", "#cb9e9c", "none")
    far += ink("M514 446q7 -2 10 -8m11 -23q3 -8 6 -13", "#aa8387", 0.72)
    near_path = (
        f"M{x} {ny}C{x + 6} {ny + nt * 6} 521 487 527 485Q532 483 533 475"
        "Q537 452 546 428L554 398Q557 382 564 371Q568 366 574 365"
        "Q589 365 594 380Q598 393 589 411Q582 428 575 448L563 478"
        "Q559 491 558 498Q556 508 546 510Q535 512 519 508"
        f"C511 506 {x + 6} {nb + ns * 6} {x} {nb}"
    )
    near = shape(near_path + "Z", "#f3d1ca", "none") + ink(near_path, "#493c49", 1.0)
    near += shape(
        "M510 503Q528 506 541 506Q552 507 558 490Q559 503 553 508Q545 513 527 509Z", "#d5aeaa", "none"
    )
    near += shape("M548 455Q555 435 562 427Q556 438 550 463L546 477Q544 478 544 475Z", "#e6beb6", "none")
    near += ink("M534 476q.1 6 -2.8 10m15 15q3 -.4 5 -3.6m-25 -3q-11 -3 -16 -2", "#ae858b", 0.72)
    return vector(far, (445, 356, 570, 481)), vector(near, (444, 354, 607, 518))


class Figure:
    def __init__(self, standing, warm, rain, watching=None):
        self.watching = watching
        self.face = None if watching else hd_portrait(warm, rain)
        cloth = (Path(__file__).parent / "tailoring.svg").read_text(encoding="utf8")
        self.garments = vector(cloth, (516, 333, 806, 519))
        self.arm = upper_arm(standing)
        self.thigh = vector(
            shape(
                "M763 438Q775 436 785 440L804 451 802 502Q791 503 778 499Q760 493 744 490Z",
                "#f0cfca",
                "#51424a",
                1.0,
            ),
            (738, 431, 808, 508),
        )

    def frame(self, src, pose, i):
        t = i / 30
        _, _, dx, dy, flash = pose
        out = np.zeros((SIZE[1], SIZE[0], 4), np.float32)
        phase = sin(t * 2 * pi / 3.9)
        grip, join = hands(src, dx)
        far, near = arms(join)
        shade = shape(
            f"M{421 + dx} {470 + dy}Q{430 + dx} {457 + dy} {451 + dx} {464 + dy}Q492 467 530 442L549 449Q526 466 {463 + dx} {477 + dy}L{456 + dx} {488 + dy}Q501 493 536 481Q587 450 666 443Q746 431 801 449L871 457 898 483 895 495Q841 507 782 497Q717 513 667 515Q626 519 587 502Q548 524 516 514L{455 + dx} {509 + dy}Q{429 + dx} {515 + dy} {416 + dx} {502 + dy}Z",
            "#4d4144",
            "none",
        )
        cable = ink(f"M402 486Q412 467 {430 + dx} {463 + dy}", "#3e3741", 2.4)
        shadow = vector('<g opacity=".56">' + shade + "</g>" + cable, (396, 420, 920, 530))
        for part in (shadow, self.thigh, real_legs(src), far, self.garments, near, self.arm, grip):
            paste(out, *part)
        blink = 1.0
        for at in (2.6, 6.96, 11.68):
            f = (t - at) / 0.21
            if 0 < f < 1:
                blink = min(blink, 1 - sin(pi * f))
        if self.watching:
            self.watching.finish(out, i, blink)
        else:
            # A neck pivot keeps the collar with the shirt as she follows the CRT.
            target = (np.array([552 + dx * 0.12, 355 + phase * 0.8 + dy * 0.055]) - ORIGIN) * S
            pic = self.face[int(np.clip(round(blink * 8), 0, 8))]
            # She glances towards the viewer and then follows play on the tube.
            look = 1.0 - np.exp(-(((t - 4.3) / 1.75) ** 4)) * 0.93
            pic = glance(pic, look * blink)
            head = affine_plate(
                pic, np.array(ANCHOR) * K, target, 0.234 * S / K, 4.2 + phase * 1.65 - dx * 0.06
            )
            paste(out, *head)
        alpha = out[:, :, 3:4]
        straight = np.zeros_like(out[:, :, :3])
        np.divide(out[:, :, :3], alpha, out=straight, where=alpha > 0.001)
        # The tube throws cool light from the left, strongest on the cheek and
        # front seam. Keep ink values and avoid a global haze over the silhouette.
        yy, xx = np.ogrid[: out.shape[0], : out.shape[1]]
        wx = xx.astype("f") / S + ORIGIN[0]
        wy = yy.astype("f") / S + ORIGIN[1]
        glow = np.exp(-(((wx - 490) / 126) ** 2) - ((wy - 339) / 144) ** 2)
        tint = np.float32([0.030, 0.015, 0.019]) + glow[:, :, None] * np.float32(
            [0.012, 0.009, 0.004]
        ) * (1 + 2 * flash)
        rgb = np.clip(straight * np.float32([0.965, 0.935, 0.924]) + tint, 0, 1)
        result = np.uint8(np.dstack((rgb, alpha)) * 255 + 0.49)
        result[result[:, :, 3] == 0] = 0
        return result
