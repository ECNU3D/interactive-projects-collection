"""Sky High. Gold-and-blue raptor with an articulated feather pack."""
from fleet import *
from .special import gem,claw,blade,wing
CHAPTERS=[(0,'待飞'),(1.8,'抬臂'),(3.3,'展翼升空'),(5.1,'俯身滑翔'),(6.6,'转向'),(8.4,'回落'),(9.6,'着地')]
indigo='#18387d';sun='#ffca12';shadow='#b66b12'
def body(m):
    m.bone('Hip','Master',Z*845,Z*1090)
    m.round('Torso | briefs',indigo,O,Z,[(774,44,87),(822,107,121),(892,197,141),
            (982,190,156),(1038,162,120)],48,.59)
    m.round('Torso | belt','silver',O,Z,[(967,183,143),(977,200,150),(1045,214,149),(1052,186,144)],56,.65)
    m.block('Torso | buckle','white',(0,-152,1009),(208,33,66),12)
    for i in range(-2,3):
        m.block('Buckle | channel',indigo,(i*35,-173,1009),(25,14,19 if i%2 else 31),4)
    m.bone('Trunk','Hip',Z*1042,Z*1545)
    m.round('Thorax | shell',indigo,O,Z,[(1021,147,134),(1081,200,144),(1195,234,173),
            (1357,267,198),(1475,246,155),(1526,156,136)],56,.64)
    for i in range(3):
        m.round('Abdomen | louvres','#194087',O,Z,[(1060+i*38,211+i*9,161+i*8),
                (1087+i*38,224+i*9,164+i*8)],48,.6)
    m.block('Pack | dorsal flange','gold',(0,157,1312),(399,121,376),27)
    for i in range(6):m.block('Pack | radiator',indigo,(0,226,1192+i*46),(261,24,25),6)
    m.disc('Neck | bearing','black',Z*1513,Z,103,166,8)
    for i in range(3):m.disc('Neck | hinge','silver',Z*(1498+i*31),Z,109,13,4)
    for s in (-1,1):
        m.plate('Thorax | return',sun,[(225,1256),(277,1287),(212,1023),(0,1028),(0,1065),(192,1071)],-113,103,7,s)
        m.plate('Thorax | rim',sun,[(0,1482),(235,1488),(256,1429),(178,1187),(0,1212)],-135,151,15,s)
        m.plate('Thorax | inlay','gold',[(0,1461),(223,1464),(167,1202),(0,1223)],-216,23,6,s)
        m.plate('Thorax | flash','white',[(0,1319),(168,1427),(137,1357),(49,1304)],-231,17,4,s)
        m.block('Thorax | post','black',(s*153,-133,1461),(31,156,92),7,ry(-s*10))
        for i in range(3):m.block('Collar | latch','silver',(s*153,-188,1439+i*23),(43,67,9),3)
        m.plate('Thigh | side guard',sun,[(s*x,z) for x,z in [(163,942),(240,955),(354,677),(294,719)]],59,172,9)
    for i,(k,q) in enumerate([('black',1),('ruby',.84),('sun',.53)]):
        m.plate('Thorax | badge',k,[(q*x,1333+z*q)for x,z in [(-117,45),(-83,-22),(0,-72),(83,-22),(117,45)]],-233-i*12,20,4)
    m.plate('Thorax | bird','white',[(-39,1353),(0,1343),(39,1353),(0,1318)],-273,14,3)
def head(m):
    m.bone('Head','Trunk',Z*1560,Z*1790)
    m.round('Crown | dome','white',(0,0,0),Z,[(1547,67,64),(1594,107,106),(1698,131,141),
            (1766,130,121),(1791,97,102),(1807,53,58)],40,.7)
    m.plate('Hawk | dark mask','navy',[(-123,1744),(123,1744),(84,1580),(0,1549),(-84,1580)],-111,73,15)
    for s in (-1,1):
        def f(n,k,pts):blade(m,n,k,[(s*x,y,z) for x,y,z in pts],2.2)
        f('Hawk | crown blades','white',[(17,-135,1767),(175,-24,1857),(148,23,1731),(75,-115,1664),(116,-148,1785)])
        f('Hawk | upper ridge',sun,[(8,-165,1732),(161,-109,1839),(117,-149,1742),(30,-182,1706),(78,-198,1754)])
        f('Hawk | cheek','silver',[(121,-133,1720),(123,-55,1628),(36,-141,1547),(47,-164,1630),(72,-185,1615)])
        m.plate('Hawk | visor','aqua',[(18,1704),(101,1733),(78,1693),(39,1675)],-163,24,4,s)
        m.plate('Hawk | eye flash','white',[(32,1696),(83,1720),(59,1702)],-177,11,2,s)
        m.disc('Ear | pin',indigo,(s*124,-12,1668),X,52,33,5)
        m.disc('Ear | cap','gold',(s*142,-12,1668),X,36,13,5)
    blade(m,'Hawk | beak',sun,[(0,-197,1766),(53,-165,1688),(0,-192,1599),(-53,-165,1688),(0,-255,1668)],4)
    for i in range(3):
        m.block('Hawk | lower vent','nickel',(0,-155,1570+i*15),(41+i*14,21,9),3)
