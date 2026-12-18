"""B08. The continuous cobra chest, split hood, visor and belly scutes.
Authoring space in mm, forward -Y. The same pivots also drive the rigid clip.
"""
from math import pi, sin, cos, radians, sqrt
from mathutils import Matrix as Mat, Vector as V
from b02.shell02 import Skin, X, Y, Z, side, signpow
O=V((0,0,0));I=Mat.Identity(3)
def rx(a):return Mat.Rotation(radians(a),3,'X')
def ry(a):return Mat.Rotation(radians(a),3,'Y')
def rz(a):return Mat.Rotation(radians(a),3,'Z')
def sym(p,s):return V((s*p[0],p[1],p[2]))
def blend(a,b,t):return a+(b-a)*t
def cubic(data,t):
    t=max(0,min(t,len(data)-1))
    i=min(len(data)-2,int(t))
    a,b,c,d=[data[max(0,min(k,len(data)-1))] for k in (i-1,i,i+1,i+2)]
    u=t-i
    return [q+.5*u*((r-p)+u*((2*p-5*q+4*r-s)+u*(3*q-3*r+s-p))) for p,q,r,s in zip(a,b,c,d)]
def steps(n,high=1):return [high*i/n for i in range(n+1)]
SNAKE=V((0,0,1260))
CHEST=V((0,0,1605))
SIZE=.938
HOOD_TURN=71
HOOD_SIZE=1.01
# The top sleeve fits inside the tapered bottom of the cheek guards.
BELLOWS=(1.044,1.044,1.044,.968)
JAW=V((0,-62,1102))
PIVOT=V((195,194,1345))
PIVOT_S=V((198,190,1685))
SCUTES=[(191,944),(178,819),(165,693),(149,567),(133,446)]
TAIL=V((0,174,795))
SEG=[156,139,129,120,110,103,96,88,87,82,91]
def jaw_pose(hero):
    return (CHEST+(JAW-SNAKE)*SIZE,rx(-11),SIZE) if hero else (JAW,I,1)
def panel_pose(s,hero):
    return (sym(PIVOT_S,s),rz(s*HOOD_TURN)@rx(-10)@ry(-s*9),HOOD_SIZE) if hero else (sym(PIVOT,s),I,1.)
def plates(i,hero):
    w,h=SCUTES[i]
    return (V((0,-211+4*i,1198-93*i)),.844) if hero else (V((0,-229+6*i,h)),1)
def tail_pose(i):
    return rz(-9-16*sin(i*.59))@rx(-55+4.35*i+12*sin(i*.47))
# Width, three ordinates (nose, temple and nape), then their corresponding heights.
FACE=[
 (210,-309,-40,174,1155,1192,1155),(224,-332,-40,196,1158,1208,1178),
 (232,-339,-38,207,1187,1234,1208),(240,-308,-29,211,1251,1326,1270),
 (245,-262,-21,214,1320,1408,1350),(251,-199,-5,210,1396,1488,1438),
 (240,-131,13,195,1462,1531,1501),(214,-74,25,174,1510,1551,1531),
 (142,-38,38,148,1540,1554,1551),(76,-19,49,123,1548,1556,1553)]
def snout(u,v):
    w,f,a,rear,z,t,h=cubic(FACE,v)
    # A narrow projecting muzzle blends into the swept sides of the hood.
    k=1-(max(0,1-u*u))**.63
    return V((w*u,blend(f,a,k),blend(z,t,k)))
