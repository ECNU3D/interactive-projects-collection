"""Rigid transformation choreography, in metres, Z-up. Evaluated once for Blender and glTF.
Pivots remain in the suit's modelling coordinates. A half roll exchanges the left & right sides.
Timing is relative to the start of this original continuous take, not to the source edits.
"""
from math import pi, sin, cos, exp, radians as rad
from mathutils import Vector as V, Matrix as Mat, Quaternion
import arms, re
N=1.52/1036
S=2.10/834
FPS=30
DURATION=10
CHAPTERS=[(0,'蓄力'),(1.25,'眼神切换'),(1.94,'前臂展足'),(3.24,'侧翻倒置'),
          (4.8,'胸腰展开'),(5.47,'腿部转臂'),(6.44,'头盔升起'),(7.55,'举拳锁定'),(8.83,'落地')]
O=V((0,0,0)); Z=V((0,0,1))
cn=V((0,0,.780));cs=V((0,0,1.321))
def x(a):return Mat.Rotation(rad(a),3,'X')
def y(a):return Mat.Rotation(rad(a),3,'Y')
def z(a):return Mat.Rotation(rad(a),3,'Z')
I=Mat.Identity(3)
F=y(180)
small=.00006
def scale(k):return max(small,k)
def mix(a,b,u):return a+(b-a)*u
def ease(u):return 0. if u<=0 else 1. if u>=1 else u*u*(3.-2.*u)
def pivot(name):
    return bones[name][1]
def side(s):return '.L' if s==1 else '.R'
def npos(a,b,c):return V((a,b,c))*N
def spos(a,b,c):return V((a,b,c))*S
def interpolate(a,b,u):
    return a.to_quaternion().slerp(b.to_quaternion(),u).to_matrix()
def rot_to(a,b):return a.normalized().rotation_difference(b.normalized()).to_matrix()
bones={}
def bone(name,parent,origin,tip=None,hidden=False):
    if tip is None:tip=origin+Z*.065
    bones[name]=(parent,origin,tip,hidden)
bone('Master',None,cn,cn+Z*.20)
bone('N.Shell','Master',cn,cn+Z*.232)
bone('N.Face','N.Shell',npos(0,0,687),npos(0,0,801))
bone('N.Visor','N.Shell',npos(0,145,750),npos(0,0,851))
bone('N.Horn','N.Visor',npos(0,-55,838),npos(0,0,1006))
bone('S.Waist','Master',spos(0,0,393),spos(0,0,456))
bone('S.Core','S.Waist',spos(0,0,460),spos(0,0,557))
bone('S.Chest','S.Core',spos(0,0,553),spos(0,0,655))
bone('S.Back','S.Chest',spos(0,65,552),spos(0,65,636),True)
bone('S.Helmet','S.Chest',spos(0,0,656),spos(0,0,739))
bone('S.Horn','S.Helmet',spos(0,-25,724),spos(0,0,806))
for s in (1,-1):
    b=side(s)
    def add(stem,parent,p,q=None,extra=False):
        part=npos if stem[0]=='N' else spos
        def v(a):return part(a[0]*s,a[1],a[2])
        bone(stem+b,parent,v(p),v(q) if q else None,extra)
    add('N.Brow','N.Face',(32,-120,786),(56,-99,782),True)
    add('N.Lid','N.Face',(39,-132,775),(39,-139,749),True)
    add('N.Eye','N.Face',(29,-142,742),(32,-153,743),True)
    add('N.Upper','N.Shell',arms.COMPACT_SHOULDER,arms.COMPACT_ELBOW)
    add('N.Fore','N.Upper'+b,arms.COMPACT_ELBOW,arms.COMPACT_WRIST)
    add('N.Fin','N.Fore'+b,(317,-45,550),(337,-53,519),True)
    add('N.Hand','N.Fore'+b,arms.COMPACT_WRIST,(288,-67,469))
    add('N.Hip','N.Shell',(55,0,346),(60.5,0,295))
    add('N.Shank','N.Hip'+b,(60.5,0,295),(60.5,0,129))
    add('N.Sole','N.Shank'+b,(65,-42,109),(71,-121,34))
    add('S.Thigh','S.Waist',(44,0,394),(69,0,250))
    add('S.Shin','S.Thigh'+b,(69,0,250),(88,0,59))
    add('S.Foot','S.Shin'+b,(88,0,59),(108,-113,27))
    add('S.Pad','S.Chest',arms.SUPER_SHOULDER,(136,-36,625))
    add('S.Upper','S.Pad'+b,arms.SUPER_SHOULDER,arms.SUPER_ELBOW)
    add('S.Fore','S.Upper'+b,arms.SUPER_ELBOW,arms.SUPER_WRIST)
    add('S.Heel','S.Fore'+b,(170,5,451),(181,17,424),True)
    add('S.Hand','S.Fore'+b,arms.SUPER_WRIST,arms.SUPER_PALM_TIP)
    for prefix,unit,source in [('N',N,arms.compact_hand_points),('S',S,arms.super_hand_points)]:
        for name,pts in source(s).items():
            parent=prefix+'.Hand'+b
            for j,(a,c) in enumerate(zip(pts,pts[1:])):
                key=prefix+'.'+name.replace(' ','')+'.'+str(j+1)+b
                bone(key,parent,a*unit,c*unit,True)
                parent=key

