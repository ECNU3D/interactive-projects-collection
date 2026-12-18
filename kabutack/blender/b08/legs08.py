"""B08 stepped thigh panels, telescopic boots and S-crest foot castings.
Both poses use the same castings in the leg rig's extended bind space.
"""
from math import pi,sin,cos,sqrt,radians
import bpy
from mathutils import Vector as V, Matrix as Mat
from b02.legs02 import Assembly as Lathe, T, R
if __package__:
    from .legmotion import H,K,A,U,L,axes,rz,sample,anchors
else:
    from legmotion import H,K,A,U,L,axes,rz,sample,anchors

class Leg(Lathe):
    def __init__(self,hero,M,s):
        self.s=s
        self.M=M
        self.side='.L' if s==1 else '.R'
        self.ns='B08.'+('S' if hero else 'N')+self.side+' '
        self.part='Leg.Hip'
        if s==1:
            self.spin('Hip bridge',Mat.Translation((0,0,H.z)),[
                (-92,54,60),(-87,98,85),(-66,135,105),(-20,183,126),
                (34,180,127),(64,151,106),(76,85,72)],'midnight')
        self.select('Socket')
        axle=T(0,0,H.z)@R(.5*pi,'Y')
        self.ring('Axial bridge',axle,115,93,148,'rubber',6)
        for z in (97,116,135):
            self.ring('Hip annulus',axle,z,98,12,'navy',3)
        self.spin('Hip bearing',Mat.Translation(H),[
            (-102,45),(-82,87),(-43,112),(0,117),(33,112),(64,98),
            (85,70),(96,43)],'black')
        self.select('Thigh')
        self.housing(Mat.Translation(H)@axes(H-K,.14).to_4x4())
        self.calf(Mat.Translation(A)@axes(K-A,.24).to_4x4())
        self.select('Foot')
        self.shoe(T(A.x,A.y,0)@R(.43,'Z')@Mat.Diagonal((1.048,1.07,1.,1.)))

    def select(self,key):
        self.part='Leg.'+key+self.side

    def layer(self,title,F,rows,mat,w=1.5):
        # Closed, curved panel. Each row describes a section across the surface.
        rings=[]
        for row in rows:
            r=[(x,y,z) for x,y,z,d in row]
            r.extend((x,y+d,z) for x,y,z,d in reversed(row))
            rings.append(r)
        self.loft(title,F,rings,mat,w)

    def housing(self,F):
        # The medial top slopes to the pelvic hinge. A higher rear arch gives
        # the actuator room to fold, while the two side skirts cover its axle.
        def section(t):
            return (125+27*sin(t*pi*.88),145+40*sin(t*pi),
                    9+18*sin(pi*t)-7*t)
        def pt(t,q,d=0):
            w,h,x=section(t)
            toe=max(0,(.78-abs(sin(q)))/.78)
            lip=(33 if cos(q)>0 else 95)*min(1,toe*2.8)
            taper=min(1,max(0,(t-.53)/.47))
            z=-U-30+(lip-6)*(1-t)**8+(U+30)*t+(26+64*sin(q))*taper**2
            return x+(w+d)*sin(q),-(h+d)*cos(q),z
        n=80
        rings=[]
        for t,d in [(.12,-20),(.025,-18),(0,-13),(0,-4),(.012,0),
                    (.04,0),(.085,0),(.14,0),(.21,0),(.27,0),(.34,0),(.42,0),
                    (.50,0),(.585,0),(.67,0),(.76,0),(.84,0),(.90,0),
                    (.95,0),(.977,0),(.993,-1),(1,-6),(1,-12),(.984,-19)]:
            rings.append([pt(t,2*pi*i/n,d) for i in range(n)])
        self.loft('Thigh / arched cobalt shell',F,rings,
                  lambda i,j:'navy' if i<3 or i>21 else 'cobalt')
        # Follow the double curvature with the recessed gold faceplate and its
        # five horizontal rolled ribs. Thickness continues beneath the enamel.
        def row(t,d,half=.586,y=0):
            r=[]
            for j in range(21):
                q=half*(j/10-1)-.259
                x,b,z=pt(t,q,d)
                r.append((x,b-y,z,12))
            return r
        stack=[.19+i*.79/22 for i in range(23)]
        self.layer('Thigh / inlay shadow',F,[row(t,2.5,.595) for t in stack],'navy',1)
        self.layer('Thigh / gold reveal',F,[row(t,4,.579) for t in stack],'amber',1.3)
        self.layer('Thigh / gold well',F,[row(t,5,.553) for t in stack[1:-1]],'sun',1.6)
        for t in (.324,.45,.572,.695,.81):
            self.layer('Thigh / transverse flute',F,
                [row(t+i,5.3,.562,d) for i,d in [(-.017,-2),(-.012,3),
                    (-.006,6),(.004,6.5),(.011,4),(.015,0)]],'sun',1)
        # A pair of shallow quarter-turn retainers on the inside of the bend.
        for q in (pi-.76,pi+.76):
            a,b,z=pt(.368,q,-3)
            G=F@T(a,b,z)@R(q,'Z')@R(pi/2,'X')
            self.ring('Service cover / recess',G,0,15,10,'navy',2,24)
            self.ring('Service cover / plug',G,5,11,3,'cobalt',1,24)
            self.block('Service cover / slit',G@T(0,0,6.5),11,2,1.2,'midnight',.45)
        G=F@T(0,0,-U)@R(pi/2,'Y')
        self.ring('Knee / transverse hinge',G,0,59,163,'navy',6)
        for s in (-1,1):
            self.ring('Knee / brass knuckle',G,s*52,64,16,'amber',3)
            self.ring('Knee / pivot pin',G,s*78,44,8,'sun',2)

    def calf(self,F):
        self.select('Shin')
        self.ring('Knee / rubber collar',F,L,61,92,'rubber',5)
        self.ring('Knee / hinge block',F,L-18,65,11,'amber',3)
        self.select('Barrel')
        # The concertina boot emerges before the front plate locks home.
        self.spin('Shin / extending bellows',F,[(0,45),(10,59),(59,64),
            (151,65),(395,70),(440,68),(L,53)],'midnight')
        for i in range(6):
            self.ring('Shin / gold ring',F,61+i*63,69+i*.95,16,'sun',4)
            self.ring('Shin / stepped stop',F,53+i*63,66+i*.95,5,'amber',1.5)
        self.select('Plate')
        # Broaden the deployed greave and its raised knee guard about the shin axis.
        F=F@Mat.Diagonal((1.215,1.11,1.,1.))
        def dims(z):
            t=max(0,min(1,(z-33)/(L-42)))
            return (71+24*t+11*sin(pi*t),78+26*t+10*sin(pi*t))
        def p(z,q,d=0):
            w,h=dims(z)
            return ((w+d)*sin(q),-(h+d)*cos(q),z)
        # A U-section sleeve leaves a window into the rear gold rings.
        rings=[]
        for z in (36,42,54,102,175,234,285,330,372,411,448,474,488):
            ring=[p(z,2.395*(i/26-1),0) for i in range(53)]
            ring.extend(p(z,2.395*(i/26-1),-12) for i in reversed(range(53)))
            rings.append(ring)
        self.loft('Shin / sliding shell',F,rings,'cobalt',3.3)
        def shield(title,mat,levels,w=.46):
            rows=[]
            for z,d in levels:
                rows.append([(*p(z,w*(i/8-1),d),12) for i in range(17)])
            self.layer(title,F,rows,mat,1.8)
        shield('Shin / inset rim','amber',[(q,5) for q in range(100,517,26)],.52)
        shield('Shin / tibial crest','sun',[(q,7) for q in range(103,520,26)],.49)
        for h in (183,218,253,288,323,358,393):
            shield('Shin / ridge','sun',[(h-7,6),(h-3,11),(h+2,12),(h+7,7)],.49)
        # Gold edge around the profiled royal-blue knee cap.
        def cap(seam,mat):
            rows=[]
            for i in range(17):
                t=.01+i*.98/16
                r=sin(pi*t)**.48
                rows.append([(r*(57+seam)*(j/9-1),-103-(32-seam)*r*(1-(j/9-1)**2),
                               392-seam+(148+2*seam)*t,31) for j in range(19)])
            self.layer('Knee / escutcheon',F,rows,mat,.6)
        cap(7,'sun');cap(0,'indigo')
        self.select('Cuff')
        self.block('Boot / emblem carrier',F@T(0,-72,106),164,81,137,'amber',12)
        self.block('Boot / gold bezel',F@T(0,-112,106),159,16,134,'sun',6)
        self.block('Boot / raised tablet',F@T(0,-120,105),138,7,109,'sun',3.2)
        # Pen stroke in screen coordinates. The S reads the same on both legs.
        curve=[(32,145),(7,145),(-16,143),(-26,140),(-29,133),(-27,127),
               (-19,121),(-4,116),(16,109),(24,104),(29,96),(29,90),
               (21,82),(3,75),(-16,69),(-30,64)]
        # Follow the anklet slope, using variable stroke widths at the tips.
        strip=[]
        for i,(x,z) in enumerate(curve):
            x0,z0=curve[max(0,i-1)];x1,z1=curve[min(len(curve)-1,i+1)]
            w=2 if i in (0,len(curve)-1) else 4.3
            v=V((z1-z0,x0-x1)).normalized()*w
            strip.append([(self.s*(x+d*v.x),y,z+d*v.y) for d,y in
                [(-1,-123),(1,-123),(1,-125),(-1,-125)]])
        if self.s<0:strip=[list(reversed(row)) for row in strip]
        self.loft('Boot / S crest',F,strip,'darkred',.42)


    def shoe(self,F):
        def ring(y,r,base,top):
            # Rounded trapezoidal vamp, flat outsole, radiused toe shoulders.
            row=[]
            for j in range(32):
                x=sin(2*pi*j/32);z=cos(2*pi*j/32)
                x=(1 if x>=0 else -1)*abs(x)**.79
                z=(1 if z>=0 else -1)*abs(z)**.71
                row.append((r*x*(.978-.056*z),y,base+(top-base)*(.5+.5*z)))
            return row
        outline=[(-306,9),(-303,39),(-294,71),(-273,97),(-246,113),
            (-202,123),(-142,126),(-75,122),(-11,113),(49,113),
            (96,111),(126,103),(144,76),(150,49)]
        # Flat continuous outsole rim so every illuminated angle contacts the floor.
        def sole(y,r):
            return [(-r,y,4),(-r,y,28),(-r+6,y,38),(r-6,y,38),
                    (r,y,28),(r,y,4),(r-6,y,0),(-r+6,y,0)]
        self.loft('Shoe / rubber sole',F,[sole(y,r) for y,r in outline],'rubber',3.1)
        for i in range(11):
            self.block('Sole / tread',F@T(0,-259+35*i,2.5),182 if i<9 else 174,21,5,'black',1.8)
        self.loft('Shoe / black toe',F,[ring(y,r,z,h) for y,r,z,h in [
            (-307,9,33,39),(-302,45,26,51),(-290,79,22,67),(-271,103,18,80),
            (-253,115,20,90),(-245,119,21,92),(-221,121,24,95)]],'black')
        self.loft('Shoe / blue welt',F,[ring(y,r,19,h) for y,r,h in [
           (-253,119,90),(-225,124,107),(-195,126,123),(-127,126,149),
           (-99,122,157),(-33,119,159),(25,116,145),(90,111,123),
           (125,104,106),(144,64,85)]],'cobalt')
        self.loft('Shoe / pearl quarters',F,[ring(y,r,37,h) for y,r,h in [
            (-212,110,114),(-197,121,125),(-180,127,137),(-115,127,163),
            (-87,125,177),(-42,123,176),(11,120,162),(49,119,148),
            (98,116,142),(124,111,135),(140,95,124),(145,79,109)]],'white')
        # Separate eyelet rails and ridged golden tongue on the sloping instep.
        U=F@T(0,-169,131)@R(.397,'X')
        self.block('Shoe / gold tongue',U,62,183,15,'sun',6)
        for y in (-25,0,25,50,75):
            self.block('Shoe / tongue ridge',U@T(0,y,9),60,9,9,'sun',2)
        for q in (-1,1):
            self.block('Shoe / eyelet welt',U@T(q*50,7,-1),44,147,25,'white',10)
            for y in (-47,-15,16,49):
                self.ring('Shoe / eyelet seat',U@T(q*50,y,10),1,8,4,'silver',1,20)
                self.ring('Shoe / blue rivet',U@T(q*50,y,12),1,6,3,'navy',.8,20)
        self.ring('Ankle / socket',F,162,71,30,'rubber',7)
        self.ring('Ankle / swivel',F,175,58,28,'navy',4)
        Hinge=F@T(0,91,107)@R(.5*pi,'Y')
        self.ring('Heel / roller frame',Hinge,0,51,235,'white',7)
        for q in (-1,1):
            self.ring('Heel / axle',Hinge,119*q,39,16,'amber',3)
            self.ring('Heel / roller cap',Hinge,127*q,30,13,'sun',2.5)
        # Two raised points on the yellow outsole accent.
        shape=[(-104,3),(-69,48),(-54,62),(-47,61),(-31,48),(-15,44),
               (-1,48),(19,67),(32,87),(42,91),(49,83),(55,53),(56,3)]
        for q in (1,-1):
            G=F@R(q*pi/2,'Y')
            # The gold welt curves around the side wall at the arch.
            for k,key in [(1.06,'midnight'),(1.,'sun')]:
                ys=[(-q*(36+(z-36)*k),y*k) for y,z in shape]
                if q>0:ys.reverse()
                self.loft('Shoe / twin points',G,[[(x,y,d-y*.061) for x,y in ys]
                           for d in (103,122 if k>1 else 125)],key,3)

def build(hero,M,animated=False):
    existing=set(bpy.context.scene.objects)
    for s in (1,-1):Leg(hero,M,s)
    if hero and animated:return
    # Bake both static presentations from the same key poses used in the clip.
    pose=sample(10 if hero else 0)
    rest={'Leg.Hip':V((0,0,H.z))}
    for s,b in ((1,'.L'),(-1,'.R')):
        rest.update({'Leg.'+k+b:p for k,p in anchors(s).items()})
    for ob in set(bpy.context.scene.objects)-existing:
        key=ob['part']
        pos,rotation,scale=pose[key]
        if scale<.001:
            bpy.data.objects.remove(ob,do_unlink=True)
            continue
        ob.data.transform(Mat.Translation(pos)@rotation.to_4x4()@Mat.Scale(scale,4)@Mat.Translation(-rest[key]))
        for mod in ob.modifiers:
            if mod.type=='BEVEL':mod.width*=scale

