"""The lily pool, reeds and hillside trees for the moonlit castle camera flight."""

import math
import random

import bpy
from mathutils import Vector


TAU = 2 * math.pi


class Geometry:
    """Collect small botanical details into a few editable meshes."""

    def __init__(self):
        self.verts = []
        self.faces = []
        self.indices = []

    def patch(self, points, facets, material):
        first = len(self.verts)
        self.verts.extend(tuple(p) for p in points)
        for face in facets:
            self.faces.append(tuple(first + i for i in face))
            self.indices.append(material)

    def mesh(self, name, palette):
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(self.verts, [], self.faces)
        for mat in palette:
            mesh.materials.append(mat)
        mesh.polygons.foreach_set("material_index", self.indices)
        mesh.update()
        return mesh


def material(name, rgb, roughness=0.78, reflected_light=0):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*rgb, 1)
    mat.use_nodes = True
    shader = mat.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = (*rgb, 1)
    shader.inputs["Roughness"].default_value = roughness
    shader.inputs["Emission Color"].default_value = (*rgb, 1)
    shader.inputs["Emission Strength"].default_value = reflected_light
    return mat


def collection(name):
    result = bpy.data.collections.new(name)
    bpy.context.scene.collection.children.link(result)
    return result


def place(mesh, group, name, location=(0, 0, 0)):
    obj = bpy.data.objects.new(name, mesh)
    group.objects.link(obj)
    obj.location = location
    return obj


def limb(geo, start, end, ra, rb, mat, sides=7):
    a, b = Vector(start), Vector(end)
    axis = (b - a).normalized()
    u = axis.cross(Vector((0, 1, 0)))
    if u.length < 0.01:
        u = axis.cross(Vector((1, 0, 0)))
    u.normalize()
    v = axis.cross(u)
    points = []
    for center, radius in ((a, ra), (b, rb)):
        for i in range(sides):
            angle = i * TAU / sides
            points.append(center + radius * (u * math.cos(angle) + v * math.sin(angle)))
    geo.patch(points, [(i, (i + 1) % sides, (i + 1) % sides + sides, i + sides)
                       for i in range(sides)], mat)


