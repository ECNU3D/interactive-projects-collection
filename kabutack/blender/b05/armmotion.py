"""Spydon. The load-bearing legs become arms during the inversion.
All motion is relative to the unturned shell, in millimetres.
"""
from math import radians, sin, pi
from mathutils import Vector as V, Matrix as M
from b08 import fingers
X=V((1,0,0));Y=V((0,1,0));Z=V((0,0,1))
I=M.Identity(3)
REFLECT=M.Diagonal(V((-1,1,1)))
FLIP=M.Diagonal(V((-1,1,-1)))
def rx(d):return M.Rotation(radians(d),3,'X')
def ry(d):return M.Rotation(radians(d),3,'Y')
def rz(d):return M.Rotation(radians(d),3,'Z')
PREFIX='Arm.'
# Aligned neutral frames allow the boot, cuff, doors and knuckles to pivot independently.
H=V((178,0,682))
E=H-Z*248
W=E-Z*353
HAND=M.Diagonal(V((1,-1,-1)))
PIVOTS={'Mount':H,'Upper':H,'Fore':E,'Boot':W,'Wrist':W}
PARENTS={'Mount':('Frame',H-X*94),'Upper':('Mount',E),'Fore':('Upper',W),
         'Boot':('Fore',W-Y*163),'Wrist':('Fore',W-Z*64)}
for name,s in [('DoorA',1),('DoorB',-1)]:
    PIVOTS[name]=E-Z*82+X*(76*s)
    PARENTS[name]=('Fore',PIVOTS[name]-Z*208)
for stem,points,_ in fingers.chains(W,HAND):
    prior='Wrist'
    for i,(a,b) in enumerate(zip(points,points[1:]),1):
        key=stem+'.'+str(i)
        PIVOTS[key]=a;PARENTS[key]=(prior,b)
        prior=key

def register(bone):
    for side,mirror in (('.L',I),('.R',REFLECT)):
        for key,(parent,tail) in PARENTS.items():
            ancestor=parent if parent=='Frame' else PREFIX+parent+side
            bone(PREFIX+key+side,ancestor,mirror@PIVOTS[key],mirror@tail,
                 key.startswith(('Mount','Digit','Thumb','Boot')))

def assign(ob,hero):
    k=ob['part']
    assert k.startswith(PREFIX) and k[len(PREFIX):-2] in PIVOTS,k
    return k if hero else None

def e(t,a,b):
    q=max(0.,min(1.,(t-a)/(b-a)))
    return q*q*(3-2*q)

def path(t,keys):
    a,p=keys[0]
    for b,q in keys[1:]:
        if t<=b:return V(p).lerp(V(q),e(t,a,b))
        a,p=b,q
    return V(p)
def sweep(angles):
    roll,pitch,twist=angles
    return ry(-roll)@rx(-pitch)@rz(twist)

def half(t,sign=1):
    # Side names follow the short form. Its right foot is the extended left hand.
    high=sign<0
    a=t-(0.057 if high else 0.)
    opening=e(a,2.46,3.76)
    curl=e(a,2.82,3.55)
    lift=e(t,1.08,2.32)
    pull=e(t,6.28,7.24)-e(t,7.36,7.92)
    show=e(t,7.9,8.5)-e(t,9.04,9.73)
    sh=H.lerp(V((282,0,765)),opening)
    sh+=V((16,-79,11))*sin(pi*opening)
    sh+=V((10,-35,7))*pull+V((12,-34,5))*show
    U=path(a,[(0,(27.30,8.842,0)),(1.07,(27.30,8.842,0)),(1.65,(37,10,3)),
        (2.46,(37,0,0)),(2.97,(89,18,12)),(3.29,(121,18,12)),(3.9,(137,12,5)),
        (4.55,(146,13,4)),(5.63,(138,13,3)),(6.32,(141,14,5)),(7.18,(125,25,8)),
        (7.37,(125,25,8)),(7.81,(161,8,0)),(8.5,(126,20,11) if high else (142,15,4)),
        (9.04,(126,20,11) if high else (142,15,4)),(9.68,(156,11,0))])
    F=path(a,[(0,(5.822,-6.114,64)),(1.07,(5.822,-6.114,64)),(1.64,(16,5,43)),
        (2.44,(20,1,27)),(2.95,(87,11,40)),(3.33,(102,31,62)),(3.97,(126,48,125)),
        (4.52,(143,41,143)),(5.67,(130,43,136)),(6.31,(135,39,140)),
        (7.18,(58,47,123)),(7.37,(58,47,123)),(7.81,(168,22,165)),
        (8.49,(39,46,123) if high else (69,52,129)),
        (9.04,(39,46,123) if high else (69,52,129)),(9.68,(162,35,166))])
    u=sweep(U);f=sweep(F)
    initialK=V((290,-38,465));initialA=V((326,0,112))
    v0=(initialK-H).normalized()
    v1=(initialA-initialK).normalized()
    blend=e(a,1.07,1.43)
    u=(-Z).rotation_difference(v0).slerp(u.to_quaternion(),blend).to_matrix() if blend<1 else u
    if blend<1:
        start=(-Z).rotation_difference(v1).to_matrix()@rz(64)
        f=start.to_quaternion().slerp(f.to_quaternion(),blend).to_matrix()
    k0=(initialK-H).length/248
    k1=(initialA-initialK).length/353
    su=k0+(1.09-k0)*opening
    sf=k1+(.753-k1)*opening
    el=sh-u@Z*(248*su)
    end=el-f@Z*(353*sf)
    out={'Mount':(sh,I,1.),'Upper':(sh,u,su),'Fore':(el,f,sf)}
    # The foot turns into the ankle opening before the glove comes through.
    fold=e(a,2.27,3.08)
    boot=rz(58).to_quaternion().slerp(f.to_quaternion(),lift).to_matrix()
    out['Boot']=(end+f@V((0,22*fold,149*fold)),boot@rx(-83*fold),1-.59*fold)
    spread=e(a,2.73,3.5)
    for name,s in [('DoorA',1),('DoorB',-1)]:
        hinge=el+f@((PIVOTS[name]-E)*sf)
        out[name]=(hinge,f@ry(-s*spread*(9 if s==1 else 8)),sf)
    palm=end+f@V((0,-8,-25+(1-curl)*174))
    orient=sweep((F.x-12*show,F.y-29*show,F.z+12-36*show))
    scale=.78+.57*curl
    out['Wrist']=(palm,orient,scale)
    ext=.82*(e(a,3.37,3.92)-e(a,4.26,4.96))+.83*pull+.995*show
    out.update(fingers.sample(W,HAND,palm,orient,scale,ext,1.4+.62*show))
    return out

def sample(t):
    out={}
    for sign,side,mirror in ((1,'.L',I),(-1,'.R',REFLECT)):
        for key,(p,r,k) in half(t,sign).items():
            out[PREFIX+key+side]=(mirror@p,mirror@r@mirror,k)
    return out
