"""Cobrander. One telescoping arm pair for both modes, driven in millimetres.
The caller applies the common body turn, lean and hip lift after sample().
"""
from mathutils import Vector as V, Matrix as M
from . import fingers

I=M.Identity(3)
X,Y,Z=V((1,0,0)),V((0,1,0)),V((0,0,1))
REFLECT=M.Diagonal(V((-1,1,1)))
H0,E0,W0=V((246,0,1160)),V((368,-78,1080)),V((303,-333,1122))
H,E,W=V((303,0,1740)),V((402,-30,1470)),V((445,-184,1211))
U0,F0=E0-H0,W0-E0
U,F=E-H,W-E
R0=V((-.77,-.63,.12)).normalized()
R=V((-.125,-.48,-1)).normalized()
BACK0=V((.61,-.88,.16))
BACK=V((1,1.03,0))
PREFIX='Arm.'


def basis(direction,back=X):
    w=direction.normalized()
    u=(back-w*back.dot(w)).normalized()
    return M((u,u.cross(w),w)).transposed()


HAND=basis(R,BACK)
PIVOTS={'Mount':H,'Pad':H,'Upper':H,'Fore':E,'Wrist':W}
PARENTS={'Mount':('Frame',H-X*100),'Pad':('Mount',H+Z*99),
         'Upper':('Mount',E),'Fore':('Upper',W),'Wrist':('Fore',W+R*91)}
for stem,pts,radius in fingers.chains(W,HAND):
    parent='Wrist'
    for j,(a,b) in enumerate(zip(pts,pts[1:]),1):
        key=stem+'.'+str(j)
        PIVOTS[key]=a
        PARENTS[key]=(parent,b)
        parent=key


def register(bone):
    for side,mirror in (('.L',I),('.R',REFLECT)):
        for part,(parent,tail) in PARENTS.items():
            ancestor='Frame' if parent=='Frame' else PREFIX+parent+side
            bone(PREFIX+part+side,ancestor,mirror@PIVOTS[part],mirror@tail,
                 part.startswith(('Mount','Thumb','Digit')))


def assign(ob,hero):
    if not hero:return None
    part=ob['part']
    assert part.startswith(PREFIX) and part[len(PREFIX):-2] in PIVOTS,part
    return part


def ease(t,a,b):
    q=max(0.,min(1.,(t-a)/(b-a)))
    return q*q*(3-2*q)


def track(t,keys):
    start,value=keys[0]
    for end,target in keys[1:]:
        if t<=end:
            return V(value).lerp(V(target),ease(t,start,end))
        start,value=end,target
    return V(value)


