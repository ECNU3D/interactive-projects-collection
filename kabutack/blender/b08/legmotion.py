"""B08. Mirrored IK for planted feet and two independent telescopic kicks.
Coordinates in millimetres. All bind frames are the extended (super) pose.
"""
from math import pi, sin, cos, sqrt, atan2, hypot
from mathutils import Vector as V, Matrix as Mat

Z=V((0,0,1))
I=Mat.Identity(3)
H=V((165,0,1060))
K=V((240,-27,634))
A=V((302,0,141))
N=V((178,0,711))
B=V((360,0,141))
U=(H-K).length
L=(K-A).length
U0=510.
L0=91.
def rx(a):return Mat.Rotation(a,3,'X')
def ry(a):return Mat.Rotation(a,3,'Y')
def rz(a):return Mat.Rotation(a,3,'Z')
def axes(v,yaw):
    w=v.normalized()
    y=w.cross(V((1,0,0))).normalized()
    return Mat((y.cross(w),y,w)).transposed()@rz(yaw)
def mirror(p,s):
    return V((p[0]*s,p[1],p[2]))
def e(t,a,b):
    f=min(1,max(0,(t-a)/(b-a)))
    return f*f*(3-2*f)
def pulse(t,a,b,c,d):return e(t,a,b)-e(t,c,d)
def height(t):
    return (349*e(t,5.65,6.09)-18*pulse(t,4.15,4.33,4.36,4.58)
          -23*pulse(t,7.11,7.25,7.28,7.55))
def origin(t):
    return V((65*pulse(t,4.16,4.71,5.18,5.78)-65*pulse(t,5.66,6.06,6.78,7.42),0,711+height(t)))

def anchors(s):
    return {k:mirror(p,s) for k,p in (
        ('Thigh',H),('Socket',H),('Shin',K),('Barrel',A),
        ('Plate',A),('Cuff',A),('Foot',A))}

def register(bone):
    bone('Leg.Hip','Master',Z*1060,Z*1142)
    for s,side in ((1,'.L'),(-1,'.R')):
        bind=anchors(s)
        for name,parent,point in [
            ('Thigh','Hip',K),('Socket','Hip',H+Z*52),('Shin','Thigh',A),
            ('Barrel','Shin',A+Z*230),('Plate','Shin',A+Z*331),
            ('Foot','Shin',A+V((0,-200,-83))),('Cuff','Foot',A+Z*115)]:
            p=bind[name]
            bone('Leg.'+name+side,'Leg.'+parent+('' if parent=='Hip' else side),p,mirror(point,s),name not in ('Thigh','Shin','Foot'))

def assign(ob,hero):
    return ob['part'] if hero else None

def stance(h,a,u,l,s):
    # Bend the knee forwards. The support leg compensates for the weight shift.
    axis=(a-h).normalized()
    d=(a-h).length
    f=(d*d+u*u-l*l)/(2*d)
    phi=atan2(-axis.y,-axis.z)
    flare=V((s*.424,-cos(phi),sin(phi)))
    bend=(flare-axis*flare.dot(axis)).normalized()
    return h+axis*f+bend*sqrt(max(0,u*u-f*f))

def sample(t):
    body=origin(t)
    out={'Leg.Hip':(body,I,1.)}
    for s,b in ((1,'.L'),(-1,'.R')):
        # Right foot first, left foot just after the rising weight transfer.
        j=t if s==-1 else t-1.48
        swing=pulse(j,4.30,4.96,5.18,5.65 if s<0 else 5.76)
        extend=e(j,4.84,5.18)
        unfurl=e(j,5.10,5.55)
        yaw=.379+.051*e(j,4.4,5.55)
        h=body+V((s*(178-13*e(t,5.55,6.06)),0,0))
        u=U0+(U-U0)*e(j,4.68,5.25)
        l=L0+(L-L0)*extend
        foot=mirror(B.lerp(A,e(j,4.43,5.41)),s)
        reach=u+l
        direction=V((s*.34,-.916,-.211)).normalized()
        # Lift on a forward arc, then plant at the exact new support point.
        # Standing up on the first leg also lifts the short, folded second leg.
        dst=min(reach-1.2,(foot-h).length)
        span=dst+(reach-2-dst)*swing**2
        arc=(foot-h).normalized().slerp(direction,swing)
        arc.x+=s*.135*sin(pi*swing)
        arc.normalize()
        a=h+arc*span
        clearance=141+210*swing
        if a.z<clearance:
            v=V((arc.x,arc.y,0)).normalized()
            a=h+v*sqrt(max(0,span**2-(clearance-h.z)**2))
            a.z=clearance
        k=stance(h,a,u,l,s)
        # Bring the leg's centre line inward during the swing, before contact.
        deploy=e(j,4.68,5.32)
        slide=V((-s*25*deploy,0,0))
        h+=slide
        k+=slide
        a+=slide
        lower=axes(k-a,s*.24)
        upper=axes(h-k,s*.14)
        under=axes(mirror(K-A,s),s*.24)
        over=axes(mirror(H-K,s),s*.14)
        tilt=rz(s*yaw)@rx(-1.21*swing)
        def place(name,v,r=I,q=1):
            out['Leg.'+name+b]=(v,r,max(.0001,q))
        place('Socket',h,I)
        # The outer casing expands toward the hip while the lower rim
        # continues to overlap the knee pin.
        growth=.13*deploy
        place('Thigh',h+(h-k)*(.77*growth),upper@over.transposed(),u/U*(1+growth))
        place('Shin',k,lower@under.transposed())
        place('Barrel',a,lower@under.transposed(),l/L)
        place('Plate',a,lower@under.transposed(),unfurl)
        place('Foot',a,tilt@rz(-s*.43))
        place('Cuff',a,lower@under.transposed(),e(j,4.91,5.24))
    return out

