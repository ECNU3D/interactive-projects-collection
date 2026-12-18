"""Earth Dragon. Paired arm rings, articulated crest and the gold dorsal yoke."""
from fleet import *
from .special import blade,claw,gem,wing
CHAPTERS=[(0,'地龙现身'),(1.8,'双臂抬起'),(3.3,'背架滑出'),(5.1,'双翼展开'),(6.6,'臂甲对接'),(8.4,'抬头亮相'),(9.6,'站稳')]
violet='#453974';slate='#2e2a50';ink='#162235';wine='#9e1335'
def head(m):
    m.bone('Head','Trunk',Z*1685,Z*2010)
    m.round('Cowl | collar',ink,O,Z,[(1574,111,92),(1615,125,108),(1685,117,109),(1741,89,86)],36,.7)
    m.round('Dragon | helmet',slate,O,Z,[(1674,137,87),(1698,141,122),(1811,135,138),
           (1915,121,117),(1978,83,82),(1996,37,58)],34,.69)
    m.ball('Dragon | muzzle','black',(0,-106,1852),(125,82,118))
    m.plate('Muzzle | recess','darkred',[(-93,1842),(93,1842),(69,1760),(0,1737),(-69,1760)],-177,39,7)
    m.plate('Jaw | plate','red',[(-67,1763),(0,1710),(67,1763),(0,1751)],-166,73,7)
    for s in (-1,1):
        def flare(label,key,pts):blade(m,label,key,[(s*x,y,z) for x,y,z in pts])
        m.plate('Jaw | cheek',ink,[(126,1911),(163,1670),(75,1731),(50,1827)],-50,137,10,s)
        flare('Temple | ridge',violet,[(15,-193,1882),(228,-9,1933),(123,-121,1851),(62,-168,1832),(77,-204,1888)])
        flare('Temple | lower rim',slate,[(24,-171,1831),(144,-90,1816),(149,-62,1698),(88,-137,1746),(98,-181,1803)])
        m.plate('Dragon | eye','amber',[(16,1882),(119,1908),(73,1862),(39,1865)],-205,14,3,s)
        m.plate('Dragon | glare','ruby',[(26,1882),(109,1902),(64,1869)],-214,7,2,s)
        flare('Dragon | outer horn','silver',[(36,-123,1948),(118,-69,2042),(251,28,2078),
              (155,-84,1975),(80,-159,1921),(125,-154,2001)])
        flare('Dragon | crown',violet,[(5,-187,1946),(53,-125,2006),(204,-45,1985),(73,-139,1913),(70,-200,1955)])
        flare('Dragon | ear',ink,[(97,-106,1947),(255,37,1968),(156,-27,1891),(73,-133,1856),(156,-143,1925)])
        m.rod('Dragon | jaw strut','silver',(s*92,-142,1768),(s*50,-149,1691),10)
        for i in range(3):
            claw(m,V((s*(26+i*24),-211+i*7,1816+i*8)),V((-s*9,4,-34-i*6)),'white',.47)
    blade(m,'Dragon | nose',violet,[(-78,-190,1900),(0,-216,1878),(78,-190,1900),
           (50,-201,1829),(0,-245,1805),(-50,-201,1829),(0,-263,1852)])
    m.bone('Crest','Head',Z*1950)
    m.plate('Crest | spine','red',[(-46,1960),(0,2082),(46,1960),(0,1939)],-84,157,5)
    gem(m,0,-195,1950,34,'ruby')

