"""Cobrander arm castings, golden bellows and five articulated fingers per hand.
The super-mode positive-X rest mesh drives both static models and the animation.
"""
from math import pi, cos, sin
from arms import Limb, axes
from . import armmotion as rig, fingers
X,Y,Z=rig.X,rig.Y,rig.Z
H,E,W=rig.H,rig.E,rig.W


class Arm(Limb):
    def __init__(self,sign,hero,mats,animated):
        super().__init__(sign,mats,hero)
        self.hero=hero
        self.side='.L' if sign>0 else '.R'
        self.prefix=('B08.S' if hero else 'B08.N')+self.side+' '
        self.pose=None if hero and animated else rig.half(10 if hero else 0)

    def mesh(self,label,mat,pts,faces,edge=0,**kw):
        if self.pose:
            p,r,k=self.pose[self.part]
            if self.hero:p=p+Z*349  # Hip lift is applied by the parent in the animated rig.
            pivot=rig.PIVOTS[self.part]
            pts=[p+r@((v-pivot)*k) for v in pts]
            edge*=k
        ob=super().mesh(label,mat,pts,faces,edge,**kw)
        ob['part']=rig.PREFIX+self.part+self.side
        return ob

    def pad(self):
        self.part='Mount'
        self.wheel('Axle','midnight',H,X,[(-146,57),(-139,66),(-70,66),(-40,62),(0,62)])
        for t,r,h,key in [(-101,71,16,'navy'),(-89,74,10,'amber'),(-78,78,13,'sun')]:
            self.disc('Shoulder collar',key,H+X*t,X,r,h,2.1)
        self.part='Pad'
        u,v,w=axes(E-H)
        self.ball('Golden pivot','sun',H+w*3,u,94,98)
        self.disc('Inside clutch','navy',H+w*51,w,87,18,4)
        # A hemispheric cowl terminating in a roll. Cut the outer saddle
        # backwards to expose a strip of the gilded inner rotary joint.
        n=72
        rows=[]
        for a in [5,12,20,28,36,44,52,60,68,76,84]:
            angle=a*pi/180
            rows.append((-110*cos(angle),109*sin(angle),0))
        rows.extend([(0,110,0),(30,111,.52),(47,112,.82),
                     (56,112,1),(60,111,1),(62,108,1),
                     (62,103,1),(60,100,1),(55,99,1),(24,98,.5),(-15,95,0)])
        verts=[];faces=[];tags={}
        for j,(d,r,g) in enumerate(rows):
            for i in range(n):
                a=i*2*pi/n
                notch=max(0.,min(1.,(.955-cos(a))/.077))
                notch=1-notch*notch*(3-2*notch)
                verts.append(H+(u*cos(a)+v*sin(a))*r+w*(d-g*57*notch))
                if j:
                    k=j*n+i;l=j*n+(i+1)%n
                    if j>=17:tags[len(faces)]='navy'
                    faces.append((k-n,l-n,l,k))
        faces.extend([tuple(range(n)),tuple(range(len(verts)-n,len(verts)))])
        self.mesh('Scooped shoulder cap','cobalt',verts,faces,tags=tags)

    def upper(self):
        self.part='Upper'
        u,v,w=axes(E-H)
        self.wheel('Biceps core','sun',H,w,[(5,73),(87,79),(192,66),(237,63),(282,65)])
        # A split bottom lip turns inward at the front and rear.
        n=48
        rings=[(42,74,0),(52,81,0),(65,85,0),(92,85,0),(142,82,0),
               (161,81,.22),(172,81,.69),(178,80,1),(181,78,1),(182,72,1),
               (180,67,1),(149,61,0)]
        verts=[];faces=[];tags={}
        for j,(d,r,g) in enumerate(rings):
            for i in range(n):
                a=2*pi*i/n
                delta=35*g*(abs(cos(a))**3)
                verts.append(H+w*(d+delta)+(u*cos(a)+v*sin(a))*r)
                if j:
                    p=j*n+i;q=j*n+(i+1)%n
                    if j>9:tags[len(faces)]='navy'
                    faces.append((p-n,q-n,q,p))
        faces.extend([tuple(range(n)),tuple(range(len(verts)-n,len(verts)))])
        self.mesh('Upper arm sleeve','cobalt',verts,faces,tags=tags)
        self.plate('Gilded escutcheon seat','navy',H+u*82,v,w,u,
                   [(-29,78),(29,78),(17,118),(0,132),(-17,118)],6,2)
        self.plate('Gilded escutcheon','sun',H+u*85,v,w,u,
                   [(-22,79),(22,79),(13,115),(0,125),(-13,115)],4,1.4)
        self.wheel('Elbow sleeve','amber',E,w,[(-98,55),(-83,63),(-8,59),(10,51)])
        for i in range(3):
            self.disc('Accordion baffle','sun',E-w*(75-i*23),w,70-i,20,8)
        self.ball('Elbow pivot','sun',E,u,66,71)
        for t,r,h,mat in [(61,47,16,'midnight'),(69,44,16,'cobalt'),
                          (77,30,6,'navy'),(80,26,5,'indigo')]:
            self.disc('Elbow pin',mat,E+u*t,u,r,h,2.9)

    def gauntlet(self):
        self.part='Fore'
        u,v,w=axes(W-E)
        for s in (-1,1):
            self.plate('Elbow leaf','cobalt',E+u*(60*s),v,w,u,
                       [(-42,112),(-40,20),(-28,-10),(-4,-20),(20,-13),
                        (39,18),(42,87),(30,127)],18,6)
        self.wheel('Forearm gasket','navy',W,w,[(-275,58),(-220,83),(-95,113),(-36,87)])
        # Rounded blue bell, three close-packed steps and the high-gloss yellow end.
        self.wheel('Bell casing','cobalt',W,w,[
            (-280,54),(-275,61),(-260,70),(-247,81),(-223,96),(-201,108),
            (-176,117),(-157,121),(-146,122),(-142,122),(-139,119)],56)
        self.disc('Cuff seal','midnight',W-w*129,w,120,25,2.4,52)
        for j in range(3):
            self.disc('Lathe ring','cobalt',W-w*(136-8*j),w,122.8+j*.30,7.4,2.6,56)
        self.wheel('Sunflower wrist guard','sun',W,w,[
            (-116,119),(-115,122),(-112,124),(-98,124),(-78,122),(-57,118),
            (-40,113),(-24,107),(-11,100),(-5,95),(-2,90),(0,84),
            (0,75),(-2,71),(-5,68),(-12,66)],64)
        self.disc('Guard inner lip','amber',W-w*9,w,69,8,2.4,52)
        self.disc('Recess','midnight',W-w*8,w,64,11,3,48)
        self.disc('Ball race','navy',W-w*3,w,49,9,3.2,40)

    def glove(self):
        self.part='Wrist'
        u,v,w=rig.HAND.col
        def p(a,b,d):return W+u*a+v*b+w*d
        self.ball('Wrist flex joint','midnight',W,w,43,40)
        self.disc('Leather cuff','navy',W+w*16,w,44,15,4.6)
        self.wheel('Glove core','navy',W,w,[(-2,22,27),(10,26,37),(25,29,44),
                     (48,30,51),(61,25,51),(71,18,45),(73,15,35)],32,u,.71)
        outline=[(-41,19),(-29,8),(30,8),(40,16),(49,46),
                 (45,66),(25,72),(-37,69),(-48,54)]
        self.plate('Carpal seam','midnight',p(22,0,0),v,w,u,outline,14,4.6)
        self.plate('Carpal plate','navy',p(27,0,0),v,w,u,outline,14,5)
        for side in (-1,1):
            self.wheel('Palm pad','navy',p(-22,side*22,40),w,
                      [(-21,6,12),(-14,11,20),(3,13,24),(20,9,19),(25,6,12)],16,u,.79)
        for i,(stem,pts,radius) in enumerate(fingers.chains(W,rig.HAND)):
            thumb=stem=='Thumb'
            if not thumb:
                self.part='Wrist'
                self.wheel('Metacarpal rib','cobalt',p(32,fingers.OFFSETS[i]*.81,41),w,
                          [(-17,1.2,4),(-11,2.5,5),(12,3,6),(23,2,5),(25,1,3)],12,u,.71)
            for j,(a,b) in enumerate(zip(pts,pts[1:]),1):
                self.part=stem+'.'+str(j)
                rad=radius*(1.03-j*.034)
                self.ball('Finger joint','midnight',a,v,.86*rad,n=14)
                axis=b-a
                d=axis.length
                self.wheel(stem+' segment '+str(j),'navy',a,axis,
                           [(-.24*rad,.68*rad),(-.05*rad,.86*rad),(.25*rad,.98*rad),
                            (.4*d,rad),(.76*d,.97*rad),(.91*d,.93*rad),(d+.08*rad,.84*rad),
                            (d+.29*rad,.64*rad)],16,v,.73)
                if j+1==len(pts):
                    self.ball('Grip tip','navy',b,axis,.84*rad,.81*rad,n=14)


def build(hero,M,animated=False):
    for sign in (-1,1):
        arm=Arm(sign,hero,M,animated)
        arm.pad()
        arm.upper()
        arm.gauntlet()
        arm.glove()

