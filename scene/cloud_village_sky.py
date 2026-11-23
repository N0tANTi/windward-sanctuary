"""Painted sky panorama and a low, rolling cloud deck for the cloud village."""

import bpy
import bmesh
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
    # Soft pigment follows one shared deformed drawing surface. The individual
    # heads stay bounded by their own ellipses even at occlusion boundaries.
    p = u + .012*_noise(9*u+3, 8*v, table) + .005*_noise(26*u, 24*v, table)
    q = v + .020*_noise(8*u, 9*v+4, table) + .007*_noise(23*u, 21*v, table)
    relief = np.full(u.shape, -4.0, dtype=np.float32)
    light = np.zeros_like(relief)
    edge = np.full_like(relief, -3)
    centers = []
    # Trace an asymmetric cloud bank with several updrafts at different heights.
    # A separate shallow row along the bottom gives the tower an airy underside.
    for i, px in enumerate(np.linspace(-.76, .78, 6)):
        py = rng.uniform(-.11, .09)
        rx, ry = rng.uniform(.22,.32), rng.uniform(.23,.35)
        centers.append((px, py, rx, ry, rng.uniform(-.06, .09)))
    peaks = sorted(rng.choice(np.arange(1,5), size=2, replace=False))
    for i in peaks:
        px, py, rx, ry, z = centers[i]
        for t in range(1, rng.integers(3,5)):
            px += rng.uniform(-.12,.13)
            py += rng.uniform(.105,.17)
            r = rng.uniform(.22,.31) * (1-.095*t)
            centers.append((px, py, r, r*rng.uniform(1.02,1.30), z-.014*t))
    for px in (-.51, -.13, .24, .58):
        centers.append((px+rng.uniform(-.08,.08), rng.uniform(-.22,-.09),
                        rng.uniform(.18,.27), rng.uniform(.16,.22), .07))
    lobes = []
    for px, py, rx, ry, depth in centers:
        lobes.append((px,py,rx,ry,depth))
        # Curl smaller heads onto the major billows, leaving broad fields of white.
        for _ in range(rng.integers(2,5)):
            angle = rng.uniform(-.5, 3.6)
            size = rng.uniform(.36,.63)
            px2 = px+rx*.76*np.cos(angle)
            py2 = py+ry*.79*np.sin(angle)
            lobes.append((px2, py2, size*rx, size*ry, depth+rng.uniform(.018,.086)))
    for px, py, rx, ry, depth in lobes:
        cx, cy = (p-px)/rx, (q-py)/ry
        d = 1 - cx*cx - cy*cy
        edge = np.maximum(edge, d*min(rx,ry))
        nz = np.sqrt(np.maximum(0,d))
        z = depth + .56*(rx+ry)*nz
        closer = (d >= 0) & (z > relief)
        # A sunlit upper-right surface lays a curved lavender shadow on
        # the lower-left side, including the boundary between overlapping heads.
        lambert = .49*cx + .66*cy + .58*nz
        light[closer] = lambert[closer]
        relief[closer] = z[closer]
    shadow = np.clip((.18-light - .12*q + .035*_noise(8*u, 7*v, table))/.13, 0, 1)
    penumbra = np.clip((.37-light-.17*q)/.19, 0, 1)
    shade = np.clip(.59*shadow + .23*penumbra, 0, .90)[:,:,None]
    lit = np.array([.943,.943,.916], np.float32)
    dark = np.array([.628,.700,.835], np.float32)
    color = lit*(1-shade) + dark*shade
    color += (.007*_noise(u*15,v*14,table)+.012*_noise(u*3,v*3,table))[:,:,None]
    # Antialias the actual silhouette, never an ellipse's drawing rectangle.
    alpha = (np.clip(edge * 150 + .35, 0, 1)*(1-mist))[:,:,None]
    under = canvas[y0:y1, cols]
    canvas[y0:y1, cols] = under * (1 - alpha) + color * alpha


def _panorama():
    # Blender's equirectangular mapping has +Y at u=.25 (az=-90 here).
    w, h = 4096, 2048
    rng = np.random.default_rng(9218)
    elevation = (np.arange(h, dtype=np.float32) + .5) * 180 / h - 90
    anchors = [-90,-20,-7,-3,0,4,10,21,48,90]
    colors = np.array([[150,173,202],[168,194,219],[192,210,223],[216,221,216],
                       [164,189,209],[91,138,186],[66,108,170],[49,85,149],
                       [43,72,136],[38,64,128]], dtype=np.float32)/255
    rows = np.stack([np.interp(elevation,anchors,colors[:,c]) for c in range(3)], axis=-1)
    paint = np.repeat(rows[:,None,:],w,axis=1).astype(np.float32)
    # Opening camera heading is +32 degrees. Keep +24..+49 open around
    # the village, with the tallest bank towards its screen-left edge.
    groups = [
        (-81,-2,31,10), (-32,-3,20,11), (8,-4,18,10), (38,-5,13,8),
        (76,-2,24,12), (-63,12,20,13), (-42,7,19,13), (-17,17,18,15),
        (-1,10,15,15), (11,13,14,14), (2,23,15,12),
        (65,9,16,12), (84,16,18,20), (-85,38,22,15), (-33,46,25,17),
        (2,51,18,14), (52,52,23,16),
    ]
    wisps = [(31,9.5,1.65,2.35),(32.9,11.15,1.1,1.25),(46,4.8,1.8,1.1),
             (-16,8.3,2,1.65),(-4,32,2.8,2.4),(22,28,2.5,1.6)]
    for heading,seed in [(-90,410),(90,990)]:
        for i,(az,el,width,height) in enumerate(groups+wisps):
            _draw_cumulus(paint,heading+az,el,width,height,seed+i,.18 if el < 0 else .018)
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


