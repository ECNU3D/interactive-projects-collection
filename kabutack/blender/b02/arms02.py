"""Kuwajiro shoulder housings, plated arms and clenched five-finger gloves.
The shared primitives build on +X, then reflect every vertex only once.
Coordinates and bone pivots are in millimetres, Z-up.
"""
from pathlib import Path
import importlib.util
from math import sin, cos, pi
from mathutils import Vector as V

_spec=importlib.util.spec_from_file_location('kabutack_primitives', Path(__file__).resolve().parents[1]/'arms.py')
_prim=importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_prim)
axes=_prim.axes
X,Y,Z=V((1,0,0)),V((0,1,0)),V((0,0,1))

PIVOTS={
    False: {'Pad':(244,0,1060),'Upper':(244,0,1060),'Fore':(305,-18,904),'Hand':(338,-123,764)},
    True: {'Pad':(322,0,1500),'Upper':(322,0,1500),'Fore':(382,-24,1292),'Hand':(412,-148,1070)},
}

# Counterclockwise outline of a machined, radiused rectangular extrusion.
def rounded(x,y,r,steps=5):
    return [(sx*(x-r)+r*cos(a),sy*(y-r)+r*sin(a))
            for k,(sx,sy) in enumerate(((1,1),(-1,1),(-1,-1),(1,-1)))
            for i in range(steps+1) for a in ((k+i/steps)*pi/2,)]


