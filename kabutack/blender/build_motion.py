"""Blender 5.2 --background --factory-startup --python build_motion.py -- [--preview] [--only-web]"""
import bpy,sys,json,re,os
from pathlib import Path
from mathutils import Matrix as Mat, Vector as V
here=Path(__file__).resolve().parent
sys.path.insert(0,str(here))
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
b02='--b02' in args
b08='--b08' in args
b04='--b04' in args
b05='--b05' in args
sys.argv=['blender','--','--draft','--no-render']+(['--b05','--rig'] if b05 else ['--b04','--rig'] if b04 else ['--b08','--rig'] if b08 else ['--b02','--rig'] if b02 else [])
import build_kabutack as kit
if b05:
    from b05.rig import bones,sockets,sample,assign,CHAPTERS,DURATION,FPS
elif b04:
    from b04.rig import bones,sockets,sample,assign,CHAPTERS,DURATION,FPS
elif b08:
    from b08.rig import bones,sockets,sample,assign,CHAPTERS,DURATION,FPS
elif b02:
    from b02.rig import bones,sockets,sample,assign,CHAPTERS,DURATION,FPS
else:
    from transform import bones,sockets,sample,assign,CHAPTERS,DURATION,FPS
series='B05' if b05 else 'B04' if b04 else 'B08' if b08 else 'B02' if b02 else 'B01'
name_id=kit.model.upper()
import motion_glb as glb
scene=kit.scene
groups={}
bpy.context.view_layer.update()
for form,h,objs,coll in kit.sets:
    for ob in objs:
        target=assign(ob,form)
        if target is None:
            bpy.data.objects.remove(ob,do_unlink=True)
            continue
        groups[ob]={'N.Shell':'N.Barrel','S.Waist':'S.Cowl'}.get(target,target)
        groups[ob]=sockets.get(groups[ob],groups[ob])
        assert groups[ob] in bones,ob.name
if series=='B01':
    # Sliding expression shutters. The inner edge passes in front of the iris on focus.
    import shell,math
    act=kit.col('05 | 变形组件')
    for sign in (-1,1):
        records=[]
        edge=[]
        for i in range(35):
            u=i/34
            a=7+64*u
            z0=739+21*u
            z1=z0+(4+math.sin(math.pi*u)**.69*23)*(1-.39*u)
            def coords(z,off):
                return (sign*a,-math.sqrt((shell.helmetRadius(z)-12)**2-a*a)-off,z)
            records.append([coords(z0,11.4),coords(z1,10.4),coords(z1,1.1),coords(z0,3.)])
            edge.append(coords(z0,11.6))
        for ob in [shell.ribbon('Focus | Shutter',records,'ivory',.6),shell.strand('Focus | Lid seal',edge,1.55,'black')]:
            ob.scale*=1.52/1036
            for col in list(ob.users_collection):col.objects.unlink(ob)
            act.objects.link(ob)
            groups[ob]='N.Lid'+('.L' if sign==1 else '.R')
bpy.context.view_layer.update()
work=kit.work
(work/'assignment.json').write_text(json.dumps({k:[o.name for o,v in groups.items() if v==k] for k in bones},ensure_ascii=False,indent=1),encoding='utf8')
print('Rig groups:',len(groups),'parts,',len(bones),'joints',flush=True)
poses=[sample(i/FPS) for i in range(FPS*DURATION+1)]
assert all(k in poses[0] for k in bones)
draws,support=glb.geometries(groups)
azimuths=[] if b05 or b08 or b04 else None
cam=glb.frame_camera(poses,support,azimuths)
(work/'camera.json').write_text(json.dumps(cam))
if '--skip-web' not in args:
    glb.write(kit.web/'models'/'change.glb',poses,draws,cam,azimuths)
if '--only-web' in args: sys.exit(0)


from math import radians,cos,sin,pi
from bind_rig import bind
rig,rest=bind(kit,name_id,series,groups,bones,FPS,DURATION,CHAPTERS,poses)
# Studio track with a gentle camera crane on lift-off. Keep the floor cove behind the subject.
scene.render.resolution_x=1440;scene.render.resolution_y=1080
camera=bpy.data.cameras.new('Motion · 正交跟拍')
camera.type='ORTHO';camera.display_size=.22
obj=bpy.data.objects.new('Motion · 正交跟拍',camera);kit.camcol.objects.link(obj)
scene.camera=obj
def step(t,a,b):
    u=max(0,min(1,(t-a)/(b-a)));return u*u*(3-2*u)
