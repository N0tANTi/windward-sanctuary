"""Blender 5.2: blender -b -noaudio --factory-startup -P scene/blade_duet/build.py -- --render"""

import argparse
import math
import os
from pathlib import Path
import shutil
import subprocess
import sys

import bpy

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from atmosphere import drifting_dust, flying_chips, plasma_cores
from cast import Actor, palette
from effects import HITS, build_effects, light_ink
from geometry import V, key, move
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
        "Silverbox / overcast key", "AREA", (-3.8, -4.2, 6.1), (0.77, 0.78, 1), 300, 4.4, (0, 0, 1.1)
    )
    rim = lamp("Ice strip / back rim", "AREA", (1.4, 2.2, 4.4), (0.40, 0.54, 1), 780, 3.8, (0, 0, 1.1))
    card = lamp("Long warm card", "AREA", (3.3, -3.0, 2.8), (1, 0.78, 0.72), 180, 3.4, (0, 0, 1.5))
    for light, breadth in [(keybox, 1.65), (rim, 0.55), (card, 0.82)]:
        light.data.shape = "RECTANGLE"
        light.data.size_y = breadth
    lamp("Violet bounce", "POINT", (-0.57, -0.7, 0.61), (0.31, 0.08, 1), 235, 0.65)
    lamp("Ground spill", "POINT", (1.0, 0.70, 1.15), (0.24, 0.08, 1), 205, 0.58)
    contact = lamp("Contact flash", "POINT", (0, 0, 1), (0.63, 0.59, 1), 0, 0.34)
    mats = palette()
    actors = [Actor(False, mats), Actor(True, mats)]
    inks = [
        light_ink("Hot pearl", (0.81, 0.89, 1), 9.0),
        light_ink("Cold plasma", (0.19, 0.45, 1), 5.2),
        light_ink("Violet afterimage", (0.45, 0.16, 1), 4.5),
        light_ink("Warm filings", (1, 0.47, 0.22), 4.1),
        light_ink("Silk of the blade", (0.54, 0.27, 1), 2.8),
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
    flying_chips()
    plasma_cores()
    compositor(scene)
    scene.frame_set(1)
    for area in bpy.context.screen.areas:
        if area.type == "VIEW_3D":
            area.spaces.active.region_3d.view_perspective = "CAMERA"
            area.spaces.active.overlay.show_overlays = False
            area.spaces.active.shading.color_type = "MATERIAL"
    return scene


def render_movie(scene, output, resume=False):
    frames = output / "frames"
    frames.mkdir(exist_ok=True)
    scene.render.filepath = str(frames / "duet-")
    first = scene.frame_start
    if resume:
        saved = (output / "blade-duet.blend").stat().st_mtime_ns
        while first <= scene.frame_end:
            image = frames / f"duet-{first:04}.jpg"
            if not image.exists() or image.stat().st_mtime_ns < saved:
                break
            check = subprocess.run(
                [
                    shutil.which("ffmpeg") or "ffmpeg",
                    "-v",
                    "error",
                    "-xerror",
                    "-i",
                    str(image),
                    "-f",
                    "null",
                    "-",
                ],
                capture_output=True,
            )
            if check.returncode:
                break
            first += 1

    def persist_frame(current, *_):
        with open(current.render.frame_path(frame=current.frame_current), "rb+") as written:
            os.fsync(written.fileno())

    if first <= scene.frame_end:
        previous_start = scene.frame_start
        scene.frame_start = first
        bpy.app.handlers.render_write.append(persist_frame)
        try:
            bpy.ops.render.render(animation=True)
        finally:
            bpy.app.handlers.render_write.remove(persist_frame)
            scene.frame_start = previous_start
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
            "-vf",
            "scale=in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p",
            "-color_range",
            "tv",
            "-colorspace",
            "bt709",
            "-color_primaries",
            "bt709",
            "-color_trc",
            "bt709",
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
    parser.add_argument("--output", type=Path, default=HERE.parents[1] / "output" / "blade_duet" / "v2")
    parser.add_argument("--preview", action="store_true")
    parser.add_argument("--render", action="store_true")
    parser.add_argument("--from-blend", action="store_true")
    parser.add_argument(
        "--resume", action="store_true", help="Continue the verified frames of the saved scene"
    )
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else [])
    out = args.output.resolve()
    if args.resume and not (args.from_blend and args.render):
        parser.error("--resume requires --from-blend --render")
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
        render_movie(scene, out, args.resume)


if __name__ == "__main__":
    main()
