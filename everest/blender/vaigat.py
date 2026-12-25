"""Derive local 10 m relief samples from D. F. Carlson's 2019 UAV survey.
DOI 10.5281/zenodo.4310145, CC BY 4.0. Only use the vertex records.
"""
from pathlib import Path
import hashlib, json, numpy as np
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter

root=Path(__file__).resolve().parents[1]
src=root/'.cache/survey/20190806_mesh.obj'
assert hashlib.md5(src.read_bytes()).hexdigest()=='274b8cf1b987f0c1be7b981d94b1f66c'
points=[]
with src.open() as f:
    for i,line in enumerate(f):
        if line.startswith('f '): break
        if line.startswith('v '):points.append([float(a) for a in line.split()[1:4]])
p=np.array(points)
# Reference axes derived by PCA of every twelfth OBJ record, no geographic registration.
axes=np.array([[-.25069027,-.96629478,.05855579],[-.90143274,.25506036,.34980455],[.35294957,-.03490849,.93499091]])
p=(p-p[9::12].mean(axis=0))@axes
grid=np.mgrid[-5:5:41j,-5:5:41j].reshape(2,-1).T
patches=[]
for center in [(-30,-10),(-10,-20),(10,-20),(30,30)]:
    local=p[np.max(abs(p[:,:2]-center),axis=1)<5.5]
    ds,idx=cKDTree(local[:,:2]).query(grid+center,8)
    h=np.median(local[idx,2],axis=1)
    print(center,len(local),'median distance',np.median(ds[:,0]))
    xy=np.c_[grid,np.ones(len(h))]
    h-=xy@np.linalg.lstsq(xy,h,rcond=None)[0]
    h=gaussian_filter(h.reshape(41,41),.76)
    patches.append(np.clip(h/max(.1,np.percentile(abs(h),98)),-1,1).round(4).flatten().tolist())
(root/'assets/ice-relief.json').write_text(json.dumps(patches,separators=(',',':')))

