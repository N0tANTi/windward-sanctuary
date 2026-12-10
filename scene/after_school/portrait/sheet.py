"""Recover the ink and colour of the left-facing drawing on the supplied model sheet."""

import cv2
import numpy as np


def sheet_portrait(sheet, rain):
    if sheet.size != (2720, 1530):
        raise ValueError("Use the supplied 2720 x 1530 model sheet.")
    sheet = np.asarray(sheet.convert("RGB"))[:, :, ::-1]
    crop = sheet[226:491, 1250:1491].astype("f")
    paper = np.median(sheet[226:491, 1173:1221], axis=1).astype("f")[:, None, :]
    delta = np.max(np.abs(crop - paper), axis=2)
    y, x = np.mgrid[:265, :241].astype("f") * 2
    # Stop at the bottom of the choker on the near side. The hair to its
    # right continues down over the shoulder and needs its own silhouette.
    rim = np.interp(
        x,
        [0, 141, 153, 166, 172, 177, 195, 225, 265, 283, 295, 304, 312, 329, 339, 410, 482],
        [443, 443, 430, 426, 449, 449, 437, 422, 409, 405, 404, 416, 453, 462, 495, 495, 495],
    )
    allowed = y <= rim
    b, g, r = cv2.split(crop)
    trailing = (x > 291) & (y > 396)
    allowed &= ~(trailing & ((r > 166) | (b < g + 3)))
    contour = np.uint8((delta > 44) & allowed) * 255
    cs, _ = cv2.findContours(contour, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    body = np.zeros_like(contour)
    cv2.drawContours(body, [max(cs, key=cv2.contourArea)], -1, 255, cv2.FILLED)
    # Preserve the paper-coloured gap between the tail and the neck.
    body[(x > 278) & (y > 342) & (delta < 27)] = 0
    core = cv2.erode(body, np.ones((3, 3), "u1")) > 0
    reach = cv2.dilate(body, np.ones((3, 3), "u1")) > 0
    a = np.where(core, 1, np.clip(delta / 184, 0, 1)) * reach * allowed
    a[(delta < 9) & ~core] = 0
    a = a.astype("f")[:, :, None]
    rgb = np.clip((crop - paper * (1 - a)) / np.maximum(a, 0.001), 0, 255)
    b, g, r = cv2.split(rgb)
    skin = np.clip((r - b - 5) / 21, 0, 1) * np.clip((r - 95) / 68, 0, 1)
    rgb += skin[:, :, None] * np.float32([-2, -9, -7]) + (1 - skin[:, :, None]) * np.float32([0, -3, -4])
    # Keep the model sheet's eye outline and pupil; take the iris hue from
    # the supplied close-up and retain the luminance drawing of the side view.
    iris = (x > 98) & (x < 144) & (y > 228) & (y < 267) & (g > r + 4) & (g > b + 5)
    hue = np.median(np.asarray(rain)[463:476, 1923:1932], axis=(0, 1))[::-1]
    if np.any(iris):
        light = rgb[iris].mean(1) / hue.mean()
        rgb[iris] = rgb[iris] * 0.49 + hue * light[:, None] * 0.51
    art = np.dstack((np.clip(rgb / 255, 0, 1) * a, a))
    larger = cv2.resize(art, (482, 530), interpolation=cv2.INTER_CUBIC)
    larger = np.clip(larger, 0, 1)
    larger[:, :, :3] = np.minimum(larger[:, :, :3], larger[:, :, 3:4])
    return larger


def blink_map(x, y, blink):
    cx, cy = 120.0, 246.0
    dx = (x - cx) / 28.0
    dy = y - cy + (x - cx) * 0.18
    span = 16.6 * np.sqrt(np.clip(1 - dx**2, 0, 1))
    top = -span + blink * span * 1.27
    bottom = span * 0.56 - blink * span * 0.22
    begin, end = -44.0, 36.0
    upper = begin + (dy - begin) * (-span - begin) / (top - begin + 1e-5)
    mid = -span + (dy - top) * (span * 1.56) / (bottom - top + 1e-5)
    lower = span * 0.56 + (dy - bottom) * (end - span * 0.56) / (end - bottom + 1e-5)
    sy = np.where(dy < top, upper, np.where(dy < bottom, mid, lower))
    return np.where((abs(dx) < 1) & (dy > begin) & (dy < end), sy - dy, 0).astype("f")
