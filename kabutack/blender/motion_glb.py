"""Pack evaluated hard-surface pieces into a small set of indexed material draws.
Each vertex has one joint of weight 1. Rest inverse matrices, hierarchy and motion
are taken from the same pivots as the Blender armature.
"""
import base64,gzip,json,struct
import numpy as np
import bpy
from mathutils import Vector as V, Matrix as Mat
import sys
if '--b05' in sys.argv:
    from b05.rig import sockets,bones,FPS,CHAPTERS,pivot,DURATION,camera_angles
    actor='SPYDON'
elif '--b04' in sys.argv:
    from b04.rig import sockets,bones,FPS,CHAPTERS,pivot,DURATION,camera_angles
    actor='GANIRAN'
elif '--b08' in sys.argv:
    from b08.rig import sockets,bones,FPS,CHAPTERS,pivot,DURATION,camera_angles
    actor='COBRANDER'
elif '--b02' in sys.argv:
    from b02.rig import sockets,bones,FPS,CHAPTERS,pivot,DURATION,camera_angles
    actor='KUWAGIRO'
else:
    from transform import sockets,bones,FPS,CHAPTERS,pivot,DURATION
    actor='KABUTACK'
from collections import defaultdict
R=Mat.Rotation(-1.5707963267948966,3,'X')
def streams(ob,graph):
    evalob=ob.evaluated_get(graph)
    me=evalob.to_mesh()
    me.calc_loop_triangles()
    pts=np.empty(len(me.vertices)*3,'f')
    me.vertices.foreach_get('co',pts)
    ids=np.empty(len(me.loops),'i')
    me.loops.foreach_get('vertex_index',ids)
    normal=np.empty(len(me.loops)*3,'f')
    me.corner_normals.foreach_get('vector',normal)
    indices=np.empty(len(me.loop_triangles)*3,'i')
    me.loop_triangles.foreach_get('loops',indices)
    mats=np.empty(len(me.loop_triangles),'i')
    me.loop_triangles.foreach_get('material_index',mats)
    transform=ob.matrix_world
    rot=np.array(R@transform.to_quaternion().to_matrix(),dtype='f')
    m=np.array(R@transform.to_3x3(),dtype='f')
    offset=np.array(R@transform.translation,dtype='f')
    pts=pts.reshape((-1,3))@m.T+offset
    normal=normal.reshape((-1,3))@rot.T
    out=[]
    for mat in np.unique(mats):
        selected=indices.reshape((-1,3))[mats==mat].flatten()
        # Share only equal positions and corner normals, preserving sharp creases.
        values=np.hstack((pts[ids[selected]],normal[selected])).astype('<f4')
        values=np.ascontiguousarray(values)
        _,order,inv=np.unique(values.view('V24').reshape(-1),return_index=True,return_inverse=True)
        out.append((me.materials[int(mat)].name,values[order],inv.astype('i')))
    evalob.to_mesh_clear()
    return out

def geometries(groups):
    graph=bpy.context.evaluated_depsgraph_get()
    bymat=defaultdict(list)
    points=defaultdict(list)
    for ob,bind in groups.items():
        for name,v,f in streams(ob,graph):
            bymat[name].append((bind,v,f))
            points[bind].append(v[:,:3])
    # Support points in many directions for fast per-frame bounds, including the foot plane.
    dirs=np.array([(x,y,z) for x in range(-2,3) for y in range(-2,3) for z in range(-2,3) if (x,y,z)!=(0,0,0)],'f')
    support={}
    for bind,arr in points.items():
        a=np.vstack(arr)
        select=np.unique((a@dirs.T).argmax(0))
        support[bind]=a[select]@np.array(R,'f')-np.array(pivot(bind),'f')
    return bymat,support
def hero_angles(t):
    """Azimuth and elevation in radians for both the movie and the WebGL hero view."""
    if actor!='KABUTACK':return camera_angles(t)
    def step(a,b):
        u=max(0.,min(1.,(t-a)/(b-a)))
        return u*u*(3.-2.*u)
    # Finish the orbit with the body's turn. The fists stay in the same
    # projection from the first punch through landing and the held pose.
    az=-15+15*step(0,1.45)-5*step(1.7,2.9)-13*step(3.04,4.42)+18*step(5.46,7.53)
    tilt=4.5+3*step(2.72,3.94)-3*step(4.3,5.54)-1.9*step(6.28,7.53)
    return float(np.deg2rad(az)),float(np.deg2rad(tilt))

