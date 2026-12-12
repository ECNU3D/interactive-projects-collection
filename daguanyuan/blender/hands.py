"""Retarget the anatomical hand from the character's MakeHuman mesh into the sleeve."""
import numpy as np
from meshwork import V

def fitted_hand(mesh, xyz, groups, body_uv, side, cuff, direction, skin_key):
    prefix="joint-"+("l" if side>0 else "r")+"-"
    def centre(name):
        return xyz[np.unique(np.asarray(groups[prefix+name]).flatten())].mean(axis=0)
    root=centre("hand")
    forward=centre("finger-3-1")-root; forward/=np.linalg.norm(forward)
    width=centre("finger-2-1")-centre("finger-5-1")
    width-=forward*np.dot(forward,width);width/=np.linalg.norm(width)
    depth=np.cross(forward,width)
    coords=(xyz-root)@np.stack((forward,width,depth)).T
    use=(coords[:,0]>-.24)&(np.linalg.norm(coords[:,1:],axis=1)<1.08)&(np.linalg.norm(xyz-root,axis=1)<2.65)
    selected=[j for j,f in enumerate(groups["body"]) if all(use[i] for i in f)]
    ids=sorted({i for j in selected for i in groups["body"][j]});lookup={v:i for i,v in enumerate(ids)}
    across=V((-side,.20,.13));across=(across-direction*direction.dot(across)).normalized()
    normal=direction.cross(across)
    points=[]
    for i in ids:
        along,lateral,thick=coords[i]
        bend=max(0,along-.76)
        points.append(cuff+direction*(along*.085-.028)+across*(lateral*.086)+normal*(thick*.085-.014*bend*bend))
    base=len(mesh.f)
    mesh.part(points,[tuple(lookup[i] for i in groups["body"][j]) for j in selected],0xf4e6dc,skin_key,True)
    for i,j in enumerate(selected):mesh.uvs[base+i]=body_uv[j]
    return cuff+direction*.061
