"""Blender 5.2: blender -b -noaudio --factory-startup -P scene/blade_duet/build.py -- --render"""

import argparse
import math
from pathlib import Path
import random
import shutil
import subprocess
import sys

import bpy

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from cast import Actor, palette
from effects import HITS, build_effects, light_ink
from geometry import V, key, mesh, move
from motion import CAMERAS, camera_at, pose
from sound import write_sound
from stage import build as build_stage, lamp


def compositor(scene):
    tree = bpy.data.node_groups.new("Silver halation and single-frame exposure", "CompositorNodeTree")
    scene.compositing_node_group = tree
    tree.interface.new_socket(name="Image", in_out="OUTPUT", socket_type="NodeSocketColor")
    layer = tree.nodes.new("CompositorNodeRLayers")
    glow = tree.nodes.new("CompositorNodeGlare")
    glow.inputs["Type"].default_value = "Fog Glow"
    glow.inputs["Quality"].default_value = "Medium"
    glow.inputs["Threshold"].default_value = 0.94
    glow.inputs["Strength"].default_value = 1.32
    smear = tree.nodes.new("CompositorNodeDBlur")
    smear.inputs["Samples"].default_value = 12
    smear.inputs["Direction"].default_value = math.radians(-5)
    tree.links.new(layer.outputs["Image"], smear.inputs["Image"])
    tree.links.new(smear.outputs[0], glow.inputs["Image"])
    flash = tree.nodes.new("ShaderNodeMix")
    flash.data_type = "RGBA"
    flash.inputs[7].default_value = (5.5, 5.1, 5.8, 1)
    tree.links.new(glow.outputs["Image"], flash.inputs[6])
    out = tree.nodes.new("NodeGroupOutput")
    tree.links.new(flash.outputs[2], out.inputs[0])
    for f in range(1, 73):
        smear.inputs["Amount"].default_value = {
            10: 0.009,
            11: 0.014,
            18: 0.012,
            19: 0.037,
            20: 0.052,
            21: 0.023,
            22: 0.005,
            30: 0.018,
            31: 0.007,
            48: 0.006,
            49: 0.010,
            52: 0.005,
            60: 0.010,
            61: 0.028,
            62: 0.016,
            66: 0.004,
            68: 0.010,
            70: 0.012,
            71: 0.010,
        }.get(f, 0)
        key(smear.inputs["Amount"], "default_value", f)
        flash.inputs[0].default_value = {
            14: 0.028,
            15: 0.055,
            26: 0.080,
            27: 0.13,
            38: 0.15,
            39: 0.94,
            40: 0.070,
            69: 0.045,
        }.get(f, 0)
        key(flash.inputs[0], "default_value", f)


def dust_material():
    mat = bpy.data.materials.new("Dust / lavender light scattering")
    mat.use_nodes = True
    mat.surface_render_method = "BLENDED"
    t = mat.node_tree
    t.nodes.clear()
    uv = t.nodes.new("ShaderNodeTexCoord").outputs["UV"]
    noise = t.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 5.3
    noise.inputs["Detail"].default_value = 3.6
    t.links.new(uv, noise.inputs[0])
    dist = t.nodes.new("ShaderNodeVectorMath")
    dist.operation = "DISTANCE"
    dist.inputs[1].default_value = (0.5, 0.5, 0)
    t.links.new(uv, dist.inputs[0])
    ramp = t.nodes.new("ShaderNodeMapRange")
    ramp.inputs["From Max"].default_value = 0.49
    ramp.inputs["To Min"].default_value = 0.63
    ramp.inputs["To Max"].default_value = 0
    t.links.new(dist.outputs["Value"], ramp.inputs[0])
    mult = t.nodes.new("ShaderNodeMath")
    mult.operation = "MULTIPLY"
    t.links.new(noise.outputs["Fac"], mult.inputs[0])
    t.links.new(ramp.outputs[0], mult.inputs[1])
    mix = t.nodes.new("ShaderNodeMixShader")
    t.links.new(mult.outputs[0], mix.inputs[0])
    t.links.new(t.nodes.new("ShaderNodeBsdfTransparent").outputs[0], mix.inputs[1])
    glow = t.nodes.new("ShaderNodeEmission")
    glow.inputs[0].default_value = (0.62, 0.41, 0.98, 1)
    t.links.new(glow.outputs[0], mix.inputs[2])
    t.links.new(mix.outputs[0], t.nodes.new("ShaderNodeOutputMaterial").inputs["Surface"])
    return mat


