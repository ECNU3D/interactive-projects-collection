"""Fit CC0 MakeHuman system hair cards to the same individualized skull as the face."""
from pathlib import Path
from functools import lru_cache
from zipfile import ZipFile
import numpy as np

@lru_cache(maxsize=2)
def proxy(kind):
    with ZipFile(Path(__file__).with_name("hair-fit.zip")) as z:
        fit=z.read(kind+".mhclo").decode().splitlines()
        mesh=z.read(kind+".obj").decode().splitlines()
    ref=[]; weights=[]; offsets=[]; scales={}
    for line in fit:
        w=line.split()
        if not w:continue
        if w[0] in ("x_scale","y_scale","z_scale"):
            scales[w[0][0]]=(int(w[1]),int(w[2]),float(w[3]))
        elif len(w)==9 and w[0].isdigit():
            ref.append(list(map(int,w[:3])));weights.append(list(map(float,w[3:6])));offsets.append(list(map(float,w[6:])))
        elif len(w)==1 and w[0].isdigit():
            ref.append([int(w[0])]*3);weights.append([1,0,0]);offsets.append([0,0,0])
    coords=[];faces=[];face_uv=[]
    for line in mesh:
        w=line.split()
        if not w:continue
        if w[0]=="vt":coords.append(tuple(map(float,w[1:3])))
        elif w[0]=="f":
            indices=[tuple(map(int,p.split("/")[:2])) for p in w[1:]]
            faces.append(tuple(i-1 for i,j in indices));face_uv.append([coords[j-1] for i,j in indices])
    return np.array(ref),np.array(weights),np.array(offsets),scales,faces,face_uv

def fit_hair(m, xyz, to_head, ident):
    kind="braid01" if ident in ("daiyu","xiangyun") else "ponytail01"
    refs,weights,offsets,scales,faces,uv=proxy(kind)
    scale=[abs(xyz[scales[k][0],i]-xyz[scales[k][1],i])/scales[k][2] for i,k in enumerate("xyz")]
    fitted=(xyz[refs]*weights[:,:,None]).sum(1)+offsets*np.array(scale)
    points=[to_head(v) for v in fitted]
    if kind=="braid01":
        for p in points:
            # Sweep the front lock above the brow, leaving both eyes clear at three-quarter angles.
            influence=np.clip((-p.y-.038)/.047,0,1)*np.clip((1.602-p.z)/.045,0,1)
            p.z+=float(.026*influence)
    # Pin the length of the bound hair up into the knot on the dressed styles.
    if ident in ("baochai","tanchun","baoyu"):
        for p in points:
            if p.y>.075 and p.z<1.57:
                p.z=1.57-(1.57-p.z)*.39
                p.y=.075+(p.y-.075)*.73
    first=len(m.f);m.part(points,faces,0xf6f1eb,"hair-"+kind,True)
    for i,v in enumerate(uv):m.uvs[first+i]=v
