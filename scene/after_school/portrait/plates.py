"""Register the supplied standing illustration to the reclining pose and the room."""

import cv2
import numpy as np
from PIL import Image

S = 2560 / 1152
ORIGIN = np.array([396.0, 194.4])
SIZE = (1464, 860)


def paste(dst, src, x, y):
    """Premultiplied float BGRA over. Clip layers at the performance rectangle."""
    h, w = src.shape[:2]
    x0, y0 = max(0, x), max(0, y)
    x1, y1 = min(dst.shape[1], x + w), min(dst.shape[0], y + h)
    if x1 <= x0 or y1 <= y0:
        return
    t = dst[y0:y1, x0:x1]
    s = src[y0 - y : y1 - y, x0 - x : x1 - x]
    t[:] = s + t * (1 - s[:, :, 3:4])


def texture(image):
    data = np.array(image.convert("RGBA"))[:, :, [2, 1, 0, 3]].copy()
    a = data[:, :, 3:4].astype("f") / 255
    premul = np.concatenate((data[:, :, :3].astype("f") / 255 * a, a), axis=2)
    high = cv2.resize(premul, None, fx=4, fy=4, interpolation=cv2.INTER_CUBIC)
    low = cv2.GaussianBlur(high, (0, 0), 1.65)
    high = np.clip(high + 0.54 * (high - low), 0, 1)
    high[:, :, :3] = np.minimum(high[:, :, :3], high[:, :, 3:4])
    return high


def mapped(tex, src, dst):
    """Inverse triangular map from garment seams to the posed textile."""
    rows = len(src)
    cols = len(src[0])
    src = np.asarray(src, np.float32) * 4
    dst = (np.asarray(dst) - ORIGIN) * S
    x, y, w, h = cv2.boundingRect(dst.astype("f").reshape(-1, 2))
    dst = (dst - [x, y]).astype("f")
    xmap = np.full((h, w), -12, np.float32)
    ymap = xmap.copy()
    for j in range(rows - 1):
        for i in range(cols - 1):
            for tri in [[(j, i), (j, i + 1), (j + 1, i)], [(j, i + 1), (j + 1, i + 1), (j + 1, i)]]:
                to = np.float32([dst[t] for t in tri])
                fr = np.float32([src[t] for t in tri])
                xx, yy, ww, hh = cv2.boundingRect(to)
                matrix = cv2.getAffineTransform(to, fr)
                gy, gx = np.mgrid[yy : yy + hh, xx : xx + ww].astype("f")
                mask = np.zeros((hh, ww), np.uint8)
                cv2.fillConvexPoly(mask, np.rint((to - [xx, yy]) * 16).astype(np.int32), 1, shift=4)
                for axis, canvas in enumerate((xmap, ymap)):
                    v = canvas[yy : yy + hh, xx : xx + ww]
                    a, b, c = matrix[axis]
                    np.copyto(v, gx * a + gy * b + c, where=mask.astype(bool))
    pic = cv2.remap(tex, xmap, ymap, cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT)
    return (pic, x, y)


def affine_plate(tex, anchor, target, scale, degrees):
    # Map an anchor in texture pixels into the cropped film canvas.
    m = cv2.getRotationMatrix2D(tuple(map(float, anchor)), degrees, scale)
    m[:, 2] += np.asarray(target) - anchor
    h, w = tex.shape[:2]
    corners = cv2.transform(np.float32([[[0, 0], [w, 0], [0, h], [w, h]]]), m)[0]
    x, y, ww, hh = cv2.boundingRect(corners)
    m[:, 2] -= [x, y]
    return cv2.warpAffine(tex, m, (ww, hh), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT), x, y


def shoes(standing, room):
    # Both loafers from the new reference rest on the foreground rug.
    # Sock material above their openings is masked away.
    rgba = np.array(standing.convert("RGBA"))
    for poly, anchor, target, scale, ang in [
        (
            [
                (66, 379),
                (91, 376),
                (105, 371),
                (111, 375),
                (123, 370),
                (127, 371),
                (129, 378),
                (129, 399),
                (66, 400),
            ],
            (98, 391),
            (977, 550),
            1.12,
            -12,
        ),
        (
            [
                (151, 375),
                (160, 372),
                (168, 373),
                (170, 369),
                (178, 372),
                (181, 368),
                (187, 381),
                (186, 407),
                (150, 407),
            ],
            (169, 395),
            (1021, 558),
            1.03,
            14,
        ),
    ]:
        mask = np.zeros(rgba.shape[:2], np.uint8)
        cv2.fillPoly(mask, [np.int32(poly)], 255, cv2.LINE_AA)
        r, g, b = [rgba[:, :, k].astype("i2") for k in range(3)]
        mask[(b > r + 4) & (b > g + 4)] = 0
        src = rgba.copy()
        src[:, :, 3] = cv2.min(src[:, :, 3], mask)
        x, y, w, h = cv2.boundingRect(mask)
        tex = texture(Image.fromarray(src[y : y + h, x : x + w]))
        t = np.array(target) * S
        layer, lx, ly = affine_plate(tex, (np.array(anchor) - [x, y]) * 4, t, scale * S / 4, ang)
        alpha = layer[:, :, 3:4]
        if alpha.size:
            sh = cv2.GaussianBlur(alpha[:, :, 0], (0, 0), 2.8)[:, :, None] * 0.32
            sy = ly + round(3 * S)
            sx = lx - round(2 * S)
            roi = room[sy : sy + sh.shape[0], sx : sx + sh.shape[1]]
            roi[:] = np.rint(roi * (1 - sh) + np.float32([54, 46, 49]) * sh).astype("u1")
            roi = room[ly : ly + alpha.shape[0], lx : lx + alpha.shape[1]]
            rgb = layer[:, :, :3] * np.float32([0.94, 0.90, 0.90]) + alpha * np.float32(
                [0.035, 0.015, 0.018]
            )
            roi[:] = np.clip(roi * (1 - alpha) + rgb * 255 + 0.5, 0, 255).astype("u1")
