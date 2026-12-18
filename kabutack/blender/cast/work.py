"""Public works robot. The card shows the foreman holding a spade with both hands."""
from math import sin,cos,pi,radians
from mathutils import Vector as V,Matrix
from b02.shell02 import X,Y,Z,side,signpow

H=V((0,0,1488))
B=V((0,0,760))
G=V((0,-415,917))

def helmet(m):
    m.round('Mask / jaw','silver',H,Z,[(-152,84,75),(-144,105,89),(-96,121,104),(-66,134,114),
       (119,133,119),(131,128,91)],44,.56)
    m.disc('Neck / gasket','rubber',H-Z*179,Z,101,112,8)
    m.box('Face / shadow','black',H+V((0,-101,18)),(231,53,111),13,27)
    m.box('Face / inset','silver',H+V((0,-133,20)),(207,20,99),8,18)
    for s in (-1,1):
        p=H+V((s*56,-143,23))
        m.disc('Eye / ring','black',p,Y,26,16,3)
        m.lens('Eye / glass','darkred',p-Y*10,21,9,21)
        m.lens('Eye / lamp','red',p-Y*15,14,9,14)
        m.lens('Eye / glint','glint',p+V((-5,-23,7)),4,2,4)
        m.disc('Ear / swivel','rubber',H+X*s*117,X,65,51,9)
        m.disc('Ear / cover','silver',H+X*s*141,X,52,18,5)
    m.box('Face / nose','black',H+V((0,-129,9)),(14,32,109),4)
    m.box('Face / brow','chrome',H+V((0,-140,76)),(58,36,43),6,5)
    m.disc('Face / bolt','rubber',H+V((0,-160,75)),Y,12,10)
    p=H+V((0,-148,-87))
    m.round('Filter / casing','black',p,-Y,[(-60,75,75),(-42,96,96),(7,109,109),
              (47,107,107),(63,99,99),(69,87,87)],44)
    m.disc('Filter / grille','white',p-Y*68,Y,83,9)
    for i in range(9):
        a=(i-4)*.39
        d=V((sin(a),0,-cos(a)))
        m.tube('Filter / slit','line',[p+d*54-Y*73,p+d*79-Y*73],3.1)
    m.round('Helmet / safety dome','gold',H,Z,[(95,147,145),(108,151,147),(179,127,128),
            (210,107,110),(228,84,83),(238,46,48),(244,8,9)],52)
    m.disc('Helmet / brim','gold',H+Z*100-Y*17,Z,167,25,8)
    for x in (-1,0,1):
        p=H+V((x*97,-130+35*x*x,148))
        if x==0:m.box('Helmet / cross','red',p,(20,23,69),3)
        m.box('Helmet / mark','red',p,(66,27,19),3)
    m.disc('Helmet / radio socket','black',H+Z*240,Z,22,16,3)
    m.disc('Helmet / aerial','chrome',H+Z*285,Z,6,93,2)
    m.lens('Helmet / beacon','yellow',H+Z*340,26,26,26)

