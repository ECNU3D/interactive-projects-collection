"""Refresh both embedded audio stems and check the saved armature."""
import bpy,sys
from pathlib import Path
here=Path(__file__).resolve().parent
sys.path.insert(0,str(here))
import score
sc=bpy.context.scene
code=sc['actor'].lower()
web=here.parent/'review'/code
arm=next(o for o in sc.objects if o.type=='ARMATURE')
parts=[o for o in sc.objects if o.parent==arm and o.parent_type=='BONE']
assert len(parts)>40 and len(arm.data.bones)>=5
assert sc.frame_end==301 and sc.frame_start==1 and sc.render.fps==30
if sc.sequence_editor:sc.sequence_editor_clear()
for snd in list(bpy.data.sounds):
    if snd.users==0:bpy.data.sounds.remove(snd)
score.attach(sc,web)
assert len(sc.sequence_editor.strips)==2
for strip in sc.sequence_editor.strips:
    assert strip.sound.packed_file.data==(web/Path(strip.sound.filepath).name).read_bytes()
    print(strip.name)
bpy.context.preferences.filepaths.save_version=0
sc.frame_set(1)
print('Verified',code,len(arm.data.bones),len(parts))
bpy.ops.wm.save_as_mainfile(filepath=bpy.data.filepath,compress=True)
