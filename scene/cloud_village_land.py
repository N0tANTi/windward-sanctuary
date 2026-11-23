"""Floating limestone islands, village orchards and waterfalls for the cloud village."""

import math
import random

import bmesh
import bpy
from mathutils import Vector


MEADOW = ("727e37", "818d41", "8a9748", "96a150", "89974c")
TURF = ("596b36", "63783b", "778743", "88994d")
# Shale on the shaded faces grades into sun-bleached limestone on the ridges.
ROCK = ("71778c", "838596", "92919a", "a6a2a3", "b5aaa0",
        "c7b99b", "d4c6a3", "e0cfaa", "e7d7ae")
LEAF = ("253f3e", "36554a", "446a49", "53804c", "70934e", "8ba554")
BLOSSOM = ("906a82", "b17d90", "cb91a0", "e4a8af", "f1bdbe", "f6cac3")
BARK = ("655849", "77644b", "8b7555")
TAU = math.tau

# sRGB pigment swatches. Repeating close stops leaves broad painted masses with
# soft edges where neighbouring washes meet.
WASHES = {
    "leaf": ((.04,"263e3e"),(.39,"294943"),(.413,"3a5e4d"),(.533,"3d644f"),
             (.558,"52784d"),(.708,"5b804e"),(.734,"6e8a50"),(.96,"849b59")),
    "underleaf": ((.04,"233a39"),(.39,"29463f"),(.417,"355549"),(.54,"385b4c"),
                  (.568,"46694f"),(.72,"4c7351"),(.747,"608052"),(.98,"6d8855")),
    "sunleaf": ((.04,"294442"),(.385,"355446"),(.411,"446849"),(.527,"4b704a"),
                (.554,"64804d"),(.707,"6d8a50"),(.735,"819653"),(.97,"94a45f")),
    "blossom": ((.06,"956f86"),(.35,"af8094"),(.39,"c593a0"),(.52,"ca98a5"),
                (.56,"dfadb4"),(.73,"e3b9bf"),(.78,"efc8c9"),(.96,"f5d6d1")),
    "limestone": ((.04,"737e9b"),(.36,"7b85a1"),(.389,"9297ad"),(.485,"969aad"),
                  (.513,"b3ad9f"),(.613,"bdb49e"),(.641,"d2c4a3"),(.81,"dbceac"),
                  (.855,"e3d7b7"),(.99,"e6dbbc")),
}


def _linear(value):
    return value / 12.92 if value <= 0.04045 else ((value + 0.055) / 1.055) ** 2.4


def _rgba(pigment):
    return (*(_linear(int(pigment[i:i+2],16) / 255) for i in (0,2,4)),1)