def _billow_mesh(rng, table):
    """Overlapping three-dimensional updrafts above the softer distant deck."""
    shells = {}
    for detail in (2,3):
        bm = bmesh.new()
        bmesh.ops.create_icosphere(bm, subdivisions=detail, radius=1)
        bm.verts.index_update()
        directions = np.array([tuple(v.co) for v in bm.verts])
        faces = np.array([[v.index for v in f.verts] for f in bm.faces], dtype=np.int32)
        shells[detail] = directions,faces
        bm.free()
    vertices, faces_all, colors = [], [], []
    offset = 0
    colored = np.array([[118,138,188],[133,155,200],[151,172,211],
                        [169,189,218],[191,205,225],[205,217,230],[216,226,234]])/255
    stops = [-.9,-.32,-.01,.14,.25,.67,1.1]
    # Several globular heads share each larger sloping bed. Adjacent banks
    # overlap in perspective but genuine gaps still reveal a deeper cloud layer.
    for cy0 in np.arange(-63,217,14.0):
        for cx0 in np.arange(-155,160,16.0):
            cy, cx = cy0+rng.uniform(-6,6), cx0+rng.uniform(-7,7)
            if rng.random() < .135:
                continue
            bank_width = rng.uniform(6.7,11.8)*(1+.0015*max(0,cy))
            directions,faces = shells[3 if np.hypot(cx,cy+18) < 104 else 2]
            summit = rng.uniform(-26.0,-23.6)
            heading = rng.uniform(-np.pi,np.pi)
            billows = [(cx,cy,summit,bank_width,bank_width*rng.uniform(.59,.85),bank_width*.48)]
            for _ in range(rng.integers(3,7)):
                a = rng.uniform(-np.pi,np.pi)
                dist = rng.uniform(.22,.92)*bank_width
                r = rng.uniform(.31,.61)*bank_width
                px,py = cx+np.cos(a+heading)*dist,cy+np.sin(a+heading)*dist*.8
                billows.append((px,py,summit+rng.uniform(-1.9,.65),r,r*rng.uniform(.85,1.29),
                                r*rng.uniform(.71,1.06)))
            for px,py,pz,rx,ry,rz in billows:
                angle = rng.uniform(0,2*np.pi)
                c,s = np.cos(angle),np.sin(angle)
                dx = c*directions[:,0] - s*directions[:,1]
                dy = s*directions[:,0] + c*directions[:,1]
                dz = directions[:,2]
                wrinkle = _noise(dx*2.1+px,dy*2.2+pz+dz*.71,table)
                radius = 1+.063*wrinkle
                coords = np.column_stack((px+rx*dx*radius,py+ry*dy*radius,
                                          pz+rz*dz*radius+.35*dx))
                nrm = np.column_stack((dx/rx,dy/ry,dz/rz))
                nrm /= np.linalg.norm(nrm,axis=1)[:,None]
                # Broken patches of pigment interrupt the curved shadow edges.
                brush = _noise(coords[:,0]/2.7 + dz,coords[:,1]/2.8 + dx,table)
                light = nrm @ [.70,.17,.50] + .12*wrinkle + .14*brush + .05*dz + rng.uniform(-.04,.04)
                color = np.stack([np.interp(light,stops,col) for col in colored.T],axis=-1)
                color += .009*brush[:,None]
                haze = min(.70,max(0,(np.hypot(px,py)-59)/240))
                color = color*(1-haze) + np.array([.83,.865,.89])*haze
                colors.append(color)
                faces_all.append(faces+offset)
                vertices.append(coords)
                offset += len(directions)
    return np.vstack(vertices),np.vstack(faces_all),np.vstack(colors)


def _cloud_deck():
    rng = np.random.default_rng(1934)
    n = 169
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
    vertices = np.stack([x, y, z-6], axis=2).reshape(-1,3)
    a = (np.arange(n-1)[:,None]*n + np.arange(n-1)).ravel()
    triangles = np.vstack([np.column_stack((a, a+1, a+n+1)), np.column_stack((a, a+n+1, a+n))])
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
    puff_vertices,puff_faces,puff_colors = _billow_mesh(rng,table)
    triangles = np.vstack((triangles,puff_faces+len(vertices)))
    vertices = np.vstack((vertices,puff_vertices))
    rgb = _linear(np.vstack((rgb.reshape(-1,3),puff_colors)))
    mesh = bpy.data.meshes.new("Cloudscape • cloud sea surface")
    mesh.from_pydata(vertices.tolist(), [], triangles.tolist())
    mesh.update()
    obj = bpy.data.objects.new("Cloudscape • rolling cloud sea", mesh)
    bpy.context.collection.objects.link(obj)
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
