"""python blender/gait.py. CMU clip 35_01 (walking) -> assets/gait.json.

Two strides are cut out, averaged and closed into one loop of 48 frames. All
lengths are in leg lengths, all angles in radians, body axes: +z ahead, +x to
the left hand, +y up. Ankles are stored against a point moving at constant
speed, so a planted foot stays where it is when the game moves the body."""
import json,struct,numpy as np
from pathlib import Path
R=Path(__file__).resolve().parents[1]
def load(p):
    b=Path(p).read_bytes();n=struct.unpack('<I',b[12:16])[0];j=json.loads(b[20:20+n]);data=b[28+n:]
    def acc(i):
        a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];k={'SCALAR':1,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']]
        return np.frombuffer(data,np.float32,a['count']*k,v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,k)
    N=j['nodes'];par={c:i for i,x in enumerate(N) for c in x.get('children',[])};A=j['animations'][0];t=acc(A['samplers'][0]['input'])[:,0];F=len(t)
    T=[np.tile(np.array(x.get('translation',[0,0,0.])),(F,1)) for x in N];Q=[np.tile(np.array(x.get('rotation',[0,0,0,1.])),(F,1)) for x in N]
    for c in A['channels']:
        s=A['samplers'][c['sampler']];v=acc(s['output']);tt=acc(s['input'])[:,0];k=c['target']['node'];w=np.stack([np.interp(t,tt,v[:,q]) for q in range(v.shape[1])],1)
        if c['target']['path']=='translation':T[k]=w
        elif c['target']['path']=='rotation':Q[k]=w/np.linalg.norm(w,axis=1,keepdims=True)
    def M(q):
        x,y,z,w=q.T;return np.stack([1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w),2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w),2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)],1).reshape(-1,3,3)
    W={}
    def world(i):
        if i not in W:
            r=M(Q[i])
            if i in par:pr,pp=world(par[i]);W[i]=(pr@r,pp+np.einsum('fij,fj->fi',pr,T[i]))
            else:W[i]=(r,T[i])
        return W[i]
    return {x['name']:world(i)[1] for i,x in enumerate(N)}
P=load(R/'.cache/survey/35_01-walk_skeleton.glb')
unit=lambda v:v/np.linalg.norm(v,axis=-1,keepdims=True)
leg=np.linalg.norm(P['lfemur']-P['ltibia'],axis=1)[0]+np.linalg.norm(P['ltibia']-P['lfoot'],axis=1)[0]
# Straighten the walking direction to +z.
go=P['root'][-1]-P['root'][0];a=np.arctan2(go[0],go[2]);C=np.array([[np.cos(a),0,-np.sin(a)],[0,1,0],[np.sin(a),0,np.cos(a)]])
P={k:v@C.T for k,v in P.items()}
F=len(P['root']);s=(P['lfoot']-P['rfoot'])[:,2]
# Period from the best self-match, start at left heel strike (foot furthest ahead).
best=min(range(58,76),key=lambda n:np.abs(s[n:]-s[:-n]).mean());start=int(np.argmax(s[20:20+best]))+20
print('period',best,'start',start,'leg',leg)
speed=np.polyfit(np.arange(F),P['root'][:,2],1);line=np.polyval(speed,np.arange(F));midx=np.polyval(np.polyfit(np.arange(F),P['root'][:,0],1),np.arange(F))
floor=min(P['ltoes'][:,1].min(),P['rtoes'][:,1].min())
def frame(f):
    """Everything of one moment as a flat row, sampled between frames."""
    g=lambda n:np.array([np.interp(f,np.arange(F),P[n][:,k]) for k in range(3)])
    o=np.array([np.interp(f,np.arange(F),midx),floor,np.polyval(speed,f)]);root=g('root');hip=g('lfemur')-g('rfemur');sh=g('lhumerus')-g('rhumerus');up=g('thorax')-root;hd=g('head_end')-g('lowerneck')
    row=[*((root-o)/leg),np.arctan2(-hip[2],hip[0]),np.arctan2(hip[1],np.hypot(hip[0],hip[2])),np.arctan2(-sh[2],sh[0]),np.arctan2(sh[1],np.hypot(sh[0],sh[2])),np.arctan2(up[2],up[1]),np.arctan2(-up[0],up[1]),np.arctan2(hd[2],hd[1])]
    for q in 'lr':
        an,kn,hp,toe=g(q+'foot'),g(q+'tibia'),g(q+'femur'),g(q+'toes');d=toe-an
        row+=[*((an-o)/leg),np.arctan2(-d[1],d[2]),*unit(kn-(an+hp)/2)]
        row+=[*unit(g(q+'radius')-g(q+'humerus')),*unit(g(q+'wrist')-g(q+'radius'))]
    return np.array(row)
K=48;have=[]
for off in (0,best):
    for k in range(K):pass
    if start+off+best<=F+4:have.append(np.array([frame(min(F-1,start+off+best*k/K)) for k in range(K)]))
if start-best>=-4:have.append(np.array([frame(max(0,start-best+best*k/K)) for k in range(K)]))
print('strides used',len(have));m=np.mean(have,0)
# Mirror image half a stride later: removes most of the limp of a single take.
def mirror(r):
    r=r.copy();head=r[:,:10].copy();head[:,[0,3,4,5,6,8]]*=-1;L,Rr=r[:,10:23].copy(),r[:,23:36].copy()
    for q in (L,Rr):q[:,[0,4,7,10]]*=-1
    return np.concatenate([head,Rr,L],1)
m=.55*m+.45*np.roll(mirror(m),K//2,0)
# Close the loop: smooth in the frequency domain, six harmonics are plenty.
f=np.fft.rfft(m,axis=0);f[7:]=0;m=np.fft.irfft(f,K,axis=0)
for c in (0,3,4,5,6,8):m[:,c]-=m[:,c].mean()
stride=speed[0]*best/leg;print('stride in leg lengths',stride,'m',stride*leg)
print('stance slip', [round(float(np.ptp(m[:20,c]+stride*np.arange(20)/K)),4) for c in (12,)])
print('ankle height L',m[::4,11].round(3),'\nknee',m[::8,14:17].round(2),'\nfoot pitch',m[::4,13].round(2),'\npelvis',m[::8,1:7].round(3),'\nupper arm L',m[::8,17:20].round(2),'fore',m[::8,20:23].round(2))
json.dump({'stride':round(float(stride),4),'frames':m.round(4).tolist()},open(R/'assets/gait.json','w'),separators=(',',':'))
