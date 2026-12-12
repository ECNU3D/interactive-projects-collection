"""Replant individual CC0 field specimens at garden scale, retaining the scanned leaf UVs."""
import json
import numpy as np
from meshwork import Mesh

def scanned(m,cache,asset,index,height,offset=(0,0,0),source="specimen"):
    base=cache/asset
    doc=json.loads((base/(source+".gltf")).read_text())
    blob=(base/doc["buffers"][0]["uri"]).read_bytes()
    def read(idx):
        ac=doc["accessors"][idx];bv=doc["bufferViews"][ac["bufferView"]]
        dtype={5121:"u1",5123:"<u2",5125:"<u4",5126:"<f4"}[ac["componentType"]]
        dim={"VEC3":3,"VEC2":2,"SCALAR":1}[ac["type"]]
        size=np.dtype(dtype).itemsize
        return np.ndarray((ac["count"],dim),dtype=dtype,buffer=blob,
            offset=bv.get("byteOffset",0)+ac.get("byteOffset",0),strides=(bv.get("byteStride",dim*size),size))
    primitives=doc["meshes"][index%len(doc["meshes"])]["primitives"]
    clouds=[read(p["attributes"]["POSITION"]) for p in primitives]
    all_points=np.concatenate(clouds)
    origin=np.array([0,all_points[:,1].min(),0])
    scale=height/max(.005,np.ptp(all_points[:,1]))
    for prim,cloud in zip(primitives,clouds):
        pos=(cloud-origin)*scale
        points=np.stack([pos[:,0],-pos[:,2],pos[:,1]],axis=1)+np.array(offset)
        uv=read(prim["attributes"]["TEXCOORD_0"]).copy();uv[:,1]=1-uv[:,1]
        name=doc["materials"][prim["material"]]["name"]
        channel=name.replace("tree_small_02_","woodland_") if asset=="tree_small_02" else asset
        m.part(points,read(prim["indices"]).reshape(-1,3).tolist(),0xf4f5eb,channel,True,uv=uv)
