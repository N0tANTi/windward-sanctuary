"""Isolate the rain portrait, complete its cropped crown and animate local eyelids."""

import cv2
import numpy as np
import resvg_py


def overlay(svg, view, w, h):
    doc = f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="{view}" stroke-linejoin="round" stroke-linecap="round">{svg}</svg>'
    raw = resvg_py.svg_to_bytes(svg_string=doc, skip_system_fonts=True)
    img = cv2.imdecode(np.frombuffer(raw, "u1"), -1).astype("f") / 255
    img[:, :, :3] *= img[:, :, 3:4]
    return img


K = 1.5
ANCHOR = (291, 636)
WIDTH, HEIGHT = 540, 680
VIEW = f"0 0 {WIDTH} {HEIGHT}"


def hd_portrait(warm, rain):
    if warm.size != (600, 375) or rain.size != (3840, 1600):
        raise ValueError("Use the supplied 600 x 375 and 3840 x 1600 frames.")
    w, h = int(WIDTH * K), int(HEIGHT * K)
    yy, xx = np.mgrid[:h, :w].astype("f")
    x, y = xx / K, yy / K
    chart_scale = 528 / 990
    source = np.asarray(rain)[:, :, ::-1]
    # The face uses a single similarity transform. Both eyes, the nose, the
    # hanging lock and the smile keep their original spacing and line weight.
    head_outline = (
        "M45 314C44 228 68 166 116 120C163 66 211 44 271 41"
        "C323 40 377 64 422 120C462 168 489 227 491 299Q497 350 486 417"
        "Q483 464 463 519Q470 494 469 479Q463 518 448 546Q444 558 446 567"
        "Q434 558 435 546Q428 576 410 584Q413 569 412 566Q405 601 379 615"
        "Q375 634 366 645Q343 652 312 652L229 627Q220 618 210 611"
        "Q211 629 222 641Q203 636 195 623Q184 618 181 611Q178 630 184 647"
        "Q167 640 155 624Q152 645 161 656Q143 652 129 636Q125 651 131 660"
        "Q114 654 110 634Q105 650 107 657Q95 648 100 624Q88 632 83 650"
        "Q78 632 92 604Q97 593 104 580Q88 577 66 575L52 570Q77 570 105 550"
        "Q94 524 81 489Q62 444 53 397Q42 357 45 314Z"
    )
    render = lambda markup: overlay(markup, VIEW, w, h)
    alpha = render(f'<path d="{head_outline}" fill="#fff"/>')[:, :, 3]
    # Follow the clipped sweep of the rain frame up to a full crown. Use the
    # warm frame for the broad, soft reflection across those same upper locks.
    reach = np.clip((y - 40) / 80, 0, 1)
    sx = 1260 + (269 + (x - 269) / (np.sqrt(reach) * 0.54 + 0.46)) / chart_scale
    sy = (np.maximum(120, y) - 120) / chart_scale
    src = cv2.remap(
        source, sx.astype("f"), sy.astype("f"), cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE
    )
    skinless = src.max(2) > 108
    top = (y < 245) & skinless
    # Antialiased film pixels at the very edge can carry the umbrella colour.
    src[top] = [54, 44, 45]
    warm_gray = cv2.cvtColor(np.asarray(warm), cv2.COLOR_RGB2GRAY).astype("f")
    gleam = cv2.remap(
        warm_gray,
        ((x - 45) * 0.34 + 232).astype("f"),
        ((y - 40) * 0.30 + 52).astype("f"),
        cv2.INTER_LINEAR,
    )
    gleam = cv2.GaussianBlur(gleam, (0, 0), 6) * np.clip((190 - y) / 120, 0, 1) * 0.045
    src = src.astype("f") + gleam[:, :, None]
    # The flower cuts across the lower right jaw. Reconstruct that small area
    # beneath the photograph, sampling the clean, immediately adjacent cheek.
    back = render(
        '<path d="M160 445L463 440Q469 591 351 624L301 650 193 620Z" fill="#33303f"/>'
        '<path d="M178 522Q236 570 314 580L398 536Q369 592 371 638Q344 670 276 652L221 617Z" fill="#b5a798"/>'
        '<path d="M191 557Q264 631 339 609Q365 600 380 582L371 617Q325 657 255 626Q208 609 191 579Z" fill="#26262a"/>'
    )
    cheek = render(
        '<path d="M161 457Q247 459 355 428L422 430Q421 466 418 491Q413 523 397 547Q379 567 352 587Q328 608 306 604Q275 602 254 591Q217 575 189 548Z" fill="#fff" stroke="#353031" stroke-width="2.15"/>'
    )
    inside = render(
        '<path d="M161 457Q247 459 355 428L422 430Q421 466 418 491Q413 523 397 547Q379 567 352 587Q328 608 306 604Q275 602 254 591Q217 575 189 548Z" fill="#fff"/>'
    )[:, :, 3:4]
    cheek_color = cv2.remap(
        source,
        (1260 + (302 + (x - 302) * 0.09) / chart_scale).astype("f"),
        ((552 + (y - 550) * 0.10 - 120) / chart_scale).astype("f"),
        cv2.INTER_LINEAR,
    )
    cheek[:, :, :3] = inside * cheek_color / 255 + (cheek[:, :, 3:4] - inside) * np.float32(
        [0.16, 0.17, 0.19]
    )
    back = cheek + back * (1 - cheek[:, :, 3:4])
    # Ink of the far side lock lies above the cheek, with two sparse tapered tips.
    locks = render(
        '<path d="M430 452Q454 453 474 439Q472 520 445 566Q448 551 448 535'
        'Q434 573 413 584Q430 558 430 526Q423 560 401 566Q420 539 417 518Q423 496 420 480Z" fill="#393646"/>'
        '<path d="M462 473Q462 517 448 543Q460 506 462 473ZM437 491Q439 525 430 542Q436 520 437 491Z" fill="#494454"/>'
    )
    back = locks + back * (1 - locks[:, :, 3:4])
    # Feather on unoccluded skin. On the covered side use the clean drawing
    # for the rest of the area, including gaps between hanging strands.
    threshold = np.interp(
        y,
        [485, 508, 519, 532, 546, 559, 573, 586, 600, 612, 675],
        [500, 455, 420, 392, 364, 350, 342, 335, 327, 324, 322],
    ).astype("f")
    blend = np.clip((x - threshold + 4) / 8, 0, 1) * np.clip((y - 485) / 15, 0, 1)
    src = src * (1 - blend[:, :, None]) + back[:, :, :3] * 255 * blend[:, :, None]
    alpha = alpha * ((1 - blend) + back[:, :, 3] * blend)
    # Recover clean hair colour on the stray edge pixels that picked up the
    # umbrella, including tiny holes between the locks behind the neck.
    b, g, r = cv2.split(src)
    edge_hair = (x < 135) & (y > 370) & (g > r + 1) & (g > 68)
    src[edge_hair] = [54, 43, 47]
    lower = (x < 174) & (y > 601) & ((r - b > 16) | (g > 83))
    alpha[lower] = 0
    # Lift the rain colour into the rose and lavender of the room. Keep the
    # graphite upper lids dark and the two green irises at their original hue.
    b, g, r = cv2.split(src)
    skin = np.clip((r - b - 4) / 19, 0, 1) * np.clip((r - 63) / 57, 0, 1)
    src += skin[:, :, None] * np.float32([25, 17, 32])
    src += (1 - skin)[:, :, None] * np.clip((106 - r) / 45, 0, 1)[:, :, None] * np.float32([13, 6, 11])
    pic = np.dstack((np.clip(src / 255, 0, 1) * alpha[:, :, None], alpha))
    bun = render(
        '<path d="M451 457C469 446 493 452 504 468C518 490 506 518 481 521'
        'Q478 536 465 543Q471 533 469 526Q459 535 447 534Q459 519 453 510C436 497 434 476 451 457Z" fill="#353143" stroke="#302c37" stroke-width="2.6"/>'
        '<path d="M457 464Q483 450 496 474Q477 459 460 471Z" fill="#474255"/>'
        '<path d="M481 463Q508 479 495 501M456 500Q471 511 492 502M464 515Q482 521 491 510" fill="none" stroke="#262532" stroke-width="1.8"/>'
    )
    pic = pic + bun * (1 - pic[:, :, 3:4])
    states = []
    for j in range(9):
        sample_y = yy.copy()
        for cx, cy, rx, ry, slant in [(197.5, 395.0, 41, 16, -0.14), (369, 367.2, 50, 19, -0.18)]:
            dx = (x - cx) / rx
            dy = y - cy - (x - cx) * slant
            span = ry * np.sqrt(np.clip(1 - dx**2, 0, 1))
            top = -span + (1 - j / 8) * span * 1.27
            bottom = span * 0.56 - (1 - j / 8) * span * 0.22
            start, end = -ry * 2.8, ry * 2.2
            upper = start + (dy - start) * (-span - start) / (top - start + 1e-6)
            mid = -span + (dy - top) * (1.56 * span) / (bottom - top + 1e-5)
            lower = span * 0.56 + (dy - bottom) * (end - span * 0.56) / (end - bottom + 1e-5)
            sy = np.where(dy < top, upper, np.where(dy < bottom, mid, lower))
            sample_y += np.where((abs(dx) < 1) & (dy > start) & (dy < end), (sy - dy) * K, 0).astype("f")
        states.append(cv2.remap(pic, xx, sample_y, cv2.INTER_LINEAR))
    return states


def glance(img, amount):
    """A local, sub-pixel iris drift leaves both corners of each eye pinned."""
    out = img.copy()
    for cx, cy, rx, ry in [(196, 394, 37, 14), (369, 367, 45, 15)]:
        left, top = int((cx - rx) * K) - 2, int((cy - ry - 8) * K) - 2
        right, bottom = int((cx + rx) * K) + 3, int((cy + ry + 8) * K) + 3
        roi = img[top:bottom, left:right]
        yy, xx = np.mgrid[: roi.shape[0], : roi.shape[1]].astype("f")
        dx = (xx + left) / K - cx
        dy = (yy + top) / K - cy + dx * 0.15
        weight = np.clip(1 - (dx / rx) ** 2 - (dy / ry) ** 2, 0, 1)
        out[top:bottom, left:right] = cv2.remap(
            roi, xx + np.float32(6.5 * K * amount) * weight, yy, cv2.INTER_LINEAR
        )
    return out
