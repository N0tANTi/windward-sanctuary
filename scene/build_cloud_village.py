"""Build and render the original nineteen-second floating village film in Blender 5.2.

blender -b --factory-startup -P scene/build_cloud_village.py -- --render
"""

import argparse
import math
import sys
from pathlib import Path

import bpy
import numpy as np
from mathutils import Vector

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from cloud_village_air import build_air
from cloud_village_audio import write_score
from cloud_village_buildings import build_architecture
from cloud_village_land import build_land
from cloud_village_sky import build_sky


# Each cut is made inside one shared world. Location, look-at point and focal length
# are separated so that a pan across the falls can resolve into a gentle push-in.
SHOTS = [
    ("01  Across the cloud sea", [
        (1, (-27,-44,-7.1), (.2,0,-2.4), 32),
        (120, (-16.2,-33.5,-4.2), (-1.0,0,-2.05), 32),
    ]),
    ("02  Along the viaduct", [
        (121, (9.1,-8.2,-2.62), (2.00,-.25,-.43), 26),
        (240, (7.3,-7.35,-2.30), (1.72,-.30,-.39), 28),
    ]),
    ("03  The weaver's balcony", [
        (241, (-9.6,-9.65,.13), (-5.32,-1.02,2.05), 35),
        (345, (-8.05,-7.28,.23), (-4.98,-1.14,1.94), 35),
    ]),
    ("04  Down the waterfall", [
        (346, (-3.8,-13.4,6.8), (-7.25,-2.6,.04), 32),
        (388, (-5.15,-14.1,1.2), (-7.5,-3.8,-5.7), 31),
        (435, (-5.4,-14.5,-5.3), (-7.1,-4.4,-12.2), 34),
    ]),
    ("05  The village takes flight", [
        (436, (-7.1,-14.4,2.55), (-6.85,.2,4.10), 46),
        (466, (-7.45,-15.4,2.7), (-6.5,.1,3.73), 46),
        (522, (1.3,-32.6,2.8), (1.0,0,-.43), 35),
        (570, (3.1,-34.0,2.9), (1.65,0,-.70), 35),
    ]),
]


def make_cameras(scene):
    collection = bpy.data.collections.new("Flight · five camera moves")
    scene.collection.children.link(collection)
    for label, keys in SHOTS:
        camera = bpy.data.cameras.new(label)
        camera.clip_end = 500
        obj = bpy.data.objects.new(label, camera)
        collection.objects.link(obj)
        for frame, position, target, lens in keys:
            obj.location = position
            obj.rotation_euler = (Vector(target)-obj.location).to_track_quat("-Z","Y").to_euler()
            camera.lens = lens
            obj.keyframe_insert(data_path="location", frame=frame)
            obj.keyframe_insert(data_path="rotation_euler", frame=frame)
            camera.keyframe_insert(data_path="lens", frame=frame)
        scene.timeline_markers.new(label, frame=keys[0][0]).camera = obj
    scene.camera = collection.objects[0]
    scene.frame_set(1)


def lighting(scene):
    sun = bpy.data.lights.new("High afternoon sun", "SUN")
    sun.energy = 3.0
    sun.angle = math.radians(1.8)
    obj = bpy.data.objects.new(sun.name, sun)
    scene.collection.objects.link(obj)
    obj.rotation_euler = Vector((-.76,.80,-.80)).to_track_quat("-Z","Y").to_euler()


