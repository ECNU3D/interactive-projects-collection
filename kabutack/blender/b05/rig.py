"""Spydon mechanical inversion: pose the complete machine before applying the roll."""
from math import sin,cos,pi,radians
from mathutils import Vector as V
from . import shell05 as g, legmotion, armmotion
from .shell05 import I,O,X,Y,Z,rx,ry,rz,side,sym,mix,FLIP,ORIGIN
FPS=30
DURATION=10
CHAPTERS=[(0,'蓄力'),(1.05,'起跳'),(1.23,'空中倒转'),(2.47,'手脚互换'),
          (3.20,'钳爪合靴'),(4.02,'腰徽翻面'),(5.38,'肩甲展开'),(6.04,'头盔就位'),
          (6.58,'双臂上举'),(7.44,'下落'),(7.85,'着地'),(8.12,'张掌亮相'),(9.10,'收势')]
bones={};sockets={}
def bone(k,parent,head,tip,hidden=False):
    assert k not in bones and (not parent or parent in bones),k
    bones[k]=(parent,V(head)*.001,V(tip)*.001,hidden)
def pivot(k):return bones[k][1]
def rest(k):return pivot(k)*1000
bone('Master',None,O,Z*216)
bone('Frame','Master',ORIGIN,Z*1086)
bone('Face','Frame',g.HEAD,g.HEAD+Z*192)
bone('Web','Frame',g.FAN,g.FAN+Z*133)
for s,i in g.BOOMS:
    bone(g.spoke(s,i),'Web',g.peak(s,i),g.anchor(s,i))
wires=g.lines([g.anchor(*k) for k in g.BOOMS],g.HUB)
for i,(a,b) in enumerate(wires):
    bone('Silk.%d'%i,'Web',a,b,True)
for s in (-1,1):
    pin=sym(g.PIN,s)
    bone('Panel'+side(s),'Frame',pin,pin+V((-s*170,0,-176)))
bone('Neck','Frame',Z*1710,Z*1788)
bone('Helmet','Neck',Z*1788,Z*2105)
bone('Visor','Helmet',(0,-113,1929),(0,-156,1937),True)
bone('Cowl','Frame',Z*1030,Z*1149)
legmotion.register(bone)
armmotion.register(bone)
def assign(ob,form):
    part=ob['part']
    if part.startswith('Leg.'):return legmotion.assign(ob,form=='super')
    if part.startswith('Arm.'):return armmotion.assign(ob,form=='super')
    if part not in bones:raise ValueError(part)
    return part if form=='normal' else None
def ease(t,a,b):
    f=max(0,min(1,(t-a)/(b-a)))
    return f*f*(3-2*f)
def camera_angles(t):
    e=lambda a,b:ease(t,a,b)
    return (radians(-17+17*e(0,1.24)+23*e(2.14,3.67)-44*e(3.74,4.91)+21*e(4.92,6.18)
             +26*e(6.35,7.76)-39*e(7.81,8.91)+13*e(9.10,9.76)),
            radians(5.6+3.6*e(.48,1.06)-5.6*e(1.23,1.87)+3*e(2.3,3.72)-2.4*e(4.1,6.28)+1.4*e(7.2,8.6)-2*e(8.7,9.71)))
