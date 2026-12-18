"""Ten seconds of articulated motion. Shared by the reference poses, Blender and GLB."""
from math import sin,cos,pi,radians
from mathutils import Vector as V
from . import shell04 as g, legmotion, armmotion
from .shell04 import I,O,X,Y,Z,rx,ry,rz,side,sym,mix
FPS=30
DURATION=10
CHAPTERS=[(0,'蓄力'),(1.05,'展臂'),(1.32,'眼帘闭合'),(1.70,'头盔升起'),(2.35,'双钳展开'),
          (3.55,'肩甲归位'),(4.75,'重心转移'),(4.91,'右腿伸展'),(5.89,'左腿伸展'),
          (6.75,'落地'),(7.22,'左拳'),(8.,'右拳'),(8.93,'收势')]
bones={}
sockets={}
HIP=Z*760
HEAD=Z*1818
CROWN=Z*2050
def bone(k,parent,head,tip,hidden=False):
    assert k not in bones and (not parent or parent in bones),k
    bones[k]=(parent,V(head)*.001,V(tip)*.001,hidden)
def pivot(k):return bones[k][1]
def rest(k):return pivot(k)*1000
bone('Master',None,O,Z*200)
legmotion.register(bone)
bone('Pelvis','Leg.Hip',HIP,Z*976)
bone('Yoke','Pelvis',Z*1068,Z*1298)
bone('Frame','Yoke',g.FRAME,g.FRAME+Z*222)
bone('Back','Yoke',(0,242,1345),(0,378,1287))
bone('Neck','Yoke',Z*1762,HEAD)
bone('Helmet','Neck',HEAD,Z*2010)
bone('Crown','Helmet',CROWN,CROWN+Z*81)
bone('Visor','Helmet',(0,-122,1975),(0,-166,1986),True)
for s in (-1,1):
    a=side(s)
    bone('Mantle'+a,'Back',sym(g.WING,s),sym((493,170,1420),s))
    for k,tip in [('Iris',(119,-314,1274)),('Lid',(167,-294,1351))]:
        bone(k+a,'Frame',sym(g.EYE,s),sym(tip,s),True)
p=g.TAIL.copy()
for i,span in enumerate(g.SEG):
    end=p+Y*span
    bone('Tail%02d'%i,'Tail%02d'%(i-1) if i else 'Back',p,end)
    p=end
armmotion.register(bone)

def assign(ob,form):
    part=ob['part']
    if part.startswith('Leg.'):return legmotion.assign(ob,form=='super')
    if part.startswith('Arm.'):return armmotion.assign(ob,form=='super')
    if part not in bones:raise ValueError(part)
    return part if form=='normal' else None
def ease(t,a,b):
    f=min(1,max(0,(t-a)/(b-a)))
    return f*f*(3-2*f)
def camera_angles(t):
    e=lambda a,b:ease(t,a,b)
    yaw=-15+15*e(0,1.12)+31*e(1.6,3.31)-53*e(3.48,5.34)+42*e(5.48,6.96)-39*e(7.31,8.50)+19*e(8.75,9.75)
    tilt=6-3*e(.16,1.3)+6*e(1.8,3.5)-5*e(3.7,5.6)+1.5*e(5.9,7.7)-2.8*e(8.57,9.80)
    return radians(yaw),radians(tilt)
