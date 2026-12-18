"""B04. A red two-leaf hemispherical shell surrounds each black fist.
Mesh coordinates, axes and finger chains have one positive-X bind pose.
"""
from math import pi,sin,cos,radians
from arms import Limb, axes
from b08 import fingers
from . import armmotion as rig
X,Y,Z=rig.X,rig.Y,rig.Z
H,E,W=rig.H,rig.E,rig.W


class Arm(Limb):
    def __init__(self,sign,hero,mats,animated):
        super().__init__(sign,mats,hero)
        self.hero=hero
        self.side='.L' if sign>0 else '.R'
        self.prefix=('B04.S' if hero else 'B04.N')+self.side+' '
        self.pose=None if hero and animated else rig.half(10 if hero else 0)

    def mesh(self,label,mat,pts,faces,edge=0,**kw):
        if self.pose:
            p,r,k=self.pose[self.part]
            if self.hero:p=p+Z*360
            pivot=rig.PIVOTS[self.part]
            pts=[p+r@((v-pivot)*k) for v in pts]
            edge*=k
        ob=super().mesh(label,mat,pts,faces,edge,**kw)
        ob['part']=rig.PREFIX+self.part+self.side
        return ob

    def upper(self):
        self.part='Mount'
        self.wheel('Shoulder / axle','black',H,X,[(-172,53),(-129,62),(-46,62),(-44,56)])
        self.disc('Shoulder / clutch','rubber',H-X*88,X,72,19,5)
        self.disc('Shoulder / thrust ring','black',H-X*74,X,80,10,3)
        self.ball('Shoulder / ball','black',H,X,86,83)
        self.part='Upper'
        u,v,w=axes(E-H)
        self.wheel('Arm / tapered sleeve','black',H,w,[(16,65),(43,79),(63,83),
            (88,83),(116,81),(165,75),(176,73),(180,68),(181,61),(212,59)],48)
        self.wheel('Elbow / core','rubber',E,w,[(-109,58),(-80,64),(-29,63),(5,55)])
        for i in range(3):
            self.disc('Elbow / compression ring','black',E-w*(93-24*i),w,
                      74-2*i,18,5,40)
        self.ball('Elbow / spherical bearing','black',E,u,70,75)
        self.disc('Elbow / bearing rim','rubber',E+u*62,u,39,12,4)
        self.disc('Elbow / pin','black',E+u*68,u,34,12,4)
        self.disc('Elbow / rivet','silver',E+u*74,u,12,3,1)

    def gauntlet(self):
        self.part='Fore'
        u,v,w=rig.CLAW.col
        self.disc('Cuff / gasket','darkred',E+w*26,w,82,39,6)
        # One continuous bell casting from the elbow to the split dome.
        self.wheel('Cuff / bell','red',W,w,[(-242,74),(-241,85),(-237,93),(-228,96),
            (-199,101),(-174,112),(-150,129),(-123,151),(-102,165),(-79,176),
            (-59,180),(-36,182),(-20,183),(-9,183),(-6,181),(-5,175),
            (-7,171),(-19,165),(-22,139),(-21,115),(-26,94)],64)
        self.disc('Cuff / lining','darkred',W-w*24,w,173,29,9)
        self.disc('Cuff / race','rubber',W-w*10,w,132,17,5)
        self.disc('Cuff / wrist housing','black',W-w*2,w,101,16,6)
        self.disc('Cuff / telescoping shaft','rubber',W+w*15,w,67,70,8)
        for s in (-1,1):
            self.disc('Claw / bearing','darkred',W+v*s*172,v,56,46,11)
            self.disc('Claw / joint cap','red',W+v*s*194,v,53,34,12)
            self.ball('Claw / pivot cover','red',W+v*s*202,v,48,16)
            self.plate('Claw / linkage','red',W+v*s*180,u,w,v,
                       [(-48,0),(-45,-45),(-29,-82),(0,-92),(29,-82),(45,-45),(48,0)],23,10)

    def jaw(self,s):
        self.part='Outer' if s>0 else 'Inner'
        u,v,w=rig.CLAW.col
        # Sweep a hollow cap around the common pivot. Both shells have
        # rolled edges, a darkened inside and stiffeners on the inner wall.
        n=30
        def panel(label,rings,material,lining=False):
            verts=[];faces=[];tags={}
            for j,(lat,r,offset) in enumerate(rings):
                a=radians(lat)
                for i in range(n+1):
                    b=radians(.7+offset+(88.45-2*offset)*i/n)
                    verts.append(W+(s*u*cos(b)+w*sin(b))*(r*cos(a))+v*(r*sin(a)))
                    if i and j:
                        k=len(verts)-1
                        if lining and j>len(rings)//2:tags[len(faces)]='darkred'
                        faces.append((k-n-2,k-n-1,k,k-1))
            for i in range(n):
                k=(len(rings)-1)*(n+1)+i
                faces.append((k,k+1,i+1,i))
            for i in [0,n]:
                # Close each radial edge with corresponding inside and outside vertices.
                for j in range(len(rings)//2-1):
                    k=j*(n+1)+i
                    l=(len(rings)-1-j)*(n+1)+i
                    faces.append((k,k+n+1,l-n-1,l))
            self.mesh(label,material,verts,faces,3.2 if lining else 0,tags=tags)
        a=[-77+i*154/36 for i in range(37)]
        panel('Claw / domed shell',[(i,203,0) for i in a]+[(i,188,0) for i in reversed(a)],'red',True)
        for m in (-56,-34,-12,12,34,56):
            panel('Claw / internal reinforcing bead',[(m+b,r,4) for b,r in
                  [(-1.7,190),(1.7,190),(1.5,184),(.8,181),(-.8,181),(-1.5,184)]],'darkred')
        # Raised annular red lip on the cut edge.
        for a in (0,1):
            end=89.15 if a else .7
            pts=[]
            for i in range(49):
                phi=radians(-76+152*i/48)
                pts.append(W+(s*u*cos(radians(end))+w*sin(radians(end)))*(195*cos(phi))
                           +v*(195*sin(phi)))
            verts=[];faces=[]
            for j,p in enumerate(pts):
                tangent=pts[min(j+1,48)]-pts[max(0,j-1)]
                b=(p-W).normalized()
                c=tangent.normalized().cross(b)
                for i in range(10):
                    theta=i*pi/5
                    verts.append(p+b*(7.8*cos(theta))+c*(2.3*sin(theta)))
                    if j:
                        k=j*10+i;l=j*10+(i+1)%10
                        faces.append((k-10,l-10,l,k))
            faces.extend([tuple(range(10)),tuple(range(len(verts)-10,len(verts)))])
            self.mesh('Claw / rolled lip','red',verts,faces)

    def glove(self):
        self.part='Wrist'
        u,v,w=rig.HAND.col
        def p(a,b,d):return W+u*a+v*b+w*d
        self.ball('Glove / wrist joint','rubber',W,w,43,40)
        self.disc('Glove / cuff','black',W+w*16,w,44,15,4.6)
        self.wheel('Glove / leather','black',W,w,[(-2,22,27),(10,26,37),(25,29,44),
                     (48,30,51),(61,25,51),(71,18,45),(73,15,35)],32,u,.71)
        outline=[(-41,19),(-29,8),(30,8),(40,16),(49,46),
                 (45,66),(25,72),(-37,69),(-48,54)]
        self.plate('Glove / seam','rubber',p(22,0,0),v,w,u,outline,14,4.6)
        self.plate('Glove / back','black',p(27,0,0),v,w,u,outline,14,5)
        for i,(stem,pts,radius) in enumerate(fingers.chains(W,rig.HAND)):
            if stem!='Thumb':
                self.part='Wrist'
                self.wheel('Glove / tendon','black',p(32,fingers.OFFSETS[i]*.81,41),w,
                          [(-17,1.2,4),(-11,2.5,5),(12,3,6),(23,2,5),(25,1,3)],12,u,.71)
            for j,(a,b) in enumerate(zip(pts,pts[1:]),1):
                self.part=stem+'.'+str(j)
                rad=radius*(1.03-j*.034)
                self.ball('Glove / joint','rubber',a,v,.86*rad,n=14)
                axis=b-a
                d=axis.length
                self.wheel(stem+' segment '+str(j),'black',a,axis,
                           [(-.24*rad,.68*rad),(-.05*rad,.86*rad),(.25*rad,.98*rad),
                            (.4*d,rad),(.76*d,.97*rad),(.91*d,.93*rad),(d+.08*rad,.84*rad),
                            (d+.29*rad,.64*rad)],16,v,.73)
                if j+1==len(pts):
                    self.ball('Glove / fingertip','black',b,axis,.84*rad,.81*rad,n=14)


def build(hero,M,animated=False):
    for sign in (-1,1):
        arm=Arm(sign,hero,M,animated)
        arm.upper()
        arm.gauntlet()
        for s in (-1,1):arm.jaw(s)
        arm.glove()