def body(m):
    m.bone('Hip','Master',Z*952,Z*1110)
    m.round('Waist | bevel','black',O,Z,[(736,115,106),(836,204,171),(965,224,189),(1036,167,161)],40,.58)
    m.round('Belt | flange',ink,O,Z,[(966,211,192),(982,251,195),(1046,242,190),(1052,187,165)],48,.46)
    for s in (-1,1):
        m.plate('Belt | fin','gold',[(222,963),(326,1058),(162,998)],0,145,5,s)
        m.plate('Belt | trim','red',[(244,978),(326,1058),(272,1028)],-79,24,3,s)
        m.bone('Skirt'+side(s),'Hip',(s*125,0,973))
        for i in range(3):
            m.plate('Skirt | tier',violet if i%2==0 else slate,[(96-i*5,964-i*86),(217+i*17,1013-i*86),
               (260+i*16,894-i*86),(81,841-i*86)],-139-9*i,121,6,s)
            m.plate('Skirt | inset','gold',[(96-i*5,951-i*86),(125,948-i*86),(106,876-i*86),(83,853-i*86)],
                    -206-9*i,13,3,s)
    m.b='Hip'
    m.plate('Apron | shield',ink,[(-106,956),(0,916),(106,956),(76,584),(0,504),(-76,584)],-146,98,7)
    for i in range(3):m.plate('Apron | insert',wine,[(-56,888-i*88),(56,888-i*88),(40,829-i*88),(-40,829-i*88)],-203,18,6)
    for i,(key,d) in enumerate([('silver',1),('black',.85),('gold',.65)]):
        m.plate('Belt | diamond',key,[(x*d,1004+z*d) for x,z in [(0,79),(164,31),(0,-70),(-164,31)]],-207-i*12,26,4)
    m.plate('Belt | seal','red',[(-63,1024),(63,1024),(0,985)],-252,16,2)
    m.bone('Trunk','Hip',Z*1038,Z*1604)
    m.round('Core | ribs','onyx',O,Z,[(1012,149,120),(1044,181,148),(1161,175,145),(1334,228,192)],44,.6)
    for i in range(3):m.disc('Core | ring','black',(0,0,1092+52*i),Z,181+i*10,14,5)
    m.round('Chest | barrel',slate,O,Z,[(1233,204,170),(1277,254,211),(1413,297,201),
             (1579,292,197),(1628,270,178),(1642,180,124)],36,.44)
    m.block('Chest | intake','black',(0,-199,1456),(212,78,322),14)
    m.block('Back | heat shield',violet,(0,178,1437),(368,110,308),24)
    for i in range(7):
        m.block('Chest | louvres','nickel',(0,-243,1328+39*i),(166,28,32),4,rx(13))
        m.block('Back | louvres','black',(0,238,1339+34*i),(231,21,14),3)
    for s in (-1,1):
        m.plate('Chest | pauldron',violet,[(109,1592),(279,1638),(301,1336),(109,1277)],-175,87,9,s)
        for i in range(2):
            m.plate('Chest | fangs','gold',[(130,1527-i*136),(277,1578-i*136),(271,1531-i*136)],-225,26,4,s)
        m.rod('Chest | rail','silver',(s*104,-238,1299),(s*106,-238,1614),8)
        m.tube('Core | cable','nickel',[(s*117,-140,1036),(s*144,-165,1133),(s*161,-143,1261)],9)
        m.rod('Core | strut','chrome',(s*21,-186,1041),(s*33,-211,1264),7)
        for i in range(3):m.block('Core | link',ink,(s*80,-192,1092+i*45),(93,13,14),4,ry(-15*s))
def leg(m,s):
    l=side(s)
    H=V((s*159,0,901));K=V((s*302,-23,571));A=V((s*463,0,128))
    m.bone('Leg'+l,'Hip',H,K)
    m.link('Thigh | core','black',H,K,126,144)
    m.ball('Knee | ball','red',K,(151,145,140))
    m.bone('Shin'+l,'Leg'+l,K,A)
    for i in range(6):
        a=K.lerp(A,(i-.28)/6);b=K.lerp(A,(i+.78)/6)
        w=191-abs(i-2)*4
        m.round('Shin | heavy band','red' if i%2==0 else ink,a,A-K,[(-2,w-8,172),(3,w,188),
             ((b-a).length-6,w+4,190),((b-a).length,w-6,184)],24,.55)
    m.bone('Boot'+l,'Shin'+l,A)
    m.block('Boot | tread','rubber',(s*457,-35,32),(342,436,64),19,rz(s*15))
    m.block('Boot | base',ink,(s*456,-42,82),(324,428,95),24,rz(s*15))
    m.ball('Boot | ball',ink,A,(137,144,119))
    m.block('Boot | lip','red',(s*472,-88,121),(300,320,84),19,rz(s*15)@rx(12))
    for i in range(3):
        m.block('Boot | silver toe','nickel',(s*(499+i*76),-251+i*18,60),(70,117,75),12,rz(s*15)@rx(15))

