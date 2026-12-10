"""Run in background Blender 5.2 to write or check the editable VSE timeline."""
import json
from pathlib import Path
import sys
import bpy


def build(root):
    cfg=json.loads((root/'layers.json').read_text(encoding='utf-8'))
    bpy.ops.wm.read_factory_settings(app_template='Video_Editing')
    sc=bpy.context.scene
    sc.name='放学以后'
    sc.render.resolution_x,sc.render.resolution_y=cfg['size']
    sc.render.resolution_percentage=100
    sc.render.fps=cfg['fps']
    sc.frame_start,sc.frame_end=1,cfg['frames']
    sc.view_settings.view_transform='Standard'
    sc.view_settings.look='None'
    sc.view_settings.exposure=0
    sc.sequencer_colorspace_settings.name='sRGB'
    editor=sc.sequence_editor_create()
    strips=editor.strips
    def image(name,file,channel):
        item=strips.new_image(name,str(root/file),channel,1,fit_method='ORIGINAL')
        item.frame_final_duration=cfg['frames']
        return item
    def movie(name,attr,channel):
        x,y,w,h=cfg[attr]['rect']
        item=strips.new_movie(name,str(root/cfg[attr]['file']),channel,1,fit_method='ORIGINAL')
        item.transform.offset_x=x+w/2-cfg['size'][0]/2
        item.transform.offset_y=cfg['size'][1]/2-y-h/2
        return item
    strips.new_sound('原片声音',str(root/cfg['audio']),1,1)
    image('客厅底板',cfg['room'],2)
    movie('电视画面','tv',3)
    actor=movie('人物 · 替换此轨','actor',4)
    front=image('猫 · 前景遮挡',cfg['foreground'],5)
    for strip in (actor,front):
        strip.blend_type='ALPHA_OVER'
        strip.alpha_mode='STRAIGHT'
    for strip in strips:strip.select=strip==actor
    editor.active_strip=actor
    sc.frame_set(1)
    sc.render.image_settings.media_type='VIDEO'
    sc.render.image_settings.file_format='FFMPEG'
    sc.render.ffmpeg.format='MPEG4'
    sc.render.ffmpeg.codec='H264'
    sc.render.ffmpeg.audio_codec='AAC'
    sc.render.filepath='//edit-export.mp4'
    bpy.context.preferences.filepaths.save_version=0
    target=root/'after-school.blend'
    bpy.ops.wm.save_as_mainfile(filepath=str(target),relative_remap=False)
    bpy.ops.file.make_paths_relative()
    bpy.ops.wm.save_as_mainfile(filepath=str(target),relative_remap=False)


def check(root):
    """Reopen from disk and render with and without the actor into a QA directory."""
    bpy.ops.wm.open_mainfile(filepath=str(root/'after-school.blend'))
    sc=bpy.context.scene
    strips=sc.sequence_editor.strips
    assert len(strips)==5 and sc.frame_end==401
    for strip in strips:
        assert strip.frame_final_duration>=400
        if strip.type=='MOVIE':
            assert strip.filepath.startswith('//') and Path(bpy.path.abspath(strip.filepath)).is_file()
    sc.render.resolution_percentage=50
    sc.render.image_settings.media_type='IMAGE'
    sc.render.image_settings.file_format='PNG'
    sc.frame_set(118)
    qa=root/'checks'
    qa.mkdir(exist_ok=True)
    for hide,label in [(False,'timeline-frame'),(True,'timeline-no-actor')]:
        strips['人物 · 替换此轨'].mute=hide
        sc.render.filepath=str(qa/(label+'.png'))
        bpy.ops.render.render(write_still=True)
    # Substitute a different pose in the same framing without changing the saved project.
    actor=strips['人物 · 替换此轨']
    replacement=strips.new_image('替换测试',str(root/'pose-000.png'),6,1,fit_method='ORIGINAL')
    replacement.frame_final_duration=401
    replacement.transform.offset_x=actor.transform.offset_x
    replacement.transform.offset_y=actor.transform.offset_y
    replacement.blend_type='ALPHA_OVER'
    replacement.alpha_mode='STRAIGHT'
    strips['猫 · 前景遮挡'].channel=7
    sc.render.filepath=str(qa/'timeline-replaced.png')
    bpy.ops.render.render(write_still=True)


if __name__=='__main__':
    args=sys.argv[sys.argv.index('--')+1:]
    folder=Path(args[0]).resolve()
    if '--check' in args:check(folder)
    else:build(folder)
