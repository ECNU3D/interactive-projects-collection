"""Mirrored fist check for Kabutack rigid GLBs. Run with Python, NumPy and SciPy.
All visible frames (plus halfway samples) check wrist centres, digit centres and
knuckle-line angles. Sample poses also check actual skinned vertex positions
joint by joint. Authoring or engine output can be passed as the first argument.
"""
from pathlib import Path
import json, struct, sys
import numpy as np
from scipy.spatial.transform import Rotation
from scipy.spatial import cKDTree

model=Path(sys.argv[1]) if len(sys.argv)>1 else Path(__file__).resolve().parents[2]/'review/models/change.glb'
data=model.read_bytes()
size=struct.unpack_from('<I',data,12)[0]
g=json.loads(data[20:20+size])
payload=data[28+size:]

def read(i):
    ac=g['accessors'][i]; vw=g['bufferViews'][ac['bufferView']]
    typ={5126:'<f4',5123:'<u2',5121:'u1'}[ac['componentType']]
    n={'SCALAR':1,'VEC3':3,'VEC4':4,'MAT4':16}[ac['type']]
    assert 'byteStride' not in vw
    return np.frombuffer(payload,typ,count=n*ac['count'],offset=vw.get('byteOffset',0)+ac.get('byteOffset',0)).reshape(-1,n)

skin=g['skins'][0]; joints=skin['joints']
nodes=[g['nodes'][i] for i in joints]
id_for={node['name']:k for k,node in enumerate(nodes)}
parent={joints.index(c):p for p,n in enumerate(nodes) for c in n.get('children',[]) if c in joints}
an=g['animations'][0]
t=read(an['samplers'][0]['input']).ravel().astype(float)
times=np.empty(t.size*2-1)
times[::2]=t
times[1::2]=(t[:-1]+t[1:])/2.
attr={key:np.tile([n[key] for n in nodes],(len(times),1,1)) for key in ('translation','rotation','scale')}
for c in an['channels']:
    j=joints.index(c['target']['node'])
    key=c['target']['path']
    sam=an['samplers'][c['sampler']]
    assert sam['interpolation']=='LINEAR' and np.allclose(t,read(sam['input']).ravel())
    v=read(sam['output']).astype(float); dst=attr[key][:,j,:]
    dst[::2]=v
    nxt=v[1:].copy()
    if key=='rotation':
        nxt[np.sum(nxt*v[:-1],axis=1)<0]*=-1
    dst[1::2]=(v[:-1]+nxt)/2.
world=np.zeros((len(times),len(nodes),4,4))
world[:,:,:3,3]=attr['translation']
world[:,:,3,3]=1
world[:,:,:3,:3]=Rotation.from_quat(attr['rotation'].reshape(-1,4)).as_matrix().reshape(len(times),len(nodes),3,3)*attr['scale'][:,:,None,:]
for j in range(len(nodes)):
    if j in parent:
        assert parent[j]<j
        world[:,j]=world[:,parent[j]]@world[:,j]