def vest(m):
    m.round('Suit / shirt','black',B,Z,[(-56,189,150),(9,233,163),(95,219,154),
            (271,171,134),(459,242,139),(492,189,121),(538,97,92)],48,.77)
    m.round('Vest / shell','gold',B,Z,[(127,199,126),(146,225,164),(209,248,193),
           (369,257,187),(476,235,167),(508,137,132),(523,81,108)],48,.82)
    m.disc('Vest / collar','black',B+Z*532,Z,145,63,12)
    m.disc('Vest / inner collar','silver',B+Z*565,Z,127,29,6)
    for s in (-1,1):
        def edge(z,h):
            return [B+V(v) for v in [(0,-195,z),(s*144,-172,h),(s*214,-103,h+41),(s*247,6,h+62),(s*168,126,h+53),(0,160,h+31)]]
        m.tube('Vest / piping','black',edge(219,149),18)
        m.tube('Vest / return','silver',edge(202,133),7)
        m.tube('Vest / collar trim','black',edge(423,471),12)
        m.tube('Vest / collar upper','chrome',edge(436,485),6)
        m.tube('Vest / shoulder welt','silver',[B+V(v) for v in [(s*197,-125,235),(s*232,-103,371),(s*227,-81,465),
                     (s*225,23,492),(s*206,119,393)]],12)
    m.tube('Vest / seam','chrome',[B+V(v) for v in [(0,-191,219),(0,-194,363),(0,-176,420)]],6)
    m.box('Vest / badge mount','black',(0,-191,1073),(133,16,79),4,6)
    m.box('Vest / name plate','silver',(0,-203,1073),(126,12,73),4,4)
    for i in range(3):m.box('Vest / engraving','rubber',(0,-210,1086-i*13),(72-8*i,2,5),1)
    for s in (-1,1):m.disc('Vest / badge pin','chrome',(s*50,-212,1073),Y,6,4)
    m.box('Belt / trunk','gold',(0,0,741),(552,339,247),25,44)
    m.box('Belt / band','black',(0,0,766),(568,352,57),12,12)
    for s in (-1,1):
        m.box('Belt / tool chest','gold',(s*192,-141,729),(175,163,226),13,17)
        m.box('Belt / display','black',(s*192,-226,782),(144,15,71),6,4)
        m.box('Belt / screen','glass',(s*192,-235,782),(122,8,53),3)
        for i in range(5):
            x=(143+(i%3)*49+(24 if i>=3 else 0))*s;z=705-43*(i//3)
            m.disc('Belt / control','rubber',(x,-229,z),Y,18,19,3)
            m.disc('Belt / contact','black',(x,-239,z),Y,13,7,2)


def lower(m,s):
    p=V((s*153,0,660));q=V((s*288,-27,354));a=V((s*355,0,104))
    d=(q-p).normalized()
    rows=[(-70,92),(-11,141),(76,129),(105,144),(126,133),(178,131),(199,133),(212,144),
          (236,127),(256,138),(265,141),(312,111),(364,99)]
    m.round('Trousers / folded cloth','#f4df89',p,d,[(h,r,r*.97) for h,r in rows],35,.9)
    m.lens('Knee / fabric','#f4df89',q,129,120,117)
    n=(q-a).normalized()
    m.round('Boot / shell','gold',a,n,[(-17,142,134),(-5,151,151),(159,141,139),(212,135,135),
        (252,146,139),(265,142,138),(272,121,124)],36,.6)
    for i in range(4):
        v=a+n*(44+47*i)+V((117*s,-76,30))
        m.box('Boot / socket','black',v,(33,101,46),3)
        m.box('Boot / ladder','silver',v+X*s*19,(9,91,35),3)
    m.box('Boot / sole','black',a+V((0,-51,-74)),(268,399,60),27)
    m.round('Boot / steel toe','silver',a-Y*74,Z,[(-69,127,177),(-57,131,181),(-9,127,174),
                 (42,102,121),(54,81,100)],40,.63)
    m.round('Boot / ankle','black',a,Z,[(-54,106,138),(11,127,150),(78,112,118)],38,.77)

def upper(m,s,p,q):
    d=(q-p).normalized()
    m.disc('Shoulder / bearing','rubber',p-X*133*s,X,91,172,7)
    m.lens('Shoulder / joint','black',p,111,116,131)
    m.round('Shoulder / guard','gold',p,d,[(-36,112,112),(-32,130,130),(-25,148,148),
               (-21,152,152),(7,154,154),(23,143,144),(152,121,121),(172,103,103)],44)
    m.disc('Shoulder / rolled lip','gold',p-d*9,d,159,32,9)
    m.disc('Shoulder / stripe','black',p+d*132,d,129,20,3)
    m.round('Shoulder / steel dome','silver',p,-d,[(5,124,124),(95,122,122),(136,104,104),
                      (173,78,78),(192,39,39),(195,7,7)],40)
    a=(Y-d*d.y).normalized()
    m.tube('Shoulder / trim','gold',[p-d*(20+173*sin(i*pi/18))-a*(132*cos(i*pi/18)) for i in range(19)],21)
    m.disc('Bicep / sleeve','rubber',p+d*228,d,94,173,11)
    for i in range(4):m.disc('Bicep / rib','black',q-d*(22+36*i),d,106,29,6)
    m.lens('Elbow / joint','black',q,107,111,113)

def fore(m,s,q):
    r=G+X*306*s
    u=(r-q).normalized()
    m.disc('Sleeve / cuff','rubber',(r+q)/2,u,94,(r-q).length,17)
    for i in range(5):m.disc('Sleeve / rib','black',q+u*(31+31*i),u,100,23,5)
    m.round('Arm / shield','silver',r,u,[(-229,73,70),(-215,126,126),(-170,160,156),
        (-108,187,180),(-86,189,181),(-77,184,176),(-84,171,160),(-132,159,151)],40)
    m.disc('Arm / rim','black',r-u*100,u,190,12,3)
    m.disc('Arm / swivel','silver',r-u*61,u,94,102,9)

def tool(m):
    m.disc('Handle / ash','ivory',G-X*34,X,29,1390,4)
    m.box('Handle / strap','silver',G-X*590,(35,86,79),7)
    for v in (-1,1):
        m.tube('Handle / return','silver',[G-X*609,G+V((-774,0,90*v)),G+V((-838,0,85*v))],16)
    m.disc('Handle / grip','black',G-X*838,Z,26,211,6)
    m.disc('Spade / collar','chrome',G+X*620,X,42,149,8)
    m.stack('Spade / pan','silver',[[G+V((x,y+d,z*w)) for y,z in [(49,-1),(12,-.58),(-2,-.15),
               (-2,.15),(12,.58),(49,1)] for d in [0]]+
               [G+V((x,y+14,z*w)) for y,z in [(49,1),(12,.58),(-2,.15),(-2,-.15),(12,-.58),(49,-1)]]
               for x,w in [(630,101),(696,145),(887,148),(939,118),(1001,38),(1019,5)]],5,True)
    m.tube('Spade / rib','chrome',[G+X*618,G+V((812,-11,0)),G+V((876,-6,0))],12)
    for s in (-1,1):
        p=G+X*306*s
        m.box('Hand / palm','black',p+Y*58,(184,94,141),29)
        for i in range(4):
            c=p+X*(i-1.5)*45
            m.box('Hand / knuckle','black',c-Z*55,(42,132,52),12)
            m.box('Hand / finger','silver',c-Y*53,(42,51,99),8)
            m.box('Hand / tip','black',c-Y*20+Z*49,(41,94,41),8)
        m.box('Hand / thumb','silver',p+V((-77*s,2,81)),(58,122,74),18)


from fleet import *

def armframe(s):return V((s*357,0,1253)),V((s*459,-51,962))
CHAPTERS=[(0,'巡检'),(.8,'转头观察'),(2.1,'举铲'),(3.9,'翻看铲面'),(5.54,'放低手柄'),(7.04,'调整握姿'),(8.75,'就位')]
def build(m):
    m.bone('Body','Master',B)
    vest(m)
    m.bone('Helmet','Body',H)
    helmet(m)
    for s in (-1,1):
        k=side(s)
        m.bone('Leg'+k,'Master',(s*145,0,627),(s*334,-35,48))
        lower(m,s)
        p,q=armframe(s)
        m.bone('Upper'+k,'Body',p,q)
        upper(m,s,p,q)
        m.bone('Fore'+k,'Upper'+k,q,G+X*306*s)
        fore(m,s,q)
    m.bone('Grip','Body',G,G+X*620)
    tool(m)

def pose(m,t):
    up=e(t,2.1,3.6)-e(t,5.41,6.78)
    examine=bump(t,3.56,5.8)
    ready=e(t,7.04,8.96)
    bend=bump(t,5.65,7.83)
    nod=bump(t,8.65,9.68)
    yaw=10*bump(t,.12,2.95)-15*examine+8*bend
    m.move('Body',O,rz(yaw)@rx(-4*up+6*bend))
    m.move('Helmet',O,rz(-27*bump(t,.6,2.62)+17*up-13*ready)@rx(9*up+8*bend+13*nod))
    pitch=ry(8-20*up+12*examine+11*bend-19*ready)
    shift=V((-56*up,-41*up,219*up-163*bend+94*ready))
    m.move('Grip',shift,pitch@rx(-12+78*examine+18*bend))
    for s in (-1,1):
        p,q=armframe(s)
        r=G+X*306*s
        target=G+shift+pitch@(r-G)
        # The shoulder triangle hinges outward as the hand rises. Hold
        # both hand centres to the same moving line along the handle.
        d=(target-p).normalized()
        out=V((s*.54,0,-1))
        out=(out-d*d.dot(out)).normalized()
        a=(q-p).length
        b=(q-r).length
        length=(target-p).length
        mid=(a*a-b*b+length*length)/(2*length)
        depth=sqrt(max(a*a-mid*mid,144))
        hinge=p+d*mid+out*depth
        u=(q-p).rotation_difference(hinge-p).to_matrix()
        v=(r-q).rotation_difference(target-hinge).to_matrix()
        m.move('Upper'+side(s),O,u,(hinge-p).length/a)
        m.move('Fore'+side(s),O,u.transposed()@v,(target-hinge).length/b*a/(hinge-p).length)

