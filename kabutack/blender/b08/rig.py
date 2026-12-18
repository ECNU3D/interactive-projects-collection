"""Cobrander • 10 s continuous transformation. All local mechanisms use mm."""
from math import radians,sin,pi
from mathutils import Matrix as Mat, Vector as V
from . import shell08 as g, legmotion, armmotion
from .shell08 import I,O,X,Y,Z,rx,ry,rz,sym,side,blend
FPS=30
DURATION=10
CHAPTERS=[(0,'蓄力'),(1.18,'背甲展开'),(1.86,'双臂伸展'),(2.32,'胸甲就位'),(2.69,'头盔升起'),
          (3.58,'举臂'),(4.30,'右腿抬起'),(4.84,'右胫伸展'),(5.65,'重心转移'),(6.32,'左胫伸展'),
          (7.24,'落地'),(7.75,'张掌亮相'),(8.88,'收势')]
def ease(t,a,b):
    f=max(0.,min(1.,(t-a)/(b-a)))
    return f*f*(3-2*f)
def camera_angles(t):
    e=lambda a,b:ease(t,a,b)
    yaw=14-14*e(0,1.04)-45*e(1.09,2.44)+60*e(2.43,3.83)+26*e(3.93,4.88)-82*e(5.27,6.46)+41*e(6.79,8.54)
    # Keep the entire orthographic frustum over the studio floor during kicks.
    tilt=4+5*e(1.1,2.5)-4.5*e(3.55,4.85)-1.5*e(6.8,8.3)
    return radians(yaw),radians(tilt)
bones={};sockets={}
def bone(k,parent,head,tip,hidden=False):
    assert k not in bones and (not parent or parent in bones),k
    bones[k]=(parent,V(head)*.001,V(tip)*.001,hidden)
def pivot(k):return bones[k][1]
def rest(k):return pivot(k)*1000
HIP=Z*711
bone('Master',None,O,220*Z)
legmotion.register(bone)
bone('Pelvis','Leg.Hip',HIP,915*Z)
bone('Frame','Pelvis',g.SNAKE,1540*Z)
bone('Jaw','Frame',g.JAW,(0,-251,982))
bone('Cap','Frame',(0,25,1530),(0,25,1654))
bone('Neck','Frame',1811*Z,1864*Z)
bone('Helmet','Neck',1864*Z,2115*Z)
bone('Visor','Helmet',(0,-125,1963),(0,-156,2000),True)
for s in (-1,1):
    bone('Hood'+side(s),'Frame',sym(g.PIVOT,s),sym((427,45,1360),s))
    bone('Pupil'+side(s),'Frame',g.snout(s*.691,3.42),(s*176,-329,1250),True)
for i in range(4):
    bone('Bellow%d'%i,'Pelvis',Z*(872+26*i),Z*(913+26*i),True)
for i in range(5):
    p=g.plates(i,False)[0]
    bone('Scale%d'%i,'Pelvis',p,p-Z*83)
pos=g.TAIL.copy()
for i,length in enumerate(g.SEG):
    end=pos+g.tail_pose(i)@Y*length
    bone('Tail%02d'%i,'Tail%02d'%(i-1) if i else 'Pelvis',pos,end)
    pos=end
armmotion.register(bone)
def assign(ob,form):
    part=ob['part']
    if part.startswith('Leg.'):return legmotion.assign(ob,form=='super')
    if part.startswith('Arm.'):return armmotion.assign(ob,form=='super')
    if part in ('Visor','Neck','Helmet'):return part
    if part not in bones:raise ValueError(part)
    return part if form=='normal' else None