inverse=read(skin['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1)
mats=world@inverse
pts=[]; ids=[]
for p in g['meshes'][0]['primitives']:
    a=p['attributes']
    assert np.allclose(read(a['WEIGHTS_0'])[:,0],1)
    pts.append(read(a['POSITION']))
    ids.append(read(a['JOINTS_0'])[:,0])
pts=np.vstack(pts); ids=np.concatenate(ids)
mirror=np.array([-1.,1,1])
def unit(x):
    return x/np.linalg.norm(x,axis=-1,keepdims=True)

def pair(form, sample):
    def bone(name): return id_for[form+'.'+name]
    labels=['Hand']+['Digit%d.%d'%(i,k) for i in range(1,5) for k in range(1,5)]+['Thumb.%d'%i for i in range(1,4)]
    root=world[:,id_for['Master']]
    active=[]; poses=[]; cloud=[]
    for side in ('.L','.R'):
        fore=world[:,bone('Fore'+side)]
        orient=fore[:,:3,:3]/np.linalg.norm(fore[:,:3,:3],axis=1,keepdims=True)
        joint=[bone(k+side) for k in labels]
        piv=world[:,:,:3,3][:,joint]
        w=piv[:,0,:]
        factor=mirror if side=='.R' else np.ones(3)
        rel=((piv-w[:,None,:])@orient)*factor
        wrist=np.einsum('ti,tij->tj',w-root[:,:3,3],root[:,:3,:3])*factor
        active.append(np.linalg.norm(world[:,joint[0],:3,0],axis=1)>.048)
        poses.append((wrist,rel))
        clouds={}
        for a in sample:
            f=np.argmin(abs(times-a)); point_sets=[]
            for k in joint:
                v=pts[ids==k]
                if not len(v):continue
                m=mats[f,k]
                transformed=(v@m[:3,:3].T+m[:3,3]-w[f])@orient[f]*factor
                point_sets.append(transformed)
            clouds[f]=point_sets
        cloud.append(clouds)
    assert np.array_equal(active[0],active[1])
    visible=np.flatnonzero(active[0])
    (w1,r1),(w2,r2)=poses
    def err(x,y):return np.linalg.norm(x-y,axis=-1)*1000
    line=lambda r:unit(r[:,1]-r[:,13]) # little knuckle toward index knuckle
    angle=np.degrees(np.arccos(np.clip((line(r1)*line(r2)).sum(axis=1),-1,1)))
    wr=err(w1,w2); finger=err(r1,r2)
    print(form,'active samples',len(visible),'max wrist %.5f mm, finger %.5f mm, knuckle roll %.5f deg'%(wr[visible].max(),finger[visible].max(),angle[visible].max()))
    valid=max(wr[visible].max(),finger[visible].max())<.1 and angle[visible].max()<.1
    print('Time     Knuckle roll   Thumb root   Finger max   Mesh max')
    for f,meshes in cloud[0].items():
        assert f in visible
        worst=0.
        for a,b in zip(meshes,cloud[1][f],strict=True):
            d=max(cKDTree(a).query(b)[0].max(),cKDTree(b).query(a)[0].max())
            worst=max(worst,d*1000.)
        print('%5.2f s  %9.5f deg  %8.4f mm  %8.4f mm  %8.4f mm'%(times[f],angle[f],finger[f,17],finger[f].max(),worst))
        valid=valid and worst<.1
    return valid

def check_projection():
    # A mirrored mesh can still show one palm and one back in an oblique shot.
    # Check the authored shot in glTF space (+Z front) from the fist raise on.
    scene=g['scenes'][g.get('scene',0)]
    path=np.asarray(scene['extras']['heroPath'])
    start=dict((label,t) for t,label in scene['extras']['chapters'])['举拳锁定']
    take=times>=start
    az,tilt=[np.interp(times[take],path[:,0],path[:,k]) for k in (1,2)]
    a,b=np.sin(az),np.cos(az)
    c,d=np.sin(tilt),np.cos(tilt)
    right=np.stack([b,np.zeros_like(a),-a],axis=1)
    up=np.stack([-a*c,d,-b*c],axis=1)
    def screen(side):
        ids=[i for name,i in id_for.items()
             if name.startswith(('S.Hand.','S.Digit','S.Thumb.')) and name.endswith(side)]
        points=world[take,:,:3,3][:,ids,:]-world[take,id_for['Master'],None,:3,3]
        return points@np.stack([right,up],axis=2)
    deviation=screen('.L')-screen('.R')*[-1,1]
    maximum=np.linalg.norm(deviation,axis=-1).max()*1000
    print('Projected hands from %.2f s: max mirror error %.5f mm'%(start,maximum))
    return maximum<.1

def check_kuwagiro():
    # B02 has one continuous pair of hands. During the salute one arm folds
    # independently, so check the geometry in forearm space throughout.
    left=[k for k in id_for if k.startswith(('Wrist.', 'Digit', 'Thumb.')) and k.endswith('.L')]
    assert len(left)==20 and len(times)==601
    local=[]
    for side in ('.L','.R'):
        joints=[id_for[k[:-2]+side] for k in left]
        fore=world[:,id_for['Fore'+side]]
        rot=fore[:,:3,:3]/np.linalg.norm(fore[:,:3,:3],axis=1,keepdims=True)
        offsets=world[:,:,:3,3][:,joints]-world[:,id_for['Wrist'+side],None,:3,3]
        local.append((offsets@rot)*(mirror if side=='.R' else 1))
    err=np.linalg.norm(local[0]-local[1],axis=-1).max()*1000
    print('Kuwagiro local finger error %.5f mm'%err)
    assert err<.1
    def transform(key,f):
        i=id_for[key]; m=mats[f,i]
        v=pts[ids==i]
        assert len(v)>0
        return v@m[:3,:3].T+m[:3,3]
    # Keep a small air gap on the punch and no overlap at contact.
    f=np.argmin(abs(times-1.2))
    a,b=[np.vstack([transform(k[:-2]+s,f) for k in left]) for s in ('.L','.R')]
    gap=1000*cKDTree(a).query(b)[0].min()
    print('Knuckle gap %.5f mm'%gap)
    assert gap<1.0 and a[:,0].min()>=b[:,0].max()-.0001
    path=np.array(g['scenes'][0]['extras']['heroPath'])
    assert np.allclose(path[path[:,0]>=9.6,1],0)
    for second in (0,7.65,9.65,10):
        f=np.argmin(abs(times-second))
        worst=0
        for k in left+['Upper.L','Pad.L','N.Cuff.L' if second==0 else 'S.Cuff.L']:
            a,b=transform(k,f),transform(k[:-2]+'.R',f)*mirror
            worst=max(worst,cKDTree(a).query(b)[0].max()*1000)
        print('%.2f s  arm mesh mirror error %.5f mm'%(second,worst))
        assert worst<.1
    # Small parent scales can produce spurious excursions between baked keys.
    middle=world[1::2,:,:3,3]
    endpoints=(world[2::2,:,:3,3]+world[:-2:2,:,:3,3])/2
    assert np.linalg.norm(middle-endpoints,axis=-1).max()<.005

print(model)
if 'Wrist.L' in id_for and 'S.Antler.L' in id_for:
    check_kuwagiro()
    print('PASS')
    sys.exit(0)
normal=pair('N',[0,1.5])
super_form=pair('S',[6.1,7.2,8.55,9.27,10])
symmetric=normal and super_form and check_projection()
print('PASS' if symmetric else 'FAIL')
sys.exit(0 if symmetric else 1)

