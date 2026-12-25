# Attach a Blender armature using part ranges recorded before mesh export.
# All positions are in metres, Blender +Z up. Local forward is -Y.
mesh=bpy.data.objects['Partner']
arm=bpy.data.armatures.new('Expedition')
rig=bpy.data.objects.new('ClimberRig',arm)
bpy.context.collection.objects.link(rig)
rig.location=mesh.location.copy()
mesh.parent=rig
mesh.location=(0,0,0)
bpy.context.view_layer.objects.active=rig
bpy.ops.object.mode_set(mode='EDIT')
def bone(name,head,tail,parent=None):
    b=arm.edit_bones.new(name);b.head=head;b.tail=tail
    if parent:b.parent=arm.edit_bones[parent]
bone('Hips',(0,0,.91),(0,0,1.03))
bone('Torso',(0,0,1.03),(0,0,1.46),'Hips')
bone('Head',(0,0,1.46),(0,0,1.75),'Torso')
for s in [-1,1]:
    side='L' if s<0 else 'R'
    x=s*.108
    bone('Thigh'+side,(x,0,.91),(x,-.045,.54),'Hips')
    bone('Shin'+side,(x,-.045,.54),(x,0,.16),'Thigh'+side)
    bone('Boot'+side,(x,0,.16),(x,-.18,.09),'Shin'+side)
    bone('Upper'+side,(s*.224,0,1.37),(s*.336,.02,1.06),'Torso')
    bone('Fore'+side,(s*.336,.02,1.06),(s*.31,-.24,1.01),'Upper'+side)
    bone('Grip'+side,(s*.31,-.24,1.01),(s*.41,-.37,.02),'Fore'+side)
bpy.ops.object.mode_set(mode='OBJECT')
groups={b.name:mesh.vertex_groups.new(name=b.name) for b in arm.bones}
for (start,name),(end,_) in zip(parts,parts[1:]+[(len(mesh.data.vertices),None)]):
    groups[name].add(list(range(start,end)),1.,'REPLACE')
mod=mesh.modifiers.new('Expedition','ARMATURE');mod.object=rig
rig.show_in_front=True;arm.display_type='STICK'

