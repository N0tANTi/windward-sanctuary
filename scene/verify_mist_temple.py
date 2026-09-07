"""Inspect the saved model independently from the generation process."""
import bpy,json
from pathlib import Path

root=Path(__file__).resolve().parents[1]
out=root/'output/mistbound_gate'
scene=bpy.context.scene
assert Path(bpy.data.filepath).name=='mistbound_gate.blend', 'Open the delivered file before verification'
assert scene.camera and scene.camera.type=='CAMERA'
assert len(scene.objects)>3000
assert len([c for c in bpy.data.collections if '|' in c.name])==11
fonts=[f for f in bpy.data.fonts if f.filepath and f.filepath!='<builtin>']
assert all(f.packed_file for f in fonts), 'An inscription font is not packed'
assert not any(i.source=='FILE' and not i.packed_file for i in bpy.data.images), 'Unpacked image dependency'
for name in ['Great hip roof | individual ceramic tiles 0','Forest floor','Individual broad leaves | trees','Traveller long pleated coat']:
    assert bpy.data.objects.get(name), f'Missing modeled component: {name}'
deg=bpy.context.evaluated_depsgraph_get()
polygons=0
for o in scene.objects:
    if o.type=='MESH':polygons+=len(o.evaluated_get(deg).data.polygons)
report={'file':Path(bpy.data.filepath).name,'objects':len(scene.objects),'evaluated_mesh_polygons':polygons,'collections':len([c for c in bpy.data.collections if '|' in c.name]),'packed_fonts':len(fonts),'active_camera':scene.camera.name,'render_engine':scene.render.engine,'status':'PASS'}
(out/'validation.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
print('MODEL_VERIFIED',json.dumps(report,ensure_ascii=False))