def assign(ob,form):
    # For flexure spheres and segments find the correct digit by the mesh centre.
    name=ob.name
    if name.startswith(('N.L ','S.L ','N.R ','S.R ')):
        b=name[1:3];tag=name[4:];p=name[0]+'.'
        if tag.startswith(('Digit','Thumb')):
            finger=tag[:7].replace(' ','') if tag.startswith('Digit') else 'Thumb'
            key=p+finger+'.'
            m=re.match(r'Digit \d\.(\d)',tag)
            if m:return key+m[1]+b
            center=ob.matrix_world@(sum((V(v) for v in ob.bound_box),V((0,0,0)))/8)
            def score(k):
                _,a,c,_=bones[k]
                return (center-(a if 'joint' in tag or 'flexure' in tag else (a+c)*.5)).length
            return min((k for k in bones if k.startswith(key) and k.endswith(b)),key=score)
        if tag.startswith(('Palm','Dorsal','Tendon','Metacarpal','Cuff','Wrist / bearing')):return p+'Hand'+b
        if p=='N.':
            if tag.startswith('Hip'):g='Hip'
            elif tag.startswith('Shin') or tag.startswith(('Ankle · dark','Ankle · silver','Ankle · upper')):g='Shank'
            elif tag.startswith(('Foot','Ankle')):g='Sole'
            elif tag.startswith(('Humerus','Bicep','Shoulder')):g='Upper'
            elif tag.startswith(('Forearm / dorsal','Forearm / fin','Pivot ','Forearm / black')):g='Fin'
            elif tag.startswith('Wrist / seal'):g='Hand'
            else:g='Fore'
        else:
            if tag.startswith('Pelvis'):return 'S.Waist'
            if tag.startswith('Thigh'):g='Thigh'
            elif tag.startswith(('Foot','Heel')):g='Foot'
            elif tag.startswith('Pauldron'):g='Pad'
            elif tag.startswith(('Upper arm','Elbow / flexible')):g='Upper'
            elif tag.startswith(('Wrist / folded','Wrist / toe','Wrist / sole')):g='Heel'
            elif tag.startswith(('Vambrace','Elbow','Wrist')):g='Fore'
            else:g='Shin'
        return p+g+b
    if form=='normal':
        b=side(1 if (ob.matrix_world@sum((V(v) for v in ob.bound_box),O)).x>=0 else -1)
        if 'Brow' in name:return 'N.Brow'+b
        if 'iris' in name or 'Catchlight' in name:return 'N.Eye'+b
        if any(t in name for t in ['Ceramic','Eyepiece','Nose']):return 'N.Face'
        if name.startswith('Crest') or 'crest' in name:return 'N.Horn'
        if name.startswith(('Inset','Frame')) or any(t in name for t in ['Barrel','gasket','Rear case']):return 'N.Shell'
        return 'N.Visor'
    if name.startswith('Crest') or any(t in name for t in ['Lance crown','antenna','Forked tip']):return 'S.Horn'
    if name.startswith('Inset') or any(t in name for t in ['Lower cowl','Waist return','Back latch','Centre hinge','Back hinge']):return 'S.Waist'
    if any(t in name for t in ['Abdomen','Girdle','Belt','Insignia','K crest','Fillet']):return 'S.Core'
    if 'Back cover' in name or 'Back stripe' in name:return 'S.Back'
    if name.startswith('Frame') or 'Breastplate' in name or 'Collar ring' in name:return 'S.Chest'
    return 'S.Helmet'