class Cobra(Skin):
    def __init__(self,M,hero):
        super().__init__(M,hero)
        self.at('Frame')
    def at(self,name,p=O,target=None,r=I,size=1):
        self.b=name
        self.rot=r; self.k=size; self.offset=(p if target is None else target)-r@p*size
    def solid(self,name,mat,verts,faces,r=0,smooth=False):
        ob=super().solid(name,mat,verts,faces,r,smooth)
        ob.rotation_euler=self.rot.to_euler();ob.location=self.offset;ob.scale*=self.k
        return ob
    def ribbon(self,name,key,fn,n,m,delta,r=0):
        # A solid panel on a curved shell, with closed perimeter and rolled highlights.
        vs=[];faces=[]
        for i in range(m+1):
            for j in range(n+1):
                p=fn(j/n,i/m)
                vs.extend([p,p+delta])
        for i in range(m):
            for j in range(n):
                a=2*(i*(n+1)+j);b=a+2*(n+1)
                faces.extend([(a,a+2,b+2,b),(a+1,b+1,b+3,a+3)])
        for line in (range(0,n+1),range(m*(n+1),(m+1)*(n+1)),range(0,(m+1)*(n+1),n+1),range(n,(m+1)*(n+1),n+1)):
            for a,b in zip(line,line[1:]):faces.append((2*a,2*b,2*b+1,2*a+1))
        self.solid(name,key,vs,faces,r,True)
    def lens_on(self,name,mat,fn,thick,bulge,n=44):
        rings=[]
        for scale,offset in ((.83,-4),(.984,-2),(1,0),(.985,thick*.74),(.94,thick),(.8,thick+bulge*.42),(.57,thick+bulge*.77),(.29,thick+bulge*.95),(.023,thick+bulge)):
            rings.append([fn(scale*cos(a*2*pi/n),scale*sin(a*2*pi/n),offset) for a in range(n)])
        self.stack(name,mat,rings,smooth=True)
    def on_snake(self,k):
        self.at(k,SNAKE,CHEST if self.hero else SNAKE,I,SIZE if self.hero else 1)
    def muzzle(self):
        self.on_snake('Frame')
        rings=[]
        for v in steps(45,9):
            w,f,a,rear,z,t,h=cubic(FACE,v)
            ring=[snout(sin(j*pi/80),v) for j in range(-40,41)]
            for j in range(1,40):
                b=j*pi/40;k=sin(b)**.81
                ring.append(V((w*cos(b),blend(a,rear,k),blend(t,h,k))))
            rings.append(ring)
        self.stack('Cobra / domed upper shell','cobalt',rings,2,True)
        self.round('Nape / blue carapace','cobalt',(0,32,0),Z,[(965,173,122),(975,202,146),(1045,210,156),(1260,225,164),(1341,224,145)],64,.68)
        # A forked yellow headshield wraps over the crown, flanked by two raised rails.
        stripe=[(.203,1.16),(.202,1.6),(.213,2.32),(.269,3.01),(.377,3.78),
                (.554,4.65),(.756,5.57),(.855,6.25),(.895,6.95),(.866,7.25)]
        def shield(u,v):
            w,t=cubic(stripe,v*9)
            t-=1.08*(1-u*u)*v**5
            return snout(w*u,t)
        def inlay(a,b):
            u=2*a-1;v=b
            p=shield(u,v)
            return p+V((0,-(9+5*(1-u*u))*(1-.5*v),12*v+2))
        self.ribbon('Headshield / yellow enamel','sun',inlay,36,45,V((0,17,-12)),2)
        for s in (-1,1):
            rp=[shield(s,i)+V((s*1,-6,5)) for i in steps(44)]
            self.tube('Shield / moulded edge','indigo',rp,5)
            # Eyebrow arcs are continuous with the shield's flared upper rim.
            self.tube('Brow ridge','cobalt',[snout(s*t,z)+V((s*2,-5,1)) for t,z in
                 [(.325,2.6),(.407,3.28),(.526,3.95),(.66,4.55),(.795,5.08),(.9,5.27),(.97,5.38),(1,5.3)]],9)
            def eye(a,b,d):
                # The almond leans upward toward the temple. Its recess and lens follow the compound curve.
                u=.722+.223*a-.014*b
                h=3.426+.238*a+1.074*b+.083*(1-a*a)
                return snout(s*u,h)+V((s*d*.56,-d*.77,d*.32))
            self.lens_on('Eye / black socket','midnight',lambda a,b,d:eye(a*1.115,b*1.112,d+2),4,6)
            self.lens_on('Eye / pearlescent lens','opal',lambda a,b,d:eye(a,b,d+7),4,13)
            # The iris and its two catchlights remain seated on the chest lens.
            self.on_snake('Pupil'+side(s))
            def iris(a,b,d):return eye(-.137+.555*a,-.048+.789*b-.188*a,23+d-5*(a*a+b*b))
            self.lens_on('Eye / black iris','pupil',iris,3,3)
            self.lens_on('Eye / reflection','glint',lambda a,b,d:iris(-.29+.283*a,.42+.183*b,d+5),1,1,24)
            self.lens_on('Eye / secondary catch','glint',lambda a,b,d:iris(.37+.114*a,-.41+.081*b,d+5),1,.6,20)
            self.on_snake('Frame')
            self.lens('Tooth / socket','navy',(s*113,-291,1179),27,26,41)
            self.lens('Tooth / enameled root','cobalt',(s*113,-294,1182),25,25,39)
            self.round('Tooth / ivory cap','silver',(s*113,-295,1149),V((-s*.15,.16,-1)),[(-9,18,18),(1,19,18),(13,18,17),(34,14,12),(58,6,6),(62,3,3)],32)
            # Outside jaw pivots and cheek shells.
            sections=[]
            for dep,x,w,top,lo in [(85,157,43,1281,992),(14,163,52,1290,973),(-91,174,46,1255,970),
                                    (-147,177,39,1230,983),(-181,177,30,1218,1046),(-209,164,19,1211,1155)]:
                sections.append([(s*(x+w*signpow(cos(i*pi/16),.55)),dep,(top+lo)/2+(top-lo)*.5*signpow(sin(i*pi/16),.55)) for i in range(32)])
            self.stack('Cheek / flared hinge guard','cobalt',sections,4,True)
            for mat,r,w in [('navy',53,13),('indigo',43,19),('navy',23,21),('chrome',12,23)]:
                self.disc('Cheek / pivot',mat,(s*210,-59,1102),X,r,w)
        self.lens('Throat / shadow','midnight',(0,-110,1106),158,65,114,.66)
        self.lens('Throat / red insert','garnet',(0,-156,1114),113,47,90,.54)
        self.round('Palate / red button','red',(0,-191,1106),Z,[(-52,41,19),(-45,57,26),(-27,60,34),(36,47,33),(63,39,20)],40,.71)
        self.tube('Palate / seam','garnet',[(0,-225,1077),(0,-226,1114),(0,-224,1152)],2)
        self.at('Jaw',JAW,*jaw_pose(self.hero))
        # Lower lip tapers to the flat chin and pivots about the transverse cheek axle.
        jaw=[(-183,1105),(-161,1118),(-135,1106),(-107,1064),(-62,1002),(62,1002),(107,1064),
             (135,1106),(161,1118),(183,1105),(112,983),(75,961),(-75,961),(-112,983)]
        self.plate('Jaw / articulated bezel','cobalt',jaw,-235,104,8)
        self.round('Jaw / cup','navy',(0,-176,986),Z,[(-17,64,66),(-6,86,87),(15,95,100),(25,88,86)],44,.69)
        self.lens('Jaw / tongue','red',(0,-219,1021),74,62,19,.69)
        self.lens('Jaw / lip glint','red',(0,-241,1032),37,29,7)
        for s in (-1,1):
            self.tube('Jaw / bearing rail','navy',[(s*167,-56,1103),(s*162,-188,1091),(s*129,-243,1069)],19)
        if not self.hero:
            self.at('Cap')
            self.round('Cap / retracted helmet','cobalt',(0,23,0),Z,[(1485,124,115),(1532,178,160),(1567,174,155),(1617,145,134),(1652,106,105),(1660,76,81)],60,.85)
            self.ribbon('Cap / recessed window','navy',lambda a,b:V((180*a-90,-140+24*(2*a-1)**2+12*b,1554+28*b+9*abs(2*a-1))),26,3,Y*19,2)

    def hood(self):
        # Width varies down the full height of each petal. The edge rolls from
        # the rear hinge toward the camera and returns around the yellow grille.
        table=[(211,121,14,3,127,789),(217,132,55,15,151,835),
               (217,166,136,48,175,934),(216,187,204,68,192,1026),
               (215,195,272,75,216,1150),(212,201,301,87,242,1296),
               (213,193,282,80,229,1391),(213,182,228,54,214,1460),
               (215,156,135,24,177,1506),(218,118,30,2,122,1535)]
        for s in (-1,1):
            self.at('Hood'+side(s),sym(PIVOT,s),*panel_pose(s,self.hero))
            def surf(u,v,d=0):
                a=u*pi/2
                x0,y0,w,b,dp,h=cubic(table,v)
                return V((s*(x0+(w+d)*sin(a)), y0+b*sin(2*a)-dp*(1-cos(a))+d*cos(a),h))
            self.ribbon('Mantle / blue outer shell','cobalt',lambda u,v:surf(u,v*9),38,44,V((-s*10,-12,0)),3)
            self.ribbon('Mantle / inner liner','navy',lambda u,v:surf(u*.98,.12+8.7*v,-13),23,31,V((-s*4,-5,0)),1)
            self.tube('Mantle / rolled edge','cobalt',[surf(1,v) for v in steps(60,9)],16)
            self.tube('Mantle / root seam','navy',[surf(.015,v) for v in steps(40,9)],11)
            # Open elbow bay between the two banks of golden louvers.
            for start,end,count,tip in [(0.12,2.78,4,-1),(4.16,8.69,7,1)]:
                def vane(u,v,d=0):
                    p=surf(1,v)
                    h=p.z
                    a=(v-start)/(end-start)
                    lo=(182 if tip<0 else 222)+5*sin(a*pi)
                    width=max(10,abs(p.x)-lo-8)
                    return V((s*(lo+u*width),p.y+9+22*(1-u)**2+19*sin(pi*u)-d,
                             h+(1-u)*(-16 if tip<0 else 23)*(1-.7*a)))
                self.ribbon('Mantle / grille recess','amber',lambda u,v:vane(u,blend(start,end,v),1),16,26,Y*28,2)
                # Even physical spacing, including the tightly radiused ends.
                h0,h1=[cubic(table,x)[5] for x in (start,end)]
                def at_height(h):
                    a,b=start,end
                    for i in range(13):
                        mid=.5*(a+b)
                        if cubic(table,mid)[5]<h:a=mid
                        else:b=mid
                    return (a+b)*.5
                for i in range(count):
                    lo=at_height(blend(h0,h1,i/count)+1)
                    hi=at_height(blend(h0,h1,(i+1)/count)-1)
                    self.ribbon('Mantle / moulded vane','sun',
                         lambda u,v:vane(.018+u*.967,blend(lo,hi,v),8+6*sin(v*pi)),16,5,Y*19,2.6)
                    if i:
                        self.tube('Mantle / vane highlight','lemon',[vane(.01+u*.97,lo,10) for u in steps(15)],3.5)
            # Yellow cobra spectacle painted onto the dome, with a blue centre.
            def medal(a,b,d):return surf(.516+.226*a,5.77+1.29*b,d)
            self.lens_on('Hood / yellow ocellus','sun',medal,3,1,60)
            self.lens_on('Hood / blue centre','cobalt',lambda a,b,d:medal(.55*a,.567*b,d+4),3,3,52)
            self.ribbon('Hood / yellow band','sun',lambda u,v:surf(.045+.457*v+(.144-.041*v)*(u-.5),1.74+2.99*v,4),9,33,-Y*9,1)
            for z in (1280,1391):
                self.box('Hood / hinge ear','cobalt',(s*218,195,z),(78,50,37),6,7)
                self.disc('Hood / barrel','navy',(s*195,194,z),Z,33,54,5)
                self.disc('Hood / washer','silver',(s*195,194,z+25),Z,23,7)
        self.on_snake('Frame')
        for s in (-1,1):
            self.disc('Hinge / axle','chrome',(s*195,194,1340),Z,16,220)
            self.disc('Hinge / bush','cobalt',(s*195,194,1340),Z,30,51)
            for z in (1236,1340,1437):
                self.box('Hinge / mount','cobalt',(s*165,196,z),(90,43,31),7)
        self.box('Nape / keel','navy',(0,180,1240),(314,57,290),22,45)
        self.box('Nape / cap','cobalt',(0,200,1289),(306,34,247),14,43)
        self.tube('Nape / centre split','navy',[(0,217,1177),(0,217,1394)],2.7)
        self.tube('Nape / trim','indigo',[(-157,186,1160),(-86,202,1160),(-43,205,1112),(43,205,1112),(86,202,1160),(157,186,1160)],8)

    def abdomen(self):
        h=349 if self.hero else 0
        self.at('Pelvis')
        self.round('Waist / belt','cobalt',(0,0,h),Z,[(631,130,120),(660,175,153),(696,196,164),
              (821,208,175),(898,198,157),(908,189,151)],60,.66)
        self.round('Waist / ribbed trunk','rubber',(0,0,h),Z,[(588,117,118),(612,148,127),(676,197,143),(741,206,143),(771,178,137)],48,.64)
        for i in range(4):
            self.round('Hip / rib','sun' if self.hero else 'navy',(0,0,h+649+26*i),Z,
                 [(-16,191+i*6,142),(-11,206+i*5,152),(4,209+i*5,156),(12,202+i*5,150),(16,193+i*5,149)],56,.72)
        self.box('Waist / back panel','cobalt',(0,146,h+823),(304,61,209),13,29)
        self.plate('Waist / V band','sun',[(x,z+h) for x,z in [(-155,919),(0,874),(155,919),(155,885),(0,837),(-155,885)]],179,11,3)
        for s in (-1,1):
            self.disc('Waist / catch','navy',(s*122,187,h+884),Y,26,14)
            self.disc('Waist / rivet','silver',(s*122,196,h+884),Y,12,8)
        self.disc('Tail / socket','navy',TAIL+h*Z,Y,84,56,8)
        self.disc('Tail / gimbal','cobalt',TAIL+(h*Z)+Y*39,Y,64,47,9)
        self.disc('Tail / locking cap','midnight',TAIL+(h*Z)+Y*65,Y,36,8,3)
        self.box('Belt / raised centre','indigo',(0,-155,h+870),(260,55,121),12,19)
        # Continuously nested sleeves are uncovered by the rising shoulder block.
        for i,z in enumerate((902,951,1000,1049)):
            c=h+z if self.hero else 872+i*26
            self.at('Bellow%d'%i,Z*c,size=BELLOWS[i] if self.hero else 1)
            self.round('Abdomen / flexible ring','amber',(0,0,c),Z,[(-39,165,132),(-30,176,141),(31,176,141),(39,158,133)],52,.70)
            self.round('Abdomen / yellow bellow','sun',(0,0,c),Z,[(-22,174,145),(-18,186,158),(-9,190,160),(13,190,160),(23,185,154),(29,175,141)],56,.72)
        # Five independent overlapping blue scales with a raised gold bezel.
        for i,(w,z) in enumerate(SCUTES):
            o=V((0,0,z))
            p,k=plates(i,self.hero);self.at('Scale%d'%i,o,p,I,k)
            def scale(name,key,profile):
                rings=[]
                for depth,m in profile:
                    ring=[]
                    for j in range(56):
                        a=j*2*pi/56;u=signpow(cos(a),.34);f=signpow(sin(a),.425)
                        ring.append(V((w*min(m*1.23,1-(1-m)*.64)*u*(1-.116*f*f*f*f),depth+16*u*u*m*m,z+57*m*f)))
                    rings.append(ring)
                self.stack(name,key,rings,1.4,True)
            scale('Ventral / shadow','midnight',[(48,.76),(21,.99),(-1,1),(-6,.93)])
            scale('Ventral / yellow rolled hem','sun',[(16,.94),(3,1),(-9,.99),(-14,.91),(-12,.84)])
            scale('Ventral / enamel','cobalt',[(-6,.862),(-15,.843),(-22,.722),(-25,.48),(-26,.239),(-26.2,.015)])
            if i<4:self.box('Ventral / sliding guide','navy',(0,27,z-61),(78,37,40),4)
        if not self.hero:
            anchor=TAIL.copy()
            for i,length in enumerate(SEG):
                rot=tail_pose(i)
                self.at('Tail%02d'%i,O,anchor,rot)
                w=78-4.5*i
                self.round('Tail / coupling','navy',O,Y,[(-w*.43,w*.58,w*.58),(0,w*.788,w*.788),(w*.41,w*.79,w*.79)],32)
                profile=[(-.15,.56),(-.09,.86),(.08,1),(.5,1),(.84,.92),(1.02,.72),(1.13,.53)]
                if i==len(SEG)-1:profile=[(-.2,.51),(-.11,.87),(.17,1.01),(.5,.84),(.8,.55),(.99,.23),(1.02,.11)]
                self.round('Tail / articulated segment','cobalt',O,Y,[(t*length,w*r,w*r) for t,r in profile],36)
                anchor+=rot@Y*length

    def helmet(self):
        self.at('Neck')
        self.round('Neck / swivel','midnight',O,Z,[(1811,96,89),(1825,100,92),(1852,98,94),(1876,82,78),(1886,67,70)],48)
        self.disc('Neck / collar','navy',(0,0,1857),Z,114,27,6)
        self.disc('Neck / bearing','indigo',(0,0,1875),Z,85,32,4)
        self.at('Helmet')
        # The cowl flares at the temples and narrows into a small, silver respirator.
        self.round('Helmet / main casing','cobalt',O,Z,[(1865,62,74),(1871,81,93),(1899,121,113),(1954,143,133),
                  (2003,156,137),(2038,151,132),(2074,131,118),(2097,111,108)],72,.81)
        self.ribbon('Helmet / dark reveal','midnight',lambda a,b:V(((a-.5)*215,-145+53*(2*a-1)**2,1924+88*b+10*(2*a-1)**2)),38,6,Y*45,3.4)
        self.at('Visor')
        def visor(u,v):
            a=2*u-1
            return V((102*a,-152+41*a*a-4*sin(v*pi),1933+11*(1-abs(a))**3+34*abs(a)**3+
                      (76-24*abs(a)**2)*v))
        self.ribbon('Helmet / red eye band','ruby',visor,51,9,Y*13,2)
        self.tube('Helmet / lower eye seal','navy',[visor(i,0) for i in steps(44)],4.3)
        for s in (-1,1):
            self.plate('Helmet / eye slash','silver',[(38,2007),(51,2007),(46,1970),(40,1983)],-149,6,1.5,s)
            self.tube('Helmet / eye flare','glint',[(s*43,-153,2007),(s*45,-153,1997)],1.55)
        self.at('Helmet')
        # Vertical slats inset into the two swept cheek pieces.
        for s in (-1,1):
            def cheek(u,v):
                return V((s*(66+40*v+u*(44+3*v)), -140+54*u+12*v+21*(1-v)**2,1880+28*u+140*v-17*u*v))
            self.ribbon('Helmet / cheek outline','navy',cheek,10,12,Y*52,2.2)
            for i in range(5):
                self.ribbon('Helmet / gold louver','sun',
                  lambda u,v:cheek(.03+u*.94,(i+.089+v*.86)/5)-Y*(5+7*sin(v*pi)),10,5,Y*14,1.75)
            self.disc('Helmet / earplate','navy',(s*136,15,1982),X,46,17,4)
            self.disc('Helmet / ear inset','cobalt',(s*145,15,1982),X,33,9,3)
        def mask(u,v):
            a=2*u-1
            return V(((36+19*v)*a,-156-17*v+25*abs(a)**.84,1862+98*v+(6+20*v)*(1-abs(a))))
        self.ribbon('Mask / black gasket','midnight',mask,16,6,Y*54,2.8)
        for j in range(4):
            self.ribbon('Mask / nickel chevron','silver',
               lambda u,v:mask(.02+.96*u,(j+.04+.91*v)*.25)-Y*(7+5*sin(pi*v)),24,5,Y*15,1.9)
        # Domed brow with turned lip. The two ends rise up above the grille.
        crest=[(2009,158,151),(2015,162,157),(2026,162,158),(2054,152,144),(2090,126,123),(2113,94,99),(2126,63,71),(2130,25,39)]
        def helm(a,v):
            z,w,d=cubic(crest,v)
            return V((w*sin(a),-d*cos(a),z+(11*sin(a)**2-9*max(0,cos(a))**2)*(1-v/7)**2))
        self.stack('Helmet / overhanging cowl','cobalt',[[helm(j*pi/40,v) for j in range(80)] for v in steps(32,7)],2.3,True)
        self.tube('Helmet / visor lip','navy',[helm(a-pi/2,.42) for a in steps(48,pi)],4.2)
        def creststrip(u,v):
            h=2.39+v*4.51
            return helm((2*u-1)*(.10+v*.218+v**5*.48),h)+V((0,-4+v*3,2+4*v))
        self.ribbon('Helmet / silver apex','silver',creststrip,24,26,V((0,6,-7)),1.5)
        for s in (-1,1):
            for k,key,depth in ((1.3,'navy',1),(1.,'lemon',4)):
                def lamp(u,v):
                    return helm(s*(.706+(2*u-1)*.168*k),4.27+v*.54*k+.09*u)+V((s*depth,-depth,depth))
                self.ribbon('Helmet / brow lamp',key,lamp,10,6,V((-s*6,6,-6)),1.6)

def build(hero,M,animated=False):
    c=Cobra(M,hero)
    c.muzzle();c.hood();c.abdomen()
    if hero:c.helmet()

