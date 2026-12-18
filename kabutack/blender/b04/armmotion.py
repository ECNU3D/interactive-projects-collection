"""B04. Mirrored telescopic shoulders, two-part claws and independent finger chains.
Lengths are millimetres in the positive-X frame, before torso and hip motion.
"""
from math import radians, sin, pi
from mathutils import Vector as V, Matrix as M
from b08 import fingers

X,Y,Z=V((1,0,0)),V((0,1,0)),V((0,0,1))
I=M.Identity(3)
REFLECT=M.Diagonal(V((-1,1,1)))
PREFIX='Arm.'
H=V((390,-18,1640))
U=V((141,-46,-242))
F=V((36,-236,-71)).normalized()*249
E=H+U
W=E+F

def basis(axis,outer):
    w=axis.normalized()
    u=(outer-w*outer.dot(w)).normalized()
    return M((u,u.cross(w),w)).transposed()

def casing(direction,roll):
    return basis(direction,X+Z*roll)

CLAW=casing(F,.99)
HAND=basis(F,X+Z*.41)
PIVOTS={'Mount':H,'Upper':H,'Fore':E,'Outer':W,'Inner':W,'Wrist':W}
PARENTS={'Mount':('Frame',H-X*106),'Upper':('Mount',E),'Fore':('Upper',W),
         'Outer':('Fore',W+CLAW@V((152,0,157))),
         'Inner':('Fore',W+CLAW@V((-152,0,157))),
         'Wrist':('Fore',W+HAND@V((0,0,89)))}
for stem,points,_ in fingers.chains(W,HAND):
    prev='Wrist'
    for i,(a,b) in enumerate(zip(points,points[1:]),1):
        name=stem+'.'+str(i)
        PIVOTS[name]=a
        PARENTS[name]=(prev,b)
        prev=name

def assign(ob,hero):
    if not hero:return None
    key=ob['part']
    assert key.startswith(PREFIX) and key[len(PREFIX):-2] in PIVOTS,key
    return key

def register(bone):
    for side,mirror in (('.L',I),('.R',REFLECT)):
        for name,(parent,tail) in PARENTS.items():
            ancestor=parent if parent=='Frame' else PREFIX+parent+side
            bone(PREFIX+name+side,ancestor,mirror@PIVOTS[name],mirror@tail,
                 name.startswith(('Mount','Digit','Thumb')))

def ease(t,a,b):
    q=max(0.,min(1.,(t-a)/(b-a)))
    return q*q*(3-2*q)

def track(t,keys):
    a,p=keys[0]
    for b,q in keys[1:]:
        if t<=b:return V(p).lerp(V(q),ease(t,a,b))
        a,p=b,q
    return V(p)

def half(t,side=1):
    left=side>0
    e=lambda a,b:ease(t,a,b)
    pulse=lambda a,b,c,d:e(a,b)-e(c,d)
    # Opposed punch timings and an elastic return to guard.
    rise=e(1.05,2.27)
    lock=e(3.38,4.64)
    raise_arms=pulse(1.04,2.13,3.35,4.33)
    punch=pulse(7.29,7.58,7.71,8.08) if left else pulse(8.00,8.30,8.48,8.88)
    brace=pulse(6.68,7.23,8.91,9.68)
    sh=V((380+10*rise+20*raise_arms,-20+2*lock-60*raise_arms-48*punch,
          1310-30*lock-31*raise_arms))
    du=track(t,[(0,(116,-58,-145)),(.77,(123,-154,-116)),
        (1.48,(135,-172,-91)),(2.14,(217,-173,-51)),
        (3.23,(227,-163,-53)),(4.16,(154,-57,-193)),(4.73,(174,-90,-180)),
        (5.35,(228,-92,-97) if left else (138,-64,-219)),
        (6.21,(145,-59,-209) if left else (229,-73,-126)),
        (6.84,(188,-46,-188)),(7.22,(161,-121,-171)),(8.83,(161,-121,-171)),
        (9.19,(213,-98,-158)),(9.70,U)])
    df=track(t,[(0,(38,-151,-191)),(.75,(-20,-226,-70)),
        (1.27,(29,-236,66)),(2.11,(80,-214,79)),(2.58,(50,-240,39)),
        (3.28,(79,-209,47)),(3.97,(84,-180,-123)),(4.38,F),
        (4.88,(64,-217,-48)),(5.33,(104,-194,61) if left else (43,-180,-141)),
        (6.27,(51,-198,-137) if left else (117,-207,83)),
        (6.90,(127,-181,-64)),(7.26,(-63,-208,120)),(8.98,(-63,-208,120)),
        (9.27,(126,-194,-45)),(9.70,F)])
    du=du.lerp(V((76,-277,-34)),punch)
    df=df.lerp(V((-96,-228,9)),punch)
    # The short upper section slides out of the shoulder socket.
    k=.756+.244*rise
    ul=U.length*k
    claw=1.10-.038*rise
    arm=du.normalized()
    fw=df.normalized()
    el=sh+arm*ul
    wr=el+fw*F.length*claw
    ur=U.normalized().rotation_difference(arm).to_matrix()
    case=casing(fw,.42+.57*rise+.22*brace)
    fr=case@CLAW.transposed()
    # The two jaws pivot about the same through pin. The smaller one
    # opens a little further to leave room for the extended thumb.
    a=t-(.09 if left else 0.)
    open_=ease(a,2.35,3.42)+.042*sin(pi*ease(a,3.27,3.62))
    def jaw(deg):return M.Rotation(radians(deg*open_),3,case.col[1])@fr
    glove=basis(fw,X+Z*(.41+.41*brace+.7*punch))@HAND.transposed()
    palm=wr+fw*(-18+51*ease(a,2.68,3.55)+13*punch)
    scale=1.35+.41*ease(a,2.59,3.47)
    out={'Mount':(sh,I,1.),'Upper':(sh,ur,k),'Fore':(el,fr,claw),
         'Outer':(wr,jaw(-31),claw),'Inner':(wr,jaw(57),claw),
         'Wrist':(palm,glove,scale)}
    uncurl=.21*pulse(3.17,3.61,3.86,4.23)+.09*pulse(5.41,5.89,6.22,6.88)
    out.update(fingers.sample(W,HAND,palm,glove,scale,uncurl,1.))
    return out

def sample(t):
    out={}
    for sign,side,mirror in ((1,'.L',I),(-1,'.R',REFLECT)):
        for key,(p,r,k) in half(t,sign).items():
            out[PREFIX+key+side]=(mirror@p,mirror@r@mirror,k)
    return out

