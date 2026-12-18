"""Kuwajiro's pelvic sockets, telescoping leg assemblies and armoured feet.
Millimetres in the suit reference frame. The shoe outsole rests on z = 0.
"""
from math import pi, sin, cos, atan2, hypot
from mathutils import Matrix as Mat, Vector as V
import bpy

PIVOTS = {
    False: dict(Thigh=(84,0,641), Shin=(173,-15,467), Foot=(231,0,141)),
    True: dict(Thigh=(90,0,849), Shin=(147,-16,593), Foot=(188,0,141)),
}


def T(x,y,z):return Mat.Translation((x,y,z))
def R(a,c):return Mat.Rotation(a,4,c)
def span(a,b,yaw=0):
    d=V(b)-V(a)
    return (Mat.Translation(a) @ R(atan2(d.x,d.z),'Y')
            @ R(-atan2(d.y,hypot(d.z,d.x)),'X') @ R(yaw,'Z')), d.length


class Assembly:
    def __init__(self,hero,M,s):
        self.s=s
        self.M=M
        self.side='.L' if s==1 else '.R'
        self.ns=('S' if hero else 'N')+self.side+' '
        hip,knee,heel=[PIVOTS[hero][k] for k in ['Thigh','Shin','Foot']]
        self.part='Hip'
        if s==1:
            # A single convex seat stays attached to the waist in either pose.
            depth=.49 if hero else .57
            self.spin('Pelvis / seat',T(0,0,hip[2]),[(z,r,d*depth) for z,r,d in [
                (-66,15,41),(-61,45,72),(-45,97,87),(-26,131,101),
                (-8,145,107),(24,146,105),(43,138,86),(57,100,55)]],'rubber')
        thigh,d=span(knee,hip,.115)
        self.part='Thigh'+self.side
        self.upper(thigh,d,hero)
        shin,h=span(heel,knee,.185 if hero else .16)
        self.part='Shin'+self.side
        self.calf(shin,h,hero)
        self.part='Foot'+self.side
        self.boot(T(heel[0],heel[1],0)@R(.235 if hero else .18,'Z'))

    def loft(self,label,frame,rings,color,bevel=0):
        n=len(rings[0]); nr=len(rings)
        verts=[]
        for row in rings:
            for p in row:
                x,y,z=frame@V(p)
                # Flatten the medial side of each socket near the body's centreline.
                if self.part.startswith('Thigh') and x<20:
                    x+=.014*(20-x)**2
                verts.append((x*self.s,y,z))
        faces=[];cols=[]
        for k in range(nr-1):
            for i in range(n):
                a=n*k+i;b=n*k+(i+1)%n
                faces.append((a,b,b+n,a+n))
                cols.append(color(k,i) if callable(color) else color)
        faces.extend((tuple(reversed(range(n))),tuple(range((nr-1)*n,nr*n))))
        cols.extend([cols[0],cols[-1]])
        if self.s<0:faces=[tuple(reversed(f)) for f in faces]
        data=bpy.data.meshes.new(self.ns+label)
        data.from_pydata(verts,[],faces)
        data.update()
        ob=bpy.data.objects.new(data.name,data)
        ob['part']=self.part
        bpy.context.scene.collection.objects.link(ob)
        ids={}
        for f,key in zip(data.polygons,cols):
            if key not in ids:
                ids[key]=len(ids)
                data.materials.append(self.M[key])
            f.material_index=ids[key]
            f.use_smooth=len(f.vertices)==4 or bevel>0
        if bevel:
            b=ob.modifiers.new('Rounded edge','BEVEL')
            b.width=bevel;b.segments=3;b.harden_normals=True
            b.limit_method='ANGLE';b.angle_limit=.35
            n=ob.modifiers.new('Stamped normals','WEIGHTED_NORMAL')
            n.keep_sharp=True
        return ob

    def spin(self,label,frame,profile,mat,n=44):
        rings=[]
        for z,r,*depth in profile:
            d=depth[0] if depth else r
            rings.append([(r*sin(i*2*pi/n),-d*cos(i*2*pi/n),z) for i in range(n)])
        self.loft(label,frame,rings,mat)

    def ring(self,label,frame,z,r,h,mat,e=2,n=40):
        a=z-h/2;b=z+h/2;e=min(e,h*.48)
        self.spin(label,frame,[(a,r-e),(a+.25*e,r-e*.27),(a+e,r),
                  (b-e,r),(b-.25*e,r-e*.27),(b,r-e)],mat,n)

    def block(self,label,frame,w,d,h,mat,edge=1.8):
        self.loft(label,frame,[[(a*w/2,b*d/2,z*h/2) for a,b in
                  [(-1,-1),(1,-1),(1,1),(-1,1)]] for z in (-1,1)],mat,edge)

    def upper(self,F,L,hero):
        self.ring('Knee / socket',F,6,67,122,'rubber',10)
        self.ring('Knee / dust boot',F,22,76,24,'black',4)
        self.ring('Knee / retainer',F,32,77,5,'deep')
        if not hero:
            # The compact silhouette exposes the dark bellows between three green ribs.
            self.spin('Thigh / spring core',F,[(0,60),(12,71),(31,73),
                     (59,76),(116,78),(144,78),(158,68)],'rubber')
            for j in range(3):
                z=L-135+j*39
                self.ring('Thigh / gaiter',F,z-15,77+j*1.2,11,'black',3)
                self.ring('Thigh / sliding band',F,z,80+j*1.6,23,'green',3)
                self.ring('Thigh / recessed hem',F,z+10,79+j*1.6,2.6,'deep',1)
            self.spin('Hip / turned socket',F@T(0,0,L),[
               (-45,75,79),(-44,82,86),(-40,85,89),(-25,86,93),(-10,86,96),
               (13,84,94),(32,80,89),(59,66,73),(78,45,54),(87,25,32)],'silver')
            self.ring('Hip / seal',F,L-46,81,6,'line')
        else:
            self.ring('Thigh / telescoping core',F,142,76,225,'black',6)
            self.ring('Knee / lower lip',F,38,83,6,'deep',2)
            # Paired silver shells, subtle horizontal line at the upper overlap.
            self.spin('Thigh / long sleeve',F,[
               (40,78,81),(42,84,88),(46,86,90),(54,86,90),
               (99,91,96),(155,96,103),(206,97,105),(211,96,103)],'silver')
            self.ring('Thigh / knee trim',F,46,86.5,4,'chrome',1.5)
            self.spin('Thigh / waist seal',F,[(205,97,105),(213,97,105)],'deep')
            self.spin('Thigh / coxa',F,[
               (210,96,104),(212,97.4,106),(225,98,107),(266,98,109),
               (288,96,106),(315,86,94),(334,68,71),(350,45,49),(356,20,27)],'silver')
            # Three thin horizontal slots on the outer rear-facing side panel.
            for i in range(3):
                z=145+i*11
                self.block('Thigh / vent',F@T(95+i*.2,0,z),3,48,3.6,'deep',1.2)
                self.block('Thigh / vent sill',F@T(95+i*.2,0,z-2.8),3.5,49,2.4,'chrome',.8)

    def calf(self,F,L,hero):
        r=104 if hero else 98
        top=L-17
        self.ring('Ankle / bellow',F,15,75,66,'rubber',8)
        self.ring('Ankle / lower joint',F,7,80,11,'black',3)
        self.ring('Knee / collar inner',F,top-4,r-23,31,'dark',4)
        self.ring('Knee / inner seat',F,top+7,r-27,15,'deep',4)
        # Rolled top and bottom lips with a shallow shoulder on the taper.
        self.spin('Calf / tapered casing',F,[
            (18,r-16,r-8),(18.5,r-10,r-3),(21,r-5,r+1),(27,r-1.5,r+5),
            (32,r,r+6),(47,r,r+6),(49,r-.6,r+5.4),(50,r-1.5,r+4.5),
            (52,r-1.5,r+4.5),(54,r-.3,r+5.7),(59,r-.2,r+5.8),
            (.45*L,r-3,r+3),(.69*L,r-6,r), (top-33,r-9,r-3),
            (top-30,r-10,r-4),(top-29,r-11,r-5),(top-27,r-10.5,r-4.5),
            (top-26,r-9,r-3),(top-22,r-8.8,r-2.8),
            (top-4,r-9,r-3),(top-1,r-10,r-4),(top,r-12,r-6),
            (top,r-17,r-11),(top-2,r-20,r-14),(top-9,r-21,r-15),
            (top-16,r-22,r-16)],lambda k,i:'dark' if k>=23 else 'green',64)
        # A front extension arches around the knee. The slit follows its curved surface.
        def flank(title,levels,mat,edge):
            rings=[]
            for h,half,rad,thickness in levels:
                ring=[]
                for a,dist in [(1,rad),(-1,rad-thickness)]:
                    for j in range(19):
                        q=a*(j-9)*half/9
                        ring.append((dist*sin(q),-(dist+6)*cos(q),top+h))
                rings.append(ring)
            self.loft(title,F,rings,mat,edge)
        flank('Knee / shield',[
           (-24,.91,r-8.3,10),(-6,.88,r-8.7,10),(5,.76,r-9,10),(13,.63,r-9.6,10),
           (22,.53,r-10,10),(54,.42,r-13,10),(64,.39,r-14,10)],'green',2.3)
        flank('Knee / recess lip',[(36,.305,r-10.9,5),(45,.3,r-11.7,5)],'deep',.85)
        flank('Knee / slit',[(38,.285,r-10.6,4),(44,.281,r-11.2,4)],'line',.75)
        # Inset service caps on the rear/outboard face.
        pin=F@T(0,0,79)@R(1.98,'Z')@R(pi*.5,'X')
        self.ring('Calf / pivot',pin,r-3,18.2,8,'deep',2.5,28)
        self.ring('Calf / cap',pin,r+1,13.2,4,'dark',1.4,28)
        self.ring('Calf / pin',pin,r+3,7.7,2.5,'black',1,24)

    def boot(self,F):
        def shoe(label,p,material,b):
            # Toe to heel sections: y, floor, half width, chine, roof and its half width.
            rings=[]
            for y,z,w,ledge,h,t in p:
                rings.append([(-w,y,z),(-w,y,ledge),(-t,y,h),
                              (t,y,h),(w,y,ledge),(w,y,z)])
            self.loft(label,F,rings,material,b)
        shoe('Foot / sole',[
          (-210,3,74,10,14,70),(-201,3,84,14,18,79),
          (-137,3,86,19,24,79),(-61,3,84,21,25,77),
          (5,3,82,20,24,75),(84,3,81,18,23,74),(98,3,75,14,18,69)],'rubber',3)
        for j in range(9):
            self.block('Foot / tread',F@T(0,-187+j*33,3),147,26,6,'line',1.9)
        shoe('Foot / instep',[
          (-153,16,78,59,73,58),(-114,16,86,75,102,62),(-77,16,84,91,120,64),
          (-36,16,81,126,146,63),(-8,15,79,142,156,66),(23,15,78,142,156,65),
          (69,14,77,89,110,60),(93,14,74,66,77,54)],'green',5.2)
        shoe('Foot / toe bumper',[
          (-211,9,74,18,24,66),(-206,10,81,26,31,70),(-190,12,84,43,56,67),
          (-157,13,86,66,83,66),(-139,14,86,70,91,65),
          (-126,15,85,72,97,64)],'black',4.6)
        for i in [-1,1]:
            around=F@T(0,4,125)@R(i*pi/2,'Y')
            self.ring('Ankle / bush',around,75,23,15,'rubber',3.4)
            self.ring('Ankle / pivot',around,81,19,7,'silver',2.3)
            self.ring('Ankle / cap',around,84.3,13,3,'chrome',1.5)
        self.block('Heel / cover',F@T(0,87,47),116,17,51,'deep',6)
        for h in (37,48,59):
            self.block('Heel / ridge',F@T(0,96,h),96,5,5,'green',1.8)


def build(hero,M):
    for s in (1,-1):
        Assembly(hero,M,s)

