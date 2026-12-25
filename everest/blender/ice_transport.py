"""Finite-path transmittance and broad internal light for static ice, in vertex order."""
import json, zlib, base64, sys
import numpy as np
from pathlib import Path
base=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(base/'.cache/gi-tools'))
from embreex.rtcore_scene import EmbreeScene
from embreex.mesh_construction import TriangleMesh
def array(data,dtype='f'):
    return np.frombuffer(base64.b64decode(data),dtype)
def unit(a):
    return a/np.maximum(1e-9,np.linalg.norm(a,axis=-1,keepdims=True))
def dot(a,b):
    return (a*b).sum(-1)
def trace(key):
    route=json.loads((base/'.cache/light'/f'{key}.json').read_text())
    sun=np.array(route['sun'],'f')
    faces=[];targets=[];layout=[];mats=[]
    for m in route['meshes']:
        p=array(m['p']).reshape(-1,3)
        n=array(m['n']).reshape(-1,3)
        f=(array(m['f'],'i') if m['f'] else np.arange(len(p))).reshape(-1,3)
        instances=array(m['matrices']).reshape(-1,4,4) if m['matrices'] else np.eye(4,dtype='f')[None]
        ice=m['id'] in [2,'fall']
        if ice:layout.append([len(p),len(instances)])
        for mat in instances:
            v=p@mat[:3,:3]+mat[3,:3]
            faces.append(v[f]);mats.append(np.full(len(f),ice))
            if ice:targets.append((v,unit(n@np.linalg.inv(mat[:3,:3]).T)))
    scene=EmbreeScene()
    triangles=np.concatenate(faces).astype('f')
    mesh=TriangleMesh(scene,triangles)
    ice=np.concatenate(mats)
    pos,normal=[np.concatenate(a) for a in zip(*targets)]
    # Integrate paths from the viewing surface into ice, through an exit face
    # to visible sky and sun. Reject open edges and rock/ground intersections.
    def solve(p,n):
        rays=np.broadcast_to(sun,p.shape).copy()
        tangent=unit(np.cross(n,np.where(abs(n[:,1:2])<.89,np.array([0,1,0],'f'),np.array([1,0,0],'f'))))
        other=np.cross(n,tangent)
        energy=np.zeros_like(p)
        direct=np.zeros(len(p),'f')
        for j in range(13):
            if j==0:
                d=rays
            else:
                z=np.sqrt((j-.5)/12)
                ang=j*2.399963
                d=(-n*z+(tangent*np.cos(ang)+other*np.sin(ang))*np.sqrt(1-z*z)).astype('f')
            origin=p+.006*d-.002*n
            hit=scene.run(origin,d,output=1)
            idx=np.where((hit['primID']>=0)&ice[hit['primID']]&(hit['tfar']<5.0)&(dot(n,d)<-.02))[0]
            if not len(idx):continue
            dist=hit['tfar'][idx]+.006
            exit_n=unit(hit['Ng'][idx])
            exit_n[dot(exit_n,d[idx])<0]*=-1
            face=np.maximum(dot(exit_n,sun),0)
            outside=origin[idx]+d[idx]*dist[:,None]+.009*exit_n
            visible=scene.run(np.ascontiguousarray(outside),rays[idx])<0
            if j==0:
                direct[idx]=visible*np.sqrt(face)*np.exp(-.84*dist)
            else:
                # Diffuse escape weighted by spectral absorption, optical
                # thickness and forward scattering. Values are art-directed.
                sky=(scene.run(np.ascontiguousarray(outside),np.ascontiguousarray(d[idx]))<0)*np.clip(d[idx,1],0,1)
                incoming=.34*sky+visible*face*(.56+.82*np.maximum(dot(d[idx],sun),0)**3)
                transmission=np.exp(-dist[:,None]*np.array([2.35,.83,.49],'f'))
                energy[idx]+=(transmission*((1-np.exp(-dist*9))*incoming)[:,None])/12
        return np.column_stack([energy,direct])
    data=np.concatenate([solve(pos[i:i+24000],normal[i:i+24000]) for i in range(0,len(pos),24000)])
    print(key,len(data),np.mean(data,0).round(4),np.max(data,0).round(3),flush=True)
    # Square-root encoding preserves low irradiances beneath ledges.
    raw=np.rint(255*np.sqrt(np.clip(data,0,1))).astype('uint8')
    return dict(layout=layout,values=base64.b64encode(zlib.compress(raw.tobytes(),9)).decode())
out={k:trace(k) for k in ['S1','S3','N1','N2']}
(base/'assets/ice-transport.json').write_text(json.dumps(out,separators=(',',':')))

