"""B04. Satin upper shells, twin-faced greaves with open backs and segmented boots."""
import bpy
from math import pi, sin, cos
from mathutils import Matrix as Mat, Vector as V
from b02.legs02 import Assembly, T, R
from .legmotion import H,K,A,U,L,axes,anchors,sample

def sp(x,k):
    return (1 if x>=0 else -1)*abs(x)**k

class Leg(Assembly):
    def __init__(self,hero,M,s):
        self.s=s
        self.side='.L' if s==1 else '.R'
        self.ns='B04.'+('S' if hero else 'N')+self.side+' '
        self.M=M
        self.upper(Mat.Translation(K)@axes(H-K,.175).to_4x4())
        self.calf(Mat.Translation(A)@axes(K-A,.26).to_4x4())
        self.select('Foot')
        self.boot(T(A.x,A.y,0)@R(.323,'Z'))
    def select(self,key):
        self.part='Leg.'+key+self.side
    def upper(self,F):
        self.select('Socket')
        self.spin('Hip / swivelling cup',F,[(U+z,w,d) for z,w,d in [
            (-251,86,98),(-244,97,105),(-194,103,112),(-130,109,119),(-75,118,128),
            (-33,140,139),(5,132,128),(49,101,99),(66,66,69),(75,29,29)]],'silver')
        self.ring('Hip / collar',F,U-85,116,17,'chrome',4)
        self.select('Thigh')
        # Broad satin panel with two creases and a diagonal rim as on the suit.
        def face(q,z,w,d):
            x=sp(sin(q),.78); y=-sp(cos(q),.81)
            v=max(0,min(1,(z-228)/102))
            k=max(0,min(1,(93-z)/89))
            return w*x,d*y,z+v*(x*11+y*19)+k*(11*y-10*x)
        rings=[]
        for z,w,d in [(-30,65,77),(-17,97,103),(-4,111,125),(19,116,136),
                    (60,128,145),(146,139,152),(213,143,156),(280,142,159),
                    (314,141,157),(327,138,156),(331,133,152),(333,125,146)]:
            rings.append([face(2*pi*i/56,z,w,d) for i in range(56)])
        self.loft('Thigh / silver telescoping armour',F,rings,'silver')
        for q in (1.39,-1.39):
            levels=[(12,111,134),(62,128,146),(145,139,152),(211,143,156),
                    (280,142,159),(314,141,157),(326,138,156)]
            self.loft('Thigh / pressed seam',F,[
                [face(q+t,z,w+h,d+h) for t,h in [(-.024,0),(-.014,3.3),(.014,3.3),(.024,0),(.016,-4),(-.016,-4)]]
                for z,w,d in levels],'chrome',.7)
        G=F@T(29,-158,286)@R(.17,'Z')@R(-.2,'Y')
        self.block('Thigh / maker recess',G,62,4,16,'silver',1.9)
        self.block('Thigh / casting tab',G@T(0,-2,1),51,6,10,'white',2.8)
        pin=F@R(pi/2,'Y')
        self.ring('Knee / axle',pin,0,74,267,'rubber',8)
        for q in (1,-1):
            self.ring('Knee / bearing',pin,q*132,60,14,'black',4)
            self.ring('Knee / cap',pin,q*139,48,9,'silver',3)
            self.ring('Knee / lock',pin,q*143,18,6,'chrome',2)
    def calf(self,F):
        self.select('Shin')
        self.spin('Calf / flexible core',F,[(0,79),(36,96),(220,110),(434,112),
            (L-32,104),(L+2,94),(L+26,65)],'rubber')
        for i in range(6):
            self.ring('Calf / shock boot',F,102+52*i,114,21,'black',6)
        self.select('Plate')
        # Two rounded petals wrap around a narrow longitudinal reveal.
        # The scallop in front frames the knee blade. A deep opening in the
        # back exposes the ankle and overlapping knee axle.
        def shell(t,q,d=0):
            c=cos(q); s=sin(q)
            f=sin(pi*t)**.95
            w=151+48*f+9*t
            dep=168+54*f-4*t
            arch=max(0,min(1,(c-.574)/.18))
            notch=max(0,min(1,(c-.685)/.277))
            z=-34+73*arch*(1-t)**6+(L+46-129*notch)*t+21*s*t**3
            return (w+d)*sp(s,.88),-(dep+d)*sp(c,.91)-6*f,z
        def panel(q0,q1,n,lo,hi,bevel,depth=0):
            rings=[]
            for k in range(27):
                t=lo+(hi-lo)*k/26
                angles=[q0+(q1-q0)*j/n for j in range(n+1)]
                ring=[shell(t,q,depth) for q in angles]
                ring.extend(shell(t,q,depth-20) for q in reversed(angles))
                rings.append(ring)
            self.loft('Greave / sculpted petal',F,rings,
                      lambda k,i:'purple' if i<=n or i==2*n+1 else 'plum',bevel)
        panel(-2.52,-.025,47,0,1,3.1)
        panel(.025,2.52,47,0,1,3.1)
        panel(2.48,2*pi-2.48,22,.002,.264,3.2,-2)
        rings=[]
        for i in range(26):
            t=i/25
            rings.append([shell(t,q,d) for q,d in
                [(-.049,-5),(.049,-5),(.049,-20),(-.049,-20)]])
        self.loft('Greave / recessed centre line',F,rings,'plum',1.7)
        # Small retainer heads are visible inside the rear-facing channel.
        for s in (1,-1):
            for t in (.325,.811):
                x,y,z=shell(t,2.3*s,0)
                G=F@T(x,y,z)@R(2.3*s,'Z')@R(pi/2,'X')
                self.ring('Greave / rear service well',G,-1,15,9,'plum',2)
                self.ring('Greave / flush plug',G,4,11,3,'purple',1)
                self.block('Greave / notch',G@T(0,0,5),11,2,2,'plum',.8)
        self.select('Knee')
        # A chamfered, tapering knee with a slight forward rake and soft corners.
        def blade(x,z,r,dep,cy):
            return [(r*sp(sin(2*pi*i/48),.69)+x,cy-dep*sp(cos(2*pi*i/48),.58),L+z)
                    for i in range(48)]
        self.loft('Knee / purple prow',F,[blade(0,z,r,d,y) for z,r,d,y in [
                (-135,15,20,-148),(-126,55,52,-143),(-106,78,72,-136),
                (-59,84,75,-135),(-21,85,73,-133),(12,82,69,-133),(53,75,59,-136),
                (104,62,46,-142),(144,51,36,-151),(156,49,34,-154),
                (162,43,30,-154),(164,31,20,-154)]],'purple')
        self.block('Knee / sliding post',F@T(0,-90,L+3),115,85,131,'plum',21)


    def boot(self,F):
        # Each shoe is a stepped wedge; the toe turns up to a pentagonal face.
        profile=[(-312,81,120),(-270,103,95),(-185,116,124),(-117,119,160),
                 (-57,119,182),(33,111,177),(109,109,138),(144,94,127)]
        def dims(y):
            for (y0,w,h),(y1,b,c) in zip(profile,profile[1:]):
                if y<=y1:
                    u=(y-y0)/(y1-y0)
                    return w+(b-w)*u,h+(c-h)*u
            return profile[-1][1:]
        def sole(y):
            r,_=dims(y)
            return [(-r+6,y,2),(-r,y,7),(-r,y,25),(-r+8,y,31),
                    (r-8,y,31),(r,y,25),(r,y,7),(r-6,y,2)]
        self.loft('Boot / flat outsole',F,[sole(y) for y,w,h in profile],'rubber',3)
        # Recessed cross bars pick up the reflected floor during each step.
        for y in range(-268,114,46):
            w,_=dims(y)
            for side in (-1,1):
                self.block('Boot / sole tread',F@T(side*w*.47,y,2.5)@R(side*.19,'Z'),
                           w*.87,17,5,'black',1.7)
        def vamp(y,d):
            w,h=dims(y); w+=d;h+=d
            return [(x*w,y,z) for x,z in
                  [(-.91,14),(-1,25),(-.91,.69*h),(-.79,.8*h),(-.10,h-3),
                   (.0,h),(.1,h-3),(.79,.8*h),(.91,.69*h),(1,25),(.91,14)]]
        self.loft('Boot / flexible vamp',F,[vamp(y,-7) for y,w,h in profile],'rubber',3)
        for start,end in [(-315,-238),(-232,-169),(-163,-99),(-93,-26),(-20,142)]:
            ys=[start,start+7,.5*(start+end),end-7,end]
            ds=[1,3,4,3,1]
            self.loft('Boot / black articulated instep',F,[vamp(y,d) for y,d in zip(ys,ds)],
                      'black',3.8)
        self.loft('Boot / toe ridge',F,[
            [(-2,y,15),(-2,y,h),(2,y,h),(2,y,15)]
            for y,h in [(-317,118),(-312,120),(-308,117)]],'black',1)
        self.ring('Ankle / swivel',F,158,92,89,'black',9)
        self.ring('Ankle / dust seal',F,179,99,21,'rubber',5)

def build(hero,M,animated=False):
    existing=set(bpy.context.scene.objects)
    for s in (1,-1):Leg(hero,M,s)
    if animated and hero:return
    pose=sample(10 if hero else 0)
    rest={}
    for s,b in ((1,'.L'),(-1,'.R')):
        rest.update({'Leg.'+k+b:p for k,p in anchors(s).items()})
    for ob in set(bpy.context.scene.objects)-existing:
        key=ob['part']
        pos,rotation,scale=pose[key]
        m=Mat.Translation(pos)@rotation.to_4x4()@Mat.Scale(scale,4)@Mat.Translation(-rest[key])
        ob.data.transform(m)
        for mod in ob.modifiers:
            if mod.type=='BEVEL':mod.width*=scale

