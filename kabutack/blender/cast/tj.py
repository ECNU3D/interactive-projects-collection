"""Tobideka / shark giant. The roof and the two shoulder fins launch as
three independent rigid units; each is caught and reoriented by a wrist.
"""
from fleet import *

H=V((0,2,1712))
C=V((0,0,1159))
P=V((0,-231,1598))
SLATE='#3a444f'
HULL='#111f48'
SKIN='#172c5b'
BLUE='#1b3468'
RIM='#9daaad'
BRUSH='#a8b4bd'
WINE='#6a0621'
FLAME='#db3c10'

def hull(m):
    # Abdominal fairing and the two rear foil carriers.
    m.disc('Core / ring','rubber',C,Z,191,143,9)
    m.round('Core / belt','white',O,Z,[(1161,207,166),(1171,221,199),(1230,222,216),(1317,218,205)],44,.46)
    m.round('Hull / main casting','white',O,Z,[(1201,192,159),(1230,213,167),
      (1448,244,197),(1536,249,181),(1586,232,166),(1613,178,121)],48,.47)
    m.round('Hull / waist seal','black',O,Z,[(1117,196,165),(1155,213,177),(1167,210,177)],48,.58)
    for s in (-1,1):
        m.box('Hull / float',HULL,(s*217,-4,1452),(67,223,294),15,17)
        m.box('Hull / spine',SKIN,(s*117,179,1452),(191,81,270),21,13)
        m.box('Hull / skid',HULL,(s*117,225,1431),(169,44,211),14,11)
        m.box('Hull / trunnion',SLATE,(s*117,242,1437),(127,45,112),9,16)
        m.rod('Hull / roller','silver',(s*43,244,1449),(s*193,244,1449),36,5)
        m.box('Back / vent',HULL,(s*102,176,1265),(177,51,147),12,14)
        for i in range(3):m.box('Back / line','silver',(s*102,203,1238+24*i),(129,7,5),1)
    # Pleated throat and folded central tongue with a deep groove.
    m.plate('Hull / throat',WINE,[(-222,1564),(-214,1617),(213,1617),(222,1564),(134,1356),(0,1311),(-133,1356)],-176,99,15)
    for i in range(11):m.box('Throat / pleat','#be1028',(0,-228,1437+i*17),(318+i*10,16,9),3)
    for s in (-1,1):
        rows=[]
        for z,w,d in [(1432,6,14),(1450,42,31),(1485,67,48),(1504,73,51),(1541,63,43),
                      (1570,51,32),(1624,12,13),(1631,4,6)]:
            rows.append([(s*(a*w+1),-239-d*b,z) for a,b in
                         [(0,-.32),(0,.72),(.06,.94),(.18,1),(.62,.82),(.91,.47),(1,.08),(.83,-.56)]])
        m.stack('Throat / tongue','red',rows,2,True)
    m.tube('Throat / line','darkred',[(0,-252,1442),(0,-283,1504),(0,-276,1541),(0,-247,1620)],3)
    jaw(m)

def waist(m):
    m.round('Waist / enamel',SKIN,O,Z,[(901,68,91),(932,111,132),(1040,209,174),
         (1102,219,178),(1128,194,161),(1142,144,127)],52,.78)
    m.round('Waist / lower','black',O,Z,[(860,63,57),(878,109,97),(936,177,127),(1011,204,151)],46,.75)
    for s in (-1,1):
        contour=[(0,-189,906,1065),(37,-189,914,1073),(86,-177,938,1090),
                 (141,-154,971,1104),(179,-122,1024,1110),(194,-83,1053,1101)]
        for k,dy,pad in [('line',3,0),(HULL,-5,5)]:
            rows=[]
            for x,y,z,t in contour:
                rows.append([(s*x,y+dy+47,z+pad),(s*x,y+dy+8,z+pad),(s*x,y+dy,(z+t)/2),
                             (s*x,y+dy,t-pad),(s*x,y+dy+57,t-pad)])
            m.stack('Waist / apron',k,rows,2,True)
        m.lens('Waist / stud','chrome',(s*102,-182,1052),13,8,13)
        m.disc('Waist / bearing','black',(s*201,0,1058),X,87,34,9)
        m.disc('Waist / cover',HULL,(s*220,0,1058),X,58,13,4)

