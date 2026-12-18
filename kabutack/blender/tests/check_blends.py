"""Compare every saved Blender armature with all 301 key times in the web GLBs."""
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import numpy as np

ROOT=Path(__file__).resolve().parents[2]

def prepare():
    from check_b08_arms import read_clip
    files=(ROOT/'review/all/checks.js').read_text('utf-8-sig')
    jobs=json.loads(files.split('=',1)[1].strip().rstrip(';'))
    program=os.getenv('BLENDER') or shutil.which('blender') or r'C:\Program Files\Blender Foundation\Blender 5.2\blender.exe'
    with tempfile.TemporaryDirectory() as area:
        for code,r in jobs.items():
            clip=ROOT/'review'/r['folder']/'models/change.glb'
            _,names,_,matrices,*_=read_clip(clip,split_hood=False)
            np.savez(Path(area)/(code+'.npz'),names=list(names),matrices=matrices[::2],
                     blend=r['blend'])
        subprocess.run([program,'-b','--factory-startup','--python-exit-code','1','-P',Path(__file__).resolve(),'--',area],check=True)

def verify():
    import bpy
    axis=np.array([[1,0,0],[0,0,1],[0,-1,0]])
    failures=[]
    for path in sorted(Path(sys.argv[-1]).glob('*.npz')):
        data=np.load(path,allow_pickle=False)
        stem=ROOT/'blender'/str(data['blend'])
        try:
            bpy.ops.wm.open_mainfile(filepath=str(stem)+'.blend',load_ui=False)
            scene=bpy.context.scene
            assert scene.camera and (scene.frame_start,scene.frame_end,scene.render.fps)==(1,301,30)
            rig=next(o for o in scene.objects if o.type=='ARMATURE')
            names=data['names']
            assert set(names)==set(rig.pose.bones.keys())
            assert all(o.parent_bone in names for o in scene.objects if o.parent==rig and o.parent_type=='BONE')
            bones=[rig.pose.bones[str(k)] for k in names]
            rest=np.array([b.bone.matrix_local.to_3x3() for b in bones])
            expected=data['matrices']
            actual=np.empty_like(expected)
            for j in range(301):
                scene.frame_set(j+1)
                actual[j]=[np.array(b.matrix) for b in bones]
            head=actual[:,:,:3,3] @ axis.T
            basis=axis @ actual[:,:,:3,:3] @ rest.transpose(0,2,1) @ axis.T
            err=np.linalg.norm(head-expected[:,:,:3,3],axis=-1)
            rotation=np.abs(basis-expected[:,:,:3,:3]).max()
            print(path.stem,'joint keys',err.size,'worst drift %.6f mm'% (1000*err.max()),'basis',rotation,flush=True)
            assert err.max()<.0001 and rotation<.0001
            bpy.ops.wm.open_mainfile(filepath=str(stem)+'_pair.blend',load_ui=False)
            assert bpy.context.scene.camera and sum(o.type=='MESH' for o in bpy.context.scene.objects)>40
        except Exception as error:
            failures.append((path.stem,repr(error)))
    assert not failures,failures
    print('All saved Blender and GLB poses agree',flush=True)

if __name__=='__main__':
    if 'bpy' in sys.modules:verify()
    else:prepare()
