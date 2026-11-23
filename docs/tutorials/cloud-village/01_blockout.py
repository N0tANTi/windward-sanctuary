"""Blender 5.2 · 用两座岛和一块桥板确定浮空村的剪影。

界面：在 Scripting 工作区的文本编辑器打开本文件，点击 Run Script。
脚本新建一个独立场景；右上角 Scene 下拉菜单可切回原场景。按小键盘 0 看镜头。
后台：blender -b --factory-startup -P 01_blockout.py -- --save blockout.blend
可加 --preview blockout.png 输出一张图。已有同名文件会保留。
"""

import argparse
import math
from pathlib import Path
import sys

import bpy
from mathutils import Vector


def build_blockout():
    scene = bpy.data.scenes.new("01 · 浮岛灰盒")
    bpy.context.window.scene = scene
    scene.world = bpy.data.worlds.new("灰盒背景")
    scene.world.color = (.80, .83, .84)
    scene.render.engine = "BLENDER_WORKBENCH"
    scene.display.shading.color_type = "MATERIAL"
    scene.display.shading.background_type = "WORLD"
    scene.display.shading.show_shadows = True
    scene.display.shading.show_cavity = True
    scene.display.shading.studio_light = "paint.sl"
    scene.view_settings.view_transform = "Standard"
    scene.render.resolution_x, scene.render.resolution_y = 1600, 900
    scene.render.resolution_percentage = 100

    def mesh(name, points, faces, color):
        data = bpy.data.meshes.new(name)
        data.from_pydata(points, [], faces)
        data.update()
        material = bpy.data.materials.new(name + " · 泥模")
        material.diffuse_color = (*color, 1)
        data.materials.append(material)
        obj = bpy.data.objects.new(name, data)
        scene.collection.objects.link(obj)

    def island(name, x, rx, ry, depth):
        sides = 10
        angles = [i*math.tau/sides for i in range(sides)]
        rim = [(x+rx*math.cos(a), ry*math.sin(a), 0) for a in angles]
        foot = [(x+.12*rx+.17*rx*math.cos(a), .17*ry*math.sin(a), -depth) for a in angles]
        caps = [tuple(range(sides)), tuple(reversed(range(sides, 2*sides)))]
        faces = [(i, i+sides, sides+(i+1)%sides, (i+1)%sides) for i in range(sides)]
        mesh(name, rim+foot, caps+faces, (.565, .617, .631))

    # 改这三个尺寸，即可比较主次岛比例和拱桥跨度。
    island("主岛", -6, 7, 4.3, 11)
    island("副岛", 13, 4, 3, 7)
    bridge = [(5+i*5.15, -.45+j*.43, -.14+k*.24)
              for k in (-1,1) for i,j in ((-1,-1),(1,-1),(1,1),(-1,1))]
    mesh("桥板", bridge, [(3,2,1,0),(4,5,6,7),(0,1,5,4),
                          (1,2,6,5),(2,3,7,6),(3,0,4,7)], (.223,.301,.328))

    camera = bpy.data.cameras.new("灰盒正交镜头")
    camera.type = "ORTHO"
    camera.ortho_scale = 42.3468
    camera_object = bpy.data.objects.new(camera.name, camera)
    scene.collection.objects.link(camera_object)
    camera_object.location = (14.9446, -38.8372, 9.599)
    camera_object.rotation_euler = (Vector((1.9446,.1628,-2.201))-camera_object.location).to_track_quat("-Z","Y").to_euler()
    scene.camera = camera_object
    # Workbench 自带棚灯；这盏太阳灯可在切换到 Eevee 或 Cycles 时使用。
    sun = bpy.data.lights.new("午后太阳", "SUN")
    sun.energy = 3
    sun_object = bpy.data.objects.new(sun.name, sun)
    scene.collection.objects.link(sun_object)
    sun_object.rotation_euler = tuple(map(math.radians, (30,-25,-25)))
    return scene


def unused_path(text):
    path = Path(text).expanduser().resolve()
    if path.exists():
        raise FileExistsError(f"文件已存在，请换一个输出文件名：{path}")
    path.parent.mkdir(parents=True, exist_ok=True)
    return path


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--save", metavar="FILE.blend")
    parser.add_argument("--preview", metavar="IMAGE.png")
    args = parser.parse_args(sys.argv[sys.argv.index("--")+1:] if "--" in sys.argv else [])
    blend = unused_path(args.save) if args.save else None
    png = unused_path(args.preview) if args.preview else None
    startup = bpy.context.scene
    demo = build_blockout()
    if blend:
        if bpy.app.background and "--factory-startup" in sys.argv and not bpy.data.filepath:
            # 在全新后台进程中只保留演示场景，保存带标准工作区的独立工程。
            bpy.data.scenes.remove(startup)
            bpy.ops.wm.save_as_mainfile(filepath=str(blend),copy=True,compress=True)
        else:
            # 已有文件的场景和工作区保留原状，只向新文件导出教学数据。
            bpy.data.libraries.write(str(blend), {demo}, fake_user=True, compress=True)
    if png:
        demo.render.image_settings.file_format = "PNG"
        demo.render.filepath = str(png)
        bpy.ops.render.render(scene=demo.name, write_still=True)