def arms(m,s):
    q=side(s)
    A=V((s*263,-3,1377));B=V((s*373,-12,1148));C=V((s*443,-224,1059))
    m.bone('Arm'+q,'Trunk',A,B)
    m.link('Arm | bicep',indigo,A,B,97,83)
    m.disc('Arm | band','gold',B.lerp(A,.27),A-B,94,39,4)
    m.ball('Elbow | pivot','black',B,(79,79,83))
    m.bone('Cap'+q,'Arm'+q,A)
    m.ball('Arm | shoulder','white',A+Z*42,(146,133,122))
    m.disc('Arm | piping',indigo,A-Z*3,Z,143,25,6)
    m.plate('Arm | shoulder cap','white',[(161,1427),(252,1541),(372,1464),(434,1319),(280,1342)],-50,147,17,s)
    m.plate('Arm | feather','silver',[(311,1417),(428,1319),(316,1344)],-131,24,4,s)
    m.disc('Arm | pin','gold',(s*256,-128,1454),Y,24,27,4)
    m.bone('Fore'+q,'Arm'+q,B,C)
    m.round('Arm | cuff',sun,B,C-B,[(-25,51,53),(0,76,78),(94,88,91),(158,117,113),
               (206,119,117),(237,97,103)],42,.89)
    m.disc('Arm | inner ring','nickel',C,C-B,100,30,5)
    m.bone('Hand'+q,'Fore'+q,C,C-Y*132)
    m.ball('Claw | palm',indigo,C-Y*52,(79,78,64))
    for j in range(3):
        tip=C+V((s*(j-1)*41,-97,2))
        m.rod('Claw | knuckle','gold',tip+Y*33,tip-Y*15,22)
        claw(m,tip,V((s*11*(j-1),-48,-75+11*abs(j-1))),sun,.82,.96)
    claw(m,C+V((-s*65,-48,-8)),V((-s*17,-66,-44)),'silver',.91)
    P=V((s*184,156,1358))
    m.bone('Wing'+q,'Trunk',P,P+X*s*482)
    wing(m,s,s*184,156,1358,.82)
def legs(m,s):
    q=side(s)
    H=V((s*112,0,886));K=V((s*236,-13,542));A=V((s*324,-3,127))
    m.bone('Leg'+q,'Hip',H,K)
    n=(H-K).normalized()
    m.link('Thigh | indigo',indigo,H,K,126,96)
    m.plate('Thigh | gold guard',sun,[(34,762),(89,883),(191,891),(292,573),(188,536)],-88,76,13,s)
    m.ball('Knee | flex',indigo,K,(101,112,99))
    m.bone('Boot'+q,'Leg'+q,K,A)
    m.link('Shin | strut',indigo,K,A,92,118)
    m.round('Shin | plated gaiter','gold',A,K-A,[(0,121,119),(47,120,123),
                (346,107,112),(366,94,102),(380,88,89)],36,.59)
    m.plate('Shin | guard',sun,[(161,474),(284,475),(411,123),(238,114)],-91,65,12,s)
    m.block('Boot | footbed',indigo,A+V((s*34,-58,-84)),(221,377,86),17,rz(s*25))
    m.block('Boot | shell',sun,A+V((s*37,-85,-30)),(235,333,98),21,rz(s*25))
    for j in (-1,0,1):
        a=A+V((s*(104+71*j),-199+j*33,-49))
        m.ball('Toe | stud','white',a,(45,52,49))
        claw(m,a,V((s*(39+12*j),-117,-67)),'white',1.59,-.23)
def build(m):
    body(m);head(m)
    for s in (-1,1):arms(m,s);legs(m,s)
def pose(m,t):
    flight=e(t,2.69,4.51)-e(t,8.01,9.61)
    spread=e(t,1.78,3.32)-e(t,8.45,9.85)
    bank=bump(t,5.33,7.95)-.5*bump(t,3.7,5.28)
    m.lift=349*flight+51*bump(t,4.46,7.48)
    m.move('Hip',rot=rz(21*bank)@ry(22*bank)@rx(57*flight))
    m.move('Trunk',rot=rx(8*bump(t,1.39,2.98)))
    m.move('Head',rot=rz(19*bump(t,.04,1.76)-14*bank)@rx(-46*flight-9*bump(t,1.36,3.2)))
    for s in (-1,1):
        l=side(s)
        a=e(t,1.25,2.45)-e(t,8.54,9.67)
        m.move('Arm'+l,rot=ry(-s*(53*a+4*e(t,9.1,9.8)))@rx(-26*flight))
        m.move('Cap'+l,rot=ry(s*30*a))
        m.move('Fore'+l,rot=rz(s*41*a)@rx(23*a-11*bump(t,.48,1.86)))
        m.move('Hand'+l,rot=rx(-32*a))
        m.move('Wing'+l,rot=ry(-s*(7+28*spread+6*sin(6*t)*flight+6*e(t,8.9,9.82)))@rz(s*(9+19*bank)*spread))
        m.move('Leg'+l,rot=ry(s*(6*flight+3*bank))@rx(22*flight))
        m.move('Boot'+l,rot=rx(-33*flight))
def camera_angles(t):
    return 20-27*e(t,0,1.7)+68*e(t,1.8,5.2)-84*e(t,5.25,8.61)+23*e(t,8.4,9.9),6+25*bump(t,2.3,8.91)

