"""B04. Two planted steps, sliding femoral cups and extending greaves, in mm."""
from math import pi,sin,cos
from mathutils import Matrix as Mat, Vector as V
I=Mat.Identity(3)
Z=V((0,0,1))
H=V((145,0,1120))
K=V((230,-51,688))
A=V((313,0,146))
N=V((144,0,760))
D=V((298,-87,504))
B=V((406,0,138))
U=(H-K).length
L=(K-A).length
def axes(v,yaw):
    w=v.normalized()
    y=w.cross(V((1,0,0))).normalized()
    return Mat((y.cross(w),y,w)).transposed()@Mat.Rotation(yaw,3,'Z')
def mirror(v,s):return V((s*v.x,v.y,v.z))
def e(t,a,b):
    f=max(0,min(1,(t-a)/(b-a)))
    return f*f*(3-2*f)
def pulse(t,a,b,c,d):return e(t,a,b)-e(t,c,d)
def origin(t):
    lean=pulse(t,4.74,5.04,5.41,5.83)-pulse(t,5.66,6.04,6.45,6.86)
    lunge=pulse(t,7.16,7.53,7.61,7.96)+pulse(t,8.10,8.46,8.54,8.98)
    z=760+360*e(t,5.57,6.24)
    z-=29*pulse(t,4.69,4.90,4.97,5.35)+20*pulse(t,6.61,6.78,6.80,7.08)
    return V((82*lean,-21*lunge,z-19*lunge))

def anchors(s):
    return {key:mirror(v,s) for key,v in [
        ('Socket',H),('Thigh',K),('Shin',K),('Knee',K),('Plate',A),('Foot',A)]}
def register(bone):
    bone('Leg.Hip','Master',H.z*Z,(H.z+111)*Z)
    for s,b in ((1,'.L'),(-1,'.R')):
        pivots=anchors(s)
        for name,parent,tip in [('Socket','Hip',H-Z*125),('Thigh','Hip',H),
            ('Shin','Thigh',A),('Knee','Shin',K+V((0,-176,0))),
            ('Plate','Shin',A+Z*260),('Foot','Shin',A+V((0,-240,-56)))]:
            bone('Leg.'+name+b,'Leg.'+parent+('' if parent=='Hip' else b),
                 pivots[name],mirror(tip,s),name in ('Socket','Knee','Plate'))
def assign(ob,hero):
    return ob['part'] if hero else None

def sample(t):
    o=origin(t)
    out={'Leg.Hip':(o,I,1)}
    for s,b in ((1,'.L'),(-1,'.R')):
        # Lift one shoe clear of the floor before moving it inward. The first
        # raised leg uncoils as it comes down. The second catches up on the rise.
        j=t if s<0 else t-.98
        swing=pulse(j,4.91,5.24,5.32,5.77)
        travel=e(j,4.94,5.70)
        open_=e(j,5.18,5.77) if s<0 else e(j,4.69,5.49)
        h=o+mirror(N.lerp(H,open_),s)-Z*(760+360*open_)
        a=mirror(B.lerp(A,travel),s)+V((49*s,-227,167))*swing
        # Specify the heel and a flexed knee guide. Independent overlapping
        # telescopes bridge the two distances and keep both knee bearings aligned.
        k=mirror(D.lerp(K,open_),s)
        k.z+=(o.z-760-360*open_)*.58
        k.x+=o.x*.37+44*s*swing
        k.y+=o.y*.65-259*swing-.4*max(0,760+360*open_-o.z)
        size=.855+.145*open_
        k=a+(k-a).normalized()*max((k-a).length,L*size-74)
        lower=axes(k-a,s*(.26+.185*(1-open_)))
        upper=axes(h-k,s*.175)
        rb=lower@axes(mirror(K-A,s),s*.26).transposed()
        rt=upper@axes(mirror(H-K,s),s*.175).transposed()
        foot=Mat.Rotation(s*(.545-.222*travel),3,'Z')@Mat.Rotation(-.53*swing,3,'X')
        def part(name,p,r,scale=1):out['Leg.'+name+b]=(p,r,scale)
        part('Socket',h,rt)
        part('Thigh',k,rt,.903+.097*open_)
        part('Shin',k,rb,(k-a).length/L)
        part('Plate',a,rb,size)
        part('Knee',k,rb,.84+.16*open_)
        part('Foot',a,foot@Mat.Rotation(-s*.323,3,'Z'),(138+8*travel)/146)
    return out