def arm(m,s):
    l=side(s)
    A=V((s*351,0,1501));B=V((s*537,-40,1291));C=V((s*717,-133,1100))
    m.bone('Arm'+l,'Trunk',A,B)
    m.ball('Arm | bearing','onyx',A,(157,149,145))
    m.link('Arm | line','black',A,B,132,110)
    for i in range(4):m.disc('Arm | flex',ink,A.lerp(B,.38+i*.15),B-A,128-4*i,22,5)
    m.bone('Shoulder'+l,'Arm'+l,A)
    m.ball('Shoulder | core',wine,A+X*s*50+Z*50,(152,130,126))
    for i in range(2):
        blade(m,'Shoulder | segmented shell','red' if not i else '#c11f39',[(s*x,y,z-i*85) for x,y,z in [
            (258,-106,1580),(355,-86,1716),(506,-79,1683),(596,-47,1570),(467,-156,1594),(340,-159,1541),(401,-191,1654)]])
    m.bone('Fore'+l,'Arm'+l,B,C)
    m.ball('Elbow | ball','black',B,(111,121,116))
    m.bone('Sleeve'+l,'Fore'+l,B,C)
    m.link('Fore | red sleeve','red',B,C,117,134)
    m.disc('Fore | ring','nickel',B.lerp(C,.67),C-B,131,33,5)
    m.bone('Hand'+l,'Fore'+l,C,C-Z*142)
    m.ball('Glove | core','onyx',C,(113,122,112))
    m.block('Glove | plate',violet,C-Y*54,(197,157,181),34,ry(-42*s))
    for i in range(3):
        d=C+V((s*(60-i*57),-39-23*i,-48-i*19))
        m.disc('Glove | rivet','gold',d-Y*64,Y,17,18,3)
        claw(m,d,V((s*(70-68*i),-104,-139+i*12)),'nickel',1.13)
    m.bone('Dock'+l,'Fore'+l,B,C)
    n=(C-B).normalized()
    if s>0:
        m.round('Dock | dark shell',ink,B,n,[(6,131,131),(22,153,153),(251,161,161),
                       (279,153,153),(328,113,113),(477,107,107)],36,.66)
        m.disc('Dock | gold ring','gold',B+n*275,n,159,26,6)
        for i in range(4):m.disc('Dock | collar',slate,B+n*(314+i*46),n,117,32,5)
        m.disc('Dock | base','nickel',B+n*474,n,118,24,6)
        m.disc('Dock | cover','glass',B+n*489,n,98,11,3)
        for i in (-1,1):
            m.block('Dock | vane',wine,B+n*144+X*i*103,(48,183,349),13,ry(-41))
            m.block('Dock | tab','gold',B+n*105+Y*(-153)+X*i*56,(38,36,107),8,ry(-41))
    else:
        m.round('Dock | pearl sleeve','silver',B,n,[(4,101,101),(73,124,124),(249,146,136),(342,97,101),(458,18,24)],34,.72)
        for i in range(4):m.disc('Dock | pearl segments','ice',B+n*(430+i*40),n,31-i*4,45,7)
        for i in (-1,1):
            m.rod('Dock | trim','amber',B+n*118+Y*(-138)+X*i*50,B+n*299+Y*(-139)+X*i*46,8)
    p=V((s*230,179,1640))
    m.bone('Wing'+l,'Trunk',p,p+X*(s*481))
    wing(m,s,s*230,179,1640,.932)
def build(m):
    body(m);head(m)
    for s in (-1,1):
        leg(m,s);arm(m,s)
def pose(m,t):
    open_=e(t,3.28,5.21)
    turn=bump(t,.53,3.25)
    load=e(t,5.21,6.64)
    m.move('Trunk',rot=rz(11*turn-8*bump(t,6.57,9.34))@rx(4*bump(t,3.36,6.34)))
    m.move('Head',rot=rz(-19*turn+17*bump(t,6.4,9.42))@rx(8*bump(t,2.78,5.01)-9*bump(t,7.42,9.41)))
    m.move('Crest',rot=rx(-24*bump(t,1.02,3.1)))
    for s in (-1,1):
        l=side(s)
        raised=e(t,1.3,2.8)-e(t,7.1,9.64)
        m.move('Arm'+l,rot=ry(-s*(14*raised-1*load+5*bump(t,6.45,7.01)))@rx(-21*raised))
        m.move('Shoulder'+l,rot=ry(s*11*raised))
        m.move('Fore'+l,rot=rx(-26*raised-9*load-4*bump(t,6.5,7.1)))
        m.move('Sleeve'+l,scale=1-.55*load)
        m.move('Hand'+l,rot=rx(-24*turn),scale=1-.809*load)
        m.move('Dock'+l,V((s*132,165,34))*(1-load),rx(36*(1-load)),.001+.999*load)
        m.move('Skirt'+l,rot=ry(-s*7*bump(t,5.7,7.23)))
        m.move('Wing'+l,V((-s*127,105,-387))*(1-open_),ry(-s*(65*(1-open_)+20*open_+4*bump(t,5.07,5.82))),.001+.999*open_)
def camera_angles(t):
    return -14+32*e(t,0,2.6)+29*e(t,2.6,4.4)-70*e(t,4.4,7.2)+23*e(t,7.35,9.95),7+7*bump(t,1.71,6.6)