def sample(t):
    e=lambda a,b:ease(t,a,b)
    pulse=lambda a,b,c,d:e(a,b)-e(c,d)
    bump=lambda a,b:sin(pi*e(a,b))
    out=legmotion.sample(t)
    out['Master']=(O,I,1)
    origin=legmotion.origin(t)
    l=pulse(7.18,7.58,7.71,8.09)
    r=pulse(7.96,8.30,8.48,8.93)
    shift=bump(4.76,5.81)-bump(5.83,6.82)
    pitch=5.2*bump(.02,1.27)-3.6*bump(1.12,2.37)+1.9*bump(2.74,3.54)-4*bump(4.87,6.71)+4.3*bump(6.56,7.15)+5.1*(l+r)
    yaw=4.2*bump(.22,1.42)-3.2*bump(2.89,4.47)+4.7*shift-14*l+14*r
    body=rz(yaw)@rx(pitch)@ry(3.2*shift)
    def part(k,p,rot=I,scale=1):
        out[k]=(origin+body@(p-HIP),body@rot,max(.0001,scale))
    out['Pelvis']=(origin,rz(yaw*.33),1)
    part('Yoke',rest('Yoke'))
    settle=e(1.1,3.02)
    mount=g.FRAME+V((0,19,-39))*settle
    turn=rx(-30*settle)
    scale=1-.117*settle
    part('Frame',mount,turn,scale)
    flow=e(1.54,4.4)
    back=rest('Back')-Z*(135*flow)
    size=1-.045*flow
    part('Back',back,I,size)
    for s in (-1,1):
        a=side(s)
        slide=bump(1.11,4.4)
        # The flexible shoulder stops lift ahead of the biceps on both steps.
        clear=25*pulse(3.39,4.15,9.35,9.73)+26*bump(4.72,5.90)+25*bump(8.7,9.62)
        wing=sym(g.WING,s)+V((s*(16*slide+4*flow),14*flow+42*slide+.30*clear,-97*flow+38*slide+clear+23*(l+r)+18*abs(shift)))
        part('Mantle'+a,wing,rx(2.5*slide)@ry(-s*(7*slide+2*bump(5.03,6.7))),1-.036*flow)
        p=mount+turn@((sym(g.EYE,s)-g.FRAME)*scale)
        # Roll the two pupils up behind the gold lenses, then retract their brow tabs.
        rot=e(1.32,1.96)
        part('Iris'+a,p+turn@Y*(35*rot),turn@rx(-83*rot),scale)
        lid=e(1.54,2.0)
        part('Lid'+a,p+turn@Y*(62*lid),turn@rx(9*lid),scale)
    lift=e(1.70,2.85)+.033*bump(2.73,3.03)
    head=V((0,-24*(1-lift),1242+216*lift))
    nod=rz(-yaw*.79-6*bump(2.72,4.08))@rx(15*(1-lift)-3.7*bump(2.59,3.25)-pitch*.54)
    k=.846+.154*lift
    part('Neck',head-Z*56)
    part('Helmet',head,nod,k)
    hatch=e(1.62,2.69)
    hood=V((0,-94,1580))
    cap=hood.lerp(head+nod@((CROWN-HEAD)*k),hatch)
    # The single chromed plate tips back before the helmet reaches its lock.
    cap.z+=60*bump(1.62,2.69)
    part('Crown',cap,nod@rx(19*(1-hatch)),.976+.024*hatch)
    visor=e(2.4,2.68)
    part('Visor',head+nod@((rest('Visor')-HEAD)*k+Y*(24*(1-visor))),nod,k)
    # Tail links inherit the root, but gravity keeps the far end clear of the floor.
    base=back+(g.TAIL-rest('Back'))*size
    q=origin+body@(base-HIP)
    trail=e(5.47,6.71)
    angles=[]
    for i,span in enumerate(g.SEG):
        a=mix((-79,-79,-77,-72,-67,-61,-53,-41,-22,-10)[i],(-85,-87,-87,-86,-84,-81,-78,-75,-62,-39)[i],trail)
        a+=13*pulse(1.16,3.6,5.6,6.41)+3.5*bump(4.46,5.93)
        a+=5*sin(6*t-i*.62)*bump(.03,9.64)
        angles.append(a)
    # Spread the change in curvature down the chain. The outside of the
    # last link skims the floor at rest and clears it as the shoulders lift.
    high=18+117*pulse(.16,1.38,3.21,4.92)+156*pulse(4.65,5.62,6.39,6.94)+61*(l+r)
    def reach(offset):
        z=q.z
        for i,(span,a) in enumerate(zip(g.SEG,angles)):
            theta=radians(max(-89.,a+offset*(i+1)/10))
            if i==9:
                return min(z+d*sin(theta)+(.00165*d*d-19)*cos(theta) for d in (0,39,100,146,187))
            z+=span*sin(theta)
    lower,upper=-42,34
    for j in range(13):
        mid=.5*(lower+upper)
        if reach(mid)<high:lower=mid
        else:upper=mid
    for i,(span,a) in enumerate(zip(g.SEG,angles)):
        a=max(-89.,a+upper*(i+1)/10)
        wag=18*sin(5.3*t-.55*i)*(bump(.06,4.31)+.48*bump(4.68,9.63))
        m=rz(wag+yaw*.57)@rx(a)
        out['Tail%02d'%i]=(q,m,1.)
        q=q+m@Y*span
    for key,(p,rotation,k) in armmotion.sample(t).items():part(key,p,rotation,k)
    return {k:(p*.001,r,float(s)) for k,(p,r,s) in out.items()}

