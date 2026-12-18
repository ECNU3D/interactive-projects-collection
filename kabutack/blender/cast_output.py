"""Shared pose exports. Same assembly, pigments and joints in film and offline GLB."""
import bpy,numpy as np,json
from math import pi,sin,cos,radians
from mathutils import Vector as V, Matrix as Mat
from bind_rig import bind
def save(c,suffix):
    bpy.ops.object.select_all(action='DESELECT')
    bpy.context.view_layer.objects.active=None
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type=='VIEW_3D':
                v=area.spaces.active
                v.shading.color_type='MATERIAL'
                v.shading.show_cavity=True
                v.overlay.show_overlays=False
                v.region_3d.view_perspective='CAMERA'
                v.region_3d.view_camera_zoom=6
    c.scene.render.filepath='//renders/'+c.code+suffix+'_'
    bpy.ops.wm.save_as_mainfile(filepath=str(c.project/(c.code+suffix+'.blend')),compress=True)
def photos(c,poses):
    s=c.scene
    s.cycles.samples=15
    detail=c.code in ('b06','b07','b09','dk','tj')
    if detail:s.cycles.samples=32
    s.render.resolution_x=1020;s.render.resolution_y=1260
    if detail:s.render.resolution_x,s.render.resolution_y=1360,1680
    entries={'normal':0,'super':300}
    if c.code in ('b03','b06'):entries['extra']=153 if c.code=='b03' else 98
    for name,frame in entries.items():
        pose=poses[frame]
        c.apply(pose)
        ps=c.points(pose)
        obs=[ob for ob in c.groups if not ob.hide_render]
        c.kit.export(name,obs)
        if c.args.only!='geometry':
            for a in c.args.angles.split(','):
                c.setcam(ps,a)
                c.still(c.web/'stills'/(name+'-'+a+'.png'))
    twins=[]
    c.root.hide_viewport=c.root.hide_render=True
    for name,frame in list(entries.items())[:2]:
        pose=poses[frame]
        collection=c.kit.col(name.upper()+' | '+c.kit.label)
        root=bpy.data.objects.new(name,None);collection.objects.link(root)
        root.empty_display_type='CIRCLE';root.empty_display_size=.14
        mats={k:c.matrix(k,pose) for k in c.keys}
        for ob,k in c.groups.items():
            if pose[k][2]<.007:continue
            twin=ob.copy()
            collection.objects.link(twin)
            twin.hide_render=twin.hide_viewport=False
            twin.parent=root;twin.matrix_world=mats[k]@c.base[ob]
        a=radians((24 if c.code=='arena' else 15) if frame==0 else -17)
        root.rotation_euler.z=a
        ps=c.points(pose)@np.array(Mat.Rotation(a,3,'Z')).T
        twins.append((root,ps,collection))
    xs=[]
    for j,(root,ps,_) in enumerate(twins):
        dx=.065-ps[:,0].min() if j else -.065-ps[:,0].max()
        root.location.x=dx;ps[:,0]+=dx
        xs.append(ps)
    s.render.resolution_x=1920;s.render.resolution_y=1376
    c.kit.sweep.rotation_euler.z=0
    ps=np.vstack(xs)
    for k,(camera,a,tilt) in c.kit.cameras.items():
        c.aim(ps,a,max(radians(29 if c.code=='arena' else 6),tilt),camera,1.12)
    s.camera=c.kit.cameras['front'][0]
    bpy.context.view_layer.update()
    if c.args.only!='geometry':
        s.cycles.samples=23
        c.still(c.web/'stills'/'pair.png')
    c.root.hide_viewport=c.root.hide_render=False
    # The original assembly stays in memory for the rig. Unlink it while saving the still pair.
    s.collection.children.unlink(c.root)
    save(c,'_pair')
    s.collection.children.link(c.root)
    for _,_,coll in twins:
        for ob in list(coll.objects):bpy.data.objects.remove(ob,do_unlink=True)
        bpy.data.collections.remove(coll)
    for ob in c.groups:
        ob.matrix_world=c.base[ob]
        ob.hide_render=ob.hide_viewport=False
    bpy.context.view_layer.update()