def half(t,side=1):
    """Positions in the +X modelling frame. Mirror *after* evaluating the pose."""
    left=side>0
    def e(a,b):return ease(t,a,b)
    def pulse(a,b,c,d):return e(a,b)-e(c,d)
    rise=e(1.35,2.70)
    unfurl=e(1.70,2.64)
    stretch=e(1.67,2.60)
    arc=pulse(.28,.99,2.05,2.68)
    brace=pulse(3.50,4.33,4.74,5.69)
    display=pulse(7.20,7.96,8.70,9.51)
    sh=V((246+92*unfurl,-28*arc-12*brace-14*display,1160+231*rise))
    # Reach forward to clear the open bonnet before swinging outwards. The
    # upper shank telescopes until the shoulder ball seats in its blue shell.
    torso=track(t,[
        (0,U0),(.22,U0),(.55,(112,-89,-106)),(1.12,(131,-128,3)),
        (1.71,(128,-134,-15)),(2.14,(210,-161,18)),(2.42,(231,-101,6)),
        (2.79,(171,-57,-157)),(3.34,U),(3.56,U),
        (3.93,(171,-189,-76) if left else (216,-82,-131)),
        (4.37,(243,-129,35)),(4.62,(236,-125,-15) if left else (249,-86,2)),
        (5.21,(196,-102,-174) if left else (265,-78,-59)),
        (5.70,(154,-61,-217) if left else (183,-43,-190)),
        (6.03,(247,-67,-92) if left else (155,-39,-215)),
        (6.56,(238,-160,4) if left else (175,-79,-207)),
        (7.22,(163,-72,-222) if left else (144,-38,-242)),
        (7.69,(163,-197,-114) if left else (222,-142,-107)),
        (8.16,(195,-184,-113) if left else (191,-137,-164)),
        (8.66,(204,-179,-109) if left else (194,-140,-170)),
        (9.12,(175,-96,-191)),(9.65,U),(10,U)])
    lower=track(t,[
        (0,F0),(.22,F0),(.61,(-32,-253,-15)),(1.11,(4,-258,117)),
        (1.64,(-10,-256,94)),(2.11,(106,-265,73)),(2.4,(128,-266,-58)),
        (2.94,(100,-176,-203)),(3.33,F),(3.56,F),
        (3.96,(43,-278,87) if left else (122,-234,-112)),
        (4.37,(88,-223,194)),(4.65,(54,-241,119) if left else (159,-217,41)),
        (5.24,(80,-227,-126) if left else (176,-208,-32)),
        (5.71,(66,-212,-192) if left else (110,-173,-207)),
        (6.05,(176,-192,-84) if left else (110,-153,-218)),
        (6.54,(89,-271,100) if left else (83,-196,-226)),
        (7.25,(50,-260,-121) if left else (71,-197,-203)),
        (7.70,(17,-268,113) if left else (55,-255,97)),
        (8.16,(-18,-226,198) if left else (-32,-239,161)),
        (8.67,(-19,-219,204) if left else (-28,-245,163)),
        (9.08,(53,-282,-21)),(9.63,F),(10,F)])
    up,fw=torso.normalized(),lower.normalized()
    ul=U0.length+(U.length*1.105-U0.length)*stretch
    fl=F0.length+(F.length*1.094-F0.length)*unfurl
    # A short sliding shoulder carrier keeps the socket ahead of the
    # yellow hood louvers without disturbing the folded wrist position.
    slide=V((16,-88,0))*(1-e(1.23,1.87))
    sh+=slide
    step=up*ul-slide*.96
    ul,up=step.length,step.normalized()
    el=sh+up*ul
    wr=el+fw*fl
    ur=U.normalized().rotation_difference(up).to_matrix()
    fr=F.normalized().rotation_difference(fw).to_matrix()
    # Wrist dorsum, finger direction and extension have independent controls.
    # For the presentation the raised left glove turns palm-out.
    show=display if left else 0.
    hand_shift=track(t,[
        (0,R0-F0.normalized()),(.3,R0-F0.normalized()),
        (1.09,(-.15,-.08,.19)),(1.67,(-.12,0,.12)),(2.28,(-.16,.02,.14)),
        (3.33,R-F.normalized()),(3.59,R-F.normalized()),(4.3,(-.14,.03,.12)),
        (5.8,(-.19,.01,-.02)),(6.6,(-.11,-.03,.08)),(7.30,(-.18,0,0)),
        (8.07,(.09,.46,.33) if left else (-.03,.13,.24)),
        (8.69,(.09,.46,.33) if left else (-.03,.13,.24)),
        (9.15,(-.17,0,-.095)),(9.65,R-F.normalized())])
    dorsal=track(t,[
        (0,BACK0),(.35,BACK0),(1.09,(1,.22,0)),(1.73,(1,.05,0)),
        (2.30,(1,.68,.1)),(3.34,BACK),(3.60,BACK),(4.38,(1,.42,0)),
        (5.52,(1,.91,.05)),(6.50,(1,.47,0)),(7.31,(1,.80,0)),
        (8.07,(.22,1,.23) if left else (1,.41,.18)),
        (8.68,(.22,1,.23) if left else (1,.41,.18)),
        (9.19,(1,.82,.1)),(9.65,BACK)])
    hand=basis(fw+hand_shift,dorsal)@HAND.transposed()
    k=.893+.277*unfurl
    opened=(.83*(1-e(.25,1.04))+.55*pulse(1.8,2.25,2.62,3.33)
            +.11*pulse(3.59,3.91,4.04,4.32)+.23*pulse(5.44,5.85,6.08,6.41)+show)
    out={'Mount':(sh,I,.66+.41*unfurl),'Pad':(sh,ur,.61+.53*unfurl),
         'Upper':(sh,ur,ul/U.length),'Fore':(el,fr,fl/F.length),
         'Wrist':(wr,hand,k)}
    out.update(fingers.sample(W,HAND,wr,hand,k,opened,.16+.84*unfurl))
    return out


def sample(t):
    out={}
    for sign,side,mirror in ((1,'.L',I),(-1,'.R',REFLECT)):
        for key,(p,r,k) in half(t,sign).items():
            out[PREFIX+key+side]=(mirror@p,mirror@r@mirror,k)
    return out

