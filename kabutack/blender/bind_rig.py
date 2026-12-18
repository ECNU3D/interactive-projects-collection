"""Bind and bake both the original and extended character sets."""
import bpy
from mathutils import Matrix as Mat

def bind(kit,name_id,series,groups,bones,FPS,DURATION,CHAPTERS,poses):
    scene=kit.scene
    from math import radians,cos,sin,pi
    from mathutils import Quaternion
    import numpy as np

    # Bind every rigid body at the tail of its control bone. The inverse cancels the
    # modelling-space rest transform so unmodified bevels still work on tiny parts.
    bpy.ops.object.select_all(action='DESELECT')
    arm=bpy.data.armatures.new(name_id+' | Mechanical skeleton')
    rig=bpy.data.objects.new(name_id+' | Super Change',arm)
    rig.show_in_front=True
    rig.display_type='WIRE'
    scene.collection.objects.link(rig)
    bpy.context.view_layer.objects.active=rig
    rig.select_set(True)
    arm.display_type='OCTAHEDRAL'
    bpy.ops.object.mode_set(mode='EDIT')
    for key,(parent,head,tip,hidden) in bones.items():
        bone=arm.edit_bones.new(key)
        bone.head=head;bone.tail=tip
        if parent:bone.parent=arm.edit_bones[parent]
        bone.use_connect=False
    bpy.ops.object.mode_set(mode='OBJECT')
    layers={a:arm.collections.new(a) for a in ['00 | 主控制','01 | 普通形态','02 | 超级形态','03 | 手指','04 | 机关与折叠']}
    for name in list(arm.collections):
        if name.name not in layers:arm.collections.remove(name)
    rest={}
    for key,b in arm.bones.items():
        layer=0 if key=='Master' else 3 if any(c in key for c in ['Thumb','Digit']) else 4 if bones[key][3] or key.endswith('.Part') else 1 if key.startswith('N.') else 2
        list(layers.values())[layer].assign(b)
        b.color.palette=['THEME03','THEME02','THEME04','THEME09','THEME13'][layer]
        rest[key]=b.matrix_local.to_3x3()
    for label in list(layers.values())[3:]:label.is_visible=False
    for ob,key in groups.items():
        b=arm.bones[key]
        ob.parent=rig;ob.parent_type='BONE';ob.parent_bone=key
        ob.matrix_parent_inverse=(b.matrix_local@Mat.Translation((0,b.length,0))).inverted()
        ob['assembly_bone']=key
    scene.render.fps=FPS
    scene.frame_start=1;scene.frame_end=1+DURATION*FPS
    import score
    score.attach(scene,kit.web)
    # Sampled rigid keyframes. Keep constant channels as ordinary editable transforms.
    def action_curves(ob,name):
        action=bpy.data.actions.new(name)
        track=ob.animation_data_create();track.action=action
        slot=action.slots.new(ob.id_type,ob.name)
        track.action_slot=slot
        b=action.layers.new('Animation').strips.new(type='KEYFRAME').channelbag(slot,ensure=True)
        return b.fcurves
    def key_channel(curves,path,i,arr,group):
        if max(arr)-min(arr)<.000002:return
        curve=curves.new(path,index=i,group_name=group)
        keys=curve.keyframe_points
        keys.add(len(arr))
        flat=np.stack((np.arange(len(arr))+1,arr),axis=1).astype('f')
        keys.foreach_set('co',flat.reshape(-1))
        for point in keys:point.interpolation='LINEAR'
        curve.update()
    fc=action_curves(rig,series+' | Super Change · 10 s')
    for key,(parent,p,tip,hidden) in bones.items():
        joint=rig.pose.bones[key]
        r=rest[key]
        data=[]
        previous=None
        for pose in poses:
            pos,rot,sz=pose[key]
            if parent:
                p0,r0,s0=pose[parent]
                pos=(r0.transposed()@(pos-p0))/s0-(p-bones[parent][1])
                rot=r0.transposed()@rot; sz/=s0
            else:pos=pos-p
            loc=r.transposed()@pos
            q=(r.transposed()@rot@r).to_quaternion().normalized()
            if previous is not None and q.dot(previous)<0:q.negate()
            previous=q
            data.append([*loc,*q,sz,sz,sz])
        values=np.asarray(data)
        for prop,start,end in [('location',0,3),('rotation_quaternion',3,7),('scale',7,10)]:
            setattr(joint,prop,values[0,start:end].tolist())
            for i in range(end-start):
                key_channel(fc,joint.path_from_id(prop),i,values[:,start+i],key)
    for time,name in CHAPTERS:
        scene.timeline_markers.new(name,frame=1+round(time*FPS))
    return rig,rest