def motion(c,poses,cam,azimuths):
    s=c.scene
    if c.code in ('b10','ap717','sea'):
        c.cove.soften_backdrop(c.kit.sweep)
    c.glb.write(c.web/'models'/'change.glb',poses,c.draws,cam,azimuths)
    rig,rest=bind(c.kit,c.series,c.series,c.groups,c.bones,c.FPS,c.DURATION,c.CHAPTERS,poses)
    s['actor']=c.series
    s.render.resolution_x=1280;s.render.resolution_y=960
    s.cycles.samples=21
    camera=bpy.data.cameras.new('Motion')
    camera.type='ORTHO';camera.display_size=.24
    obj=bpy.data.objects.new('Motion | '+c.kit.label,camera);c.kit.camcol.objects.link(obj)
    s.camera=obj
    # Project each entire pose onto the moving camera. Smooth a look-ahead
    # envelope so a hand can lead a turn without drifting out of frame.
    data=[]
    for i,pose in enumerate(poses):
        a,tilt=c.camera_angles(i/c.FPS)
        ps=c.points(pose)
        v=ps@np.array([[-sin(a)*sin(tilt),cos(a)*sin(tilt),cos(tilt)],[cos(a),sin(a),0]]).T
        data.append([(max(v[:,0])+min(v[:,0]))*.5,max(v[:,0]),min(v[:,0]),max(abs(v[:,1]))])
    def blur(x,n):
        g=np.hanning(2*n+1)
        return np.convolve(np.pad(x,(n,n),mode='edge'),g/g.sum(),mode='valid')
    center,hi,lo,radius=np.array(data).T
    center=blur(center,14)
    h=np.maximum(hi-center,center-lo)*4/3
    extent=2.27*np.maximum(h,radius)
    extent=blur(np.lib.stride_tricks.sliding_window_view(np.pad(extent,(11,11),mode='edge'),23).max(1),11)
    for i,(y,width) in enumerate(zip(center,extent)):
        a,tilt=c.camera_angles(i/c.FPS)
        camera.ortho_scale=width
        obj.rotation_euler=(pi/2-tilt,0,a)
        obj.location=(14*sin(a)*cos(tilt),-14*cos(a)*cos(tilt),y/cos(tilt)+14*sin(tilt))
        c.kit.sweep.rotation_euler.z=a
        c.kit.sweep.keyframe_insert('rotation_euler',index=2,frame=i+1)
        for prop in ('location','rotation_euler'):obj.keyframe_insert(prop,frame=i+1)
        camera.keyframe_insert('ortho_scale',frame=i+1)
    worst=0.
    for f in range(1,302):
        s.frame_set(f)
        for k,(p,r,sz) in poses[f-1].items():
            mat=rig.pose.bones[k].matrix
            worst=max(worst,(mat.translation-p).length)
            if sz>.01:worst=max(worst,max(abs(v) for row in (mat.to_3x3()-r@rest[k]*sz) for v in row))
    print('BAKE ERROR',worst,flush=True)
    assert worst<.001
    s.frame_set(1);s.render.use_persistent_data=False
    note=bpy.data.texts.new('START · '+c.kit.label)
    note.write(c.kit.label+' · 10 秒动作演示\n空格播放，Ctrl+Tab 可编辑骨架，机关骨位于隐藏集合。镜头及背板已同步绘制关键帧。\n根据档案实拍、图鉴或图卡建模，隐藏结构、转轴和过渡动作按轮廓推定。\n')
    save(c,'')
def deliver(c):
    poses=[c.sample(i/c.FPS) for i in range(301)]
    azimuths=[]
    cam=c.glb.frame_camera(poses,c.support,azimuths)
    for sample,z in zip(cam,c.clearance):sample[4]=round(z,6)
    (c.work/'camera.json').write_text(json.dumps(cam))
    if c.args.only!='motion':photos(c,poses)
    if c.args.only!='static':motion(c,poses,cam,azimuths)