def dorsal(m,s):
    yz=[(210,1451),(221,1503),(317,1564),(391,1609),(462,1636),(516,1631),
        (575,1611),(504,1581),(394,1501),(305,1393),(224,1346)]
    m.stack('Back / stabilizer',SKIN,[[(s*x,y,z) for y,z in yz] for x in (83,151)],9)
    m.stack('Back / inlaid strip',BLUE,[[(s*x,y,z) for y,z in yz[2:7]+[(452,1604),(304,1530)]] for x in (81,154)],3)
    for y,z in [(291,1476),(368,1531),(443,1578)]:
        m.block('Back / slit','line',(s*151,y,z),(13,12,46),3,rx(-35))
    m.disc('Back / cap',HULL,(s*139,243,1449),X,57,73,7)
    m.disc('Back / hub','chrome',(s*176,243,1449),X,31,12,2)

def jaw(m):
    # Lower chin and dark lip sweep in depth as well as up towards the shoulders.
    # Each fang has four separate polished ridges running to its tip.
    profile=[(0,-372,1185,1316,1435),(59,-367,1197,1328,1454),(116,-348,1231,1367,1492),
             (165,-325,1272,1410,1548),(201,-289,1328,1470,1603),(226,-242,1405,1549,1627),
             (239,-177,1492,1597,1628),(243,-115,1515,1596,1620)]
    for s in (-1,1):
        for k,lo,hi,delta in [('silver',2,0,0),(SLATE,0,-6,-3)]:
            rows=[]
            for x,y,z,mid,top in profile:
                a=mid+lo if lo==0 else z
                b=top+hi if lo==0 else mid
                rows.append([(s*x,y+delta+dy,mix(a,b,f)) for dy,f in
                    [(84,0),(14,0),(0,.09),(-1,.89),(5,1),(139,1),(158,.77),(156,.14)]])
            m.stack('Jaw / plate',k,rows,7,True)
        for label,key,depth in [('reveal',SLATE,0),('inset',BRUSH,-3)]:
            for cols in [[(10,1189,1319,-374),(59,1198,1328,-369),(112,1229,1362,-352)],
                         [(120,1237,1374,-350),(165,1272,1410,-327),(195,1318,1460,-296)]]:
                rows=[]
                for i,(x,z,a,y) in enumerate(cols):
                    u=(1-i)*3 if depth else 0
                    rows.append([(s*(x+u),y+depth+d,zz) for d,zz in [
                        (-2,z+19-depth),(-2,a-18+depth),(6,a-18+depth),(6,z+19-depth)]])
                m.stack('Jaw / '+label,key,rows,1,True)
        for i,(x,y,z) in enumerate([(53,-359,1392),(126,-331,1438),(187,-287,1515)]):
            n=V((-s*(.14+.12*i),-.83,.63)).normalized()
            p=V((s*x,y,z))
            u=Y.cross(n).normalized()
            v=n.cross(u)
            rows=[]
            for off,r in [(-23,36),(13,46),(25,45),(105,3)]:
                rows.append([p+n*off+u*r*a+v*r*b for a,b in [(-1,-.6),(-.61,1),(.61,1),(1,-.6),(0,-.95)]])
            m.stack('Jaw / facet',SLATE,rows,2)
            for j,edge in enumerate(rows[2]):
                m.rod('Jaw / raised edge','silver',edge,rows[-1][j],4)
            m.tube('Jaw / rim','silver',rows[2]+[rows[2][0]],5)