def paint_group():
    """Lay a broken, cool shadow wash underneath warm opaque local pigment."""
    group = bpy.data.node_groups.new("Watercolour · sun, shadow and pigment", "ShaderNodeTree")
    group.interface.new_socket(name="Local colour", in_out="INPUT", socket_type="NodeSocketColor")
    group.interface.new_socket(name="Paint", in_out="OUTPUT", socket_type="NodeSocketShader")
    def node(kind, position):
        n = group.nodes.new(kind)
        n.location = position
        return n
    link = group.links.new
    color = node("NodeGroupInput", (-440,300))
    diffuse = node("ShaderNodeBsdfDiffuse", (-1020,60))
    diffuse.inputs["Color"].default_value = (1,1,1,1)
    light = node("ShaderNodeShaderToRGB", (-810,60))
    link(diffuse.outputs[0], light.inputs[0])
    geometry = node("ShaderNodeNewGeometry", (-1030,-200))
    orientation = node("ShaderNodeVectorMath", (-810,-170))
    orientation.operation = "DOT_PRODUCT"
    link(geometry.outputs["Normal"], orientation.inputs[0])
    orientation.inputs[1].default_value = Vector((.76,-.80,.80)).normalized()
    exposure = node("ShaderNodeMath", (-620,-160))
    exposure.operation = "MULTIPLY_ADD"
    exposure.inputs[1].default_value = .78
    exposure.inputs[2].default_value = .23
    link(orientation.outputs["Value"], exposure.inputs[0])
    shadow = node("ShaderNodeMath", (-405,60))
    shadow.operation = "MINIMUM"
    link(exposure.outputs[0], shadow.inputs[0])
    link(light.outputs["Color"], shadow.inputs[1])
    bands = node("ShaderNodeValToRGB", (-200,70))
    ramp = bands.color_ramp
    ramp.interpolation = "EASE"
    ramp.elements.remove(ramp.elements[1])
    ramp.elements[0].position = .02
    ramp.elements[0].color = (.31,.40,.63,1)
    for value, tint in [(.21,(.39,.47,.68)),(.30,(.57,.61,.76)),(.45,(.65,.69,.80)),(.54,(.94,.935,.93)),(.81,(1.02,1.00,.95))]:
        ramp.elements.new(value).color = (*tint,1)
    link(shadow.outputs[0], bands.inputs[0])
    painted = node("ShaderNodeMixRGB", (100,240))
    painted.blend_type = "MULTIPLY"
    painted.inputs[0].default_value = 1
    link(color.outputs[0], painted.inputs[1])
    link(bands.outputs[0], painted.inputs[2])
    pigment = node("ShaderNodeTexNoise", (-310,-260))
    pigment.label = "Pooled pigment on the plaster and stone"
    pigment.inputs["Scale"].default_value = 2.15
    pigment.inputs["Detail"].default_value = 4
    pigment.inputs["Roughness"].default_value = .67
    pigment.inputs["Distortion"].default_value = .24
    link(geometry.outputs["Position"], pigment.inputs["Vector"])
    stain = node("ShaderNodeValToRGB", (-40,-205))
    stain.color_ramp.elements[0].position = .24
    stain.color_ramp.elements[0].color = (.62,.67,.79,1)
    stain.color_ramp.elements[1].position = .76
    stain.color_ramp.elements[1].color = (1,.985,.93,1)
    link(pigment.outputs["Fac"], stain.inputs[0])
    washed = node("ShaderNodeMixRGB", (325,240))
    washed.blend_type = "MULTIPLY"
    washed.inputs[0].default_value = .66
    link(painted.outputs[0], washed.inputs[1])
    link(stain.outputs[0], washed.inputs[2])
    glow = node("ShaderNodeEmission", (535,240))
    glow.inputs["Strength"].default_value = 1.045
    link(washed.outputs[0], glow.inputs[0])
    out = node("NodeGroupOutput", (730,240))
    link(glow.outputs[0], out.inputs[0])
    return group


def apply_paint():
    group = paint_group()
    for mat in bpy.data.materials:
        if mat.name.startswith(("Cloudscape", "Falls •", "Island paint •")) or not mat.users:
            continue
        mat.use_nodes = True
        nodes = mat.node_tree.nodes
        nodes.clear()
        painted = nodes.new("ShaderNodeGroup")
        painted.node_tree = group
        painted.inputs[0].default_value = mat.diffuse_color
        output = nodes.new("ShaderNodeOutputMaterial")
        output.location.x = 250
        mat.node_tree.links.new(painted.outputs[0], output.inputs["Surface"])