def drifting_dust():
    rng = random.Random(884)
    mat = dust_material()
    for j in range(24):
        start = (14, 26, 38, 52, 63)[j % 5] + rng.randrange(-2, 5)
        x = (0.58, -0.85, 0.97, 1.18, -0.5)[j % 5] + rng.uniform(-0.42, 0.42)
        y = rng.uniform(-0.20, 0.86)
        z = rng.uniform(0.08, 0.49)
        obj = mesh(
            "Drifting impact dust", [(-1, 0, -1), (1, 0, -1), (1, 0, 1), (-1, 0, 1)], [(0, 1, 2, 3)], [mat]
        )
        uv = obj.data.uv_layers.new()
        for l, co in zip(uv.data, [(0, 0), (1, 0), (1, 1), (0, 1)]):
            l.uv = co
        dx = rng.uniform(-0.052, 0.052)
        life = rng.randrange(13, 23)
        for f in range(1, 73):
            age = f - start
            live = 0 < age < life
            phase = age / life if live else 0
            size = (0.20 + phase * 0.8) * math.sin(math.pi * phase) ** 0.55 if live else 0
            obj.scale = (size * 1.65, 1, size * 0.81)
            move(obj, (x + dx * max(0, age), y, z + 0.021 * max(0, age)), f)
            key(obj, "scale", f)


def settings():
    scene = bpy.context.scene
    scene.render.engine = "BLENDER_EEVEE"
    scene.eevee.taa_render_samples = 24
    scene.eevee.shadow_pool_size = "1536"
    scene.eevee.shadow_ray_count = 1
    scene.eevee.shadow_step_count = 4
    scene.render.resolution_x, scene.render.resolution_y = 1920, 1080
    scene.render.resolution_percentage = 100
    scene.render.fps = 24
    scene.frame_start, scene.frame_end = 1, 72
    scene.render.use_persistent_data = True
    scene.render.compositor_device = "GPU"
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 96
    scene.view_settings.view_transform = "AgX"
    return scene


