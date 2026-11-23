"""Painted sky panorama and a low, rolling cloud deck for the cloud village."""

import bpy
import numpy as np


def _noise(x, y, table):
    """Continuous, repeatable value noise using a small tiled random field."""
    ix, iy = np.floor(x).astype(np.int32), np.floor(y).astype(np.int32)
    dx, dy = x - ix, y - iy
    dx, dy = dx * dx * (3 - 2 * dx), dy * dy * (3 - 2 * dy)
    size = table.shape[0]
    a = table[iy % size, ix % size] * (1 - dx) + table[iy % size, (ix + 1) % size] * dx
    b = table[(iy + 1) % size, ix % size] * (1 - dx) + table[(iy + 1) % size, (ix + 1) % size] * dx
    return a * (1 - dy) + b * dy


def _draw_cumulus(canvas, az, el, width, height, seed, mist=0.0):
    """Merge offset lobes into a silhouette, then paint shadow shelves inside it."""
    h, w = canvas.shape[:2]
    rng = np.random.default_rng(seed)
    x0 = int(np.floor(w * (az - 1.45*width + 180) / 360))
    x1 = int(np.ceil(w * (az + 1.45*width + 180) / 360)) + 1
    y0 = max(0, int(np.floor(h * (el - 1.45*height + 90) / 180)))
    y1 = min(h, int(np.ceil(h * (el + 1.45*height + 90) / 180)) + 1)
    if y1 <= y0:
        return
    cols = np.arange(x0, x1) % w
    u = ((np.arange(x0, x1, dtype=np.float32) + 0.5) * 360 / w - 180 - az) / width
    v = ((np.arange(y0, y1, dtype=np.float32) + 0.5) * 180 / h - 90 - el) / height
    u, v = np.meshgrid(u, v)
    table = rng.uniform(-1, 1, (64, 64)).astype(np.float32)
    # Jagged contours and shared broad folds keep the cloud groups connected.
    p = u + 0.017 * _noise(u * 13 + 9, v * 10, table) + 0.007 * _noise(u * 33, v * 27, table)
    q = v + 0.024 * _noise(u * 9 - 1, v * 12, table) + 0.010 * _noise(u * 29, v * 32, table)
    thick = np.full(u.shape, -2.0, dtype=np.float32)
    shading = np.zeros_like(thick)
    # The central updraft is deep and steep; shoulders fan out into a shallow shelf.
    lobes = [(-0.05, -0.14, .74, .32), (.09, .08, .44, .51), (-.07, .31, .31, .46)]
    for side in (-1, 1):
        for t in np.linspace(.1, .81, 6):
            px = side * t + rng.uniform(-.045, .045)
            py = .19 - .43 * t + rng.uniform(-.06, .055)
            lobes.append((px, py, rng.uniform(.15, .27), rng.uniform(.14, .31) * (1.15 - .45*t)))
    for _ in range(23):
        px = rng.uniform(-.71, .73)
        py = rng.uniform(-.22, .55 * (1 - abs(px) * 1.13))
        lobes.append((px, py, rng.uniform(.095, .245), rng.uniform(.125, .295)))
    # Little cauliflower heads grow on the lit edges, with a few lower curls.
    # Each group tilts differently to keep repeated silhouettes out of the sky.
    tilt = rng.uniform(-.26, .24)
    crowns = []
    for px, py, rx, ry in lobes:
        if py < .02 and rng.random() < .60:
            continue
        for _ in range(rng.integers(2, 5)):
            angle = rng.uniform(.13, 3.0)
            sx, sy = rng.uniform(.23, .49), rng.uniform(.21, .47)
            crowns.append((px + .91*rx*np.cos(angle), py + .89*ry*np.sin(angle),
                           sx*rx, sy*ry))
    lobes.extend(crowns)
    for px, py, rx, ry in lobes:
        px += tilt * py
        cx, cy = (p - px) / rx, (q - py) / ry
        d = 1 - cx * cx - cy * cy
        dome = np.sqrt(np.maximum(0, d))
        front = d * min(rx, ry) + np.clip(.080*(px+py), -.042, .055)
        owns = front > thick
        # A hard lower-right shadow follows the inner scallops.
        light = -.52 * cx + .66 * cy + .58 * dome
        shading[owns] = light[owns]
        thick = np.maximum(thick, front)
    shadow = np.clip((.05 - shading - .10 * q + .035 * _noise(u * 12, v * 9, table)) * 15, 0, 1)
    half = np.clip((.23 - shading - .12 * q) * 12, 0, 1)
    # Keep the broad body clean and bright; leave some calm, unbroken white fields.
    shadow *= np.clip(.63 - .41 * q + .18 * _noise(u * 2, v * 2, table), .21, .80)
    shade = np.clip(shadow + .20 * half, 0, 1)[:, :, None]
    lit = np.array([.941, .943, .912], np.float32)
    dark = np.array([.653, .735, .859], np.float32)
    color = lit * (1 - shade) + dark * shade
    color += (.009 * _noise(u * 18, v * 16, table) + .012 * _noise(2*u, 3*v, table))[:, :, None]
    alpha = (np.clip((thick + .0012) * 330, 0, 1) * (1 - mist))[:, :, None]
    under = canvas[y0:y1, cols]
    canvas[y0:y1, cols] = under * (1 - alpha) + color * alpha


