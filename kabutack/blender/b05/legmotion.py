"""The same pin and castings serve as a gripper, then a boot after inversion.
All pose matrices are in Frame space (upright normal suit, millimetres).
"""
from math import sin, cos, pi, atan2, hypot, radians
from mathutils import Vector as V, Matrix as M

X=V((1,0,0));Y=V((0,1,0));Z=V((0,0,1))
I=M.Identity(3)
REF=M.Diagonal((-1,1,1))
FLIP=M.Diagonal((-1,1,-1))
H=V((-144,0,1010))
K=V((-240,-38,640))
A=V((-339,0,130))
U=(H-K).length
L=(K-A).length
PIVOTS={'Socket':H,'Thigh':K,'Knee':K,'Shin':K,'Plate':A,'Foot':A,'Heel':A}
def rx(a):return M.Rotation(a,3,'X')
def ry(a):return M.Rotation(a,3,'Y')
def rz(a):return M.Rotation(a,3,'Z')
def align(v):
    return ry(atan2(v.x,v.z))@rx(-atan2(v.y,hypot(v.x,v.z)))
def register(bone):
    for side,ref in (('.L',I),('.R',REF)):
        for name,parent,tip in [('Socket','Frame',H-126*Z),('Thigh','Socket',H),('Knee','Thigh',K-128*Y),
                ('Shin','Knee',A),('Plate','Shin',K),('Foot','Plate',A-298*Y),('Heel','Plate',A+196*Y)]:
            ancestor=parent if parent=='Frame' else 'Leg.'+parent+side
            bone('Leg.'+name+side,ancestor,ref@PIVOTS[name],ref@tip,name in ('Socket','Knee'))

def assign(ob,hero):
    return ob['part'] if hero else None

def ease(t,a,b):
    x=min(1,max(0,(t-a)/(b-a)))
    return x*x*(3-2*x)
def track(t,keys):
    a,p=keys[0]
    for b,q in keys[1:]:
        if t<=b:return V(p).lerp(V(q),ease(t,a,b))
        a,p=b,q
    return V(p)

def sample(t):
    e=lambda a,b:ease(t,a,b)
    out={}
    for s,b,mirror in ((1,'.L',I),(-1,'.R',REF)):
        q=e(2.54,4.29)
        leg=e(2.62,4.57)
        # The short arm slides out along the leg guide before the hip turns inward.
        anchor=V((217,0,1160)).lerp(FLIP@H+Z*2380,q)
        upper=track(t,[(0,(192,-45,-140)),(.59,(182,-145,-102)),(1.12,(234,-47,20)),
            (1.72,(234,1,63)),(2.46,(156,-26,210)),(2.88,(164,-42,238)),
            (3.58,(139,-53,336)),(4.36,FLIP@(K-H))])
        lower=track(t,[(0,(175,-155,-405)),(.59,(105,-365,-186)),(1.16,(369,-199,-60)),
            (1.83,(419,-65,87)),(2.43,(232,-24,413)),(2.81,(189,-24,420)),
            (3.52,(138,5,450)),(4.01,(103,45,480)),(4.41,FLIP@(A-K))])
        u=align(-upper)@rz(-.10*leg)
        v=align(-lower)@rz(-.28*leg)
        knee=anchor+upper.normalized()*(242+(U-242)*leg)
        size=.837+.163*e(2.77,4.19)
        wrist=knee+lower.normalized()*(L*size)
        def part(name,p,r,k=1):
            out['Leg.'+name+b]=(mirror@p,mirror@r@mirror,k)
        part('Socket',anchor,u,.729+.271*leg)
        part('Thigh',knee,u,.756+.244*leg)
        part('Knee',knee,v,size)
        part('Shin',knee,v,size)
        part('Plate',wrist,v,size)
        # The front jaw becomes the instep, the smaller opposing jaw becomes the heel.
        roll=e(2.82,3.94)
        grip=sin(pi*e(.17,1.08))
        shoe=v@rz(1.57*(1-roll))
        shoe=shoe.to_quaternion().slerp((FLIP@rz(-.405)).to_quaternion(),e(3.33,4.52)).to_matrix()
        open_=e(3.20,4.12)
        lock=sin(pi*e(4.12,4.43))
        toe=radians((1-open_)*(91+6*grip)+2.8*lock)
        heel=radians((1-open_)*(91+8*grip)+2.2*lock)
        # The guides move apart as the two padded soles face each other.
        # Retraction into the greave protects both toe and heel hinges.
        for key,angle,factor in [('Foot',toe, .666),('Heel',-heel,.912)]:
            radius=factor+(1-factor)*open_
            shift=-176*sin(angle)*radius
            offset=shoe@V((0,shift,-65*(1-open_)))
            part(key,wrist+offset,shoe@rx(angle),radius)
    return out

