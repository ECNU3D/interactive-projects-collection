"""Spydon forearm armour, wheel soles and folding gloves. Millimetres."""
from math import sin,cos,pi
from arms import Limb,spow
from b08 import fingers
from . import armmotion as rig
X,Y,Z,H,E,W=rig.X,rig.Y,rig.Z,rig.H,rig.E,rig.W

class Arm(Limb):
    def __init__(self,s,hero,mats,animated):
        super().__init__(s,mats,hero)
        self.hero=hero
        self.side='.L' if s>0 else '.R'
        self.prefix=('B05.S' if hero else 'B05.N')+self.side+' '
        self.pose=None if hero and animated else rig.half(10 if hero else 0,s)

    def mesh(self,label,mat,pts,faces,edge=0,**kw):
        if self.pose:
            p,r,k=self.pose[self.part]
            pivot=rig.PIVOTS[self.part]
            if self.hero:
                p=rig.FLIP@p+2380*Z
                r=rig.FLIP@r
            pts=[p+r@((v-pivot)*k) for v in pts]
            edge*=k
        ob=super().mesh(label,mat,pts,faces,edge,**kw)
        ob['part']=rig.PREFIX+self.part+self.side
        return ob

    def loft(self,name,key,rows,r=0):
        n=len(rows[0]);pts=[];faces=[]
        for j,row in enumerate(rows):
            pts.extend(row)
            if j:
                for i in range(n):
                    a=j*n+i;b=j*n+(i+1)%n
                    faces.append((a-n,b-n,b,a))
        faces.extend([tuple(range(n)),tuple(range(len(pts)-n,len(pts)))])
        return self.mesh(name,key,pts,faces,r)

    def upper(self):
        self.part='Mount'
        self.wheel('Hinge / axle','black',H,X,[(-104,46),(-64,54),(0,54),(26,47)])
        self.disc('Hinge / race','rubber',H-X*31,X,75,34,4)
        self.ball('Hinge / cap','onyx',H,X,77,67)
        self.part='Upper'
        self.wheel('Upper / black casing','onyx',H,-Z,
                   [(7,65),(21,78),(40,82),(67,83),(150,78),(171,75),
                    (176,73),(182,64),(193,63),(212,57)],56)
        self.wheel('Flex / core','rubber',E,Z,[(-52,56),(-21,67),(0,66),(104,62)])
        for i in range(3):
            self.disc('Flex / joint rings','black',E+Z*(7+27*i),Z,68+i,21,5)
            self.disc('Flex / trim','nickel',E+Z*(18+27*i),Z,66+i,6,2)
        self.ball('Flex / bearing','black',E,X,67,74)
        self.part='Fore'
        self.disc('Knee / axle','rubber',E,X,42,156,5)
        self.wheel('Cuff / bore','rubber',E,-Z,[(-20,64),(7,67),(62,84),(131,88),
                    (201,85),(230,81),(241,78)],48)
        self.wheel('Cuff / insert','black',E,-Z,[(187,78),(215,86),(235,86),(248,80),(277,75)],48)
        self.disc('Cuff / steel band','nickel',E-Z*251,Z,80,13,2.5)

    def guards(self):
        # Two curved shells with a pointed upper lip and an arched instep.
        for s,name in ((1,'DoorA'),(-1,'DoorB')):
            self.part=name
            def ends(a):
                u,v=s*sin(a),-cos(a)
                arch=max(0,1-(a/.96)**2)**.63
                lip=-12-62*(.47*u-.88*v)+5*max(v,0)
                low=440-231*arch-13*v-24*max(v,0)
                return lip,low
            def shell(a,t,depth=0):
                u,v=s*sin(a),-cos(a)
                r=113-12*sin(2*pi*t-.54)-13*t**4
                lip,low=ends(a)
                d=lip*(1-t)+low*t
                x=(r+depth)*u+6*(1-t)**3
                y=(r+depth+8)*v+9*(1-t)
                return E+rig.V((x,y,-d))
            # Bring the stripe up into the instep, keeping the flanks level.
            def rail(a):
                lip,low=ends(a)
                return (min(248+16*cos(a),low-112)-lip)/(low-lip)
            def panel(label,key,v0,v1,d,thick,bevel,n):
                rows=[]
                for j in range(n+1):
                    row=[]
                    for i in range(61):
                        a=.009+(pi-.018)*i/60
                        t=v0(a)+(v1(a)-v0(a))*j/n
                        row.append(shell(a,t,d))
                    for i in reversed(range(61)):
                        a=.009+(pi-.018)*i/60
                        t=v0(a)+(v1(a)-v0(a))*j/n
                        row.append(shell(a,t,d-thick))
                    rows.append(row)
                self.loft(label,key,rows,bevel)
            panel('Shin / silk liner','rubber',lambda a:.039,lambda a:.973,-10,7,1,15)
            panel('Shin / spun silver','nickel',lambda a:0,lambda a:1,0,14,3.8,29)
            for i,(key,k,t) in enumerate([('onyx',0,.097),('sun',.095,.174)]):
                panel('Shin / sweep '+str(i),key,lambda a:rail(a)+k,lambda a:rail(a)+t,3.3,6,1.8,5)
            # Rear pivots and a liner on the side walls of the doors.
            pin=E+rig.V((s*101,6,-87))
            self.disc('Guard / inset','silver',pin,X,34,10,3.8)
            self.disc('Guard / retaining washer','black',pin+X*s*6,X,22,8,2.1)
            self.disc('Guard / cap','chrome',pin+X*s*11,X,18,6,2.7)
            self.plate('Guard / slot','rubber',pin+X*s*15,Y,Z,X,
                       [(-11,-2),(11,-2),(11,2),(-11,2)],2,.7)
            for i in range(2):
                a=.116+.19*i
                row=[]
                for j in range(22):
                    t=j/21
                    p=shell(a,t*.69+.26,-13)
                    row.append([p+rig.V((s*o,b,0)) for o,b in [(-6,0),(5,0),(5,5),(-6,7)]])
                self.loft('Shin / inset ribs','sun',row,1.8)

    def boot(self):
        self.part='Boot'
        self.disc('Boot / ankle','rubber',W+Z*5,Z,68,93,8)
        self.ball('Boot / ankle swivel','black',W+Z*32,X,66,87)
        self.disc('Boot / heel roller','black',W+Y*53-Z*38,X,68,149,6)
        for s in (-1,1):
            self.disc('Boot / roller housing','onyx',W+Y*53-Z*38+X*s*72,X,56,8,3)
            self.disc('Boot / socket','nickel',W+Y*53-Z*38+X*s*77,X,23,7,1.5)
        # Round glossy toe and a flexible tread sole, both fold into the cuff.
        rows=[(-252,9,8),(-248,34,22),(-232,65,49),(-213,79,68),(-180,90,84),
              (-139,93,93),(-107,93,103),(-78,84,127),(-53,79,150),(-27,78,169),
              (2,78,169),(55,80,132),(85,81,99),(105,75,76),(113,49,61)]
        toe=[];sole=[]
        for y,w,h in rows:
            row=[W+rig.V((w*spow(cos(a),.86),y,-100+h*sin(a))) for a in [pi*i/30 for i in range(31)]]
            toe.append(row)
            sole.append([W+rig.V((x,y,z)) for x,z in [(-w,-103),(-w+4,-112),(w-4,-112),(w,-103),(w,-96),(-w,-96)]])
        self.loft('Boot / bulb toe','onyx',toe,3)
        self.loft('Boot / outsole','black',sole,2.4)
        for i in range(8):
            self.plate('Boot / sole grip','rubber',W+rig.V((0,63-39*i,-110)),X,Y,Z,
                       [(-63,-6),(63,-6),(63,6),(-63,6)],4,1.4)

    def glove(self):
        self.part='Wrist'
        u,v,w=rig.HAND.col
        def p(a,b,c):return W+u*a+v*b+w*c
        self.disc('Hand / wrist seal','rubber',W,w,49,33,6)
        self.wheel('Hand / glove cuff','black',W,w,[(-87,32),(-71,36),(-12,43),(1,42),(12,38)],34)
        for d in [-20,-11,0]:
            self.disc('Hand / leather fold','onyx',W+w*d,w,47,8,3)
        self.wheel('Hand / gauntlet','black',W,w,[(1,24,31),(12,27,37),(23,31,44),(35,34,49),
            (55,30,55),(63,25,54),(71,13,50),(74,9,47)],36,u,.7)
        self.ball('Hand / palm pad','rubber',p(-18,-8,35),w,16,27)
        for i,(stem,pts,radius) in enumerate(fingers.chains(W,rig.HAND)):
            if stem!='Thumb':
                self.part='Wrist'
                self.wheel('Hand / tendon','black',p(30,fingers.OFFSETS[i]*.77,39),w,
                           [(-15,2,4),(-9,4,6),(4,5,7),(15,4,7),(22,2,4)],14,u,.77)
            for j,(a,b) in enumerate(zip(pts,pts[1:]),1):
                self.part=stem+'.'+str(j)
                axis=b-a
                d=axis.length
                r=radius*(1.05-.032*j)
                self.ball('Glove / knuckle','rubber',a,v,.86*r,n=14)
                self.wheel(stem+' / section','black',a,axis,[(-.25*r,.64*r),(-.1*r,.86*r),(.15*r,.96*r),
                    (.43*d,r),(.74*d,.952*r),(d-.1*r,.91*r),(d+.13*r,.77*r),(d+.3*r,.61*r)],16,v,.84)
                if j==len(pts)-1:
                    self.ball('Glove / fingertip','black',b,axis,.83*r,.84*r,n=14)

def build(hero,M,animated=False):
    if animated and not hero:return
    for sign in (-1,1):
        arm=Arm(sign,hero,M,animated)
        arm.upper()
        arm.guards()
        arm.boot()
        arm.glove()