def _panorama():
    # Blender's equirectangular mapping has +Y at u=.25 (az=-90 here).
    w, h = 3072, 1536
    rng = np.random.default_rng(9218)
    elevation = (np.arange(h, dtype=np.float32) + .5) * 180 / h - 90
    anchors = [-90, -22, -7, -1, 2, 8, 19, 42, 90]
    colors = np.array([[150,173,202], [168,194,219], [195,210,223], [207,216,221],
                       [147,182,212], [76,125,186], [53,91,158], [43,73,137],
                       [38,64,128]], dtype=np.float32) / 255
    rows = np.stack([np.interp(elevation, anchors, colors[:, c]) for c in range(3)], axis=-1)
    paint = np.repeat(rows[:, None, :], w, axis=1).astype(np.float32)
    # Cloud banks rise at the edges; offset rows leave islands and balloon on blue.
    groups = [
        (-77, 2, 32, 9), (-40, 4, 19, 12), (-23, -1, 18, 9),
        (22, 0, 16, 8), (50, 4, 28, 10), (83, 8, 30, 20),
        (-58, 17, 24, 19), (-32, 16, 14, 20), (-13, 14, 12, 15), (33, 12, 14, 13),
        (65, 22, 24, 20), (-96, 40, 27, 20), (-35, 45, 32, 19),
        (1, 43, 19, 13), (50, 55, 22, 16),
    ]
    wisps = [(-16, 12, 2.8, 2.0), (-14, 13.7, 1.2, .85), (8, 10, 1.55, 1.1),
             (12, 16, 2.2, 1.55), (14, 18, 1.45, .95), (20, 25, 2.0, .95),
             (-7, 32, 2.8, 1.5), (22, 30, 4, 1.6), (-2, 53, 3.8, 2.1)]
    for heading, seed in [(-90, 410), (90, 990)]:
        for i, (az, el, width, height) in enumerate(groups + wisps):
            _draw_cumulus(paint, heading + az, el, width, height, seed+i, .17 if el < 7 else .025)
    # Subtle mottling, layered over both the blue field and the cloud shapes.
    table = rng.uniform(-1, 1, (128, 128)).astype(np.float32)
    xs = np.arange(w, dtype=np.float32)[None, :]
    for y in range(0, h, 64):
        ys = np.arange(y, min(y+64, h), dtype=np.float32)[:, None]
        wash = .010 * _noise(xs/12, ys/12, table) + .006 * _noise(xs/41, ys/41, table)
        paint[y:y+len(ys)] += (wash + rng.normal(0, .0065, (len(ys), w)))[:, :, None]
    rgba = np.ones((h, w, 4), dtype=np.float32)
    rgba[:, :, :3] = np.clip(paint, 0, 1)
    image = bpy.data.images.new("Cloudscape • painted hemisphere", w, h, alpha=False)
    image.colorspace_settings.name = "sRGB"
    image.pixels.foreach_set(rgba.ravel())
    image.update()
    image.pack()
    return image


def _linear(rgb):
    a = np.asarray(rgb, dtype=float)
    return np.where(a <= .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4)


