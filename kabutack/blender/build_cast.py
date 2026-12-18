"""Build additional archive characters, e.g. blender -b -P blender/build_cast.py -- b06 --draft 0,3.27,10."""
from pathlib import Path
import sys,importlib,json,argparse
import bpy,numpy as np
here=Path(__file__).resolve().parent
sys.path.insert(0,str(here))
from fleet import *
parser=argparse.ArgumentParser()
parser.add_argument('code',type=str.lower)
parser.add_argument('--draft')
parser.add_argument('--angles',default='front,quarter,right,back,rear,left,hero')
parser.add_argument('--only',choices=['motion','static','geometry'])
args=parser.parse_args(sys.argv[sys.argv.index('--')+1:])
code=args.code
series=code.upper()
web=here.parent/'review'/code
work=here/'work'/code
project=here/('worker' if code=='work' else code)
for path in [web/'models',web/'stills',work,project]:path.mkdir(exist_ok=True,parents=True)
sys.argv=['blender','--','--draft','--no-render','--stage']
import build_kabutack as kit
import motion_glb as glb
kit.web=web;kit.project=project;kit.work=work;kit.model=code
kit.label=next((here.parent/'archive').glob(series+'_*')).name.split('_',1)[1]
scene=kit.scene
import cove
cove.extend(kit.sweep)
if code in ('b06','b07','b09','dk','tj'):
    # Preserve white enamel and the edges of dark armour during side orbits.
    cove.soften_backdrop(kit.sweep)
    scene.view_settings.exposure=-1.13
    bpy.data.lights['Cool bounce'].energy=156
    bpy.data.lights['Top card'].energy=265
    bpy.data.lights['Contour'].energy=310
    bpy.data.lights['Edge strip'].energy=300
    bpy.data.lights['North window'].size=2.65
script=importlib.import_module('cast.'+code)
m=Machine(code)
root=kit.col(series+' | '+kit.label)
existing=set(scene.objects)
script.build(m)
groups={}
for ob in list(scene.objects):
    if ob in existing:continue
    key=ob['part']
    assert key in m.bones,(ob.name,key)
    ob.location*=.001;ob.scale*=.001
    for c in tuple(ob.users_collection):c.objects.unlink(ob)
    root.objects.link(ob)
    groups[ob]=key
bpy.context.view_layer.update()
bones=m.bones
FPS=30;DURATION=10
CHAPTERS=script.CHAPTERS
glb.bones=bones;glb.sockets={};glb.pivot=lambda k:bones[k][1]
glb.CHAPTERS=CHAPTERS;glb.FPS=FPS;glb.DURATION=DURATION;glb.actor=series
def camera_angles(t):
    az,tilt=script.camera_angles(t) if hasattr(script,'camera_angles') else (-19+43*e(t,0,3.2)-57*e(t,3.2,6.75)+33*e(t,6.75,9.86),6+6*bump(t,1.5,7.8))
    return radians(az),radians(max(4.8,tilt))
glb.camera_angles=camera_angles
print(series,len(bones),'bones',len(groups),'pieces',flush=True)
draws,support=glb.geometries(groups)
keys=list(support)
full={k:[] for k in keys}
for items in draws.values():
    for k,vertices,_ in items:full[k].append(vertices[:,:3])
for k in keys:
    full[k]=np.unique(np.vstack(full[k]),axis=0)@np.array(glb.R,'f')-np.array(glb.pivot(k),'f')
base={o:o.matrix_world.copy() for o in groups}
clearance=[]
def sample(t):
    pose=m.sample(script,t)
    low=min(np.min(full[k]@np.array(r[2],dtype='f'))*s+p.z for k in keys for p,r,s in [pose[k]] if s>.006)
    clearance.append(float(m.lift)*.001)
    adj=Z*(m.lift*.001-float(low))
    return {k:(p+adj,r,s) for k,(p,r,s) in pose.items()}
def matrix(k,pose):
    p,r,s=pose[k]
    return Mat.Translation(p)@r.to_4x4()@Mat.Scale(s,4)@Mat.Translation(-bones[k][1])
def apply(pose):
    matrices={k:matrix(k,pose) for k in keys}
    for ob,k in groups.items():
        ob.matrix_world=matrices[k]@base[ob]
        ob.hide_render=ob.hide_viewport=pose[k][2]<.007
    bpy.context.view_layer.update()
def points(pose):
    return np.vstack([support[k]@np.array(r).T*s+np.array(p) for k in keys for p,r,s in [pose[k]] if s>=.007])
def aim(ps,a,tilt,cam,margin=1.14):
    right=V((cos(a),sin(a),0));view=V((sin(a),-cos(a),0));up=Z*cos(tilt)-view*sin(tilt)
    x=ps@np.array(right);y=ps@np.array(up)
    target=right*float((max(x)+min(x))/2)+up*float((max(y)+min(y))/2)
    aspect=scene.render.resolution_x/scene.render.resolution_y
    cam.data.ortho_scale=max(np.ptp(x)*max(1,1/aspect),np.ptp(y)*max(1,aspect))*margin
    kit.aim(cam,target+14*(view*cos(tilt)+Z*sin(tilt)),target)
    return cam
def setcam(ps,name):
    cam,a,tilt=kit.cameras[name]
    if code=='arena':
        a+=radians(24);tilt=radians(28)
    if name=='hero':a,tilt=camera_angles(0)
    scene.camera=aim(ps,a,max(radians(5.6),tilt),cam)
    kit.sweep.rotation_euler.z=a
def still(target):
    scene.render.filepath=str(target)
    bpy.ops.render.render(write_still=True)
scene.cycles.max_bounces=4
if scene.cycles.device=='GPU':scene.cycles.denoiser='OPTIX'
if args.draft:
    scene.render.resolution_x=532;scene.render.resolution_y=634
    scene.cycles.samples=6
    for a in args.draft.split(','):
        pose=sample(float(a))
        apply(pose)
        ps=points(pose)
        for angle in args.angles.split(','):
            setcam(ps,angle)
            still(work/(a+'-'+angle+'.png'))
else:
    from cast_output import deliver
    deliver(sys.modules[__name__])