def sample(t):
    e=lambda a,b:ease(t,a,b)
    bump=lambda a,b:sin(pi*e(a,b))
    pulse=lambda a,b,c,d:e(a,b)-e(c,d)
    # The resting frames share the same rotating drum; only the distal
    # assemblies and the head carrier are in the tall suit's local axes.
    rise=e(1.05,1.76)
    turn=e(1.10,2.47)
    flight=bump(1.2,2.65)
    settle=e(7.34,7.85)
    vertical=900+827*rise+111*flight-247*settle+14*sin(4.7*t)*pulse(2.2,3.1,6.83,7.4)
    center=Z*vertical
    pivot_pt=center+Z*(-449*turn)
    emphasis=pulse(8.09,8.53,9.08,9.68)
    lean=rz(-8*flight+5*bump(2.65,4.32)-6*bump(4.12,5.55)+9*emphasis)@rx(
            2.8*bump(.02,1.05)-3.5*bump(1.83,2.91)+3*bump(5.12,6.56)+7*bump(7.76,8.19)-3*emphasis)
    roll=ry(180*turn+2.9*bump(2.3,2.69)) if t<2.69 else FLIP
    root=lean@roll
    offset=pivot_pt+lean@(center-pivot_pt)
    out={'Master':(O,I,1.),'Frame':(offset,root,1.)}
    def part(k,p,r=I,scale=1.):
        out[k]=(offset+root@(p-ORIGIN),root@r,scale)
    flip=e(4.02,5.36)
    face=g.HEAD+V((0,22,-28))*flip+V((0,-8,26))*bump(4.02,5.36)
    part('Face',face,rz(180*flip),1.035-.104*flip)
    fan=e(2.56,4.26)
    # Pull the rack behind the turning face; retain the gold feet and fine silk.
    carrier=g.FAN+V((0,27,12))*fan+Z*(38*e(7.34,7.94))+Y*(21*bump(3.96,5.42))
    rack=rx(6*fan+3.5*bump(1.14,2.3)+4*bump(7.64,8.32))
    part('Web',carrier,rack)
    # Attach each web segment to the moving eyes. The draw cord runs
    # between the fixed spool and lower guide even during the waist turn.
    anchor_pts=[]
    for s,i in g.BOOMS:
        pin=g.peak(s,i)
        origin=carrier+rack@(pin-g.FAN)
        spread=e(2.58+.17*i,3.67+.18*i)
        orient=rack@ry(s*((16 if i else 14)*spread-(12 if i else 4)*e(7.34,7.94)
                              +3*bump(3.68,4.19)+3.5*bump(7.77,8.21)))
        scale=1+(.059 if i else .024)*spread
        part(g.spoke(s,i),origin,orient,scale)
        anchor_pts.append(origin+orient@((g.anchor(s,i)-pin)*scale))
    hub=carrier+rack@(g.HUB-g.FAN)
    for i,(p,q) in enumerate(g.lines(anchor_pts,hub)):
        a,b=wires[i]
        delta=(b-a).rotation_difference(q-p)
        part('Silk.%d'%i,p,delta.to_matrix(),(q-p).length/(b-a).length)
    for s in (-1,1):
        u=e(5.38,6.46)
        q=sym(g.PIN,s)+V((s*29,-2,-7))*u
        part('Panel'+side(s),q,ry(-s*(109*u+3.1*bump(6.33,6.67)+1.2*bump(7.77,8.21))),1+.09*u)
    def hero(k,p,r=I,scale=1):
        part(k,FLIP@p+2380*Z,FLIP@r,scale)
    k=e(5.48,6.53)
    size=.57+.43*e(5.51,6.30)
    h=Z*(1467+321*k+11*bump(6.42,6.73))
    look=rz(7*bump(6.56,7.73)-9*emphasis)@rx(7*(1-k)-4*bump(6.25,6.95)-4*bump(7.72,8.16))
    hero('Neck',h-78*Z,I,.73+.27*k)
    hero('Helmet',h,look,size)
    hero('Visor',h+look@((rest('Visor')-rest('Helmet'))*size+Y*(19*(1-e(6.12,6.39)))),look,size)
    trunk=e(2.61,4.26)
    hero('Cowl',Z*(1298-268*trunk),I,.31+.69*trunk)
    for key,(p,r,q) in legmotion.sample(t).items():
        if t>=7.50:out[key]=(center+FLIP@(p-ORIGIN),FLIP@r,q)
        else:part(key,p,r,q)
    for key,(p,r,q) in armmotion.sample(t).items():
        if t<=1.05:out[key]=(p,r,q)
        else:part(key,p,r,q)
    return {k:(p*.001,r,float(s)) for k,(p,r,s) in out.items()}