def helm(m):
    m.round('Cowl / back collar',HULL,H+Y*14,Z,[(-199,98,131),(-134,131,159),(-81,127,149)],41)
    m.disc('Cowl / collar','black',H-Z*91,Z,99,199,10)
    m.round('Cowl / dome',HULL,H,Z,[(-122,137,90),(-78,157,131),(-47,154,134),
       (28,141,126),(73,119,106),(109,83,88),(127,42,49),(132,11,17)],50)
    for s in (-1,1):
        profile=[(18,-93,1785,1834),(66,-90,1787,1814),(108,-85,1774,1792),
                 (131,-94,1719,1756),(151,-104,1661,1723),(163,-95,1611,1688)]
        rows=[]
        for x,y,z,a in profile:
            rows.append([(s*x,y-49,z),(s*x,y-51,a),(s*x,y+87,a),(s*x,y+99,z-27)])
        m.stack('Cowl / temple',SKIN,rows,8,True)
        m.plate('Cowl / side',HULL,[(104,1761),(144,1743),(161,1614),(102,1570)],-75,118,7,s)
    m.plate('Mask / seat','black',[(-116,1781),(0,1773),(116,1781),(122,1692),(67,1580),
                                  (-67,1580),(-122,1692)],-112,74,6)
    m.plate('Mask / surround','silver',[(-103,1766),(0,1761),(103,1766),(111,1712),
                      (67,1613),(43,1592),(-43,1592),(-67,1613),(-111,1712)],-149,27,8)
    for s in (-1,1):
        # Rounded red eye guard with an angular, two-tier steel jaw.
        m.plate('Mask / oral cavity','line',[(0,1717),(96,1716),(47,1616),(0,1601)],-164,16,3,s)
        m.plate('Mask / visor',FLAME,[(0,1750),(91,1758),(99,1729),(80,1694),
                             (61,1717),(15,1699),(0,1711)],-171,22,4,s)
        m.plate('Mask / tooth row','silver',[(0,1716),(16,1705),(64,1723),(79,1696),(96,1719),
                   (81,1672),(59,1698),(0,1678)],-182,19,2,s)
        m.plate('Mask / lower tooth','chrome',[(0,1636),(19,1618),(64,1624),(82,1669),
                                                 (49,1647),(42,1678)],-171,18,3,s)
        m.plate('Mask / chin','silver',[(0,1645),(43,1603),(0,1592)],-173,17,2,s)
    m.plate('Cowl / brow',SKIN,[(-19,1785),(0,1776),(19,1785),(24,1826),(0,1837),(-24,1826)],-114,55,6)

def crest(m):
    m.box('Fin / seat',SKIN,(0,31,1823),(74,188,85),11)
    yz=[(-47,1845),(-25,1927),(11,2008),(66,2071),(139,2129),(221,2161),
        (180,2075),(166,1997),(169,1934),(196,1837)]
    m.stack('Fin / dorsal',SKIN,[[(x,y,z) for y,z in yz] for x in (-31,31)],10)
    for s in (-1,1):
        m.stack('Fin / silver rim','silver',[[(s*x,y,z) for y,z in yz[:6]+
                [(154,2099),(91,2044),(32,1975),(1,1890),(-7,1844)]] for x in (16,35)],4)
    m.stack('Fin / channel','line',[[(x,y-6,z) for y,z in yz[:6]+[(154,2099),(112,2052),(-18,1854)]] for x in (-18,18)],4)
    for f in range(5):
        y,z=yz[f]
        m.stack('Fin / tooth','nickel',[[(x,y+12,z-8),(x,y-47,z+65),(x,y+61,z+36)] for x in (-13,13)],3)

