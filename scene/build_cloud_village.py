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
        (241, (-7.55,-10.8,.18), (-5.48,-1.02,2.00), 34),
        (345, (-6.4,-8.15,.40), (-5.00,-1.25,1.95), 35),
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
    obj.rotation_euler = Vector((-.63,.53,-.76)).to_track_quat("-Z","Y").to_euler()


def paint_group():
    """Reusable cel paint with cool penumbra, warm light and uneven pigment."""
    group = bpy.data.node_groups.new("Watercolour · sun, shadow and pigment", "ShaderNodeTree")
    group.interface.new_socket(name="Local colour", in_out="INPUT", socket_type="NodeSocketColor")
    group.interface.new_socket(name="Paint", in_out="OUTPUT", socket_type="NodeSocketShader")
    def node(kind, position):
        n = group.nodes.new(kind)
        n.location = position
        return n
    link = group.links.new
    color = node("NodeGroupInput", (-440,300))
    diffuse = node("ShaderNodeBsdfDiffuse", (-730,60))
    diffuse.inputs["Color"].default_value = (1,1,1,1)
    light = node("ShaderNodeShaderToRGB", (-520,60))
    link(diffuse.outputs[0], light.inputs[0])
    bands = node("ShaderNodeValToRGB", (-305,70))
    ramp = bands.color_ramp
    ramp.interpolation = "EASE"
    ramp.elements.remove(ramp.elements[1])
    ramp.elements[0].position = .02
    ramp.elements[0].color = (.42,.48,.66,1)
    for value, tint in [(.23,(.48,.54,.71)),(.32,(.70,.74,.83)),(.56,(.78,.80,.87)),(.65,(1.04,1.015,.95))]:
        ramp.elements.new(value).color = (*tint,1)
    link(light.outputs["Color"], bands.inputs[0])
    painted = node("ShaderNodeMixRGB", (0,240))
    painted.blend_type = "MULTIPLY"
    painted.inputs[0].default_value = 1
    link(color.outputs[0], painted.inputs[1])
    link(bands.outputs[0], painted.inputs[2])
    geometry = node("ShaderNodeNewGeometry", (-520,-180))
    pigment = node("ShaderNodeTexNoise", (-310,-190))
    pigment.inputs["Scale"].default_value = 3.0
    pigment.inputs["Detail"].default_value = 2.8
    pigment.inputs["Roughness"].default_value = .74
    link(geometry.outputs["Position"], pigment.inputs["Vector"])
    washed = node("ShaderNodeMixRGB", (210,240))
    washed.blend_type = "MULTIPLY"
    washed.inputs[0].default_value = .15
    link(painted.outputs[0], washed.inputs[1])
    link(pigment.outputs["Fac"], washed.inputs[2])
    glow = node("ShaderNodeEmission", (425,240))
    glow.inputs["Strength"].default_value = 1.055
    link(washed.outputs[0], glow.inputs[0])
    out = node("NodeGroupOutput", (620,240))
    link(glow.outputs[0], out.inputs[0])
    return group


def apply_paint():
    group = paint_group()
    for mat in bpy.data.materials:
        if mat.name.startswith(("Cloudscape", "Falls •")) or not mat.users:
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
    """A packed, fixed paper texture gives adjacent frames stable fine grain."""
    width,height = scene.render.resolution_x,scene.render.resolution_y
    rng = np.random.default_rng(742)
    y,x = np.mgrid[0:height,0:width].astype(np.float32)
    def grain_grid(step):
        noise = rng.standard_normal((height//step+2,width//step+2)).astype(np.float32)
        ix,iy = (x/step).astype(int),(y/step).astype(int)
        fx,fy = x/step-ix,y/step-iy
        return (1-fy)*((1-fx)*noise[iy,ix]+fx*noise[iy,ix+1])+fy*((1-fx)*noise[iy+1,ix]+fx*noise[iy+1,ix+1])
    intensity = np.clip(.5+.136*grain_grid(1)+.080*grain_grid(3)+.060*grain_grid(10)+.040*grain_grid(29),0,1)
    rgba = np.ones((height,width,4),dtype=np.float32)
    rgba[:,:,:3] = intensity[:,:,None]
    image = bpy.data.images.new("Paper | fine cold-press grain", width, height, alpha=False)
    image.colorspace_settings.name = "Non-Color"
    image.pixels.foreach_set(rgba.ravel())
    image.pack()
    tree = bpy.data.node_groups.new("Finish · paper tooth", "CompositorNodeTree")
    scene.compositing_node_group = tree
    tree.interface.new_socket(name="Image", in_out="OUTPUT", socket_type="NodeSocketColor")
    layers = tree.nodes.new("CompositorNodeRLayers")
    layers.location = (-500,160)
    paper = tree.nodes.new("CompositorNodeImage")
    paper.location = (-520,-40)
    paper.image = image
    size = tree.nodes.new("CompositorNodeScale")
    size.location = (-305,-50)
    size.inputs["Type"].default_value = "Render Size"
    tree.links.new(paper.outputs[0], size.inputs["Image"])
    overlay = tree.nodes.new("ShaderNodeMix")
    overlay.data_type = "RGBA"
    overlay.blend_type = "SOFT_LIGHT"
    overlay.inputs[0].default_value = .23
    # One-pixel ink accents at discontinuities preserve the small arch stones
    # and window mullions without tracing every polygon with a solid black line.
    edges = tree.nodes.new("CompositorNodeFilter")
    edges.location = (-500,410)
    edges.inputs["Type"].default_value = "Sobel"
    tree.links.new(layers.outputs["Image"], edges.inputs["Image"])
    strength = tree.nodes.new("ShaderNodeMath")
    strength.location = (-280,395)
    strength.operation = "MULTIPLY_ADD"
    strength.inputs[1].default_value = -.39
    strength.inputs[2].default_value = 1.0
    strength.use_clamp = True
    tree.links.new(edges.outputs["Image"], strength.inputs[0])
    ink = tree.nodes.new("ShaderNodeMix")
    ink.location = (-60,340)
    ink.data_type = "RGBA"
    ink.blend_type = "MULTIPLY"
    ink.inputs[0].default_value = .75
    tree.links.new(layers.outputs["Image"], ink.inputs[6])
    tree.links.new(strength.outputs[0], ink.inputs[7])
    overlay.location = (155,120)
    tree.links.new(ink.outputs[2], overlay.inputs[6])
    tree.links.new(size.outputs["Image"], overlay.inputs[7])
    output = tree.nodes.new("NodeGroupOutput")
    output.location = (380,120)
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
    editor.strips.new_sound("The cloud road · original waltz", str(wav), 1, 1)
    bpy.ops.file.pack_all()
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
    bpy.ops.wm.save_as_mainfile(filepath=str(blend),compress=True)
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