class Arm(_prim.Limb):
    def __init__(self,side,hero,mats):
        super().__init__(side,mats,hero)
        self.hero=hero
        self.k=1 if hero else .779
        self.sh,self.el,self.wr=(V(PIVOTS[hero][key]) for key in ('Upper','Fore','Hand'))
        self.side='.L' if side>0 else '.R'
        self.prefix=('B02.S' if hero else 'B02.N')+self.side+' '

    def mesh(self,*args,**kw):
        ob=super().mesh(*args,**kw)
        ob['part']=self.part+self.side
        return ob

    def case(self,name,mat,origin,x,y,z,rings):
        # Rings: height, two half-extents, constant corner radius, optional X drift
        verts=[]; faces=[]
        for j,(height,rx,ry,r,*shift) in enumerate(rings):
            ring=rounded(rx,ry,min(rx,ry,r))
            n=len(ring)
            for i,(a,b) in enumerate(ring):
                verts.append(origin+x*(a+(shift[0] if shift else 0))+y*b+z*height)
                if j:
                    p=j*n+i
                    q=j*n+(i+1)%n
                    faces.append((p-n,q-n,q,p))
        faces.extend([tuple(range(n)),tuple(range(len(verts)-n,len(verts)))])
        ob=self.mesh(name,mat,verts,faces)
        for poly in ob.data.polygons[-2:]:poly.use_smooth=False

    def shoulder(self):
        self.part='Pad'
        k=self.k
        c=self.sh
        # A recessed inner flange mates to the telescopic shoulder axle.
        inboard=140 if self.hero else 96
        self.wheel('Shoulder axle','black',c,X,[
            (-inboard,40*k),(-inboard+7,52*k),(-82*k,52*k),(-71*k,57*k),(8*k,55*k)])
        for pos,rad,width,mat in [(-112,55,10,'line'),(-102,56,8,'silver'),(-94,61,10,'deep')]:
            self.disc('Shoulder bearing',mat,c+X*(k*pos),X,rad*k,width*k,1.6*k)
        # Moulded pauldron. Larger quarter-round on the outside of the crown.
        def P(a,b,h):return c+(X*a+Y*b+Z*h)*k
        u,v,w=X*k,Y*k,Z*k
        self.case('Shoulder return','dark',c,u,v,w,[
            (-85,72,71,23),(-84,79,78,28),(-80,84,83,30),(-70,87,86,32)])
        self.case('Shoulder shell','green',c,u,v,w,[
            (-77,84,83,29),(-76,88,87,31),(-72,91,90,31),(-66,92,91,32),
            (16,92,91,32),(34,91,90,32,-.8),(46,88,87,31,-3),(58,82,81,30,-7),
            (68,73,73,28,-12),(74,63,64,25,-17),(77,55,54,22,-21),(78,47,47,20,-23)])
        # Alloy yoke following the shell around its outer corner, including the back.
        rim=[(-13,-91),(50,-91)]
        for i in range(13):
            a=i*pi/24
            rim.append((60+32*sin(a),-59-32*cos(a)))
        for i in range(13):
            a=i*pi/24
            rim.append((60+32*cos(a),59+32*sin(a)))
        rim.extend([(50,91),(-13,91)])
        def band(label,material,h,offset,width,bevel,trim):
            verts=[];faces=[]
            for i,(a,b) in enumerate(rim):
                da,db=max(0,a-60),max(-32,min(32,b-max(-59,min(b,59))))
                n=V((da,db,0)).normalized()
                end=min(i,len(rim)-1-i)
                half=h-(trim if end==0 else 0)
                profile=[(-half+1,offset),(-half,offset+width-bevel),(-half+bevel*.3,offset+width-bevel*.29),
                         (-half+bevel,offset+width),(half-bevel,offset+width),(half-bevel*.3,offset+width-bevel*.29),
                         (half,offset+width-bevel),(half-1,offset)]
                for zz,rr in profile:
                    verts.append(P(a+n.x*rr,b+n.y*rr,zz-26))
                if i:
                    for j in range(8):
                        p=i*8+j;q=i*8+(j+1)%8
                        faces.append((p-8,q-8,q,p))
            faces.extend([tuple(range(8)),tuple(range(len(verts)-8,len(verts)))])
            self.mesh(label,material,verts,faces)
        band('Shoulder strap gasket','line',23,-1,3,1,2)
        band('Polished shoulder strap','silver',21,1,7,3,3)
        for s in (-1,1):
            # Deep seat, then silver surround and black circular boss.
            self.plate('Shoulder catch seal','deep',P(-27,s*91,-26),u,w,v,rounded(28,25,7),5,2*k)
            self.plate('Shoulder buckle','silver',P(-27,s*96,-26),u,w,v,rounded(26,23,6),10,2.6*k)
            self.disc('Catch rim','chrome',P(-27,s*101,-26),Y,17.8*k,4.2*k,1.7*k)
            self.disc('Catch ferrule','line',P(-27,s*103,-26),Y,15*k,3.3*k,1.4*k)
            self.disc('Catch centre','black',P(-27,s*105,-26),Y,12.1*k,2*k,.65*k)
            self.plate('Strap end seal','dark',P(27,s*99,-26),u,w,v,rounded(32,17,4),3.4,1*k)
            self.plate('Strap end','silver',P(27,s*101,-26),u,w,v,rounded(31.2,16.3,4),4,1.5*k)
        self.disc('Side panel cap','green',P(92,0,7),X,15*k,4.2*k,1.3*k)
        self.disc('Side panel well','deep',P(94,0,7),X,7*k,1.8*k,.8*k)

    def bicep(self):
        self.part='Upper'
        c=self.sh
        k=self.k
        u,v,w=axes(self.el-c)
        length=(self.el-c).length
        self.ball('Rotary knuckle','rubber',c+w*61*k,X,68*k,69*k)
        self.wheel('Biceps conduit','black',c,w,[(50*k,54*k),(94*k,63*k),(length-16*k,51*k),(length+7*k,49*k)])
        self.disc('Biceps seal','deep',c+w*93*k,w,66*k,14*k,3*k)
        self.case('Upper arm fairing','silver',self.el,u*k,v*k,w*k,[
            (-112,57,56,21),(-107,64,63,22),(-101,65,64,22),
            (-67,63,60,22),(-28,58,54,16),(-23,57,53,15),(-19,52,48,15)])
        self.plate('Biceps vent','line',self.el-w*44*k-v*57*k,u*k,w*k,v*k,
                   rounded(23,3,2,3),3,.85*k)
        self.disc('Elbow gasket','rubber',self.el-w*19*k,w,57*k,14*k,3*k)
        self.ball('Elbow knuckle','black',self.el,u,59*k,70*k)
        self.disc('Elbow wheel surround','deep',self.el+u*59*k,u,42*k,23*k,4.8*k)
        self.disc('Elbow axle','green',self.el+u*69*k,u,35*k,8*k,3*k)
        self.disc('Elbow axle recess','dark',self.el+u*73*k,u,19*k,5*k,1*k)
        self.disc('Elbow axle core','silver',self.el+u*76*k,u,12*k,5*k,1.4*k)


    def bracer(self):
        self.part='Fore'
        u,v,w=axes(self.wr-self.el)
        k=self.k
        length=(self.wr-self.el).length/k
        x,y,z=u*k,v*k,w*k
        c=self.wr
        def P(a,b,d):return c+x*a+y*b+z*d
        # The cuff has four overlapping bands tapering down to its polished opening.
        self.disc('Bracer seal','deep',self.el+w*22*k,w,66*k,36*k,6*k)
        self.case('Glove liner','dark',c,x,y,z,[
            (-length+17,62,63,52),(-length+44,76,73,48),(-40,65,61,48),(-14,61,60,46)])
        ra=84 if self.hero else 86
        rb=79
        r=17 if self.hero else 60
        # Wide boxed back segment with overlapping polished perimeter.
        upper=-length+26
        split=-149 if self.hero else -122
        self.case('Proximal bracer plate','green',c,x,y,z,[
            (upper,ra-8,rb-8,r-3),(upper+2,ra-3,rb-3,r-1),(upper+6,ra,rb,r),
            (split-8,ra,rb,r),(split-4,ra-.5,rb-.5,r),(split-2,ra-2,rb-2,r),
            (split-1,ra-5,rb-5,r)])
        # Swept-back protective lip above each side of the pivot.
        for s in (-1,1):
            tab=[(-27,upper+14),(-26,upper-7),(-7,upper-24),(15,upper-25),
                 (38,upper-5),(44,upper+22),(39,upper+42),(-23,upper+41)]
            self.plate('Elbow ear','green',P((ra-9)*s,0,0),y,z,x,tab,14,4*k)
            self.disc('Elbow ear inlay','deep',P((ra-2)*s,6,upper+11),u,14*k,3*k,k,20)
        for j in range(4):
            d=split+(-24-split)*j/4
            end=split+(-24-split)*(j+1)/4
            a=ra-j*3.4;b=rb-j*3.3
            self.case('Bracer joint rubber','deep',c,x,y,z,[(d-4,a-5,b-5,r),(d+4,a-5,b-5,r)])
            self.case('Bracer segment %d'%(j+1),'green',c,x,y,z,[
                (d,a-5,b-5,r),(d+1,a-1.9,b-1.9,r),(d+3,a,b,r),
                (end-6,a-1.5,b-1.5,r),(end-3,a-2.2,b-2.2,r),
                (end-1.8,a-4,b-4,r),(end-1,a-7,b-7,r)])
        self.case('Cuff flange','deep',c,x,y,z,[(-30,62,59,r),(-24,71,66,r),(-17,70,66,r)])
        self.case('Cuff rim','silver',c,x,y,z,[
            (-23,67,61,r),(-22,71,65,r),(-18,73,67,r),(-5,73,67,r),
            (-1,71,65,r),(0,66,60,r)])
        self.case('Cuff recess','line',c,x,y,z,[(-3,58,53,21),(1,58,53,21),(3,54,49,21)])
        self.disc('Wrist port','rubber',P(0,0,2),w,48*k,12*k,2.6*k)
        self.disc('Wrist bearing','chrome',P(0,0,7),w,43*k,6*k,1.2*k)

    def fist(self):
        self.part='Hand'
        # Same local knuckle line on both wrists. The palm folds to the inside.
        u,v,w=axes(V((-.15,-.42,-1)),V((1,1.15,0)))
        k=1.39 if self.hero else 1.13
        c=self.wr
        x,y,z=u*k,v*k,w*k
        def P(a,b,d):return c+x*a+y*b+z*d
        self.disc('Wrist flexible joint','rubber',c+w*11*k,w,26*k,23*k,3*k)
        self.disc('Wrist collar','deep',c+w*16*k,w,29*k,6*k,k)
        self.case('Glove core','dark',c,x,y,z,[
            (-4,15,22,11),(6,18,26,10),(15,21,31,12),
            (42,23,34,9),(57,20,35,9),(65,15,29,8)])
        self.plate('Knuckle seal','deep',P(19,0,0),y,z,x,
            [(-36,15),(-23,4),(24,4),(36,13),(37,61),(28,67),(-25,68),(-37,57)],13,3*k)
        self.plate('Knuckle armour','green',P(26,0,0),y,z,x,
            [(-36,15),(-23,4),(24,4),(36,13),(37,60),(28,66),(-25,67),(-37,57)],12,3*k)
        self.wheel('Thenar leather','deep',P(-17,-17,30),w,
                   [(-18*k,6*k,6*k),(-9*k,11*k,10*k),(5*k,12*k,13*k),
                    (17*k,12*k,13*k),(21*k,10*k,12*k),(25*k,5*k,6*k)],16,u,.81)
        self.wheel('Palm heel','deep',P(-16,18,31),w,
                   [(-19*k,5*k,6*k),(-6*k,10*k,15*k),(15*k,12*k,15*k),
                    (21*k,8*k,14*k),(25*k,6*k,7*k)],16,u,.76)
        for i,(offset,reach,rad) in enumerate([(-26,1,9.45),(-8.5,1.04,9.45),(9.2,.985,9.2),(25,.88,8.7)]):
            pts=[P(a,offset+.28*(i-1.5)*j,46+(d-46)*reach)
                 for j,(a,d) in enumerate([(14,47),(14,75),(-8,89),(-25,77),(-24,58)])]
            for j,point in enumerate(pts[:-1]):
                self.ball('Finger %d core'%(i+1),'rubber',point,v,k*rad*.83,n=12)
                a=pts[j+1]-point
                r=rad*k*(1-.035*j)
                length=a.length
                self.wheel('Finger %d.%d'%(i+1,j+1),'green',point,a,[
                    (-.08*r,.59*r),(.02*r,.82*r),(.25*r,.96*r),(.42*r,r),
                    (length-.4*r,.98*r),(length-.15*r,.94*r),
                    (length+.06*r,.8*r),(length+.24*r,.55*r)],16,v,.59)
        thumb=[P(-6,-22,20),P(-24,-37,35),P(-36,-32,62),P(-36,-13,74)]
        for j,t in enumerate(thumb[:-1]):
            self.ball('Thumb core','rubber',t,v,k*(10.5-j),n=14)
            self.link('Thumb plate','green',t,thumb[j+1],k*(12.5-j*.85),v,.74)


def build(hero,M):
    for sign in (-1,1):
        arm=Arm(sign,hero,M)
        arm.shoulder()
        arm.bicep()
        arm.bracer()
        arm.fist()