def shell(m):
    # Double-curvature canopy. The centre crest stays on the helmet while
    # the glazed bridge and the red palate travel together as one shell.
    rows=[(176,141,1603,1713,1803),(105,210,1578,1688,1835),
          (-35,233,1572,1668,1845),(-172,241,1518,1634,1801),
          (-304,222,1468,1591,1755),(-384,194,1425,1572,1719),
          (-461,171,1394,1543,1673),(-531,156,1378,1513,1629),
          (-593,142,1374,1481,1591),(-677,119,1385,1477,1540),
          (-726,89,1414,1479,1513),(-742,72,1449,1464,1498)]
    def section(y,w,base,seam,top,under,delta=0):
        if under:
            contour=[(-.56,0),(-.72,.05),(-.88,.28),(-.93,.73),(-1,.96),(-.98,1),
                     (.98,1),(1,.96),(.93,.73),(.88,.28),(.72,.05),(.56,0)]
            return [(x*w,y,mix(base,seam,a)) for x,a in contour]
        contour=[(-.97,0),(-1,.13),(-.89,.53),(-.75,.82),(-.48,.94),(0,1.06),
                 (.48,.94),(.75,.82),(.89,.53),(1,.13),(.97,0)]
        return [(x*w,y,mix(seam,top,a)+delta) for x,a in contour]
    m.stack('Canopy / underjaw',BRUSH,[section(*r,True) for r in rows],4,True)
    m.stack('Canopy / bonnet',BLUE,[section(*r,False,-1) for r in rows[:9]],6,True)
    m.stack('Canopy / nose','silver',[section(*r,False) for r in rows[8:]],4,True)
    m.box('Canopy / intake bezel','chrome',(0,-739,1471),(154,26,58),12,17)
    m.box('Canopy / intake','black',(0,-750,1471),(137,21,39),8,13)
    m.box('Canopy / snout','onyx',(0,-761,1475),(109,4,19),2,6)
    # Swept brows are continuous across the wrap-around orange windshield.
    for s in (-1,1):
        arc=[(0,-479,1654,1745),(66,-464,1665,1752),
             (128,-412,1681,1764),(169,-335,1720,1781),(188,-291,1748,1794)]
        for k,dy,dz in [('onyx',10,8),('#b6220c',-1,0)]:
            panes=[[(s*x,y+dy-4,z-dz),(s*x,y+dy,h+dz),(s*x,y+dy+51,h+dz),(s*x,y+dy+51,z-64)]
                  for x,y,z,h in arc]
            m.stack('Canopy / amber eye',k,panes,4,True)
        m.stack('Canopy / eyebrow','silver',[[(s*x,y-38,h-4),(s*x,y-39,h+9),
                 (s*x,y+55,h+17),(s*x,y+82,h-4)] for x,y,z,h in arc]+[
                   [(s*217,-289,1813),(s*218,-289,1819),(s*223,-214,1824),(s*217,-210,1811)]],4,True)
        # Amber return catches the light below the lip after docking.
        m.stack('Canopy / return','#c44111',[[(s*x,y-7,z+11),(s*x,y-22,z+10),
                (s*x,y-35,h-18),(s*x,y-2,h-11)] for x,y,z,h in arc],4,True)
        m.stack('Canopy / pillar',SLATE,[[(s*x,-318,1719),(s*x,-308,1794),
                 (s*x,-279,1799),(s*x,-259,1713)] for x in (171,187)],3)
        seam=[(s*(x*.99),y,a) for y,x,_,a,t in rows[1:-1]]
        m.tube('Canopy / waterline',RIM,seam,3)
        for index in (3,6,8,9):
            y,w,b,a,t=rows[index]
            m.tube('Canopy / joint',RIM,[(s*x*w,y,mix(b,a,k)) for x,k in
                          [(.63,.015),(.72,.06),(.88,.28),(.93,.73),(1,.95)]],2)
        for j in range(6):
            y,w,z0,_,_=rows[3+j]
            p=V((s*(w*.65),y,z0+11))
            m.round('Canopy / tooth','silver',p,V((-s*.12,.09,-1)),[(0,24,32),(18,26,38),(98-10*j,2,2)],6)
        m.plate('Canopy / spar',SKIN,[(146,1606),(219,1655),(215,1548),(156,1526)],-81,154,11,s)
        m.disc('Canopy / clasp','nickel',(s*215,-106,1583),X,31,17,5)
        m.plate('Canopy / latch',SKIN,[(144,1652),(147,1588),(199,1580),(191,1698)],81,98,8,s)
        m.disc('Canopy / bearing',SKIN,(173*s,81,1609),X,49,41,5)
        m.disc('Canopy / bolt','silver',(197*s,81,1609),X,27,14,4)
    m.round('Canopy / bridge',BLUE,(0,-229,1728),Y,[(-191,72,31),(-171,127,41),
                      (-132,141,62),(-66,126,86),(22,97,109),(128,49,124)],34)
    m.round('Canopy / lamp base','silver',(0,-422,1762),Y,[(-58,18,16),(-21,25,26),
                   (15,29,29),(70,28,24),(166,18,12)],31)
    m.lens('Canopy / lantern','glint',(0,-479,1763),17,8,15)
    m.stack('Canopy / palate',WINE,[[(s*w,y,z) for y,w,z in
             [(-60,124,1611),(-276,113,1453),(-526,77,1371),(-534,77,1415),(-180,126,1619)]]
                  for s in (-1,1)],9)
    m.disc('Canopy / mount',SLATE,P-Z*123,Z,68,97,9)
    m.disc('Canopy / coupling','chrome',P-Z*174,Z,54,23,4)
    m.disc('Canopy / lock',HULL,P-Z*189,Z,42,28,4)

