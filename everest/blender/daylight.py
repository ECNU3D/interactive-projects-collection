"""Triangle-space diffuse transport for the expedition routes. Run after export-light.mjs."""
from pathlib import Path
import numpy as np
import base64,json,sys,time
root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root/'.cache/gi-tools'))
from embreex.rtcore_scene import EmbreeScene
from embreex.mesh_construction import TriangleMesh
from scipy.ndimage import gaussian_filter
folder=root/'.cache/light'
def decode(s,dtype=np.float32):
    return np.frombuffer(base64.b64decode(s),dtype)
def normalize(v):
    return v/np.maximum(np.linalg.norm(v,axis=1,keepdims=True),1e-8)
def dot(a,b):
    return np.einsum('ij,ij->i',a,b)
def run(key):
    start=time.time()
    route=json.loads((folder/(key+'.json')).read_text())
    sun=np.array(route['sun'],'f')
    ground=3 if route['terrain'] in ['camp','ladder','night'] else 1
    geometry=[];materials=[];targets=[]
    for item in route['meshes']:
        p=decode(item['p']).reshape(-1,3)
        faces=(decode(item['f'],np.int32) if item['f'] else np.arange(len(p))).reshape(-1,3)
        kind=item['id']
        if item['matrices']:
            matrices=decode(item['matrices']).reshape(-1,4,4)
            keep=(np.max(np.linalg.norm(matrices[:,:3,:3],axis=2),axis=1)>.114)&(abs(matrices[:,3,0])<25)
            for m in matrices[keep]:
                pts=p@m[:3,:3]+m[3,:3]
                geometry.append(pts[faces]);materials.append(np.full(len(faces),kind,np.uint8))
        else:
            geometry.append(p[faces]);materials.append(np.full(len(faces),ground if kind=='trail' else 2,np.uint8))
            normal=decode(item['n']).reshape(-1,3)
            if kind=='trail' and not item['f']:
                # Restore the regular row-major order before the gap received its nonindexed UVs.
                _,ids=np.unique(p,axis=0,return_index=True)
                ids=ids[np.lexsort((p[ids,0],-p[ids,2]))]
                p,normal=p[ids],normal[ids]
            targets.append((kind,p,normal))
    scene=EmbreeScene()
    triangles=np.ascontiguousarray(np.concatenate(geometry))
    material=np.concatenate(materials)
    mesh=TriangleMesh(scene,triangles)
    print(key,'triangles',len(triangles),flush=True)
    rng=np.random.default_rng(2027)
    tint=np.array([[0,0,0],[.83,.88,.92],[.43,.68,.8],[.22,.21,.19],[.86,.31,.08],[.43,.48,.52]],'f')
    def directions(num,n,points,uniform):
        # Stratified cosine-weighted hemisphere or uniform sphere for probes.
        shift=rng.random((num,1),dtype='f')
        a=np.arange(n,dtype='f')[None,:]
        phi=(2.39996323*a+6.2831853*shift).ravel()
        z=((a+rng.random((num,1),dtype='f'))/n).ravel()
        z=2*z-1 if uniform else np.sqrt(z)
        r=np.sqrt(np.maximum(0,1-z*z))
        x,y=np.cos(phi)*r,np.sin(phi)*r
        if uniform:return np.stack((x,y,z),1)
        u=normalize(np.cross(points,np.where((abs(points[:,2])>.9)[:,None],np.array([0,1,0],'f'),np.array([0,0,1],'f'))))
        v=np.cross(points,u)
        return (u[:,None]*x.reshape(num,n,1)+v[:,None]*y.reshape(num,n,1)+points[:,None]*z.reshape(num,n,1)).reshape(-1,3)
    def gather(p,normals,samples):
        probes=normals is None
        rays=directions(len(p),samples,normals,probes)
        origin=np.repeat(p if probes else p+.017*normals,samples,axis=0)
        idx=np.arange(len(rays))
        beta=np.ones_like(rays)
        out=np.zeros((len(idx),8),'f')
        incoming=rays[:,1].copy()
        for depth in range(5):
            hit=scene.run(np.ascontiguousarray(origin),np.ascontiguousarray(rays),output=1)
            mask=hit['primID']>=0
            escape=(~mask)&(rays[:,1]>0)
            if not depth:
                out[idx[escape],3]=2 if probes else 1
            else:
                out[idx[escape],:3]=beta[escape]*(.82+.28*rays[escape,1:2])*np.array([.33,.428,.552],'f')
            if depth==4 or not np.any(mask):break
            idx=idx[mask];rays=rays[mask]
            n=normalize(hit['Ng'][mask])
            n[dot(n,rays)>0]*=-1
            origin=origin[mask]+rays*hit['tfar'][mask,None]+n*.007
            mat=material[hit['primID'][mask]]
            mat[(mat==2)&(n[:,1]>.68)]=1
            beta=beta[mask]*tint[mat]
            cs=n@sun
            ids=np.flatnonzero(cs>0)
            if len(ids):
                visible=scene.run(origin[ids],np.tile(sun,(len(ids),1)))<0
                k=ids[visible]
                out[idx[k],4:7]+=beta[k]*cs[k,None]*np.array([.805,.738,.635],'f')
            rays=directions(len(n),1,n,False)
        # Directional first moment for the dynamic gear and moving characters.
        out[:,7]=incoming*(out[:,1]+out[:,5])
        result=out.reshape(len(p),samples,8).mean(axis=1)
        result[:,7]=.5+.5*result[:,7]/np.maximum(.001,result[:,1]+result[:,5])
        return result
    def solve(p,n,samples):
        return np.concatenate([gather(p[i:i+1536],None if n is None else n[i:i+1536],samples) for i in range(0,len(p),1536)])
    def encode(a):
        return base64.b64encode(np.clip(np.rint(a*255),0,255).astype('uint8').tobytes()).decode()
    # Low resolution equirectangular reflection probes with separate sun visibility.
    # Rebuild these alone after material tuning without retracing diffuse paths.
    z,y,x=np.indices((16,48,96),dtype='f').reshape(3,-1)
    pos=np.array(route['probes'],'f')[z.astype(int)]
    az=((x+.5)/96-.5)*2*np.pi;el=((y+.5)/48-.5)*np.pi
    direction=np.stack((np.cos(az)*np.cos(el),np.sin(el),np.sin(az)*np.cos(el)),1)
    hits=scene.run(pos,direction,output=1)
    ids=np.where(hits['primID']>=0)[0]
    ns=normalize(hits['Ng'][ids])
    ns[dot(ns,direction[ids])>0]*=-1
    origin=pos[ids]+direction[ids]*hits['tfar'][ids,None]+ns*.01
    lit=(scene.run(origin,np.tile(sun,(len(ids),1)))<0)*np.maximum(0,ns@sun)
    m=material[hits['primID'][ids]]
    m[(m==2)&(ns[:,1]>.59)]=1
    env=np.zeros((len(z),4),'f')
    env[:,:3]=np.array([.64,.79,.99])-(np.maximum(0,direction[:,1:2])**.51)*np.array([.58,.57,.39])
    env[ids,:3]=tint[m]*(.31+.29*ns[:,1:2])*np.array([.69,.84,.98])
    env[ids,3]=lit*tint[m,1]
    (folder/(key+'.env')).write_text(encode(env))
    if '--reflection' in sys.argv:return
    result={}
    for kind,p,n in targets:
        valid=(abs(p[:,0])<21)&(p[:,2]<13)&(p[:,2]>-115)
        light=np.zeros((len(p),8),'f')
        light[:,3]=1
        light[valid]=solve(p[valid],normalize(n[valid]),80)
        result[kind]=encode(light)
        print(key,kind,len(p),light[valid].mean(0).round(3),round(time.time()-start,1),flush=True)
    z,y,x=np.indices((168,16,20),dtype='f').reshape(3,-1)
    # The 12m ladder rises over just 1.2m horizontally. Keep both landings inside the lattice.
    offset=(y-6.5)*1.3 if route['terrain']=='ladder' else (y-5)/1.5
    p=np.stack(((x-9.5)/1.5,offset+(z-8)*route['slope']/1.5,-(z-8)/1.5),axis=1)
    field=solve(p,None,64).reshape(168,16,20,8)
    result['volume']=encode(gaussian_filter(field,(.51,.46,.48,0)))
    (folder/(key+'.light')).write_text(json.dumps(result,separators=(',',':')))
    print(key,'done',round(time.time()-start,1),flush=True)
if __name__=='__main__':
    run(sys.argv[1])