def crown(geo, rng, center, axes, shade, detail=135):
    """A folded inner group of leaves with separate outer leaves breaking its outline."""
    cx, cy, cz = center
    ax, ay, az = axes
    phase = rng.random() * TAU
    segments, rings = 9, 5
    inner = [(cx, cy, cz - az * .79)]
    for row in range(1, rings):
        latitude = -math.pi * .5 + math.pi * row / rings
        for i in range(segments):
            angle = phase + TAU * (i + .35 * (row % 2)) / segments
            distance = rng.uniform(.59, .76)
            inner.append((cx + ax * distance * math.cos(latitude) * math.cos(angle),
                          cy + ay * distance * math.cos(latitude) * math.sin(angle),
                          cz + az * math.sin(latitude) * rng.uniform(.59, .79)))
    inner.append((cx, cy, cz + az * .8))
    sides = []
    for i in range(segments):
        n = (i + 1) % segments
        sides.extend([(0, 1 + n, 1 + i),
                      (len(inner) - 1, 1 + (rings - 2) * segments + i,
                       1 + (rings - 2) * segments + n)])
        for row in range(rings - 2):
            p = 1 + row * segments
            sides.extend([(p + i, p + n, p + n + segments),
                          (p + i, p + n + segments, p + i + segments)])
    geo.patch(inner, sides, shade)
    for _ in range(detail):
        angle = rng.random() * TAU
        z = rng.uniform(-1, 1)
        radial = math.sqrt(1 - z * z) * rng.uniform(.84, 1.02)
        x = cx + ax * radial * math.cos(angle)
        y = cy + ay * radial * math.sin(angle)
        height = cz + az * z * rng.uniform(.82, 1)
        direction = angle + rng.uniform(-1.2, 1.2)
        cs, sn = math.cos(direction), math.sin(direction)
        length = rng.uniform(.09, .22) * (ax + ay) * .48
        width = length * rng.uniform(.31, .51)
        tilt = rng.uniform(-.2, .55) * length
        index = min(8, shade + rng.choice((0, 1, 1, 2, 3, 3, 4)) + int(z > .42))
        geo.patch([(x - length * cs, y - length * sn, height - tilt),
                   (x + sn * width, y - cs * width, height),
                   (x + length * cs, y + length * sn, height + tilt),
                   (x - sn * width, y + cs * width, height + .035),
                   (x, y, height + width * .44)],
                  [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)], index)
    # Pairs of leaves on the same stem read as sprays at the crown's outer edge.
    for _ in range(detail // 4):
        a = rng.uniform(0, TAU)
        z = rng.uniform(-.72, .96)
        d = math.sqrt(1 - z*z)
        along = Vector((math.cos(a), math.sin(a), rng.uniform(-.15,.45)))
        cross = Vector((-along.y, along.x, .18))
        root = Vector((cx + ax * d * along.x * .86, cy + ay * d * along.y * .86,
                       cz + az * z * .91))
        length = (.21 + .17*rng.random()) * (ax + ay) * .5
        index = min(8, shade + rng.choice((1, 2, 2, 3, 4)) + int(z > .29))
        for row in range(3):
            c = root + along * row * length * .31
            for side in (-1, 1):
                tip = c + length * (.57 * along + side * (.57 - .09 * row) * cross)
                tip.z += .06 * length
                mid = c.lerp(tip, .5)
                wing = length * (.12 * along - side * .06 * cross)
                gable = mid + Vector((0, 0, length*.043))
                geo.patch([c, mid-wing, tip, mid+wing, gable],
                          [(0,1,4), (1,2,4), (2,3,4), (3,0,4)], index)


def oak(seed, palette, tall):
    rng = random.Random(seed)
    g = Geometry()
    h = rng.uniform(5.2, 6.8)
    p0 = Vector((0, 0, -.55))
    junction = Vector((rng.uniform(-.23, .23), rng.uniform(-.22, .22), h * .34))
    limb(g, p0, junction, .30, .17, 0, 9)
    for k in range(6):
        angle = TAU * (k + rng.uniform(-.22, .22)) / 6
        spread = rng.uniform(1, 1.65) * (.74 if tall else 1)
        elbow = junction + Vector((math.cos(angle) * spread * .72,
                                   math.sin(angle) * spread * .72, h * rng.uniform(.12, .23)))
        end = elbow + Vector((math.cos(angle + .22) * spread * .51,
                              math.sin(angle + .22) * spread * .51, h * rng.uniform(.14, .24)))
        limb(g, junction, elbow, .145, .10, 0)
        limb(g, elbow, end, .102, .055, 1)
        for j in range(3):
            azimuth = angle + (j - 1) * 1.18 + rng.uniform(-.3, .3)
            d = rng.uniform(.22, 1.15)
            tip = end + Vector((d * math.cos(azimuth), d * math.sin(azimuth),
                                rng.uniform(.14, .88) + (.6 if tall else 0)))
            limb(g, end, tip, .055, .018, 1, 5)
            size = rng.uniform(.79, 1.3)
            crown(g, rng, tip, (size, size * rng.uniform(.72, 1.12), size * rng.uniform(.64, 1)),
                  rng.choice((2, 2, 3, 3, 4)), 74)
    crown(g, rng, (junction.x, junction.y, h * (.94 if tall else .84)),
          (1.34, 1.28, 1.42), 3, 115)
    return g.mesh("Oak boughs and leaves %d" % seed, palette)


def cypress(seed, palette):
    rng = random.Random(seed)
    g = Geometry()
    limb(g, (0, 0, -.45), (.08, 0, 6.2), .15, .032, 0)
    for row in range(7):
        height = 1.58 + row * .74
        radius = 1.04 * math.sin((row + 1.6) / 9.1 * math.pi) ** .68
        for j in range(3 if row < 6 else 1):
            a = TAU * j / 3 + row * 1.33
            crown(g, rng, (radius * math.cos(a) * .45, radius * math.sin(a) * .45, height),
                  (radius * .7, radius * .64, 1.05 if row < 5 else .81),
                  2 if row % 3 else 3, 58)
    return g.mesh("Columnar cypress %d" % seed, palette)


def shrub(seed, palette):
    rng = random.Random(seed)
    g = Geometry()
    for j in range(8):
        angle = 2.4 * j
        d = rng.uniform(.15, 1.23)
        size = rng.uniform(.61, .99)
        pos = Vector((d * math.cos(angle), d * math.sin(angle), rng.uniform(.25, .88)))
        limb(g, (0, 0, -.31), pos, .06, .014, 1, 5)
        crown(g, rng, pos, (size, size * 1.04, size * .78), rng.choice((3, 4, 5)), 56)
    return g.mesh("Brambles and low branches %d" % seed, palette)


def hillsides(rng, bank_height):
    group = collection("Grove • oaks and cypresses")
    palette = [material("Bark • " + n, c) for n, c in (
        ("wet umber", (.073, .051, .038)), ("lichen", (.12, .123, .079)))]
    palette += [material("Canopy • " + n, c, reflected_light=.28) for n, c in (
        ("fir shadow", (.018, .043, .025)), ("laurel", (.035, .071, .032)),
        ("boxwood", (.060, .109, .041)), ("olive", (.093, .148, .056)),
        ("moonleaf", (.145, .206, .072)), ("sage", (.192, .249, .102)),
        ("silver tips", (.236, .286, .130)))]
    oaks = [oak(413 + i, palette, i % 3 == 0) for i in range(5)]
    sentinels = [cypress(733 + i, palette) for i in range(2)]
    scrub = [shrub(318 + i, palette) for i in range(3)]
    for sign in (-1, 1):
        for row, count in enumerate((19, 14)):
            for i in range(count):
                y = -13 + (i + rng.uniform(-.48, .48)) * (64 / count)
                x = sign * (rng.uniform(9.7, 13.4) if not row else rng.uniform(13.5, 18))
                z = bank_height(x, y) if bank_height else (5.4 + 1.05 * row if y < 32 else 6.0)
                if z < .35:
                    continue
                slim = rng.random() < .22
                mesh = rng.choice(sentinels if slim else oaks)
                tree = place(mesh, group, "Cypress" if slim else "Hillside oak", (x, y, z - .12))
                tree.rotation_euler.z = rng.random() * TAU
                size = rng.uniform(.64, 1.25) * (1.17 if row else 1)
                tree.scale = (size, size, size * rng.uniform(.9, 1.19))
        for i in range(85):
            y = rng.uniform(-15, 47)
            x = sign * rng.uniform(8.5, 16)
            z = bank_height(x,y) if bank_height else 4.0
            if z < .27:
                continue
            obj = place(rng.choice(scrub), group, "Brambles on ledge", (x,y,z-.12))
            obj.rotation_euler.z = rng.uniform(0, TAU)
            size = rng.uniform(.51, 1.48)
            obj.scale = (size, size*rng.uniform(.75,1.22), size*rng.uniform(.67,1.66))
        # Ivy follows the inside lip rather than hanging in front of open water.
        ivy = Geometry()
        for i in range(83):
            y = rng.uniform(-16, 35)
            x = next((sign * (.25*k) for k in range(29, 58)
                      if bank_height and bank_height(sign*.25*k, y) > 1.2), None)
            if x is None:
                continue
            top = bank_height(x,y)
            for j in range(rng.randint(3, 8)):
                offset = rng.gauss(0,.40)
                length = min(top*.91, rng.uniform(.38,2.35))
                phase = rng.uniform(0,TAU)
                for step in range(max(3, int(length/.08))):
                    t = step*.08
                    center = Vector((x-sign*(.27+.16*math.sin(phase+t*1.7)),
                                     y+offset+.09*math.sin(t*3+phase), top+.10-t))
                    d = rng.uniform(.070,.135)*(1-.36*t/length)
                    center.y += rng.uniform(-.07,.07)
                    drape = Vector((-.43*sign*d,(-1)**step*d,-d*.78))
                    wing = Vector((0, d*.56, d*.22))
                    shoulder = center+drape*.34
                    ivy.patch([center,shoulder+wing,center+drape,shoulder-wing],
                              [(0,1,2,3)],rng.choice((3,4,4,5,6,7)))
        if ivy.faces:
            place(ivy.mesh("Hanging ivy", palette), group, "Ivy along inner cliff")
    for x0, y0, count in [(-8.5,38.4,6), (-5.1,37.9,8), (-1.8,38.5,5),
                          (.6,38.9,4), (7.9,38.3,5), (10.9,38.4,6)]:
        for _ in range(count):
            x = x0 + rng.uniform(-1.5, 1.35)
            y = y0 + rng.uniform(-.83, .92)
            z = bank_height(x,y) if bank_height else 5.85
            if z < 1:
                continue
            size = rng.uniform(.72, 1.48)
            obj = place(rng.choice(scrub), group, "Abbey terrace thicket", (x,y,z-.17))
            obj.rotation_euler.z = rng.uniform(0,TAU)
            obj.scale = (size, size*rng.uniform(.8,1.08), size*rng.uniform(.96,1.47))


def pad(g, rng, x, y, r, z, base, veins):
    ang = rng.random() * TAU
    disk = [(x, y, z)]
    count = 19 if veins else 14
    oval = rng.uniform(.76, 1.06)
    for size in (.47, 1):
        for j in range(count + 1):
            a = ang + .135 + (TAU - .27) * j / count
            d = r * size * (1 + .032 * math.sin(5 * a + x))
            disk.append((x + math.cos(a) * d, y + math.sin(a) * d * oval,
                         z + r * size * (.035 + .026 * math.sin(3 * a + y))))
    s = count + 1
    faces = []
    for j in range(count):
        faces += [(0, j + 1, j + 2), (j + 1, s + j + 1, s + j + 2, j + 2)]
    g.patch(disk, faces, base)
    if veins:
        for j in range(1, count, 3):
            mid, end = Vector(disk[1 + j]), Vector(disk[1 + s + j])
            hub = Vector((x, y, z + .0018))
            start = hub.lerp(mid, .19)
            tip = mid.lerp(end, rng.uniform(.62, .91)) + Vector((0, 0, .002))
            slit = Vector((-(tip.y - y), tip.x - x, 0)).normalized() * r * .009
            g.patch([start, mid - slit + Vector((0, 0, .002)), tip,
                     mid + slit + Vector((0, 0, .002))], [(0, 1, 2, 3)], 6)


def flower(g, rng, x, y, size, height):
    """Water lily with ribbed sepals, three whorls and anther filaments."""
    for ring, count, length, spread, rise, mat in (
            (0, 6, .83, .215, .11, 7), (1, 12, 1.03, .259, .20, 9),
            (2, 11, .86, .225, .30, 10), (3, 9, .58, .168, .37, 11)):
        for j in range(count):
            a = (j + .38 * ring + rng.uniform(-.09, .09)) * TAU / count
            cs, sn = math.cos(a), math.sin(a)
            l = length * size * rng.uniform(.93, 1.07)
            w = spread * size
            lift = rise * size * rng.uniform(.84, 1.12)
            points = []
            for t, breadth in ((0, .10), (.28, .83), (.60, 1), (.85, .69), (1, .032)):
                d = (.065 + t) * l
                z = height + size * .025 * ring + lift * (t ** 1.36) + sn * d * .145
                for side in (-1, 0, 1):
                    offset = side * breadth * w
                    points.append((x + d * cs - offset * sn, y + d * sn + offset * cs,
                                   z + abs(side) * breadth * size * .042))
            faces = []
            for i in range(0, 12, 3):
                faces.extend([(i, i + 3, i + 4, i + 1), (i + 1, i + 4, i + 5, i + 2)])
            g.patch(points, faces, mat)
    for ring, count in ((0, 11), (1, 17)):
        for j in range(count):
            a = TAU * (j + ring * .33) / count
            cs, sn = math.cos(a), math.sin(a)
            r = size * (.045 + ring * .073)
            start = (x + cs * r, y + sn * r, height + .06 * size)
            end = (x + cs * (r + .07 * size), y + sn * (r + .07 * size),
                   height + size * rng.uniform(.35, .46))
            limb(g, start, end, size * .017, size * .024, 12 if j % 4 else 13, 4)


def pond(rng):
    group = collection("Pool • lotus leaves and white water lilies")
    palette = [material("Lily • " + n, c, gloss, .30 if i >= 7 else .09)
               for i, (n, c, gloss) in enumerate((
        ("bottle green", (.034, .088, .043), .48), ("malachite", (.055, .133, .063), .50),
        ("olive", (.105, .174, .055), .46), ("tea", (.113, .192, .079), .44),
        ("fen", (.152, .203, .073), .48), ("young leaf", (.187, .246, .075), .43),
        ("ribs", (.22, .267, .102), .51), ("sepals", (.55, .584, .338), .59),
        ("violet", (.47, .425, .51), .50), ("pearl", (.78, .754, .791), .47),
        ("porcelain", (.93, .911, .86), .48), ("cream", (.981, .915, .721), .47),
        ("saffron", (.94, .62, .099), .44), ("anthers", (.91, .41, .04), .42)))]
    leaf_geometry = Geometry()
    petal_geometry = Geometry()
    flowers = [(-2.25, -13.5, .49), (-2.78, -12.26, .19), (-1.8, -3.05, .35),
               (-3.5, -1.94, .19), (3.06, 2.9, .27), (4.0, 4.1, .17),
               (-2.50, 9.7, .25), (-2.83, 11.08, .2), (3.31, 16.5, .22),
               (-3.03, 22.0, .24), (4.48, 22.7, .21)]
    schools = [(x, y, rng.uniform(.69, 1.08), rng.randint(10, 16)) for x, y, _ in flowers]
    for side in (-1, 1):
        for j in range(42):
            y = -15.5 + 47 * j / 42 + rng.uniform(-.6, .6)
            x = side * (rng.uniform(2.7, 7.1) + .59 * math.sin(y * .42))
            schools.append((x, y, rng.uniform(.62, 1.52), rng.randint(6, 16)))
    # Poisson-style exclusion keeps neighboring pads from visibly cutting across each other.
    occupied = {}
    for x, y, spread, number in schools:
        for _ in range(number * 2):
            cx, cy = x + rng.gauss(0, spread), y + rng.gauss(0, spread * .85)
            channel = .57 + .65 * math.sin(cy * .30) + .26 * math.sin(cy * .68)
            width = 1.05 + .33 * math.sin(cy * .53 + 1.6)
            if abs(cx) >= 8.7 or abs(cx - channel) < width:
                continue
            r = rng.uniform(.11, .36) * (1.1 if cy < -5 else 1)
            cell = (math.floor(cx), math.floor(cy))
            neighbors = [p for i in range(cell[0] - 1, cell[0] + 2)
                         for j in range(cell[1] - 1, cell[1] + 2) for p in occupied.get((i, j), ())]
            if any((cx - px) ** 2 + (cy - py) ** 2 < ((r + pr) * .87) ** 2 for px, py, pr in neighbors):
                continue
            occupied.setdefault(cell, []).append((cx, cy, r))
            pad(leaf_geometry, rng, cx, cy, r, rng.uniform(.043, .068),
                rng.choices(range(6), weights=(.8, 1.4, 2.1, 2.2, 1.1, .55))[0],
                cy < 4 and r > .18)
    for x, y, s in flowers:
        flower(petal_geometry, rng, x, y, s, .094 + s * .12)
    place(leaf_geometry.mesh("Layered pads and radiating veins", palette), group, "Rafts of water lilies")
    place(petal_geometry.mesh("Water lily petals and stamens", palette), group, "White water lilies")


def reeds(rng):
    group = collection("Banks • reeds and sedges")
    palette = [material("Sedge • " + n, c) for n, c in (
        ("deep", (.044, .104, .048)), ("sage", (.105, .174, .071)),
        ("old gold", (.213, .233, .091)), ("seed", (.197, .133, .073)))]
    g = Geometry()
    for side in (-1, 1):
        for _ in range(72):
            cx = side * rng.uniform(6.9, 9.65)
            cy = rng.uniform(-13, 34)
            for i in range(rng.randint(11, 24)):
                a = rng.random() * TAU
                cs, sn = math.cos(a), math.sin(a)
                d = rng.random() ** .56 * .61
                x, y = cx + d * cs, cy + d * sn
                h = rng.uniform(.33, .98) * (1.17 - d)
                w = rng.uniform(.014, .038)
                bend = rng.uniform(.15, .72)
                points = []
                for t, width in ((0, .49), (.42, 1), (.72, .66), (1, .04)):
                    for k in (-1, 1):
                        points.append((x + cs * bend * t * t - k * w * width * sn,
                                       y + sn * bend * t * t + k * w * width * cs,
                                       -.019 + h * math.sin(t * 1.65)))
                g.patch(points, [(0, 2, 3, 1), (2, 4, 5, 3), (4, 6, 7, 5)], rng.randrange(3))
                if i == 0:
                    p = (cx + .08, cy, h * 1.16)
                    limb(g, (cx, cy, 0), p, .008, .005, 1, 4)
                    limb(g, p, (p[0] + .017, p[1], p[2] + .13), .020, .014, 3, 5)
    place(g.mesh("Flattened reed leaves and seed heads", palette), group, "Waterside sedges")


def build_grove(bank_height=None):
    """Dress the banks and pool. Optional terrain height takes world x, y coordinates."""
    rng = random.Random(81640)
    hillsides(rng, bank_height)
    pond(rng)
    reeds(rng)