def paper_finish(scene):
    """Model ink feathering, the cool paper white and granulation on a single sheet."""
    width,height = scene.render.resolution_x,scene.render.resolution_y
    rng = np.random.default_rng(742)
    y,x = np.mgrid[0:height,0:width].astype(np.float32)
    def grain_grid(step, vertical_step=None):
        vertical_step = vertical_step or step
        noise = rng.standard_normal((height//vertical_step+2,width//step+2)).astype(np.float32)
        ix,iy = (x/step).astype(np.int32),(y/vertical_step).astype(np.int32)
        fx,fy = x/step-ix,y/vertical_step-iy
        fx,fy = fx*fx*(3-2*fx),fy*fy*(3-2*fy)
        return (1-fy)*((1-fx)*noise[iy,ix]+fx*noise[iy,ix+1])+fy*((1-fx)*noise[iy+1,ix]+fx*noise[iy+1,ix+1])
    fibres = .125*grain_grid(1) + .075*grain_grid(6,2) + .068*grain_grid(2,5)
    puddles = .065*grain_grid(8) + .042*grain_grid(23) + .020*grain_grid(65)
    rgba = np.ones((height,width,4),dtype=np.float32)
    # R/G encode independent fibre directions. B encodes the paper tooth.
    for channel in (0,1):
        rgba[:,:,channel] = np.clip(.5+.21*grain_grid(4)+.09*grain_grid(9),0,1)
    rgba[:,:,2] = np.clip(.5+fibres+puddles,0,1)
    image = bpy.data.images.new("Paper | fibres and cold-press tooth", width, height, alpha=False)
    image.colorspace_settings.name = "Non-Color"
    image.pixels.foreach_set(rgba.ravel())
    image.pack()
    tree = bpy.data.node_groups.new("Finish · watercolour on paper", "CompositorNodeTree")
    scene.compositing_node_group = tree
    tree.interface.new_socket(name="Image", in_out="OUTPUT", socket_type="NodeSocketColor")
    layers = tree.nodes.new("CompositorNodeRLayers")
    layers.location = (-950,200)
    paper = tree.nodes.new("CompositorNodeImage")
    paper.location = (-1150,-190)
    paper.image = image
    size = tree.nodes.new("CompositorNodeScale")
    size.location = (-930,-190)
    size.inputs["Type"].default_value = "Render Size"
    tree.links.new(paper.outputs[0], size.inputs["Image"])
    channels = tree.nodes.new("CompositorNodeSeparateColor")
    channels.location = (-590,-260)
    tree.links.new(size.outputs[0], channels.inputs[0])
    offset = tree.nodes.new("ShaderNodeVectorMath")
    offset.location = (-700,-35)
    offset.operation = "MULTIPLY_ADD"
    offset.inputs[1].default_value = (1.7,1.7,0)
    offset.inputs[2].default_value = (-.85,-.85,0)
    tree.links.new(size.outputs[0], offset.inputs[0])
    bleed = tree.nodes.new("CompositorNodeDisplace")
    bleed.location = (-515,175)
    bleed.label = "Pigment follows the short paper fibres"
    bleed.inputs["Extension X"].default_value = "Extend"
    bleed.inputs["Extension Y"].default_value = "Extend"
    tree.links.new(layers.outputs["Image"], bleed.inputs["Image"])
    tree.links.new(offset.outputs[0], bleed.inputs["Displacement"])
    overlay = tree.nodes.new("ShaderNodeMix")
    overlay.data_type = "RGBA"
    overlay.blend_type = "SOFT_LIGHT"
    overlay.inputs[0].default_value = .34
    # One-pixel ink accents at discontinuities preserve the small arch stones
    # and window mullions without tracing every polygon with a solid black line.
    edges = tree.nodes.new("CompositorNodeFilter")
    edges.location = (-310,420)
    edges.inputs["Type"].default_value = "Sobel"
    tree.links.new(bleed.outputs["Image"], edges.inputs["Image"])
    strength = tree.nodes.new("ShaderNodeMath")
    strength.location = (-105,420)
    strength.operation = "MULTIPLY_ADD"
    strength.inputs[1].default_value = -.36
    strength.inputs[2].default_value = 1.0
    strength.use_clamp = True
    tree.links.new(edges.outputs["Image"], strength.inputs[0])
    ink = tree.nodes.new("ShaderNodeMix")
    ink.location = (105,325)
    ink.data_type = "RGBA"
    ink.blend_type = "MULTIPLY"
    tree.links.new(channels.outputs["Blue"], ink.inputs[0])
    tree.links.new(bleed.outputs["Image"], ink.inputs[6])
    tree.links.new(strength.outputs[0], ink.inputs[7])
    plate = tree.nodes.new("ShaderNodeVectorMath")
    plate.location = (310,240)
    plate.label = "Cool ink black, warm ivory paper"
    plate.operation = "MULTIPLY_ADD"
    plate.inputs[1].default_value = (.925,.922,.930)
    plate.inputs[2].default_value = (.010,.014,.021)
    tree.links.new(ink.outputs[2], plate.inputs[0])
    overlay.location = (520,145)
    tree.links.new(plate.outputs[0], overlay.inputs[6])
    tree.links.new(channels.outputs["Blue"], overlay.inputs[7])
    output = tree.nodes.new("NodeGroupOutput")
    output.location = (735,145)
    tree.links.new(overlay.outputs[2], output.inputs["Image"])


def set_movie(scene):
    scene.render.image_settings.media_type = "VIDEO"
    scene.render.ffmpeg.format = "MPEG4"
    scene.render.ffmpeg.codec = "H264"
    scene.render.ffmpeg.constant_rate_factor = "HIGH"
    scene.render.ffmpeg.ffmpeg_preset = "GOOD"
    scene.render.ffmpeg.audio_codec = "AAC"
    scene.render.ffmpeg.audio_mixrate = 48000
    scene.render.ffmpeg.audio_bitrate = 192
    scene.render.filepath = "//cloud_village.mp4"


def build(args):
    output = args.output.resolve()
    if not 1 <= args.percent <= 100 or args.samples < 1:
        raise ValueError("Use a render scale of 1–100 percent and at least one sample.")
    output.mkdir(parents=True,exist_ok=True)
    blend = output / "cloud_village.blend"
    if blend.exists() and not args.replace:
        raise FileExistsError(f"{blend} exists. Save a copy of any hand edits before using --replace.")
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = "BLENDER_EEVEE"
    scene.eevee.taa_render_samples = args.samples
    scene.eevee.shadow_ray_count = 1
    scene.eevee.shadow_step_count = 4
    scene.render.resolution_x,scene.render.resolution_y = 1920,1080
    scene.render.resolution_percentage = args.percent
    scene.render.fps = 30
    scene.frame_start,scene.frame_end = 1,570
    scene.render.use_persistent_data = True
    scene.render.compositor_device = "GPU"
    scene.view_settings.view_transform = "Standard"
    build_land()
    build_architecture()
    build_air()
    build_sky()
    lighting(scene)
    apply_paint()
    make_cameras(scene)
    paper_finish(scene)
    wav = output / "village_score.wav"
    write_score(wav)
    editor = scene.sequence_editor_create()
    soundtrack = editor.strips.new_sound("The cloud road · original waltz", str(wav), 1, 1)
    bpy.ops.file.pack_all()
    soundtrack.sound.filepath = "//village_score.wav"
    set_movie(scene)
    scene["Film"] = "The Cloud Road | An original five-shot floating village study"
    scene["Rebuild"] = "scene/build_cloud_village.py"
    for area in bpy.context.screen.areas:
        if area.type == "VIEW_3D":
            area.spaces.active.region_3d.view_perspective = "CAMERA"
            area.spaces.active.shading.color_type = "MATERIAL"
            area.spaces.active.overlay.show_overlays = False
            area.spaces.active.shading.type = "MATERIAL"
            area.spaces.active.shading.use_scene_world = True
            area.spaces.active.shading.use_scene_lights = True
    bpy.ops.wm.save_as_mainfile(filepath=str(blend),compress=True,relative_remap=False)
    if args.render:
        bpy.ops.render.render(animation=True)
        scene.frame_set(543)
        scene.render.image_settings.media_type = "IMAGE"
        scene.render.image_settings.file_format = "PNG"
        scene.render.filepath = str(output / "village_panorama.png")
        bpy.ops.render.render(write_still=True)


def main():
    opt = argparse.ArgumentParser()
    opt.add_argument("--output", type=Path, default=HERE.parent / "output/cloud_village")
    opt.add_argument("--render", action="store_true")
    opt.add_argument("--replace", action="store_true")
    opt.add_argument("--samples", type=int, default=10)
    opt.add_argument("--percent", type=int, default=100)
    args = opt.parse_args(sys.argv[sys.argv.index("--")+1:] if "--" in sys.argv else [])
    build(args)


if __name__ == "__main__":
    main()
