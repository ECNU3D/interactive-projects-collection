"""B02 choreography. Millimetres inside the mechanism, metres at the clip boundary."""
from math import sin,cos,pi,radians as rad
from mathutils import Vector as V, Matrix as Mat
from . import shell02,arms02,fingers,legmotion
FPS=30
DURATION=10
CHAPTERS=[(0,'蓄力'),(.82,'合拳'),(1.34,'眼神切换'),(2.1,'腿甲伸展'),
          (3.35,'双肩升起'),(4.25,'顶盖外翻'),(5.21,'胸徽落锁'),(5.68,'头盔升起'),(6.52,'红眼点亮'),(7.15,'举拳亮相'),(8.70,'收势')]
I=Mat.Identity(3)
X,Y,Z=V((1,0,0)),V((0,1,0)),V((0,0,1))
O=V((0,0,0))
def x(a):return Mat.Rotation(rad(a),3,'X')
def y(a):return Mat.Rotation(rad(a),3,'Y')
def z(a):return Mat.Rotation(rad(a),3,'Z')
def ease(t,a,b):
    f=max(0,min(1,(t-a)/(b-a)))
    return f*f*(3-2*f)
def blend(a,b,w):return a+(b-a)*w
def mirror(v,s):return V((v[0]*s,v[1],v[2]))
def camera_angles(t):
    e=lambda a,b:ease(t,a,b)
    # Reveal the depth of the lid hinges, then return to a mirrored frontal hold.
    return rad(-16+16*e(.15,1.4)+22*e(1.8,3.7)-37*e(3.92,5.84)+15*e(5.90,7.13)),rad(4+6*e(2.3,4.12)-7.4*e(4.25,6.63))
bones={};sockets={}
def bone(k,parent,head,tip,hidden=False):
    assert k not in bones and (parent is None or parent in bones),k
    bones[k]=(parent,V(head)*.001,V(tip)*.001,hidden)
def pivot(k):return bones[k][1]
bone('Master',None,O,Z*220)
legmotion.register(bone)
bone('Trunk','Master',(0,0,656),(0,0,1080))
bone('Frame','Trunk',(0,0,1080),(0,0,1363))
bone('Badge','Frame',(0,-175,1418),(0,-181,1507))
bone('Neck','Frame',(0,0,1568),(0,0,1612))
bone('Helmet','Neck',(0,0,1592),(0,0,1820))
for s in (1,-1):
    sd=shell02.side(s)
    def add(name,par,p,q,hide=False):
        bone(name+sd,par,mirror(p,s),mirror(q,s),hide)
    add('Side','Frame',(180,0,1286),(180,0,1363),True)
    add('N.Crown','Frame',(156,0,1363),(12,0,1363))
    add('S.Crown','Frame',(189,0,1552),(378,0,1600))
    add('Eye','Frame',(69,-177,1218),(69,-177,1278),True)
    add('Lid','Frame',(69,-190,1265),(69,-190,1215),True)
    add('Optic','Helmet',(39,-125,1702),(39,-125,1717),True)
    add('N.Antler','Frame',(126,9,1363),(172,9,1550))
    add('S.Antler','Helmet',(98,0,1718),(176,0,1952))
    rest=arms02.PIVOTS[True]; n=arms02.PIVOTS[False]
    add('Pad','Frame',rest['Pad'],(332,0,1560))
    add('Upper','Pad'+sd,rest['Upper'],rest['Fore'])
    add('Fore','Upper'+sd,rest['Fore'],rest['Hand'])
    add('N.Cuff','Fore'+sd,n['Fore'],n['Hand'],True)
    add('S.Cuff','Fore'+sd,rest['Fore'],rest['Hand'],True)
    add('Wrist','Fore'+sd,rest['Hand'],(402,-181,997))
fingers.register(bone)

def assign(ob,form):
    part=ob['part'];hero=form=='super'
    role=part.split('.')[0]
    if role in ('Thigh','Shin','Foot','Hip'):return legmotion.assign(ob,hero)
    if role in ('Side','Frame','Trunk'):return None if hero else part
    if role in ('Crown','Antler'):return ('S.' if hero else 'N.')+part
    if role in ('Pad','Upper'):return part if hero else None
    if role=='Hand':return (fingers.assign(ob) or 'Wrist'+part[-2:]) if hero else None
    if role=='Fore':return ('S.Cuff' if hero else 'N.Cuff')+part[-2:]
    return part

def track(t,keys):
    a,p=keys[0]
    for b,q in keys[1:]:
        if t<=b:return blend(V(p),V(q),ease(t,a,b))
        a,p=b,q
    return V(p)