for i,(t,c,h,w,ground) in enumerate(cam):
    az,tilt=glb.hero_angles(t)
    lift=0 if series!='B01' else (step(t,.56,1.45)-step(t,1.47,2.38))*.11
    c-=lift
    h+=lift*2
    if azimuths:
        row=azimuths[i][1:]
        step_angle=pi/len(row)
        j=int((az%pi)/step_angle)
        f=az%pi-j*step_angle
        w=min(w,(row[j]*sin(step_angle-f)+row[(j+1)%len(row)]*sin(f))/sin(step_angle))
    camera.ortho_scale=max(h*4/3*1.15,w*1.09)
    kit.aim(obj,(14*sin(az)*cos(tilt),-14*cos(az)*cos(tilt),c+14*sin(tilt)),(0,0,c))
    for prop in ['location','rotation_euler']:obj.keyframe_insert(prop,frame=i+1)
    camera.keyframe_insert('ortho_scale',frame=i+1)
for k in kit.cameras:
    ob,angle,tilt=kit.cameras[k]
    ob.data.ortho_scale=3.6
    kit.aim(ob,(14*sin(angle),-14*cos(angle),2.1+14*sin(tilt)),(0,0,1.16))
scene.camera=obj
scene.cycles.samples=28
scene.cycles.use_denoising=True
scene.render.use_persistent_data=not b05
scene.render.filepath='//renders/motion_'
scene.render.image_settings.file_format='PNG'
rig['clip_length_seconds']=DURATION
rig['frame_rate']=FPS
note=bpy.data.texts.new('START · '+kit.label+'变形')
note.write(kit.label+' · 超级变换形态\n空格预览，时间轴为 1–301 帧，30 fps。F12 渲染当前帧。\n体块刚性绑定，按 Ctrl+Tab 切换姿态模式，Alt+H 可取消骨骼隐藏。\n手指与机关骨集合默认隐藏，可在骨架数据属性中开启。音乐和机械拟音可在视频序列编辑器里分轨调节。'+('身体翻转、蛛网、腰徽和两侧肩甲可分别调整。' if b05 else '双钳、眼帘、头盔、翼甲和尾节可以分别调整。' if b04 else '背甲、蛇颚、五片腹甲及尾节可分别调整。' if b08 else '双角、翻盖和胸徽可分别调整。' if b02 else '以 .Part 结尾的子骨驱动收纳。')+'\\n'.replace('\\n','\n')+
           '两种造型各按对应照片建模。转轴、过渡速度和不可见部分按视觉效果估计，适合影视预演。\\n'.replace('\\n','\n'))
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            view=area.spaces.active
            view.shading.color_type='MATERIAL'
            view.shading.light='STUDIO'
            view.shading.show_cavity=True
            view.overlay.show_overlays=False
            view.region_3d.view_perspective='CAMERA'
            view.region_3d.view_camera_zoom=5
# Numerically verify compiled armature pivots and selected skinned object locations.
maximum=0
for f in [1,19,47,72,94,115,132,144,158,172,189,196,223,256,279,301]:
    scene.frame_set(f)
    actual=poses[f-1]
    for k in bones:
        p,r,s=actual[k]
        m=rig.pose.bones[k].matrix
        maximum=max(maximum,(m.translation-p).length)
        if s>.003:
            maximum=max(maximum,max(abs(v) for row in (m.to_3x3()-r@rest[k]*s) for v in row))
    for item,k in groups.items():
        p,r,s=actual[k]
        expected=p+r@((item.location-bones[k][1])*s)
        maximum=max(maximum,(item.matrix_world.translation-expected).length)
print('Max rig delta',maximum,flush=True)
assert maximum<.001,maximum
scene['actor']=series
scene.frame_set(1)
bpy.ops.wm.save_as_mainfile(filepath=str(kit.project/(kit.model+'.blend')),compress=True)