F=V((0,-140,1640))
def foil(m,s):
    # Separate left and right shoulder leaves, each retaining its own root fitting.
    prof=[(199,-140,1640,109),(223,-141,1647,117),(327,-152,1665,121),
          (437,-156,1681,112),(537,-142,1691,99),(623,-107,1690,77),
          (685,-69,1677,56),(734,-20,1661,32),(758,19,1642,8)]
    def arc(x,y,z,r,k):
        if k==0:
            contour=[(-1,-4),(-1,14),(-.89,19),(-.77,16),(-.76,-12),(-.91,-17)]
        else:
            contour=[(-.93,1),(-.8,17),(-.24,25),(.61,20),(1,4),(.95,-5),
                      (.61,-11),(-.45,-21),(-.91,-16)]
        return [(s*x,y+r*a,z+b) for a,b in contour]
    for k,name in enumerate(['silver',BLUE]):
        m.stack('Wing / '+name,name,[arc(*g,k) for g in prof],4,True)
    m.stack('Wing / underside',BLUE,[[(s*x,y+a*r,z+b) for a,b in 
                  [(-.75,-11),(-.74,-22),(-.24,-23),(.6,-16),(.96,-5),(.53,-2)]] for x,y,z,r in prof],3,True)
    m.box('Wing / socket',SLATE,(s*212,-139,1641),(31,161,33),7)
    m.disc('Wing / rose','chrome',(s*196,-140,1640),X,35,29,6)
    m.disc('Wing / union','nickel',(s*157,-140,1640),X,19,79,6)

def upper(m,s):
    x=s*370
    m.disc('Shoulder / shaft','rubber',(s*265,0,1462),X,85,185,8)
    m.disc('Shoulder / trunnion','nickel',(s*276,0,1462),X,95,27,6)
    m.box('Shoulder / shell',HULL,(x,0,1481),(205,279,211),13,13)
    m.box('Shoulder / return',SKIN,(x,113,1481),(177,76,179),11,13)
    m.plate('Shoulder / wing','silver',[(265,1556),(501,1611),(426,1492),(283,1492)],-8,303,9,s)
    m.plate('Shoulder / raised lip','nickel',[(263,1570),(495,1616),(492,1599),(269,1550)],-11,304,4,s)
    m.plate('Shoulder / badge mount','silver',[(267,1571),(489,1613),(427,1470),(381,1444),(340,1440),(297,1473)],-159,36,5,s)
    for j in range(3):
        m.block('Shoulder / tab',SLATE,(s*(303+j*68),-179,1553+j*15),(5,5,61),1,ry(s*17))
    p=V((s*364,-181,1510))
    for y,k,r in [(0,'black',67),(-6,'chrome',62),(-14,'darkred',57),(-17,'red',53)]:
        m.disc('Shoulder / emblem',k,p+Y*y,Y,r,13,3)
    m.plate('Shoulder / star','yellow',[(364+u,1510+v) for u,v in
       [(0,50),(13,13),(49,0),(13,-13),(0,-50),(-13,-13),(-49,0),(-13,13)]],-207,8,2,s)
    m.disc('Arm / sleeve','white',(x,0,1324),Z,84,151,9)
    m.disc('Arm / welt','chrome',(x,0,1324),Z,92,23,3)
    m.lens('Arm / joint','black',(x,0,1240),91,92,90)
    m.disc('Arm / hub',SLATE,(s*448,0,1240),X,61,41,7)

def elbow(m,s):
    x=370*s
    m.box('Arm / shell',SKIN,(x,0,1123),(212,217,240),13,9)
    m.box('Arm / flange',HULL,(x,0,1122),(218,227,8),2)
    m.box('Arm / elbow cap',HULL,(x,0,1226),(206,218,47),10)
    m.plate('Arm / cuff','red',[(260,1052),(480,1052),(491,973),
                 (473,985),(270,985),(249,973)],0,229,10,s)
    m.disc('Arm / swivel',WINE,(x,0,983),Z,85,39,5)
    m.disc('Arm / bearing','black',(x,0,964),Z,67,57,7)