def sample(t):
    e=lambda a,b:ease(t,a,b)
    def pulse(a,b,c,d):return e(a,b)-e(c,d)
    def bump(a,b):return sin(pi*e(a,b))
    out=legmotion.sample(t)
    out['Master']=(O,I,1)
    origin=legmotion.origin(t)
    # The support ankle remains on the floor as the weight goes from left to right.
    right=pulse(4.27,4.83,5.19,5.72)
    left=pulse(5.83,6.33,6.76,7.28)
    pitch=4.6*bump(.01,.85)-3.1*bump(.86,1.60)+2.2*bump(2.7,3.75)-7.9*(right+left)+4.7*bump(7.05,7.62)
    turn=-4*bump(.15,1.38)+6*bump(1.55,2.52)+7*(left-right)-9*pulse(7.49,8.1,8.61,9.48)
    body=rz(turn)@ry(3.7*(right-left))@rx(pitch)
    def setpart(k,p,r=I,size=1):
        out[k]=(origin+body@(p-HIP),body@r,max(.00008,size))
    setpart('Pelvis',HIP)
    change=e(1.35,2.7);spread=e(1.18,2.39)
    c=blend(g.SNAKE,g.CHEST-Z*349,change)+Z*(-14*bump(.34,1.19)+5*bump(2.54,2.86))
    k=blend(1,g.SIZE,change)
    setpart('Frame',c,I,k)
    def on_head(p):return c+(p-g.SNAKE)*k
    # Preserve the eyes and highlights in the same moving coordinate frame as the chest.
    for s in (-1,1):
        b=side(s)
        key='Pupil'+b
        setpart(key,on_head(rest(key)),I,k)
        h=blend(sym(g.PIVOT,s),sym(g.PIVOT_S,s)-349*Z,change)
        open_turn=g.HOOD_TURN*spread+3.2*bump(2.28,2.57)-2.1*bump(3.77,4.33)+2.6*(right+left)
        flap=rz(s*open_turn)@rx(-10*spread)@ry(-s*9*spread)
        setpart('Hood'+b,h,flap,blend(1,g.HOOD_SIZE,spread))
    # A real hinge closes the mouth, then opens again while the battle mask locks.
    jaw=-17*bump(.21,.96)+5*bump(.98,1.57)-16*bump(1.61,2.93)-11*change+3.8*bump(3.33,3.71)
    setpart('Jaw',on_head(g.JAW),rx(jaw),k)
    cap=e(2.14,2.85)
    setpart('Cap',on_head(rest('Cap'))-Z*118*cap,rx(9*cap),k*(1-cap))
    lift=e(2.57,3.53)+.036*bump(3.40,3.67)
    head=Z*(1242+273*lift)
    hr=rz(10*pulse(2.67,3.33,3.51,3.94)+10*(right-left)+9*pulse(7.6,8.1,8.72,9.46))@rx(15*(1-lift)-5*bump(3.29,3.91)+2.3*bump(7.14,7.85))
    size=.76+.24*e(2.59,3.17)
    setpart('Neck',head-53*Z)
    setpart('Helmet',head,hr,size)
    light=e(3.06,3.36)
    setpart('Visor',head+hr@((rest('Visor')-rest('Helmet'))*size+Y*(33*(1-light))),hr,size*(.96+.04*light))
    # Each yellow sleeve and ventral scute has its own travel.
    for i in range(4):
        extension=e(1.53+.085*i,2.63+.05*i)
        setpart('Bellow%d'%i,Z*blend(872+i*26,902+i*49,extension),I,blend(1,g.BELLOWS[i],extension))
    prev=None
    for i in range(5):
        wave=e(1.16+.105*i,2.31+.117*i)
        a,_=g.plates(i,False);b,sc=g.plates(i,True)
        p=blend(a,b-349*Z,wave)
        kick=pulse(4.34,4.87,5.24,5.88)+pulse(5.97,6.44,6.78,7.28)
        r=rx(-(47+i*4)*kick)
        if prev is None:
            hinge=V((0,-183,907))
            q=hinge+r@(p-hinge)
        else:
            # Share each link's lower edge with the one below it.
            q=prev_q+(prev_r@(p-prev)+r@(p-prev))*.5
        setpart('Scale%d'%i,q,r,blend(1,sc,wave))
        prev,prev_q,prev_r=p,q,r
    # The tail is only present in normal mode. Nest the tip first
    # into the rear socket, with a travelling lateral wave before the latch.
    retract=e(1.17,2.52)
    tail=g.TAIL+Y*(7*retract)
    for i,span in enumerate(g.SEG):
        length=1-.972*ease(retract,(10-i)/14,(14-i)/14)
        swing=16*sin(t*5.4-i*.56)*bump(.02,2.48)
        r=rz(swing)@rx(11*retract+3*bump(.2,1.34))@g.tail_pose(i)
        setpart('Tail%02d'%i,tail,r,length)
        tail+=r@Y*span*length
    for k,(p,r,s) in armmotion.sample(t).items():setpart(k,p,r,s)
    return {name:(p*.001,r,float(s)) for name,(p,r,s) in out.items()}