def make_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = settings()
    build_stage(scene)
    sun = lamp("Break in the stratus", "SUN", (-8, 4, 9), (0.83, 0.79, 0.73), 1.05, target=(0, 0, 0))
    sun.data.angle = math.radians(18)
    keybox = lamp(
        "Silverbox / overcast key", "AREA", (-3.8, -4.2, 6.1), (0.81, 0.84, 1), 340, 4.4, (0, 0, 1.1)
    )
    rim = lamp("Ice strip / back rim", "AREA", (1.4, 2.2, 4.4), (0.40, 0.54, 1), 780, 3.8, (0, 0, 1.1))
    card = lamp("Long warm card", "AREA", (3.3, -3.0, 2.8), (1, 0.78, 0.72), 180, 3.4, (0, 0, 1.5))
    for light, breadth in [(keybox, 1.65), (rim, 0.55), (card, 0.82)]:
        light.data.shape = "RECTANGLE"
        light.data.size_y = breadth
    lamp("Violet bounce", "POINT", (-0.57, -0.7, 0.61), (0.32, 0.055, 1), 118, 0.65)
    lamp("Ground spill", "POINT", (1.0, 0.70, 1.15), (0.24, 0.08, 1), 110, 0.58)
    contact = lamp("Contact flash", "POINT", (0, 0, 1), (0.63, 0.59, 1), 0, 0.34)
    mats = palette()
    actors = [Actor(False, mats), Actor(True, mats)]
    inks = [
        light_ink("Hot pearl", (0.81, 0.89, 1), 9.0),
        light_ink("Cold plasma", (0.19, 0.45, 1), 5.2),
        light_ink("Violet afterimage", (0.45, 0.16, 1), 4.5),
        light_ink("Warm filings", (1, 0.47, 0.22), 4.1),
        light_ink("Silk of the blade", (0.41, 0.17, 1), 1.2),
    ]
    fx = []
    cam = bpy.data.objects.new("Camera | six framings", bpy.data.cameras.new("Cinema lens"))
    bpy.context.collection.objects.link(cam)
    cam.data.dof.use_dof = True
    cam.data.dof.aperture_fstop = 1.7
    cam.data.dof.aperture_blades = 7
    scene.camera = cam
    for a, b, _ in CAMERAS:
        scene.timeline_markers.new(f"Cut / {a:02}–{b:02}", frame=a)
    for f in range(1, 73):
        for actor in actors:
            actor.set_pose(pose(f, actor.guard), f)
        camera_at(cam, f)
        closest, point = min(HITS, key=lambda hit: abs(f - hit[0]))
        move(contact, V(point) + V((0, -0.21, 0.02)), f)
        contact.data.energy = 470 * math.exp(-abs(f - closest) * 0.68)
        key(contact.data, "energy", f)
        build_effects(f, fx, [inks, [mats["silk"], mats["pearlLight"]]])
    drifting_dust()
    compositor(scene)
    scene.frame_set(1)
    for area in bpy.context.screen.areas:
        if area.type == "VIEW_3D":
            area.spaces.active.region_3d.view_perspective = "CAMERA"
            area.spaces.active.overlay.show_overlays = False
            area.spaces.active.shading.color_type = "MATERIAL"
    return scene


def render_movie(scene, output):
    frames = output / "frames"
    frames.mkdir(exist_ok=True)
    scene.render.filepath = str(frames / "duet-")
    bpy.ops.render.render(animation=True)
    subprocess.run(
        [
            shutil.which("ffmpeg") or "ffmpeg",
            "-hide_banner",
            "-loglevel",
            "error",
            "-y",
            "-framerate",
            "24",
            "-start_number",
            "1",
            "-i",
            str(frames / "duet-%04d.jpg"),
            "-i",
            str(output / "foley.wav"),
            "-frames:v",
            "72",
            "-c:v",
            "libx264",
            "-preset",
            "slow",
            "-crf",
            "16",
            "-pix_fmt",
            "yuv420p",
            "-c:a",
            "aac",
            "-b:a",
            "192k",
            "-movflags",
            "+faststart",
            str(output / "blade-duet.mp4"),
        ],
        check=True,
    )


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--output", type=Path, default=HERE.parents[1] / "output" / "blade_duet")
    parser.add_argument("--preview", action="store_true")
    parser.add_argument("--render", action="store_true")
    parser.add_argument("--from-blend", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else [])
    out = args.output.resolve()
    out.mkdir(parents=True, exist_ok=True)
    if args.from_blend:
        bpy.ops.wm.open_mainfile(filepath=str(out / "blade-duet.blend"))
        scene = bpy.context.scene
    else:
        scene = make_scene()
        write_sound(out / "foley.wav")
        strip = scene.sequence_editor_create().strips.new_sound(
            "Synthesized clash and air", str(out / "foley.wav"), 1, 1
        )
        strip.sound.pack()
        strip.sound.filepath = "//foley.wav"
        scene.render.use_sequencer = False
        scene.render.filepath = "//frames/duet-"
        bpy.ops.wm.save_as_mainfile(filepath=str(out / "blade-duet.blend"), compress=True)
    if args.preview:
        scene.render.resolution_percentage = 45
        scene.eevee.taa_render_samples = 5
        for f in (1, 9, 16, 23, 29, 35, 43, 56, 66, 72):
            scene.frame_set(f)
            scene.render.filepath = str(out / f"check-{f:02}.jpg")
            bpy.ops.render.render(write_still=True)
    if args.render:
        scene.render.resolution_percentage = 100
        scene.eevee.taa_render_samples = 24
        render_movie(scene, out)


if __name__ == "__main__":
    main()