def hand(m,s):
    x=370*s
    m.lens('Hand / wrist shield','silver',(x,-29,948),69,73,65)
    m.box('Hand / palm',HULL,(x+s*29,0,893),(91,148,132),21)
    m.box('Hand / back',SKIN,(x+s*64,0,882),(47,143,101),14)
    for j in range(4):
        y=60-j*40
        m.box('Hand / first knuckle',SKIN,(x+s*39,y,841),(87,39,63),13)
        m.box('Hand / second knuckle',HULL,(x-30*s,y,839),(62,38,57),10)
        m.box('Hand / curled tip',SKIN,(x-49*s,y,874),(49,39,59),12)
        m.block('Hand / fold','line',(x+s*13,y,813),(4,27,4),1,ry(s*8))
    m.block('Hand / thumb',SKIN,(x-48*s,-35,922),(64,111,62),15,rx(-22))
    m.block('Hand / thumb tip',HULL,(x-66*s,-64,903),(52,57,55),13,ry(s*11))

def leg(m,s):
    x=s*163
    m.disc('Hip / ball','rubber',(x,0,962),X,79,147,9)
    m.round('Thigh / sleeve',BRUSH,(x,0,0),Z,[(609,104,109),(641,122,123),(691,123,128),
                   (879,103,99),(935,92,92),(971,75,71)],44,.74)
    for z in (748,867):
        r=123-(z-691)*.106
        m.round('Thigh / seam','nickel',(x,0,z),Z,[(-2,r+1,r+4),(2,r+1,r+4)],44,.74)
    m.box('Thigh / cover',BRUSH,(x,-116,682),(127,34,91),9,11)
    m.tube('Thigh / key',RIM,[(x,-106,902),(x,-112,835),(x,-124,732)],2)
    m.disc('Knee / roll','white',(x,0,616),X,88,153,7)

def calf(m,s):
    x=s*163
    m.round('Shin / enamel',HULL,(x,0,0),Z,[(307,153,152),(326,164,159),(560,155,155),(622,148,147)],49,.8)
    for key,z,r,h in [('silver',332,166,59),('red',591,164,65),('black',631,155,20),('red',638,159,14)]:
        m.round('Shin / ring',key,(x,0,z),Z,[(-h/2,r-8,r-8),(-h*.39,r,r),(h*.39,r,r),(h/2,r-8,r-8)],46,.81)
    m.plate('Knee / tab','red',[(114,607),(238,625),(221,560),(207,536),(151,536)],-146,57,9,s)
    m.disc('Knee / tip ring','chrome',(x+s*30,-172,583),Y,38,26,5)
    m.round('Knee / nose','silver',(x+30*s,-176,583),V((.30*s,-1,0)),[(0,27,27),(71,13,13),(83,2,2)],32)
    m.disc('Foot / bearing','rubber',(x,0,265),Z,109,103,8)

def boot(m,s):
    x=s*163
    m.box('Boot / sole','silver',(x,-81,22),(326,529,44),13,19)
    profile=[(-335,143,118),(-294,146,161),(-227,151,216),(-141,157,253),(-13,161,271),
             (60,161,266),(111,161,246),(159,161,211),(178,159,174)]
    rows=[]
    for y,w,h in profile:
        rows.append([(x+u*w,y,z) for u,z in [
            (-1,40),(-1,h-37),(-.93,h-9),(-.79,h),(0,h+4),(.79,h),(.93,h-9),(1,h-37),(1,40)]])
    m.stack('Boot / shell',HULL,rows,5,True)
    m.box('Boot / heel',SKIN,(x,163,107),(295,46,142),10,11)
    m.stack('Boot / toe','silver',[[(x+k,y,z) for y,z in [(-355,14),(-353,129),(-263,181),(-263,24)]]
                                                        for k in (-148,148)],13)
    m.box('Boot / grille','black',(x,-354,66),(245,16,87),5,6)
    for i in range(3):
        m.plate('Boot / serration','white',[(x-115+i*78,28),(x-78+i*78,103),(x-43+i*78,28)],-363,7,2)
        if i<2:m.plate('Boot / serration','silver',[(x-73+i*78,103),(x-39+i*78,35),(x-7+i*78,103)],-363,7,2)
    for z in (-1,1):
        m.disc('Boot / ring',SLATE,(x+63*z,186,93),Y,36,21,3)
        m.disc('Boot / vent','black',(x+63*z,191,93),Y,27,25,3)