def frame(axis):
    # Transport the outer bracer normal together with the forearm.
    w=axis.normalized()
    u=(X-X.dot(w)*w).normalized()
    return Mat((u,w.cross(u),w)).transposed()

def sample(t):
    e=lambda a,b:ease(t,a,b)
    def pulse(a,b,c,d):return e(a,b)-e(c,d)
    def bump(a,b):return sin(pi*e(a,b))
    out=legmotion.sample(t)
    out['Master']=(O,I,1.)
    # The tapered body and the compact face bezel are the same physical shells throughout.
    base=Z*legmotion.height(t)
    hip=Z*656
    pitch=5*bump(.03,.63)-3*bump(.63,1.33)+3*bump(1.48,2.48)+2.4*bump(3.17,3.58)-2.7*bump(7.36,8.69)
    turn=3*bump(.2,1.05)-5*bump(1.38,2.34)+6*bump(6.66,7.38)
    body=z(turn)@x(pitch)
    def put(k,p,r=I,size=1):
        out[k]=(hip+base+body@(p-hip),body@r,max(.00006,size))
    def rest(k):return pivot(k)*1000
    put('Trunk',hip)
    put('Frame',Z*1080)
    # The crest travels along the outside of the face, after the top doors clear.
    launch=e(4.85,5.29)
    lock=e(5.19,5.64)
    rocker=x(-90*(1-lock)+2.5*bump(5.57,5.74))
    pin=V((0,45-220*launch-15*bump(5.18,5.66),1288+32*launch+83*bump(4.83,5.6)))
    put('Badge',pin+rocker@(-Z*100),rocker)
    lift=e(5.64,6.51)+.026*bump(6.36,6.62)
    neck=Z*(1370-92*(1-lift))
    # Keep the neck at full size inside the frame; scaling the parent of
    # a deployed helmet would destabilise sub-frame GLB interpolation.
    put('Neck',neck)
    head=Z*(1394-231*(1-lift))
    headR=z(12*pulse(5.74,6.28,6.54,7.11))@x(12*(1-lift)-4*bump(6.44,6.82)+2.1*bump(8.56,9.33))
    headScale=.72+.28*e(5.63,6.21)
    put('Helmet',head,headR,headScale)
    fold=e(4.24,5.20)
    gong=pulse(.83,1.12,1.38,1.96)
    glare=pulse(1.15,1.37,2.02,2.28)
    for s in (1,-1):
        b=shell02.side(s)
        put('Side'+b,rest('Side'+b))
        visibleEye=1-e(5.43,5.63)
        put('Eye'+b,rest('Eye'+b)+V((0,39*(1-visibleEye),-8*glare-44*(1-visibleEye))),I,visibleEye)
        put('Lid'+b,rest('Lid'+b)+Z*(11*(1-glare)),I,glare)
        put('Optic'+b,head+headR@((rest('Optic'+b)-rest('Helmet'))*headScale),headR,
            headScale*(.18+.82*e(6.43,6.55)+.12*bump(6.53,6.68)))
        hinge=V((s*(156+33*fold),0,1363-9*fold))
        # Each outer cover turns up about its longitudinal hinge. The
        # telescoping lower tray carries the green face into the open position.
        alpha=165.7*fold+2.9*bump(5.06,5.35)
        put('N.Crown'+b,hinge-Y*(34*pulse(4.13,4.29,4.96,5.24)),y(s*alpha),1-e(4.83,5.21))
        put('S.Crown'+b,hinge,y(s*(alpha-165.7)),e(4.6,5.13))
        # Retain the fork silhouette as the lower pivot migrates onto the helmet.
        hornrest=rest('N.Antler'+b)
        summit=head+headR@((rest('S.Antler'+b)-rest('Helmet'))*headScale)
        spread=pulse(3.84,4.21,5.21,5.64)
        rail=V((s*24*spread,184*spread,-2*spread))
        # Slide the inner fork up behind its matching socket. Keep a single
        # continuous outer profile as the compact outer sleeves retract.
        transfer=e(5.81,6.10)
        tip=y(s*(-8.4*gong+5*bump(1.3,1.94)+9.0*e(5.39,5.92)))
        socket=hornrest+rail+V((-s*9,-15,-206))*transfer
        put('N.Antler'+b,socket,tip,1-e(5.9,6.19))
        emerge=e(5.57,6.0)
        mount=blend(V((s*72,46,1118)),V((s*87,17,1352)),emerge)
        mount=blend(mount,summit,e(5.97,6.50))
        tilt=z(12*pulse(6,6.28,6.54,7.11))@x(-4*bump(6.44,6.82)+2.1*bump(8.56,9.33))
        put('S.Antler'+b,mount,tilt@y(-s*1.4*bump(5.91,6.4)),e(5.47,5.98))
        # Independent upper and lower link frames keep the two mirrored grips aligned.
        travel=e(3.35,4.25)
        grow=e(3.39,4.48)
        outset=78*e(3.24,3.93)+13*bump(3.51,4.38)
        shoulder=V((s*(244+outset),0,1060+242*travel+5*bump(4.12,4.32)))
        # The shoulder slides on a forward carrier to bring both fists together
        # in front of the face without driving the cuffs through the bezel.
        reach=pulse(.78,1.105,1.408,1.78)
        put('Pad'+b,shoulder+V((0,-25*reach,0)),I,.779+.221*grow)
        shoulder+=V((-s*16.27*gong,-82*reach,0))
        # Move the live axle clear of the open crown while the pad stays seated.
        shoulder+=V((s*27,-27,-10))*pulse(7.45,8.225,8.8,9.36)
        n=arms02.PIVOTS[False];h=arms02.PIVOTS[True]
        def link(p,k1,k2):return V(p[k2])-V(p[k1])
        u0=link(n,'Upper','Fore');u1=link(h,'Upper','Fore')
        f0=link(n,'Fore','Hand');f1=link(h,'Fore','Hand')
        openarm=blend(u0,u1,grow)
        fore=blend(f0,f1,grow)
        upper=track(t,[(0,u0),(.23,u0),(.69,(143,-59,27)),(.86,(126,-100,39)),
                 (1.12,(3,-163,46)),(1.38,(3,-163,46)),(1.72,(130,-90,5)),
                 (2.18,(94,-22,-157)),(3.17,(85,-24,-163)),(3.45,openarm),
                 (4.25,(104,-27,-189)),(4.94,u1),(6.73,u1),
                 (7.25,(100,-60,-160)),(7.86,(182,-91,-22)),(8.09,(171,-115,23)),
                 (8.44,(145,-135,21)),(8.72,(147,-130,17)),(9.39,(84,-50,-200)),(9.65,u1),(10,u1)])
        lower=track(t,[(0,f0),(.23,f0),(.55,(47,-146,28)),(.77,(-4,-77,148)),
                  (.88,(-51,-82,137)),(1.12,(-128,-94,80)),(1.38,(-128,-94,80)),
                  (1.64,(8,-160,52)),(2.12,(41,-102,-127)),(2.88,(47,-117,-120)),
                  (3.29,(40,-134,-110)),(3.81,fore),(4.26,(58,-154,-138)),
                  (4.93,f1),(6.68,f1),(7.29,(42,-189,-57)),(7.82,(-5,-195,102)),
                  (8.10,(-37,-115,211)),(8.46,(-88,-95,209)),(8.72,(-88,-95,209)),
                  (9.15,(48,-190,8)),(9.62,f1),(10,f1)])
        # Hold the characteristic single raised glove for the reveal.
        # Both arms meet the same local rest frames before the final hold.
        if s<0:
            w=pulse(8.12,8.49,8.85,9.14)
            upper=blend(upper.normalized(),V((92,-60,-186)).normalized(),w)
            lower=blend(lower.normalized(),V((-63,-238,52)).normalized(),w)
        up=mirror(upper.normalized(),s);fw=mirror(lower.normalized(),s)
        ul=blend(u0.length,u1.length,grow);fl=blend(f0.length,f1.length,grow)
        elbow=shoulder+ul*up;wrist=elbow+fl*fw
        ur=mirror(u1,s).normalized().rotation_difference(up).to_matrix()
        fr=frame(fw)@frame(mirror(f1,s)).transposed()
        put('Upper'+b,shoulder,ur,ul/u1.length)
        put('Fore'+b,elbow,fr)
        swap=e(3.65,4.32)
        put('N.Cuff'+b,elbow,frame(fw)@frame(mirror(f0,s)).transposed(),(1-e(4.04,4.43))*min(1.08,fl/f0.length))
        put('S.Cuff'+b,wrist-fw*(fl*swap),fr,fl/f1.length*swap)
        handR=fr@y(s*(-3*gong+7*bump(8.02,8.74)))
        handScale=blend(1.13/1.39,1.,grow)
        put('Wrist'+b,wrist,handR,handScale)
        for k,(p,r,kf) in fingers.sample(t,s,wrist,handR,handScale).items():put(k,p,r,kf)
    return {k:(p*.001,r,float(scale)) for k,(p,r,scale) in out.items()}