def frame_camera(samples,support,azimuths=None):
    # Smooth envelope; no animated clipping when the robot crosses the horizontal.
    keys=list(support)
    N=len(keys)
    vs=np.zeros((N,130,3),'f')
    for j,k in enumerate(keys):vs[j,:len(support[k])]=support[k]
    # Support widths over half a turn. The sign is immaterial since the
    # film is centred on the rig. A long tail must not shrink a frontal view.
    angles=np.arange(18)*np.pi/18
    axes=np.stack((np.cos(angles),np.sin(angles))).astype('f')
    widths=[]
    def envelope(pose):
        centers=np.asarray([tuple(pose[k][0]) for k in keys],'f')
        mats=np.asarray([tuple(tuple(row) for row in pose[k][1]) for k in keys],'f')
        size=np.asarray([pose[k][2] for k in keys],'f')
        a=vs@mats.transpose(0,2,1)*size[:,None,None]+centers[:,None,:]
        a=a[size>.007].reshape(-1,3)
        if azimuths is not None:
            widths.append(np.abs(a[:,:2]@axes).max(axis=0)*2)
        return a[:,2].min(),a[:,2].max(),2*np.sqrt((a[:,:2]**2).sum(1)).max()
    vals=np.asarray([envelope(p) for p in samples])
    def blur(a,n):
        taps=np.hanning(2*n+1)
        return np.convolve(np.pad(a,(n,n),mode='edge'),taps/taps.sum(),mode='valid')
    def pad(a,n):
        return np.lib.stride_tricks.sliding_window_view(np.pad(a,(n,n),mode='edge'),2*n+1).max(1)
    lo,hi,w=vals.T
    center=blur((lo+hi)*.5,14)
    h=2*np.maximum(hi-center,center-lo)
    rh=blur(pad(h,12),13)
    rw=blur(pad(w,9),10)
    if widths:
        smoothed=np.array([blur(pad(row,11),12) for row in np.asarray(widths).T]).T
        azimuths.extend([[round(i/FPS,5)]+[round(float(x),5) for x in row] for i,row in enumerate(smoothed)])
    return [[round(i/FPS,5),round(float(c),5),round(float(height),5),round(float(width),5),round(float(low),5)] for i,(c,height,width,low) in enumerate(zip(center,rh,rw,lo))]