CHAPTERS=[(0,'鲨形待机'),(.52,'侧身蓄力'),(1.48,'鲨首弹起'),(2.10,'双鳍分离'),
          (3.11,'扭腰展臂'),(4.24,'右拳上举'),(5.34,'鲨首回旋'),(6.25,'左臂承接'),
          (7.03,'双鳍扣合'),(8.11,'旋腕'),(9.23,'定势')]

def build(m):
    m.bone('Waist','Master',C-Z*58)
    waist(m)
    m.bone('Body','Waist',C)
    hull(m)
    m.bone('Mask','Body',H)
    helm(m)
    m.bone('Crest','Mask',(0,31,1849))
    crest(m)
    m.bone('Canopy','Body',P,(0,-718,1487))
    shell(m)
    for s in (-1,1):
        q=side(s)
        m.bone('Foil'+q,'Body',F+s*199*X,(s*684,-83,1667))
        foil(m,s)
        m.bone('Stabilizer'+q,'Body',(s*116,244,1449),(s*116,553,1606))
        dorsal(m,s)
        m.bone('Shoulder'+q,'Body',(s*370,0,1480),(s*370,0,1240))
        upper(m,s)
        m.bone('Elbow'+q,'Shoulder'+q,(s*370,0,1240),(s*370,0,968))
        elbow(m,s)
        m.bone('Hand'+q,'Elbow'+q,(s*370,0,968),(s*370,0,865))
        hand(m,s)
        m.bone('Thigh'+q,'Master',(s*163,0,937),(s*163,0,621))
        leg(m,s)
        m.bone('Shin'+q,'Thigh'+q,(s*163,0,621),(s*163,0,281))
        calf(m,s)
        m.bone('Foot'+q,'Shin'+q,(s*163,0,281))
        boot(m,s)

def blend(a,b,f):return a.to_quaternion().slerp(b.to_quaternion(),f).to_matrix()