def _cloud_deck():
    rng = np.random.default_rng(1934)
    n = 233
    t = np.linspace(-1, 1, n)
    axis = np.sign(t) * (65 * abs(t) + 235 * abs(t)**3.2)
    x, y = np.meshgrid(axis, axis)
    table = rng.uniform(-1, 1, (128, 128))
    # Advect the sampling coordinates so cloud ridges are broken rather than tiled.
    xx = x + 2.8 * _noise(x/12+5, y/12, table)
    yy = y + 2.7 * _noise(x/15, y/15+19, table)
    z = np.full_like(x, -29.5)
    # Jittered, overlapping banks share one continuous surface. Evaluate each
    # local patch only over the rows/columns it can affect.
    for a in np.arange(-315, 319, 7.8):
        for b in np.arange(-315, 319, 8.3):
            cx, cy = a+rng.uniform(-3.6, 3.6), b+rng.uniform(-3.8, 3.8)
            rx, ry, height = rng.uniform(6, 13), rng.uniform(5.5, 11.5), rng.uniform(3.0, 8.5)
            ix = slice(np.searchsorted(axis, cx-1.6*rx-4), np.searchsorted(axis, cx+1.6*rx+4))
            iy = slice(np.searchsorted(axis, cy-1.6*ry-4), np.searchsorted(axis, cy+1.6*ry+4))
            d = ((xx[iy,ix]-cx)/rx)**2 + ((yy[iy,ix]-cy)/ry)**2
            bump = -30.8 + height * np.exp(-1.27*d)
            under = z[iy,ix]
            # A smooth maximum rounds the saddles where two cumulus heads meet.
            feather = np.maximum(0, .98-np.abs(under-bump))
            z[iy,ix] = np.maximum(under, bump) + feather**2 / 3.92
    z += 1.65 * _noise(x/28, y/28, table)
    vertices = np.stack([x, y, z], axis=2).reshape(-1,3)
    a = (np.arange(n-1)[:,None]*n + np.arange(n-1)).ravel()
    triangles = np.vstack([np.column_stack((a, a+1, a+n+1)), np.column_stack((a, a+n+1, a+n))])
    mesh = bpy.data.meshes.new("Cloudscape • cloud sea surface")
    mesh.from_pydata(vertices.tolist(), [], triangles.tolist())
    mesh.update()
    obj = bpy.data.objects.new("Cloudscape • rolling cloud sea", mesh)
    bpy.context.collection.objects.link(obj)
    # Interpolate paint at shared vertices; using face indices here makes
    # sawtooth stair-steps in the shadow edge when grazing the cloud deck.
    dy, dx = np.gradient(z, axis, axis)
    light = (.75*dx + .42*dy + .48) / np.sqrt(1 + dx*dx + dy*dy)
    light += .043*(z+25) + .065*_noise(x/8, y/8, table)
    palette = np.array([[123,148,192], [140,164,204], [154,177,212], [174,195,220],
                        [185,204,224], [205,218,230], [218,227,233]], dtype=float)/255
    stops = [-.25, .08, .20, .32, .54, .65, 1.03]
    rgb = np.stack([np.interp(light, stops, channel) for channel in palette.T], axis=2)
    distance = np.hypot(x,y)
    haze = np.clip((distance-62)/300, 0, .72)[:,:,None]
    rgb = rgb*(1-haze) + np.array([.82,.86,.88])*haze
    rgb = _linear(rgb.reshape(-1,3))
    rgba = np.ones((len(rgb), 4), dtype=np.float32)
    rgba[:,:3] = rgb
    ink = mesh.color_attributes.new(name="Cloud paint", type="FLOAT_COLOR", domain="POINT")
    ink.data.foreach_set("color", rgba.ravel())
    mat = bpy.data.materials.new("Cloudscape • sunlit cloud sea")
    mat.use_nodes = True
    mat.node_tree.nodes.clear()
    out = mat.node_tree.nodes.new("ShaderNodeOutputMaterial")
    pigment = mat.node_tree.nodes.new("ShaderNodeVertexColor")
    pigment.layer_name = ink.name
    emission = mat.node_tree.nodes.new("ShaderNodeEmission")
    mat.node_tree.links.new(pigment.outputs["Color"], emission.inputs[0])
    mat.node_tree.links.new(emission.outputs[0], out.inputs["Surface"])
    mat.diffuse_color = (*_linear([.70,.78,.86]), 1)
    mesh.materials.append(mat)
    return obj


def build_sky():
    """Assign a packed painted world and link the independent deck object."""
    scene = bpy.context.scene
    world = bpy.data.worlds.new("Cloudscape • summer sky")
    scene.world = world
    world.use_nodes = True
    nodes = world.node_tree.nodes
    env = nodes.new("ShaderNodeTexEnvironment")
    env.image = _panorama()
    env.location = (-320, 0)
    background = nodes.get("Background")
    world.node_tree.links.new(env.outputs["Color"], background.inputs["Color"])
    background.inputs["Strength"].default_value = 1.0
    return _cloud_deck()