def write(path,samples,bymat,cam,azimuths=None):
    blob=bytearray()
    nodes=[];accessors=[];views=[];mats=[];parts=[]
    anim={'name':'Super Change','samplers':[],'channels':[]}
    def add(arr,kind='VEC3',component=5126,limits=False):
        dt={5126:'<f4',5123:'<u2',5125:'<u4',5121:'u1'}[component]
        a=np.asarray(arr,dtype=dt)
        while len(blob)%4:blob.append(0)
        views.append(dict(buffer=0,byteOffset=len(blob),byteLength=a.nbytes))
        blob.extend(a.tobytes())
        acc=dict(bufferView=len(views)-1,componentType=component,count=len(a),type=kind)
        if limits:acc.update(min=np.atleast_1d(a.min(0)).tolist(),max=np.atleast_1d(a.max(0)).tolist())
        accessors.append(acc)
        return len(accessors)-1
    ticks=add([i/FPS for i in range(len(samples))],'SCALAR',limits=True)
    index={k:i for i,k in enumerate(bones)}
    bindpose=[]
    for k,(parent,p,tail,hidden) in bones.items():
        node=dict(name=k,extras={'hideRig':hidden,'tail':list(R@(tail-p))})
        times=[i for i,m in enumerate(samples) if m[sockets.get(k,k)][2]>.048]
        if k=='N.Shell' and 'N.Barrel' in bones:times=[i for i,m in enumerate(samples) if m['N.Barrel'][2]>.048]
        if k=='S.Waist' and 'S.Cowl' in bones:times=[i for i,m in enumerate(samples) if m['S.Cowl'][2]>.048]
        node['extras']['active']=[times[0]/FPS,times[-1]/FPS] if times else [-1,-1]
        nodes.append(node)
        if parent:nodes[index[parent]].setdefault('children',[]).append(index[k])
        bindpose.append(np.array(Mat.Translation(-(R@p))).T.ravel())
        loc=[];rot=[];scale=[]
        last=None
        for pose in samples:
            t,q,s=pose[k]
            if parent:
                a,b,c=pose[parent]
                t=b.transposed()@(t-a)/c;q=b.transposed()@q;s/=c
            g=(R@q@R.transposed()).to_quaternion().normalized()
            if last is not None and g.dot(last)<0:g.negate()
            last=g
            loc.append(tuple(R@t));rot.append([g.x,g.y,g.z,g.w]);scale.append([s,s,s])
        for channel,arr,typ in [('translation',loc,'VEC3'),('scale',scale,'VEC3'),('rotation',rot,'VEC4')]:
            node[channel]=list(arr[0])
            v=np.asarray(arr,'f')
            if np.abs(v-v[0]).max()<.000004:continue
            anim['channels'].append({'target':dict(node=index[k],path=channel),'sampler':len(anim['samplers'])})
            anim['samplers'].append(dict(input=ticks,output=add(v,typ),interpolation='LINEAR'))
    invmat=add(bindpose,'MAT4')
    for name,draws in bymat.items():
        m=bpy.data.materials[name];color=list(m.diffuse_color)
        bs=m.node_tree.nodes.get('Principled BSDF')
        coat=float(bs.inputs['Coat Weight'].default_value)
        mat=dict(name=name,pbrMetallicRoughness=dict(baseColorFactor=color,metallicFactor=m.metallic,roughnessFactor=m.roughness),doubleSided=True)
        if coat:mat.update(extensions={'KHR_materials_clearcoat':dict(clearcoatFactor=coat,clearcoatRoughnessFactor=.17)})
        intensity=bs.inputs['Emission Strength'].default_value
        if intensity and actor!='KABUTACK':
            mat['emissiveFactor']=[q*intensity for q in bs.inputs['Emission Color'].default_value[:3]]
        mats.append(mat)
        pts=[];inds=[];joints=[];cnt=0
        for key,v,f in draws:
            pts.append(v);inds.append(f+cnt)
            joints.extend([index[key]]*len(v));cnt+=len(v)
        v=np.vstack(pts)
        joints4=np.zeros((cnt,4),'u2');joints4[:,0]=joints
        weights=np.zeros((cnt,4),'f');weights[:,0]=1
        attrib=dict(POSITION=add(v[:,:3],limits=True),NORMAL=add(v[:,3:]),JOINTS_0=add(joints4,'VEC4',5123),WEIGHTS_0=add(weights,'VEC4'))
        parts.append(dict(attributes=attrib,indices=add(np.concatenate(inds),'SCALAR',5125 if cnt>65535 else 5123),material=len(mats)-1))
    nodes.append(dict(name=actor,mesh=0,skin=0))
    asset={'asset':{'version':'2.0','generator':actor+' / Blender rigid skin'},'extensionsUsed':['KHR_materials_clearcoat'],
      'scene':0,'scenes':[dict(name='Super Change',nodes=[0,len(nodes)-1],extras={'cameraPath':cam,'heroPath':[[t,*hero_angles(t)] for t,*_ in cam],'chapters':CHAPTERS})],
      'nodes':nodes,'meshes':[dict(name=actor,primitives=parts)],'materials':mats,'animations':[anim],
      'skins':[dict(name=actor+' Rig',joints=list(index.values()),inverseBindMatrices=invmat,skeleton=0)],
      'bufferViews':views,'accessors':accessors,'buffers':[dict(byteLength=len(blob))]}
    if azimuths:asset['scenes'][0]['extras']['widthPath']=azimuths
    data=json.dumps(asset,separators=(',',':')).encode()
    data+=b' '*(-len(data)%4);blob.extend(b'\0'*(-len(blob)%4))
    raw=struct.pack('<4sIII4s',b'glTF',2,28+len(data)+len(blob),len(data),b'JSON')+data+struct.pack('<I4s',len(blob),b'BIN\0')+blob
    path.write_bytes(raw)
    path.with_suffix('.js').write_text('window.KABU.change="'+base64.b64encode(gzip.compress(raw,5,mtime=0)).decode()+'";\n',encoding='ascii')
    (path.parent/'chapters.js').write_text('window.CHAPTERS='+json.dumps(CHAPTERS,ensure_ascii=False)+';\n',encoding='utf8')
    print('Packed',len(raw),len(bones),'joints',len(parts),'materials',len(anim['channels']),'tracks',flush=True)