def pose(m,t):
    f=lambda a,b:e(t,a,b)
    pulse=lambda a,b:bump(t,a,b)
    wind=pulse(.52,1.96)
    surge=pulse(1.37,2.97)
    swing=pulse(2.81,4.51)
    high=f(3.78,4.64)-f(5.08,6.21)
    lean=pulse(5.06,7.64)
    pose=pulse(7.35,9.86)
    flex=44*wind+24*swing+37*pulse(6.41,7.33)+22*pose
    yaw=16*wind-7*surge+25*swing-17*high+10*lean+18*pose
    drift=V((26*surge-42*high+36*lean,16*wind-18*pose,-flex))
    tilt=ry(-8*swing+5*high+3*pose)
    base=rz(yaw)@rx(9*wind-8*surge+3*swing-4*pose)@tilt
    m.move('Waist',drift,rz(yaw*.38)@ry(-3*high+4*swing))
    m.place('Body',C+drift,base)
    transform=lambda p:C+drift+base@(p-C)
    rise=f(1.8,2.84)
    m.move('Mask',-Z*66*(1-rise),rz(-.7*yaw+9*lean-12*pose)@rx(17*(1-rise)-8*surge+6*high))
    m.move('Crest',Y*76*(1-rise),rx(-17*(1-rise)-8*pulse(2,3.24)))
    push=f(1.26,2.62)-f(2.68,4.09)
    final=f(7.72,9.46)
    grips={}
    for s in (-1,1):
        q=side(s)
        m.move('Stabilizer'+q,O,rx(-16*wind+9*surge+5*pose))
        # The right fist rises first. Both gloves close on their receivers
        # before the elbows return to a symmetrical stance.
        ready=f(4.64,5.94) if s>0 else f(5.09,6.53)
        wave=high if s<0 else 0
        broad=(9+8*wind+9*push+20*swing+13*ready-3*final
               +8*lean*s-3*pose*s)
        up=13+54*push-19*wind+14*swing+46*wave+12*ready-15*final
        reach=22+7*wind-8*push+45*wave+40*ready+5*final+3*pose
        shoulder=transform(V((s*(370+27*ready+16*surge),0,1480)))
        rot=base@ry(-s*broad)@rx(-up)
        elbow=shoulder-rot@Z*240
        fore=rot@rx(-reach)@ry(-s*(7*ready+5*final))
        wrist=elbow-fore@Z*272
        glove=blend(fore@rz(-s*14),base@ry(-s*(3+11*pose))@rx(-88-4*pose),ready)
        m.place('Shoulder'+q,shoulder,rot)
        m.place('Elbow'+q,elbow,fore)
        m.place('Hand'+q,wrist,glove)
        grips[s]=(wrist-glove@Z*95,glove)
        # Fixed ankle centres. Solve the knee depth for the crouch.
        hip=V((s*137,0,937))+drift
        ankle=V((s*292,0,281))
        k=s*231+drift.x*.49
        z=621-flex*.5
        depth=sqrt(max(4900,342**2-(k-hip.x)**2-(z-hip.z)**2))
        knee=V((k,-depth+drift.y*.52,z))
        m.place('Thigh'+q,hip,(-Z).rotation_difference(knee-hip).to_matrix(),(hip-knee).length/316)
        m.place('Shin'+q,knee,(-Z).rotation_difference(ankle-knee).to_matrix()@rz(s*15),(ankle-knee).length/340)
        m.place('Foot'+q,ankle,rz(s*21))

    # The upper jaw lifts forwards off the dorsal crest. It travels to
    # the outside of the left forearm, rolling on its way down.
    launch=f(1.48,3.31)
    pass_head=f(2.24,3.57)
    socket=transform(P+Z*52)
    dock=base@rx(-8)
    lift=f(1.48,2.31)
    wheel=f(2.54,5.87)
    receive=f(5.15,6.25)
    p=socket.lerp(V((0,-493,2238)),launch)+X*(1010*pass_head)
    p.z+=171*sin(pi*launch)
    p.y-=434*sin(pi*lift)+660*(f(1.89,2.36)-f(2.95,3.71))
    p+=V((28,-240,-355))*wheel
    left,_=grips[1]
    seat=rz(45+14*pose)@ry(-18-6*pose)@rx(61-5*pose)
    target=left+seat@Z*273
    p=p.lerp(target,receive)
    p.z+=13*pulse(6.25,6.56)
    a=blend(dock,rz(32*pass_head)@rx(-29*lift-238*wheel),lift)
    m.place('Canopy',p,blend(a,seat,receive))

    # Both separated leaves pass through their own arcs before lining up
    # on the right hand. Local X runs through the two opposing root pins.
    right,hand=grips[-1]
    u=(hand@-Y).normalized()
    hint=base@rz(-21-8*pose)@X
    n=u.cross(hint).normalized()
    v=n.cross(u).normalized()
    unite=Mat((u,v,n)).transposed()
    for s in (-1,1):
        q=side(s)
        k=f(1.48,2.19)
        fan=f(2.08,3.77)
        pass_=f(3.43,5.83) if s<0 else f(3.92,6.03)
        home=f(5.87,7.03)
        joint=socket+dock@(F+s*199*X-P)
        b=joint.lerp(V((s*199,-341,1908)),k)-Y*(357*sin(pi*lift))
        d=V((s*726,-266,2221))
        b=b.lerp(d,fan)
        b.z+=178*sin(pi*fan)
        b=b.lerp(V((-915,-580,1343+s*369)),pass_)
        b.y-=264*sin(pi*pass_)
        b.z+=s*400*sin(pi*pass_)
        b=b.lerp(right+u*s*106,home)
        spin=rz(s*(18*k+147*fan+107*pass_))@ry(-s*34*fan-52*pass_)@rx(75*fan+59*pass_)
        r=blend(dock,spin,k)
        m.place('Foil'+q,b,blend(r,unite,home))

def camera_angles(t):
    return (18-74*e(t,.25,1.43)+57*e(t,1.82,3.38)-13*e(t,3.54,5.02)
            +40*e(t,5.22,6.29)-46*e(t,6.3,7.33)+42*e(t,7.62,9.82),
            7+5*bump(t,.31,1.91)-10*bump(t,3.27,5.66)-7*bump(t,7.85,9.6))