# Independent covers can slide off the same supporting chassis while the limbs are under load.
bone('N.Barrel','N.Shell',cn,cn+Z*.14,True)
bone('S.Cowl','S.Waist',spos(0,0,425),spos(0,0,458),True)
def sample(t):
    def e(a,b):return ease((t-a)/(b-a))
    def pulse(a,b,c,d):return e(a,b)-e(c,d)
    def arc(a,b):
        u=(t-a)/(b-a)
        return 4*u*(1-u) if 0<u<1 else 0
    rise=e(.68,1.55); settle=e(8.75,9.32)
    crouch=pulse(.18,.58,.58,.81)
    landing=pulse(9,9.27,9.28,9.82)
    crouch2=pulse(9.49,9.67,9.67,9.95)
    # A lateral roll, then a turn around the now upright chassis to expose the rear hinge.
    roll=180*e(3.16,5.04)+4.3*pulse(4.59,5.03,5.03,5.34)-4.7*pulse(2.64,3.19,3.19,3.55)
    yaw=9*pulse(.08,.7,.7,1.65)+24*pulse(1.88,2.83,2.83,3.89)+20*e(3.53,4.77)+340*e(5.39,7.53)
    pitch=-8*crouch+7*pulse(.65,.94,.94,1.52)-6*pulse(3.42,4.03,4.03,4.71)
    # The takeoff and landing use parabolic arcs. The central part is a suspended transformation.
    rootheight=cn.z+.595*rise+.16*e(3.0,5.5)-.214*settle+.26*arc(.67,2.08)+.18*arc(7.73,9.24)
    rootheight-=.061*crouch+.081*landing+.006*crouch2
    root=V((0,0,rootheight))
    mr=z(yaw)@x(pitch)@y(roll)
    out={'Master':(root,mr,1.)}
    local={}
    def setp(k,p,r=I,sz=1.):
        local[k]=(p,r,scale(sz))
    def follow(k,par,rot=I,off=O,kf=1.):
        p,r,sz=local[par]
        setp(k,p+r@((pivot(k)-pivot(par)+off)*sz),r@rot,sz*kf)
    def n(k):return pivot(k)-cn
    def h(k):return F@(pivot(k)-cs)
    base=e(4.41,4.96)
    # Keep the outgoing shell seated until the shoulder axle engages the new chassis.
    depart=e(4.65,5.22)
    stage=e(4.83,5.68)
    # Chest slides away from the pelvis. The painted faces meet at the same inverted seam.
    setp('N.Shell',O,I,1-.99994*e(6.30,6.55))
    setp('N.Barrel',O,I,(1-.035*base)*(1-depart))
    close=e(4.04,4.62)
    openhead=e(3.47,4.53)
    setp('N.Face',n('N.Face')-Z*.213*close,I,1-e(4.28,4.94))
    v=n('N.Visor')+V((0,-.105*openhead-.067*e(4.51,5.31),-.085*openhead-.255*e(4.54,5.60)))
    setp('N.Visor',v,x(-170*openhead-10*e(4.47,5.1)),(1-.28*openhead)*(1-e(4.91,5.57)))
    stow=e(3.32,4.22)
    follow('N.Horn','N.Visor',x(-10*stow),V((0,.067,-.142))*stow,1-stow)
    wc=h('S.Waist')-Z*(.126*(1-stage))
    setp('S.Waist',wc,F)
    setp('S.Cowl',h('S.Cowl')-Z*.126*(1-stage),F,base)
    setp('S.Core',h('S.Core')-Z*.026*(1-stage),F,e(4.47,4.87))
    setp('S.Chest',h('S.Chest')+Z*.108*(1-stage),F,base)
    follow('S.Back','S.Chest',off=V((0,-.07*(1-e(4.86,5.67)),0)),kf=e(4.73,5.48))
    lift=e(6.25,7.08)+.032*pulse(6.92,7.1,7.1,7.29)
    setp('S.Helmet',h('S.Helmet')+Z*.286*(1-lift),F@z(-16*pulse(6.25,6.79,6.8,7.53))@x(7*pulse(6.23,6.87,6.87,7.38)+8*landing),e(6.02,6.34))
    flip=e(6.60,7.22)
    follow('S.Horn','S.Helmet',x(-7*(1-flip)),V((0,.034,-.105))*(1-flip),.04+.96*flip)
    for s in (1,-1):
        a=side(s);b=side(-s)
        focus=e(1.26,1.52)
        blink=pulse(1.21,1.35,1.35,1.53)
        follow('N.Eye'+a,'N.Face',off=V((-.004*s*focus,-.0005,-.004*focus)))
        follow('N.Brow'+a,'N.Face',y(-s*6*focus),V((0,-.005*focus,.004*focus-.015*blink)))
        openLid=e(1.19,1.39)
        follow('N.Lid'+a,'N.Face',off=V((0,.033*(1-openLid),.013*(1-openLid)-.024*blink)),kf=openLid)
        # Forearms telescope into the boots. Upper arms and thighs use the same moving pivot.
        A='N.Upper'+a; B='N.Fore'+a; C='N.Hand'+a
        D='S.Thigh'+b; E='S.Shin'+b; G='S.Foot'+b
        fold=e(1.78,2.42); stretch=e(2.13,3.77); latch=e(3.35,4.72)
        attack=pulse(.10,.58,.62,1.42)
        reach=pulse(.57,1.11,1.23,2.11)
        alpha=-6*attack+24*reach+11*fold+29*stretch+88*latch+6*e(4.63,5.01)
        drive=y(-s*alpha)@x(14*attack)
        elbow=drive@x(-64*attack-18*reach+15*fold)
        top=mix(n(A),h(D)-Z*.126*(1-stage),e(2.94,4.67))
        knee=top+drive@(n(B)-n(A))
        ankle=knee+elbow@(n(C)-n(B))
        init=1-e(2.94,3.58)
        setp(A,top,drive,init)
        setp(B,knee,elbow,1-e(2.27,2.89))
        follow('N.Fin'+a,B,x(-88*fold),V((-.044*s,0,.060))*fold,1-fold)
        follow(C,B,x(65*fold)@y(-s*16*fold),V((-.062*s,.043,.102))*fold,1-fold)
        # A second hinge on each bracer deploys the sole before the 180 degree roll.
        thighangle=s*(129-alpha-4*stretch+9*latch)
        thighRotation=y(thighangle)@F
        shinRotation=y(thighangle+4*s*(1-latch))@F
        legscale=.469+.531*e(2.88,5.16)
        shinscale=.465+.535*e(2.22,4.90)
        pK=mix(knee,top+thighRotation@((pivot(E)-pivot(D))*legscale),e(2.81,3.64))
        pF=pK+shinRotation@((pivot(G)-pivot(E))*shinscale)
        if t>=8.5:
            # Two-link planted-leg compensation during the landing.
            extension=max(0,cs.z-rootheight)
            flex=min(.99,extension/.09)**.5
            pK+=V((.012*s,-.177*flex,-extension*.56))
            pF+=V((0,0,-extension-.0023*pulse(9.12,9.19,9.25,9.33)-.00019*pulse(9.26,9.34,9.95,10.0)))
            thighRotation=rot_to(thighRotation@(pivot(E)-pivot(D)),pK-top)@thighRotation
            shinRotation=rot_to(shinRotation@(pivot(G)-pivot(E)),pF-pK)@shinRotation
        setp(D,top,thighRotation,legscale*e(2.59,3.26))
        setp(E,pK,shinRotation,shinscale*e(1.87,2.53))
        soleRot=shinRotation@x(109*(1-e(2.27,3.10)))@z(28*s*pulse(2.21,2.62,2.62,3.23))
        pF=mix(knee+(ankle-knee)*.57,pF,e(2.01,2.57))
        setp(G,pF,soleRot if t<8.5 else F,shinscale*e(1.91,2.43))
        # Head becomes the lower casing. Legs spread laterally, then the foot folds onto the wrist.
        J='N.Hip'+a; K='N.Shank'+a; L='N.Sole'+a
        U='S.Upper'+b; W='S.Fore'+b; H='S.Hand'+b; P='S.Pad'+b
        pivotStart=pulse(1.04,1.65,2.60,3.33)
        swivel=e(4.60,5.58)
        toe=pulse(.61,1.05,1.24,2.00)
        kneeFlex=27*crouch
        rJ=y(-s*(7*pivotStart+81*swivel))@x(-kneeFlex-12*toe)
        rK=rJ@x(kneeFlex*1.59+20*toe)
        # The compact hip becomes the centre of the shoulder bearing.
        # Carry it around the outside corner, then seat the shaft before lowering the arm.
        travel=e(4.49,5.42)
        hip=mix(n(J),h(P),travel)
        hip+=V((s*.012*pulse(5.11,5.34,5.34,5.55),0,.013*arc(4.49,5.37)))
        sh=hip+rJ@(n(K)-n(J))
        sole=sh+rK@(n(L)-n(K))
        if t<.81:
            # Stabilise both soles in the preparatory squat.
            fixed=mr.inverted()@(pivot(L)-root+Z*(.00055*pulse(.175,.29,.645,.751)+.00215*pulse(.554,.630,.715,.803)))
            sole=mix(sole,fixed,1-e(.703,.805))
            sh=mix(sh,hip+V((s*.009,-.107,-.017)),crouch)
            # Let the gaiter travel along the shin instead of losing the ankle pin on take-off.
            sh+=((sole-sh).normalized())*max(0,(sole-sh).length-(n(L)-n(K)).length+.002)
            rK=rot_to(n(L)-n(K),sole-sh)
            rJ=rot_to(n(K)-n(J),sh-hip)
        setp(J,hip,rJ,1-e(4.98,5.67))
        setp(K,sh,rK,1-e(5.60,6.07))
        footFold=e(5.46,6.25)
        soleR=interpolate(mr.inverted(),rK@x(18*toe-134*footFold),e(.728,.87))
        setp(P,hip,F,e(4.65,5.24))
        # One shared shoulder axis for the entire sweep. Neither the upper
        # arm nor its pivot can slide back into the barrel as the arm lowers.
        down=e(5.69,6.79)
        liftArm=pulse(7.36,8.13,8.69,9.50)
        bend=pulse(7.86,8.53,8.72,9.58)
        arcc=1-down
        lean=(82.4*arcc+81.6*liftArm+11*landing
              +2.6*pulse(6.34,6.72,6.72,7.17)+1.4*pulse(9.41,9.68,9.68,10.0))
        ur=y(s*lean)@F@x(-15*landing)
        # Elbow follows the rotating humerus. The forearm has a different
        # neutral rake, so its own hinge must compensate near horizontal.
        foreLean=69*arcc+68*liftArm+13*landing+98*bend
        fr=y(s*foreLean)@F@x(-8*arcc-27*landing)
        extension=e(4.98,5.75)
        sleeve=e(5.20,6.02)
        sw=hip+ur@((pivot(W)-pivot(U))*extension)
        wrist=sw+fr@((pivot(H)-pivot(W))*sleeve)
        setp(U,hip,ur,extension)
        setp(W,sw,fr,sleeve)
        follow('S.Heel'+b,W,x(61*(1-footFold)),V((0,-.074,.031))*(1-footFold),e(5.8,6.28))
        setp(H,wrist,fr@x(11*bend),e(5.79,6.42))
        target=local['S.Heel'+b][0]
        setp(L,mix(sole,target,e(5.47,6.13)),soleR,1-e(5.82,6.29))
        for k,fingerSign in [(C,s),(H,-s)]:
            form=k[0]
            for letter in ['Digit1','Digit2','Digit3','Digit4','Thumb']:
                parent=k
                for j in range(1,4 if letter=='Thumb' else 5):
                    key=form+'.'+letter+'.'+str(j)+side(fingerSign)
                    flex=(attack+fold)*5 if form=='N' else -5*pulse(5.82,6.34,6.40,6.96)
                    if letter=='Thumb':flex*=-.75
                    follow(key,parent,y(flex*fingerSign))
                    parent=key
    for k,(p,r,sz) in local.items():out[k]=(root+mr@p,mr@r,sz)
    for k,socket in sockets.items():
        p,r,sz=out[k]
        out[socket]=(p,r,sz)
        out[k]=(p,r,1.)
    return out


# Support joints carry rotation and translation only. A separate terminal bone drives
# a sliding shell's scale, so retracting it can never amplify its children's movement.
parents={p for p,*_ in bones.values()}
sockets={}
for k,(parent,head,tip,hidden) in list(bones.items()):
    if k not in parents or k=='Master' or any(n in k for n in ['.Hand','.Digit','.Thumb']):continue
    sockets[k]=k+'.Part'
    bone(k+'.Part',k,head,head+(tip-head)*.44,True)

