"""Run on the animated .blend. Optional -- 1 76 143 renders stills. -- --range 202 300 updates a frame interval."""
import sys,bpy
from pathlib import Path
here=Path(__file__).resolve().parent
actor=bpy.context.scene.get('actor','B01').lower()
folder=here/'work'/('' if actor=='b01' else actor)/'motion'
folder.mkdir(parents=True,exist_ok=True)
sc=bpy.context.scene
try:
    prefs=bpy.context.preferences.addons['cycles'].preferences
    prefs.compute_device_type='OPTIX';prefs.refresh_devices()
    if any(d.type=='OPTIX' for d in prefs.devices):
        for d in prefs.devices:d.use=d.type=='OPTIX'
        sc.cycles.device='GPU'
        sc.cycles.denoiser='OPTIX'
except Exception as e:print(e)
# Rebuild Spydon's scene between frames to avoid transient shadows on the badge.
sc.render.use_persistent_data=actor in ('b01','b02','b04','b08')
sc.render.resolution_x=1280;sc.render.resolution_y=960
sc.cycles.samples=11 if (here/'cast'/(actor+'.py')).exists() else 13
if actor in ('b06','b07','b09','dk','tj'):sc.cycles.samples=16
sc.render.use_motion_blur=True
sc.render.motion_blur_shutter=.30
sc.cycles.max_bounces=4
sc.render.image_settings.file_format='PNG'
sc.render.image_settings.compression=12
sc.render.filepath=str(folder/'move_')
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
if not args or args[0]=='--range':
    start,end=map(int,args[1:]) if args else (sc.frame_start,sc.frame_end-1)
    if not sc.frame_start<=start<=end<sc.frame_end:
        raise ValueError('Invalid frame interval')
    sc.frame_start,sc.frame_end=start,end
    bpy.ops.render.render(animation=True)
else:
    for frame in args:
        sc.frame_set(int(frame))
        sc.render.filepath=str(folder/('shot_%04d.png'%int(frame)))
        bpy.ops.render.render(write_still=True)