def _island_pigment(kind):
    """World-anchored patches keep pigment stationary while the camera travels."""
    mat = bpy.data.materials.new("Island paint • " + kind)
    swatches = WASHES[kind]
    mat.diffuse_color = _rgba(swatches[len(swatches)//2][1])
    mat.use_nodes = True
    tree = mat.node_tree
    tree.nodes.clear()
    new, link = tree.nodes.new, tree.links.new
    geo = new("ShaderNodeNewGeometry")
    rock = kind == "limestone"
    def math_node(op, a, b):
        node = new("ShaderNodeMath")
        node.operation = op
        for socket, value in zip(node.inputs, (a,b)):
            if isinstance(value,(int,float)):
                socket.default_value = value
            else:
                link(value,socket)
        return node.outputs[0]
    # Vertically dragged pigment follows the bedding on the rock. Short, wavy
    # strokes cross the treetops to break the otherwise even band of light.
    stretch = new("ShaderNodeVectorMath")
    stretch.operation = "MULTIPLY"
    link(geo.outputs["Position"],stretch.inputs[0])
    stretch.inputs[1].default_value = (.75,.83,.16) if rock else (4.7,6.1,7.2)
    def grain(scale, detail, distortion):
        node = new("ShaderNodeTexNoise")
        node.inputs["Scale"].default_value = scale
        node.inputs["Detail"].default_value = detail
        node.inputs["Roughness"].default_value = .62
        node.inputs["Distortion"].default_value = distortion
        link(stretch.outputs[0],node.inputs["Vector"])
        return node.outputs["Fac"]
    # Directional light and the irregular boundaries of merging wet washes.
    light = new("ShaderNodeVectorMath")
    light.operation = "DOT_PRODUCT"
    link(geo.outputs["Normal"],light.inputs[0])
    light.inputs[1].default_value = (.87,-.16,.36) if rock else (-.37,-.33,.87)
    broad = grain(.93 if rock else 1.0,1.65 if rock else 2.1,.53 if rock else .33)
    fine = grain(6.4 if rock else 3.4,2.0,.25)
    field = math_node("MULTIPLY",light.outputs["Value"],.264 if rock else .288)
    field = math_node("ADD",field,math_node("MULTIPLY",broad,.96 if rock else .80))
    field = math_node("ADD",field,math_node("MULTIPLY",fine,.12 if rock else .17))
    field = math_node("ADD",field,-.022 if rock else -.006)
    palette = new("ShaderNodeValToRGB")
    palette.color_ramp.interpolation = "EASE"
    ramp = palette.color_ramp
    ramp.elements.remove(ramp.elements[1])
    for index,(position,pigment) in enumerate(swatches):
        stop = ramp.elements.new(position) if index else ramp.elements[0]
        stop.position = position
        stop.color = _rgba(pigment)
    link(field,palette.inputs[0])
    glow = new("ShaderNodeEmission")
    link(palette.outputs[0],glow.inputs[0])
    link(glow.outputs[0],new("ShaderNodeOutputMaterial").inputs["Surface"])
    return mat


def _water_group():
    """Animate paint strokes down the water in world space, over a 24-frame cycle."""
    group = bpy.data.node_groups.new("Falls • flowing silver", "ShaderNodeTree")
    group.interface.new_socket(name="Stream colour", in_out="INPUT", socket_type="NodeSocketColor")
    group.interface.new_socket(name="Water", in_out="OUTPUT", socket_type="NodeSocketShader")
    nodes, link = group.nodes, group.links.new
    position = nodes.new("ShaderNodeNewGeometry")
    separate = nodes.new("ShaderNodeSeparateXYZ")
    link(position.outputs["Position"], separate.inputs[0])
    def operation(op, first, second=0.0):
        node = nodes.new("ShaderNodeMath")
        node.operation = op
        for socket, value in zip(node.inputs, (first, second)):
            if isinstance(value, (float, int)):
                socket.default_value = value
            else:
                link(value, socket)
        return node.outputs[0]
    phase = nodes.new("ShaderNodeValue")
    phase.label = "One revolution every 24 frames"
    for frame, value in ((1, 0), (25, TAU)):
        phase.outputs[0].default_value = value
        phase.outputs[0].keyframe_insert(data_path="default_value", frame=frame)
    animation = group.animation_data
    for layer in animation.action.layers:
        for strip in layer.strips:
            bag = strip.channelbag(animation.action_slot)
            if bag:
                for curve in bag.fcurves:
                    for key in curve.keyframe_points:
                        key.interpolation = "LINEAR"
                    curve.modifiers.new("CYCLES")
    x, z = separate.outputs["X"], separate.outputs["Z"]
    column = operation("SINE", operation("MULTIPLY", x, 134.0))
    slide = operation("ADD", operation("MULTIPLY", z, 3.6), phase.outputs[0])
    wave = operation("SINE", operation("ADD", slide, operation("MULTIPLY", x, 25.0)))
    highlight = operation("MULTIPLY", operation("MAXIMUM", column, 0),
                          operation("MAXIMUM", wave, 0))
    paint = nodes.new("ShaderNodeMixRGB")
    link(operation("POWER", highlight, 2.2), paint.inputs[0])
    link(nodes.new("NodeGroupInput").outputs[0], paint.inputs[1])
    paint.inputs[2].default_value = (.97, 1.0, .94, 1.0)
    pale = nodes.new("ShaderNodeEmission")
    link(paint.outputs[0], pale.inputs[0])
    link(pale.outputs[0], nodes.new("NodeGroupOutput").inputs[0])
    return group


class Landscape:
    def __init__(self):
        self.collection = bpy.data.collections.new("Islands • rock, water and orchards")
        bpy.context.scene.collection.children.link(self.collection)
        self.materials = {}
        self.flow_shader = None
        self.crown_shapes = []
        for resolution in (1,2):
            template = bmesh.new()
            bmesh.ops.create_icosphere(template, subdivisions=resolution, radius=1)
            template.verts.index_update()
            self.crown_shapes.append(([v.co.copy() for v in template.verts],
                                      [tuple(v.index for v in f.verts) for f in template.faces]))
            template.free()

    def paint(self, color):
        if color not in self.materials:
            if color in WASHES:
                name = "Island paint • " + color
                self.materials[color] = bpy.data.materials.get(name) or _island_pigment(color)
                return self.materials[color]
            pigment = color.split(":")[-1]
            rgb = tuple(_linear(int(pigment[i:i + 2], 16) / 255.0) for i in (0, 2, 4))
            flowing = color.startswith("water:")
            mat = bpy.data.materials.new(("Falls • " if flowing else "Landscape | #") + pigment)
            mat.diffuse_color = (*rgb, 1.0)
            mat.use_nodes = True
            if flowing:
                self.flow_shader = self.flow_shader or _water_group()
                mat.node_tree.nodes.clear()
                shader = mat.node_tree.nodes.new("ShaderNodeGroup")
                shader.node_tree = self.flow_shader
                shader.inputs[0].default_value = mat.diffuse_color
                output = mat.node_tree.nodes.new("ShaderNodeOutputMaterial")
                mat.node_tree.links.new(shader.outputs[0], output.inputs["Surface"])
            else:
                shader = mat.node_tree.nodes.get("Principled BSDF")
                shader.inputs["Base Color"].default_value = mat.diffuse_color
                shader.inputs["Roughness"].default_value = 0.9
            self.materials[color] = mat
        return self.materials[color]


class Batch:
    """One editable mesh per landscape element and island."""

    def __init__(self, scene, name):
        self.scene = scene
        self.name = name
        self.vertices = []
        self.faces = []
        self.colors = []
        self.slots = {}
        self.smooth = []
        self.by_position = {}

    def polygon(self, indices, color, smooth=False):
        self.faces.append(indices)
        if color not in self.slots:
            self.slots[color] = len(self.slots)
        self.colors.append(self.slots[color])
        self.smooth.append(smooth)

    def face(self, points, color):
        first = len(self.vertices)
        self.vertices.extend(tuple(p) for p in points)
        self.polygon(tuple(range(first, len(self.vertices))), color)

    def stone(self, points):
        indices = []
        for p in points:
            key = tuple(p)
            if key not in self.by_position:
                self.by_position[key] = len(self.vertices)
                self.vertices.append(key)
            indices.append(self.by_position[key])
        self.polygon(tuple(indices), "limestone", True)

    def finish(self):
        if not self.faces:
            return
        mesh = bpy.data.meshes.new(self.name)
        mesh.from_pydata(self.vertices, [], self.faces)
        for color in self.slots:
            mesh.materials.append(self.scene.paint(color))
        mesh.polygons.foreach_set("material_index", self.colors)
        mesh.polygons.foreach_set("use_smooth",self.smooth)
        mesh.update()
        obj = bpy.data.objects.new(self.name, mesh)
        self.scene.collection.objects.link(obj)
        return obj

    def twig(self, a, b, radius_a, radius_b, color, sides=5):
        a, b = Vector(a), Vector(b)
        axis = (b - a).normalized()
        other = Vector((1, 0, 0)) if abs(axis.x) < 0.8 else Vector((0, 1, 0))
        u = axis.cross(other).normalized()
        v = axis.cross(u)
        ring = [u * math.cos(TAU * i / sides) + v * math.sin(TAU * i / sides)
                for i in range(sides)]
        for i, r in enumerate(ring):
            s = ring[(i + 1) % sides]
            self.face((a + r * radius_a, a + s * radius_a,
                       b + s * radius_b, b + r * radius_b), color)

    def crown(self, rng, center, radii, palette):
        center = Vector(center)
        rotation = rng.uniform(0, TAU)
        cos_a, sin_a = math.cos(rotation), math.sin(rotation)
        offsets = []
        leafy = palette[0] in LEAF or palette[0] in BLOSSOM
        organic = leafy and max(radii) > .085
        points,faces = self.scene.crown_shapes[int(organic)]
        for v in points:
            if organic:
                # Correlated bumps give a single crown a dappled, scalloped
                # silhouette without the pointed vertices of a jittered sphere.
                j = (1 + .061*math.sin(4.1*v.x + rotation)*math.cos(3.3*v.z - .4)
                     + .037*math.sin(5.5*v.y - 2.1*v.z + rotation))
            else:
                j = rng.uniform(.94,1.05)
            offsets.append(Vector(((v.x*cos_a - v.y*sin_a)*radii[0],
                                   (v.x*sin_a + v.y*cos_a)*radii[1],
                                   v.z*radii[2])) * j)
        if organic:
            if palette[0] in BLOSSOM:
                pigment = "blossom"
            elif palette[-1] in LEAF[:4]:
                pigment = "underleaf"
            else:
                pigment = "sunleaf" if palette[0] in LEAF[2:] or rng.random() < .13 else "leaf"
            start = len(self.vertices)
            self.vertices.extend(tuple(center + p) for p in offsets)
            for ids in faces:
                self.polygon(tuple(start+i for i in ids),pigment,True)
            return
        for ids in faces:
            mid = sum((offsets[i] for i in ids), Vector((0, 0, 0))) / 3
            light = 0.46 + 0.45*mid.z/radii[2] - 0.12*mid.x/radii[0]
            light += rng.uniform(-0.14, 0.14)
            tone = min(len(palette) - 1, max(0, int(light * len(palette))))
            self.face([center + offsets[i] for i in ids], palette[tone])


def _leaf(batch, location, width, drop, azimuth, color):
    """Tapered hanging leaf seen as one folded brush mark."""
    root = Vector(location)
    sideways = Vector((math.cos(azimuth), math.sin(azimuth), .1)) * width
    fall = Vector((.2*sideways.x, .2*sideways.y, -drop))
    tip = root + fall + sideways*.35
    batch.face((root, root+fall*.39-sideways*.42, tip,
                root+fall*.54+sideways*.5), color)


def _leafy_mass(batch, rng, center, radii, palette, density=9):
    """Scallop the canopy edge with smaller leaf masses and sunlit brush marks."""
    center = Vector(center)
    rx, ry, rz = radii
    batch.crown(rng, center, radii, palette)
    phase = rng.uniform(0, TAU)
    for i in range(density):
        a = phase + i*2.39996
        lift = rng.uniform(-.42, .85)
        edge = math.sqrt(1-lift*lift)
        loc = center + Vector((math.cos(a)*rx*edge*.85, math.sin(a)*ry*edge*.87,
                               rz*lift*.8))
        r = rx*rng.uniform(.24, .43)
        tones = palette[:4] if lift < -.21 else palette[1:] if lift > .48 else palette
        batch.crown(rng, loc, (r, r*.78, r*.75), tones)
        for _ in range(4):
            px = loc.x + rng.uniform(-.50, .50)*r
            py = loc.y - .69*r
            pz = loc.z + rng.uniform(.05, .58)*r
            sprig = Vector((px,py,pz))
            yaw = rng.uniform(-.7,.7)
            outward = Vector((math.cos(a),math.sin(a),0))
            sprig += outward * r*.11
            # A cluster of two or three flicks reads as a brush impression in
            # silhouette, with a small gap or paper-coloured notch between them.
            leaf_color = rng.choice(tones[-4:])
            for k in range(rng.choice((2,2,3))):
                p = sprig + Vector((k*.16*r,0,.058*r*math.sin(k)))
                _leaf(batch, p, r*rng.uniform(.23,.43), r*rng.uniform(.37,.70),
                      yaw+k*.27, leaf_color)
        # A few stems extend beyond the rounded clump and carry a deliberately
        # uneven rake of leaves. Their two-dimensional marks read at wide scale.
        if i % 3 == 1:
            outward = Vector((math.cos(a),math.sin(a),-.10))
            spray = loc + outward*r*.81
            color = rng.choice(tones[:3] if lift < 0 else tones[1:4])
            for k in range(4):
                tip = spray + outward * (k*r*.205)
                tip.z += r*(math.sin(k*.90)*.22 - k*.09)
                _leaf(batch, tip, r*(.71-.085*k),r*(.83-.095*k),
                      a + (-.7 if k%2 else .54),color)


def _tree(batch, rng, x, y, z, size, pink=False):
    """Forks are visible between the discrete, flattened masses of the crown."""
    base = Vector((x, y, z))
    lean = Vector((rng.uniform(-0.09, 0.09), rng.uniform(-0.09, 0.09), 0))
    fork = base + (Vector((0, 0, 0.44)) + lean) * size
    batch.twig(base, fork, size*0.052, size*0.033, BARK[0], 7)
    phase = rng.uniform(0, TAU)
    palette = BLOSSOM if pink else LEAF
    for n in range(6):
        angle = phase + TAU * n / 6 + rng.uniform(-0.27, 0.27)
        reach = rng.uniform(0.20, 0.37)
        offset = Vector((math.cos(angle)*reach, math.sin(angle)*reach,
                         rng.uniform(0.12, 0.33))) * size
        elbow = fork + Vector((offset.x*.50, offset.y*.50, offset.z*.28))
        tip = fork + offset
        batch.twig(fork, elbow, size*.025, size*.018, BARK[n % 3])
        batch.twig(elbow, tip, size*.018, size*.009, BARK[n % 3])
        spread = size * rng.uniform(.25, .33)
        _leafy_mass(batch, rng, tip, (spread, spread*.87, spread*.78), palette, 8)
    _leafy_mass(batch, rng, fork + Vector((-.035, .02, .39))*size,
                (size*.34, size*.29, size*.27), palette[1:], 10)


def _cliff(batch, rng, center, rx, ry, depth, count):
    x, y, z = center
    phase = rng.uniform(-2, 2)
    offsets = [rng.uniform(-.034, .034) for _ in range(count)]
    angles = [TAU * (i + rng.uniform(-.20, .20)) / count for i in range(count)]
    # Repeat the same long vertical fault lines down the cliff.
    upper = [1 + .042*math.sin(a*3 + phase) + .030*math.cos(a*5) + off
             for a, off in zip(angles, offsets)]
    strata = ((0, 1), (.016, 1.01), (.072, .989), (.27, .91), (.48, .78),
              (.66, .60), (.82, .45), (.92, .28))
    rings = []
    tilt_x, tilt_y = rng.uniform(-.15, .15), rng.uniform(-.11, .11)
    for level, (height, width) in enumerate(strata):
        ring = []
        for i, angle in enumerate(angles):
            jitter = rng.uniform(-.038, .038) * min(1, height*5)
            scale = upper[i] * (width + jitter)
            a = angle + height * .055 * math.sin(angle*3)
            sink = height * depth
            if height:
                sink += depth * rng.uniform(-.045, .045) * min(1, height*3)
            if level == 1:
                sink *= .44 + .85 * (.5+.5*math.sin(angle*6+phase)) + abs(offsets[i])*14
            ring.append(Vector((x + rx*(math.cos(a)*scale + tilt_x*height),
                                y + ry*(math.sin(a)*scale + tilt_y*height),
                                z - sink)))
        rings.append(ring)
    meadow = Vector((x, y, z))
    inner = [meadow + (p-meadow)*.59 for p in rings[0]]
    heel = Vector((x+rx*tilt_x, y+ry*tilt_y, z-depth))
    for i in range(count):
        j = (i+1) % count
        batch.face((meadow, inner[i], inner[j]), rng.choice(MEADOW))
        batch.face((inner[i], rings[0][i], rings[0][j], inner[j]), rng.choice(MEADOW))
        for n in range(len(rings)-1):
            p, q = rings[n], rings[n+1]
            if n == 0:
                batch.face((p[i], q[i], q[j], p[j]), rng.choice(TURF))
                continue
            batch.stone((p[i],q[i],q[j],p[j]))
        batch.stone((rings[-1][i],heel,rings[-1][j]))
    return rings[0]


def _hanging_gardens(batch, rng, rim, center, depth, amount):
    origin = Vector(center)
    for _ in range(amount):
        i = rng.randrange(len(rim))
        start = rim[i].lerp(rim[(i+1) % len(rim)], rng.random())
        outward = start - origin
        outward.z = 0
        outward.normalize()
        root = start + outward*.04
        length = depth * rng.uniform(.065, .25)
        step = length / 10
        sideways = Vector((-outward.y, outward.x, 0))
        bend = rng.uniform(-.58, .58)
        for j in range(10):
            # Follow the undercut without disappearing behind a vertical face.
            tip = root + Vector((0, 0, -step)) + sideways*step*(bend + rng.uniform(-.21,.21))
            tip += outward * step * (.23 if j < 4 else -.08)
            batch.twig(root, tip, max(.003, length*.004), max(.003, length*.003),
                       "5d624b", 3)
            leaf_size = max(.014, length * (.057 - .0035*j))
            for side in (-1,1):
                if rng.random() < .19:
                    continue
                shoot = tip + sideways*(side*leaf_size*1.6) + outward*leaf_size*.41
                shoot.z += rng.uniform(-.15,.57)*leaf_size
                batch.twig(root.lerp(tip,.8), shoot, leaf_size*.061, leaf_size*.032,
                           "5d624b", 3)
                for k in range(3):
                    spot = tip.lerp(shoot, .37+k*.28)
                    _leaf(batch, spot, leaf_size*rng.uniform(.55,1.05),
                          leaf_size*rng.uniform(.98,1.74),
                          rng.uniform(-.50,.50)+math.atan2(sideways.y,sideways.x),
                          rng.choice(LEAF[1:5]))
            root = tip


def _chapel_terrace(batch):
    """A meadow shelf behind the front cottages and above the old rectory."""
    anchors = [(-11.96,2.11),(-11.20,1.68),(-10.24,1.55),(-9.81,1.07),
               (-9.53,.35),(-8.74,.09),(-7.76,-.04),(-6.75,-.02),
               (-5.82,.13),(-4.88,.24),(-4.03,.26),(-3.14,.36),(-2.36,.56),
               (-2.22,1.26),(-2.30,2.33),(-2.77,2.68),(-4.01,3.19),
               (-5.53,3.59),(-7.38,3.67),(-8.96,3.55),(-10.37,3.23),(-11.56,2.79)]
    points = [Vector(p) for p in anchors]
    rim = []
    for i,p in enumerate(points):
        a,q,b = points[i-1],points[(i+1)%len(points)],points[(i+2)%len(points)]
        for t in (0,.25,.5,.75):
            # Catmull-Rom smooths each bend around the buildings.
            v = .5*((2*p)+(-a+q)*t+(2*a-5*p+4*q-b)*t*t+(-a+3*p-3*q+b)*t**3)
            rim.append(v)
    top, sod, middle, foot = [],[],[],[]
    for i,v in enumerate(rim):
        tangent = (rim[(i+1)%len(rim)]-rim[i-1]).normalized()
        normal = Vector((tangent.y,-tangent.x))
        for ring,expand,z in ((top,0,.85), (sod,.025,.74+.035*math.sin(i*.49)),
                              (middle,.102,.41+.042*math.sin(i*.92)), (foot,.25,-.018)):
            p = v + normal*expand
            ring.append((p.x,p.y,z))
    batch.face(top,MEADOW[2])
    for i in range(len(rim)):
        j=(i+1)%len(rim)
        batch.face((top[i],sod[i],sod[j],top[j]),TURF[(i//3)%len(TURF)])
        batch.stone((sod[i],middle[i],middle[j],sod[j]))
        batch.stone((middle[i],foot[i],foot[j],middle[j]))
    return rim


def _on_shelf(x,y,ring):
    inside = False
    for a,b in zip(ring,ring[1:]+ring[:1]):
        if (a.y>y)!=(b.y>y) and x<(b.x-a.x)*(y-a.y)/(b.y-a.y)+a.x:
            inside = not inside
    return inside


def _ribbon(batch, samples, width, color, z):
    edge = []
    for i, (x, y) in enumerate(samples):
        before = Vector(samples[max(0, i-1)])
        after = Vector(samples[min(len(samples)-1, i+1)])
        tangent = (after-before).normalized()
        off = Vector((-tangent.y, tangent.x)) * (width*.5)
        edge.append(((x+off.x, y+off.y, z), (x-off.x, y-off.y, z)))
    for (left, right), (next_left, next_right) in zip(edge, edge[1:]):
        batch.face((left, right, next_right, next_left), color)


def _village_paths(batch):
    main = [(-11.1, -.9), (-10.4, -1.75), (-9.4, -2.2), (-8.4, -2.52),
            (-7.3, -2.50), (-6.35, -2.80), (-5.50, -3.02), (-4.25, -3.12),
            (-3.18, -2.89), (-2.1, -2.05), (-1.09, -1.15), (.06, -.45)]
    other = [(9.9, -.45), (11.0, -.64), (12, -1.07), (13.12, -1.46),
             (14.30, -1.36), (15.55, -.72)]
    for path in (main, other):
        _ribbon(batch, path, .44, "a59c70", .009)
        _ribbon(batch, path, .36, "d1bf91", .011)
    _ribbon(batch, [(-7.3, -2.52), (-7.73, -1.61), (-7.91, -.72),
                    (-7.66, .10)], .32, "c9b78b", .012)


def _waterfalls(batch, rng, rim, target_x, width, length, landing_z=None):
    """Build a brook, turning lip and long ribbons of reflected sky."""
    hits = []
    for p, q in zip(rim, rim[1:] + rim[:1]):
        if min(p.x, q.x) <= target_x <= max(p.x, q.x) and p.x != q.x:
            t = (target_x-p.x) / (q.x-p.x)
            hits.append(p.lerp(q, t))
    edge = min(hits, key=lambda v: v.y)
    x, y, z = edge
    brook = [(x+.48, y+1.88), (x+.34, y+1.28), (x+.16, y+1.02),
             (x+.03, y+.62), (x, y+.10), (x, y-.02)]
    _ribbon(batch, brook, width*1.13, "9e9870", z+.018)
    _ribbon(batch, brook, width, "a6d6d2", z+.022)
    tints = ("c4e4e0", "e8edd9", "9ccad0", "e0efdf", "b4d9da",
             "d9e8db", "edf2e1", "97c4cf", "d4e7df")
    for i, tint in enumerate(tints):
        fx = i / len(tints)-.5
        left = x + fx*width
        strip_w = width / len(tints) * rng.uniform(.86, 1.08)
        free_length = length * rng.uniform(.88, 1.07)
        extent = free_length if landing_z is None else z-landing_z
        chain = [(left, y+.13, z+.027, strip_w),
                 (left, y-.055, z+.023, strip_w),
                 (left, y-.18, z-.077, strip_w),
                 (left, y-.26, z-.36, strip_w),
                 (left+fx*.035, y-.32, z-extent*.28, strip_w*.90),
                 (left+fx*.105+.05, y-.38, z-extent*.74, strip_w*.83),
                 (left+fx*.135+.08, y-.40, z-extent, strip_w*.46)]
        for (ax, ay, az, aw), (bx, by, bz, bw) in zip(chain, chain[1:]):
            batch.face(((ax, ay, az), (bx, by, bz),
                        (bx+bw, by, bz), (ax+aw, ay, az)), "water:" + tint)
    return (x+.03, y-.40)


def _plunge_pool(batch, rng, landing, z):
    x, y = landing
    # The meadow around the water acts as the pool's bank. Thin painted ripples
    # and tiny droplets mark where the individual ribbons hit the water.
    count = 32
    shore = []
    for i in range(count):
        a = TAU*i/count
        irregular = 1+.07*math.sin(3*a+.4)+.05*math.cos(5*a-.8)
        shore.append(Vector((x-.07+.54*irregular*math.cos(a),
                             y+.43*irregular*math.sin(a), z+.021)))
    center = Vector((x-.07, y, z+.027))
    for i in range(count):
        outside, nxt = shore[i],shore[(i+1)%count]
        a,b = center.lerp(outside,.88),center.lerp(nxt,.88)
        batch.face((outside,nxt,b,a), rng.choice(("8b9370","9ca785","a0ae8a")))
        batch.face((a,b,center), rng.choice(("93c6bf","a4cdbe","92c3b9","9dc7ba")))
    _ribbon(batch,[(x-.27,y-.21),(x-.23,y-.39),(x-.33,y-.56),
                   (x-.30,y-.75),(x-.39,y-.88)], .10,"a3ccc3",z+.023)
    for i in range(39):
        a=rng.uniform(0,TAU)
        r=math.sqrt(rng.random())
        px,py=x+math.cos(a)*.34*r,y+math.sin(a)*.18*r
        radius=rng.uniform(.012,.049)
        batch.crown(rng,(px,py,z+.045+rng.uniform(0,.058)*(1-r)),
                    (radius*1.42,radius,radius*.64),("c1e1d6","dfede0","f2f1df"))
    for a in (.13,2.55,4.45):
        pts=[(x-.04+.40*math.cos(a+j*.16),y+.27*math.sin(a+j*.16)) for j in range(6)]
        _ribbon(batch,pts,.015,"c9e4dc",z+.038)


def _meadow_edges(batch, rng, center, rx, ry, n):
    x, y, z = center
    for _ in range(n):
        angle = rng.uniform(0, TAU)
        radius = rng.uniform(.73, .955)
        px, py = x + math.cos(angle)*radius*rx, y + math.sin(angle)*radius*ry
        if rx > 3 and px > x+rx*.78 and abs(py+.45) < .8:
            continue
        h = rng.uniform(.025, .053)*min(1, rx/3)
        for _ in range(5):
            dx, dy = rng.uniform(-.048, .048), rng.uniform(-.045, .045)
            blade = .25*h
            batch.face(((px+dx-blade, py+dy, z+.003), (px+dx+blade, py+dy, z+.003),
                        (px+dx+.30*h, py+dy, z+h*rng.uniform(.73, 1.9))),
                       rng.choice(("73803e", "8e9a4a", "a8ac58", "afad5f")))
        if rng.random() < .055 and rx > 2:
            for _ in range(3):
                sx, sy = px+rng.uniform(-.075, .075), py+rng.uniform(-.075, .075)
                batch.crown(rng, (sx, sy, z+h*1.23), (.024, .025, .018),
                            ("d1ba79", "e6d395", "f3e6ae"))


def _hedges(batch, rng, runs):
    for a, b, radius, steps in runs:
        start, end = Vector(a), Vector(b)
        for i in range(steps):
            loc = start.lerp(end, i/max(1, steps-1))
            loc += Vector((rng.uniform(-.1, .1), rng.uniform(-.1, .1), .15)) * radius
            r = radius * rng.uniform(.8, 1.15)
            _leafy_mass(batch, rng, loc, (r, r*.80, r*.78), LEAF, 7)
            if rng.random() < .38:
                petals = rng.choice((("dcc899","efe2ac"), ("daa4a0","f1bdba")))
                for _ in range(5):
                    dx, dy = rng.uniform(-.50,.50)*r, rng.uniform(-.58,.38)*r
                    size = rng.uniform(.018,.030)
                    batch.crown(rng, (loc.x+dx,loc.y+dy,loc.z+r*.70),
                                (size,size*.83,size*.72), petals)


def build_land():
    scene = Landscape()
    rng = random.Random(19735)
    specs = [
        ("Belltower island", (-6, 0, 0), 7, 4.3, 11, 44),
        ("Mill island", (13, 0, 0), 4, 3, 7, 35),
        ("Wayside cottage", (-7, -4.5, -12.8), 2.2, 1.55, 3.0, 27),
        ("Northwatch", (0, 12, 1.8), 1.72, 1.15, 3.7, 23),
        ("Far orchard", (18, 14, -3), 1.34, .86, 3.1, 21),
        ("Western pine", (-17, 10, 1.8), 1.50, 1.04, 4.4, 23),
        ("Shepherd's rest", (-2, 8.7, -7.4), .93, .65, 2.5, 18),
        ("Little atoll", (8.5, 9, -6.0), 1.04, .78, 2.65, 19),
        ("East eyrie", (21, 5, -6.2), .9, .65, 2.7, 18),
        ("Outlier", (-22.5, 15, -5.9), .85, .57, 2.0, 16),
        ("Waterfall garden", (-3.15, -2.05, -8.4), .87, .66, 1.78, 19),
        ("Lower birch", (-4.91, -1.62, -10.80), 1.14, .82, 2.30, 21),
        ("Cloud landing", (-.32, .85, -10.58), .71, .53, 1.61, 17),
        ("Fern shelf", (-10.81, -3.09, -8.02), .89, .63, 2.01, 19),
    ]
    for number, (name, center, rx, ry, depth, n) in enumerate(specs):
        terrain = Batch(scene, name + " | terraced limestone")
        foliage = Batch(scene, name + " | trees, meadow and ivy")
        rim = _cliff(terrain, rng, center, rx, ry, depth, n)
        _hanging_gardens(foliage, rng, rim, center, depth, (37, 22, 12)[min(2, number)]
                         if number < 3 else 5)
        _meadow_edges(foliage, rng, center, rx, ry, int(rx*32))
        if number == 0:
            shelf = _chapel_terrace(terrain)
            for x, y, size, pink in [
                (-11.65, .42, 1.75, False), (-10.87, 2.23, 2.1, False),
                (-9.45, 2.93, 1.77, False), (-5.6, 2.79, 1.63, False),
                (-3.43, 2.57, 1.65, False), (-2.14, 1.53, 1.24, True),
                (-10.05, -2.28, 1.48, True), (-11.45, -1.56, 1.34, False),
                (-8.87, -2.80, 1.09, False), (-2.47, -2.19, .96, True),
                (-8.82, -3.0, 1.93, False), (-1.61, -.94, 1.90, False),
                (-12.34, -.69, 1.34, False), (-9.65, 2.15, 2.14, False),
                (-5.04, 2.76, 2.01, False), (-3.01, 1.97, 1.85, False),
                (-1.43, 1.45, 1.56, False), (-10.10, -1.34, 1.63, False),
                (-7.71, 3.05, 1.62, False),(-6.69, 3.12, 1.18, True),
                (-4.45, 3.01, 1.44, False),
            ]:
                _tree(foliage, rng, x, y,.85 if _on_shelf(x,y,shelf) else 0,size,pink)
            _hedges(foliage, rng, [
                ((-11.33,-2.03,.07),(-10.5,-2.71,.09),.37,5),
                ((-9.1,-3.29,.08),(-8.48,-3.43,.08),.27,4),
                ((-6.65,-3.42,.14),(-5.27,-3.51,.12),.35,8),
                ((-3.7,-3.02,.14),(-2.62,-2.83,.12),.40,7),
                ((-1.84,-2.01,.10),(-1.15,-1.63,.09),.35,5),
                ((-11.75,-1.88,.11),(-10.62,-2.32,.14),.44,6),
                ((-1.90,.86,.13),(-.98,1.35,.14),.38,6)])
            water = Batch(scene, "Brook and silver falls")
            landing = _waterfalls(water, rng, rim, -8.0, .51, 12.77, landing_z=-12.767)
            water.finish()
        elif number == 1:
            for x, y, size in [(10.94,.72,1.32), (12,2.05,1.54), (15.38,.8,1.45),
                               (15.48,-1.05,1.15), (11.35,-1.54,.75)]:
                _tree(foliage, rng, x, y, 0, size)
            _hedges(foliage, rng, [((12.25,-2.02,.07),(13.9,-2.09,.07),.28,8)])
            water = Batch(scene, "Mill island | distant falls")
            _waterfalls(water, rng, rim, 15.02, .20, 7.4)
            water.finish()
        elif number == 2:
            _tree(foliage, rng, -8.24, -3.79, -12.80, .84)
            _tree(foliage, rng, -5.61, -4.75, -12.80, .82)
            _hedges(foliage, rng, [((-7.44,-5.64,-12.75),(-6.96,-5.67,-12.75),.19,4),
                                   ((-6.40,-5.64,-12.75),(-5.93,-5.52,-12.75),.19,4)])
            pool = Batch(scene, "Wayside cottage | plunge pool and whitewater")
            _plunge_pool(pool, rng, landing, center[2])
            pool.finish()
        else:
            x, y, z = center
            if name in ("Northwatch","Western pine"):
                tree_x,tree_y = x-.47*rx,y+.26*ry
            else:
                tree_x,tree_y = x-.12*rx,y+.08*ry
            _tree(foliage,rng,tree_x,tree_y,z,rx*.94)
            _hedges(foliage, rng, [((x-.38*rx,y-.17*ry,z+.03),
                                    (x+.34*rx,y-.16*ry,z+.03),rx*.22,4)])
            if name in ("Northwatch", "Western pine"):
                _tree(foliage, rng, x+.30*rx, y+.50*ry, z, rx*.56)
                for i in range(6):
                    px = x + rx*rng.uniform(-.66,-.19)
                    py = y + ry*rng.uniform(-.38,.40)
                    r = rng.uniform(.12,.24)
                    terrain.crown(rng,(px,py,z+.16*r),(r,r*.76,r*.68), ROCK[2:5])
        terrain.finish()
        foliage.finish()
    paths = Batch(scene, "Village lanes | gravel")
    _village_paths(paths)
    paths.finish()
