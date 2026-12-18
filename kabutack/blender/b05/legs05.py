"""Spydon. Two continuous silver cuffs, telescopes and two-piece gripper boots."""
from math import sin, cos, pi, sqrt
import bpy
from mathutils import Matrix as Mat
from b02.legs02 import Assembly,T,R
from .legmotion import H,K,A,L,U,Z,REF,I,FLIP,PIVOTS,sample

def sp(x,k):return (1 if x>=0 else -1)*abs(x)**k

class Leg(Assembly):
    def __init__(self,hero,mats,s):
        self.s=-s
        self.side='.L' if s==1 else '.R'
        self.ns='B05.'+('S' if hero else 'N')+self.side+' '
        self.M=mats
        self.upper(Mat.Translation(REF@H),Mat.Translation(REF@K))
        self.calf(Mat.Translation(REF@A))
        self.shoe(Mat.Translation(REF@A))

    def select(self,key):self.part='Leg.'+key+self.side

    def upper(self,F,G):
        self.select('Socket')
        self.spin('Hip / black lacquer socket',F,
                  [(-232,92),(-224,103),(-196,106),(-163,108),(-93,109),(-64,109),
                   (-51,108),(-42,114),(-11,117),(14,114),(47,106),(68,93),
                   (87,71),(105,48),(112,18)],'onyx',56)
        self.ring('Socket / lower return',F,-221,104,19,'black',3)
        self.ring('Socket / welt',F,-194,107,6,'onyx',2)
        self.select('Thigh')
        self.spin('Thigh / inner slider',G,[(-62,72),(-42,87),(12,98),(103,98),
                  (153,99),(206,96),(212,83)],'rubber')
        for i in range(4):
            self.ring('Thigh / bellows',G,30+i*40,101+i,29,'onyx',4.3,52)
            self.ring('Thigh / piston',G,10+i*40,99+i,8,'black',2.5,52)
        self.select('Knee')
        self.spin('Knee / spherical joint',G,[(-93,36),(-75,70),(-38,96),
                     (-17,100),(14,100),(52,83),(70,64),(85,39)],'rubber')
        self.ring('Knee / locking band',G,0,101,21,'black',4)
        self.select('Shin')
        self.spin('Shin / strut',G,[(-285,70),(-230,87),(-20,91),(0,88)],'rubber')
        for i in range(6):
            self.ring('Shin / satin spring',G,-19-i*32,99-i*.32,23,'nickel',4,52)
            self.ring('Shin / seam',G,-34-i*32,94,7,'line',1.4,52)
        self.ring('Shin / stop',G,-208,99,28,'chrome',6)

    def calf(self,F):
        self.select('Plate')
        # The trailing edge curls around the inside of the elbow. The other
        # side rises to the distinctive diagonal peak of the super-mode shin.
        def panel(q,t,w,d,h=0):
            x=sp(sin(q),.848);y=-sp(cos(q),.85)
            top=max(0,min(1,(t-145)/276))
            bottom=max(0,min(1,(138-t)/204))
            tip=(.50+.5*x)**3
            cut=max(0,min(1,(abs(y)-.60)/.235))
            ridge=sqrt(sin(q)**2+.021)
            stripe=(1-min(1,abs(t-143)/172))**.9
            z=t+(152*tip-18+12*y)*top + (113*cut+9*x)*bottom**2
            z+=stripe*(42*ridge-23)+h
            return w*x,d*y,z
        # Profile is shared by the silver rolled lip, yellow borders and black enamel.
        rows=[(-97,99,110),(-91,118,127),(-73,126,143),(-41,135,151),(1,144,155),
              (61,152,159),(96,155,159),(104,155,159),(136,154,159),(176,149,156),
              (206,143,151),(233,137,146),(271,124,136),(302,116,124),
              (345,110,118),(384,111,118),(397,115,122),(403,121,126),
              (413,124,129),(420,122,127),(424,117,122),(425,111,116),
              (421,106,111),(411,105,110),(395,100,108),(340,99,107),
              (304,104,110),(260,115,125),(213,128,136),(145,136,143),
              (83,139,143),(30,134,143),(-21,123,138),(-66,114,125),
              (-88,102,110),(-94,98,108),(-97,99,110)]
        # A single closed hollow loft without a cap through the pin aperture.
        count=72
        cross=[[panel(q,*p) for p in rows[:-1]] for q in [2*pi*i/count for i in range(count+1)]]
        def colour(j,i):
            if i==8:return 'onyx'
            if i in (7,9):return 'sun'
            if 23<=i<=33:return 'black'
            if i in (21,22,34):return 'silver'
            return 'nickel'
        ob=self.loft('Cuff / cast silver and hazard chevron',F,cross,colour)
        # Weld the first and last sections. Remove the coincident end caps.
        import bmesh
        bm=bmesh.new();bm.from_mesh(ob.data)
        bm.faces.ensure_lookup_table()
        bmesh.ops.delete(bm,geom=[bm.faces[-2],bm.faces[-1]],context='FACES_ONLY')
        bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=.001)
        bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
        bm.to_mesh(ob.data);bm.free()
        self.spin('Cuff / inner sleeve',F,[(-6,78),(4,102),(50,115),(128,122),
                     (238,117),(289,94),(340,94)],'rubber')
        pin=F@R(pi/2,'Y')
        self.ring('Wrist / transverse pin',pin,0,52,254,'black',5)
        for q in (1,-1):
            self.ring('Wrist / polished pivot',pin,q*143,32,9,'silver',2)
            self.ring('Wrist / socket groove',pin,q*148,18,5,'black',2)
            self.ring('Wrist / axle cap',pin,q*151,15,6,'nickel',2)
            self.block('Wrist / slot',pin@T(0,0,q*154),14,3,1.5,'rubber',.55)
        self.spin('Wrist / black swivel',F,[(-61,32),(-46,71),(-20,90),(24,96),
                   (46,90),(66,73),(79,52)],'onyx')

    def shoe(self,F):
        # Each jaw has its own tread, arched outside and an interlocking step.
        # In the heel-down pose both rubber pads meet the same plane at z=0.
        for key,sign,rows in [('Foot',-1,[
              (4,78,0,141),(41,88,0,174),(91,95,0,183),(154,96,0,158),
              (194,92,0,134),(239,84,0,102),(284,76,0,92),(304,70,0,87)]),
              ('Heel',1,[(2,81,0,151),(53,89,0,181),(105,94,0,164),
                       (153,85,0,125),(182,77,0,95),(203,66,0,84)])]:
            self.select(key)
            def layer(q,w,b,t):
                v=sign*q
                return [(x*w,v,z-130) for x,z in [
                 (-.89,b+14),(-.98,b+19),(-1,b+30),(-.988,.65*t),
                 (-.81,.90*t),(-.64,t-5),(-.075,t),(.075,t),
                 (.64,t-5),(.81,.90*t),(.988,.65*t),(1,b+30),(.98,b+19),(.89,b+14)]]
            def sole(q,w,b,t):
                return [(x*w,sign*q,z-130) for x,z in
                       [(-.99,8),(-.96,4),(.96,4),(.99,8),(.99,23),(.96,28),(-.96,28),(-.99,23)]]
            # Orient the loft consistently on the front and rear half.
            profile=rows if sign>0 else list(reversed(rows))
            self.loft('Boot / folded jaw',F,[layer(*r) for r in profile],'onyx',7)
            self.loft('Boot / sole',F,[sole(*r)[::-1] for r in profile],'rubber',3.1)
            for i in range(32,rows[-1][0]-11,36):
                w=137 if i>rows[-1][0]*.74 else 151
                self.block('Boot / tread',F@T(0,sign*i,-126),w,19,8,'rubber',2.2)
            if sign<0:
                # Narrow polished arris across the long, folded front of the toe.
                self.loft('Boot / pressed spine',F,[[(-2.8,-d,h-135),(-2.8,-d,h-129),
                    (2.8,-d,h-129),(2.8,-d,h-135)] for d,w,b,h in profile[1:-1]],'black',1.)
                self.block('Boot / toe seam',F@T(0,-304,-79),4,3,59,'black',1.)
            else:
                self.block('Heel / service cover',F@T(0,203,-75),94,5,29,'black',2)

def build(hero,M,animated=False):
    if animated and not hero:return
    before=set(bpy.context.scene.objects)
    for s in (1,-1):Leg(hero,M,s)
    if animated:return
    pose=sample(10 if hero else 0)
    pivots={'Leg.'+key+side:ref@val for side,ref in (('.L',I),('.R',REF))
            for key,val in PIVOTS.items()}
    for ob in set(bpy.context.scene.objects)-before:
        key=ob['part']
        p,r,k=pose[key]
        if hero:
            p=FLIP@p+2380*Z
            r=FLIP@r
        ob.data.transform(Mat.Translation(p)@r.to_4x4()@Mat.Scale(k,4)@Mat.Translation(-pivots[key]))
        for modifier in ob.modifiers:
            if modifier.type=='BEVEL':modifier.width*=k

