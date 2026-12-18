"""Denkab. Cartwheel of the cabin about a weighted support leg."""
from fleet import *
from cast.b03 import kabu
DARK='#360e18'
GOLD='#ffbd28'
C=V((0,0,1290))
H=V((0,0,1714))

def trunk(m):
    # Stepped pilot well, channels for the moving door halves and exposed back drive.
    m.box('Cab / well','black',(0,108,1294),(426,179,750),22,16)
    m.box('Cab / hood','red',(0,-6,1630),(467,395,94),17,28)
    m.box('Cab / step','red',(0,-6,955),(428,399,80),16,14)
    m.box('Cab / treads','black',(0,-34,994),(364,356,16),7,9)
    m.box('Cab / floor','black',(0,-6,908),(389,318,55),13,15)
    m.round('Cab / socket','black',Z*1678,Z,[(-17,109,94),(-4,131,94),(38,108,89)],48)
    m.box('Back / manifold','black',(0,211,1321),(354,86,689),16,27)
    m.box('Back / ribs','onyx',(0,251,1471),(197,24,303),9,9)
    m.box('Back / spine','red',(0,271,1464),(37,33,254),6,6)
    for z in (1316,1619):
        m.disc('Back / boss','red',(0,252,z),Y,51,82,7)
        m.disc('Back / cap','darkred',(0,292,z),Y,19,10,2)
    for s in (-1,1):
        m.box('Cab / post','red',(s*211,4,1292),(55,353,642),7,9)
        m.box('Cab / channel','darkred',(s*219,-166,1304),(39,81,610),10,14)
        m.box('Cab / beam','red',(s*213,-112,1265),(48,130,124),6)
        m.box('Cab / grille','black',(s*239,33,1444),(16,147,213),6)
        for i in range(5):
            m.box('Cab / louvers','darkred',(s*247,34,1384+i*30),(15,130,15),3)
        m.box('Back / cassette','black',(s*159,187,1351),(113,169,447),23)
        m.box('Back / guard','rubber',(s*138,170,1064),(149,73,143),8,12)
        for i in range(4):
            m.box('Back / slots','onyx',(s*138,209,1017+i*31),(116,9,15),4)
        m.box('Track / link','red',(s*201,0,1079),(132,113,161),13,18)
        m.box('Hinge / spine','red',(s*219,-195,1300),(35,58,602),5)
        for h in (1089,1149,1417,1487):
            m.disc('Hinge / barrel','gold',(s*224,-216,h),Z,19,48,4)
        for x in range(3):m.box('Cab / steps','nickel',(s*(97+x*31),-201,964),(19,13,19),4)

def door(m,s):
    # The brass surround and the burgundy windows have a continuous bow.
    for z,h in ((1461,346),(1110,253)):
        def skin(name,k,w,edge,y,thickness,bulge):
            rows=[]
            for x,delta in [(2,18),(44,18),(84,18),(101,0),(121,0),(148,0),
                            (w-32,0),(w-23,3),(w-12,13),(w-4,23),(w,32)]:
                d=h/2-edge-delta
                a=y+bulge*(x/w)**2
                rows.append([(s*x,a,z-d),(s*x,a,z+d),(s*x,a+thickness,z+d),
                             (s*x,a+thickness,z-d)])
            m.stack(name,k,rows,4,True)
        skin('Cab / sealing lip','darkred',220,-8,-240,54,28)
        skin('Cab / window moulding',GOLD,219,0,-273,49,29)
        skin('Cab / reveal','onyx',199,20,-278,18,30)
        skin('Cab / canopy','#350f1f',194,24,-281,11,31)
        skin('Cab / smoked glass','#24171f',173,29,-284,9,24)
        m.box('Cab / interior brace','onyx',(s*106,-188,z),(199,27,h-41),12,17)
        for j in range(4):
            m.box('Cab / hinge key','gold',(s*213,-245,z-57+j*39),(30,22,20),5)
        m.box('Cab / rubber gasket','black',(s*3,-277,z),(3,12,h-56),1)
    m.box('Belt / panel','red',(s*112,-189,1266),(223,79,130),8)
    m.plate('Belt / lock block','darkred',[(116,1221),(196,1221),(196,1296),(116,1296)],-234,21,3,s)
    m.box('Belt / tab','red',(s*164,-246,1258),(45,18,61),4,5)
    m.box('Belt / lock','chrome',(s*52,-257,1266),(105,82,127),11,8)
    m.box('Belt / inset','black',(s*53,-299,1266),(92,9,113),5,4)
    m.plate('Belt / die cast mark','silver',[(88,1219),(88,1313),(37,1313),(17,1293),
                  (17,1239),(37,1219)],-310,14,3,s)
    m.plate('Belt / counter','black',[(64,1235),(64,1297),(48,1297),(36,1287),
                  (36,1246),(48,1235)],-318,8,2,s)
    m.box('Belt / centre rib','silver',(s*6,-307,1266),(6,11,91),2)

def compact(m):
    # The eyes sit on a single ribbed silver plate wrapped by a red chin.
    m.round('Cab / face','red',H,Z,[(-83,135,126),(-70,187,149),
        (-35,207,164),(5,215,178),(63,212,181),(118,201,175),
        (139,186,163),(161,164,148),(184,130,120),(202,68,57)],60,.78)
    m.round('Brow / dark band','black',H,Z,[(106,207,184),(125,201,177),(136,192,172)],56,.75)
    m.round('Cab / chin','red',H,Z,[(-61,158,152),(-44,197,186),(-11,211,200),
             (5,207,198),(11,195,189)],52,.62)
    m.round('Mask / gasket','darkred',H-Y*155+Z*61,-Y,[(-42,187,67),(32,187,67),(41,174,64)],48,.58)
    m.round('Mask / plate','nickel',H-Y*177+Z*61,-Y,[(0,178,63),(21,175,61),(24,164,58)],48,.62)
    for j in range(11):
        m.box('Mask / satin rib','chrome',(0,-202,1727+9*j),(297,5,4),1)
    for s in (-1,1):
        p=H+V((s*66,-206,61))
        m.disc('Eye / rim','chrome',p,Y,64,32,5)
        m.ring('Eye / bevel','silver',p-Y*15,Y,59,5)
        m.disc('Eye / gasket','onyx',p-Y*16,Y,57,7,2)
        m.lens('Eye / white','ivory',p-Y*19,56,13,53)
        m.disc('Eye / hinge','black',H+V((s*196,0,50)),X,52,43,11)
        m.disc('Eye / hub','red',H+V((s*216,0,50)),X,40,14,5)
        m.bone('Iris'+side(s),'Cockpit',p)
        m.lens('Eye / pupil','pupil',p+V((-s*15,-31,0)),30,8,37)
        m.lens('Eye / glint','glint',p+V((-s*24,-39,8)),9,3,15)
        m.lens('Eye / star','glint',p+V((-s*11,-38,-18)),4,3,5)
        m.b='Cockpit'
    m.plate('Mouth / reveal','darkred',[(-69,1721),(69,1721),(54,1680),(-54,1680)],-198,12,4)
    m.box('Mouth / line','line',(0,-205,1706),(94,9,12),3)
    m.disc('Head / neck','red',Z*1651,Z,148,82,8)

def goggles(m):
    # Rounded continuous rim with two distinct curves giving the V-shaped brow.
    outer=[(0,1836),(31,1839),(73,1850),(130,1850),(163,1843),(181,1827),
           (191,1806),(195,1780),(192,1757),(184,1731),(167,1717),(142,1711),(0,1706)]
    inner=[(0,1797),(32,1800),(83,1807),(131,1809),(147,1807),(156,1803),
           (161,1795),(162,1780),(160,1767),(154,1759),(148,1755),(131,1752),(0,1744)]
    for s in (-1,1):
        sections=[]
        for (x,z),(a,b) in zip(outer,inner):
            y=-260+x*x*.00085
            sections.append([(x*s,y,z),(a*s,y-4,b),(a*s,y+34,b),(x*s,y+34,z)])
        m.stack('Visor / formed guard','silver',sections,7,True)
        m.box('Visor / return','silver',(s*199,-123,1774),(37,247,83),13,7)
        m.box('Visor / insert','nickel',(s*217,-128,1774),(9,161,55),4,9)
        m.disc('Visor / swivel','chrome',(s*217,-11,1774),X,48,32,8)
        m.disc('Visor / accent','red',(s*233,-11,1774),X,35,14,4)
        m.disc('Visor / cam','darkred',(s*242,-11,1774),X,17,7,2)

def helm(m):
    m.round('Head / neck','black',H,Z,[(-113,71,71),(-97,89,95),(38,97,88)],38)
    m.round('Head / dome','red',H,Z,[(-66,103,92),(-41,132,121),(23,132,128),
              (81,111,109),(123,73,68),(139,52,49)],46)
    for s in (-1,1):
        m.disc('Ear / lock','gold',H+V((118*s,-16,0)),X,45,43,9)
        m.disc('Ear / hub','black',H+V((141*s,-16,0)),X,28,9,3)
        m.plate('Mask / cheek','red',[(37,1709),(79,1739),(143,1699),(182,1660),(49,1651)],-57,107,8,s)
        m.plate('Mask / cheek trim','gold',[(41,1696),(77,1711),(145,1682),(158,1658),(51,1653)],-120,32,5,s)
        for j in range(5):
            a=60+j*15
            m.box('Mask / vent','darkred',(s*a,-136,1670),(7,4,23-j*2),2)
        m.disc('Ear / axle','gold',H+V((s*124,-73,-4)),Y,21,58,6)
        m.disc('Ear / pin','darkred',H+V((s*124,-104,-4)),Y,13,7,2)
        m.plate('Mask / silver jaw','silver',[(0,1728),(59,1717),(39,1657),(0,1648)],-143,23,3,s)
    for k,d,w in [('gold',-132,1.07),('glass',-148,.94)]:
        outline=[(-110,39),(-74,50),(0,36),(74,50),(110,39),(89,-26),
                 (70,-41),(0,-24),(-70,-41),(-89,-26)]
        m.plate('Head / notched visor',k,[(x*w,1748+v*w) for x,v in outline],d,22,4)
    m.plate('Mask / central fold','chrome',[(-5,1710),(5,1710),(2,1659),(-2,1659)],-156,6,1)
    m.disc('Mask / badge','gold',(0,-122,1815),Y,12,13,2)
    m.lens('Mask / beacon','aqua',(0,-130,1815),8,4,8)

def crown(m):
    m.round('Helmet / mast root','red',Z*1813,Z,[(-163,23,21),(-79,44,41),(-13,51,45),(31,41,38)],36)
    m.plate('Helmet / mast','red',[(-67,1811),(67,1811),(38,2021),(-38,2021)],-28,135,12)
    m.plate('Helmet / rail','darkred',[(-37,1812),(37,1812),(26,2015),(-26,2015)],-99,13,4)
    for j in range(4):m.box('Helmet / gold inset',GOLD,(0,-109,1839+j*47),(29,13,41),4)
    m.box('Helmet / beacon','silver',(0,-97,2003),(111,41,48),12,12)
    m.box('Helmet / lens','glass',(0,-119,2003),(84,14,32),5)
    for s in (-1,1):
        m.b='Crest'
        m.disc('Helmet / turn signal',GOLD,(s*32,-130,2003),Y,12,9,2)
        m.plate('Helmet / barb','red',[(15,1998),(71,2059),(60,1998)],-35,46,4,s)
        m.bone('Fin'+side(s),'Crest',(s*26,-67,2003))
        m.plate('Helmet / beam','red',[(13,2014),(172,2041),(172,2002),(25,1992)],-73,53,6,s)
        m.plate('Helmet / spar','darkred',[(28,2012),(155,2030),(151,2016),(34,2000)],-99,8,3,s)
        m.plate('Helmet / fork','red',[(134,2018),(216,2113),(185,2034),(205,1948)],-74,52,6,s)
        m.disc('Helmet / pivot','gold',(s*163,-105,2022),Y,25,24,5)
        m.disc('Helmet / inset','black',(s*163,-121,2022),Y,13,8,2)
        m.bone('Tip'+side(s),'Fin'+side(s),(s*163,-74,2022))
        m.disc('Crown / fin swivel','chrome',(s*163,-77,2022),Y,33,41,4)
        m.plate('Crown / blade','nickel',[(141,2014),(159,2121),(178,2080),(174,2040),(192,1941),(172,1950)],-70,41,7,s)
        m.plate('Crown / inlay','silver',[(158,2068),(164,2105),(170,2072),(177,1995),(168,1984)],-95,17,3,s)

def bridge(m):
    m.box('Hip / landing beam','black',(0,0,910),(402,302,121),21,13)
    for s in (-1,1):
        m.disc('Hip / ball','onyx',(s*155,-6,885),Y,74,259,9)
        m.box('Hip / rail','nickel',(s*107,-130,841),(118,84,148),14)
        m.plate('Hip / liner','#66778b',[(52,902),(75,759),(136,759),(166,902)],-177,17,4,s)
        for j in range(2):
            m.box('Hip / grille','onyx',(s*109,-185,873-j*19),(79,7,6),2)

def upper(m,s):
    x=389*s
    m.disc('Shoulder / swivel','darkred',(258*s,0,1493),X,104,171,7)
    m.disc('Shoulder / socket','red',(x,0,1493),X,128,291,15)
    for j in (-1,1):
        m.box('Shoulder / mount','black',(x,j*123,1493),(221,32,83),9,7)
        m.box('Shoulder / ID',GOLD,(x-s*77,142*j,1493),(57,19,67),4)
        m.box('Shoulder / vents','silver',(x+s*31,143*j,1493),(131,14,59),6)
        for i in (-1,1):
            m.box('Shoulder / slit','line',(x+s*(31+i*43),151*j,1493),(8,5,28),1)
    m.disc('Arm / casing','red',(x,0,1331),Z,91,177,7)
    m.disc('Arm / ring','darkred',(x,0,1306),Z,102,23,5)
    m.lens('Elbow / joint','black',(x,0,1232),101,97,97)
    m.disc('Elbow / lock','red',(x,0,1232),X,79,221,9)
    m.disc('Elbow / pin','silver',(x+113*s,0,1232),X,36,9,2)

def rollers(m,s):
    x=389*s
    m.box('Bogie / bracket','red',(x,0,1637),(204,172,101),11,14)
    for j in (-1,1):
        c=V((x+j*87,0,1742))
        m.disc('Bogie / roller','black',c,Y,86,257,12)
        for i in range(9):
            m.disc('Bogie / tread','onyx',c+Y*(i*24-96),Y,91,16,3)
        m.disc('Bogie / red cover','red',c-Y*121,Y,80,39,11)
        m.disc('Bogie / rim','darkred',c-Y*142,Y,63,11,2)
        m.disc('Bogie / cap','silver',c-Y*151,Y,61,12,3)
        m.disc('Bogie / rear','red',c+Y*127,Y,61,39,8)
        m.disc('Bogie / bearing','black',c+Y*146,Y,25,9,3)
        m.plate('Bogie / marker',GOLD,[(c.x+v,1742+z) for v,z in [(-16,-13),(16,-13),(0,15)]],-161,9,2)
        m.box('Bogie / scoring','black',c+V((0,-162,23)),(44,4,5),1)
    m.box('Bogie / linkage','silver',(x,-138,1686),(58,89,202),7,7)
    m.disc('Bogie / pin','chrome',(x,-153,1613),X,49,103,7)
    m.box('Bogie / tongue','chrome',(x,-179,1742),(39,36,103),6)
    for j in (0,1):m.box('Bogie / rib','black',(x,-199,1717+j*24),(33,6,9),1)

def wrist(m,s):
    x=389*s
    m.disc('Sleeve / barrel','black',(x,0,1118),Z,126,252,11)
    for j in range(5):m.disc('Sleeve / rib','onyx',(x,0,1166-j*32),Z,130,25,4)
    m.disc('Sleeve / lip','silver',(x,0,992),Z,137,42,7)
    m.disc('Sleeve / shadow','rubber',(x,0,970),Z,117,20,5)
    m.box('Hand / backplate','red',(x+s*51,0,887),(105,183,171),16,21)
    m.box('Hand / glove','black',(x,0,896),(141,165,149),19)
    for i in range(4):
        m.box('Hand / finger','onyx',(x-s*14,-66+45*i,834),(145,43,64),11)
        m.box('Hand / knuckle','black',(x-s*69,-66+45*i,879),(59,42,77),11)
    m.box('Hand / thumb','onyx',(x-s*63,-54,934),(63,97,62),14)
    m.disc('Hand / rivet','silver',(x+103*s,0,892),X,24,11,4)

def tracks(m,s):
    # Side bins in the compact shape are the lower legs of the tall mode.
    x=247*s
    def slab(name,key,a,b,shape,r):
        m.stack(name,key,[[(x+u*s,y,z) for y,z in shape] for u in (a,b)],r)
    m.box('Foot / tread','rubber',(x,-64,51),(285,542,97),23)
    for i in range(13):m.box('Foot / lug','black',(x,-315+42*i,29),(294,25,58),7)
    slab('Track / housing','red',-151,151,[(-362,67),(-360,215),(-211,272),(177,264),(212,211),(209,59)],9)
    m.box('Track / top step','black',(x,-261,248),(220,121,26),7)
    m.box('Track / yellow pad',GOLD,(x,-274,265),(122,46,12),4)
    m.box('Track / bumper','darkred',(x,-358,142),(288,28,149),7)
    m.box('Track / fascia','silver',(x,-377,142),(272,22,131),6)
    for j in (-1,1):
        p=V((x+87*j,-391,142))
        m.box('Track / lamp socket','black',p,(84,14,81),6,9)
        m.disc('Track / lamp ring','chrome',p-Y*9,Y,37,14,5)
        m.disc('Track / headlight','gold',p-Y*17,Y,27,8,2)
        m.lens('Track / bulb','ivory',p-Y*23,21,7,21)
        m.box('Track / grille','rubber',(x,-393,142+25*j),(57,10,10),1)
        m.box('Track / seam','black',(x+151*j,0,169),(11,348,153),8)
        m.box('Track / panel','silver',(x+158*j,0,169),(9,327,135),4)
        for t in (-1,1):
            m.box('Track / weld','black',(x+164*j,t*117,169),(5,5,119),1)
            m.box('Track / line','nickel',(x+164*j,0,169+t*45),(6,229,7),1)
    slab('Track / reveal','black',150,158,[(-334,92),(-334,186),(-198,241),(-198,101)],4)
    slab('Track / fender','silver',158,163,[(-319,106),(-319,177),(-214,224),(-214,111)],3)
    m.disc('Track / heel','black',(x,183,106),X,103,221,14)
    for j in range(7):m.disc('Track / roller tread','rubber',(x+27*j-81,183,106),X,107,16,4)
    slab('Shin / guide','darkred',-121,121,[(-174,242),(-113,692),(78,692),(153,482),(103,262)],13)
    for j in (-1,1):
        a,b=[(94,153),(-153,-94)][j<0]
        slab('Shin / truss','red',a,b,[(-239,243),(-123,704),(76,704),(116,604),(101,508),
                 (173,413),(151,345),(183,290),(161,253)],10)
        m.disc('Shin / bearing','darkred',(x+152*j,-7,597),X,47,18,3)
        m.disc('Shin / hinge','silver',(x+164*j,-7,597),X,33,8,3)
    m.box('Shin / cap','red',(x,1,685),(279,196,69),8)
    m.box('Shin / back','red',(x,97,476),(234,111,442),24,22)
    for i in range(6):m.box('Shin / cooling vent','darkred',(x,151,370+29*i),(153,13,16),3)
    m.box('Shin / clamp','black',(x,-123,637),(193,89,52),7)

def claw(m,s):
    x=247*s
    m.disc('Grab / bearing','silver',(x,-98,597),X,57,203,6)
    m.disc('Grab / hub','black',(x,-99,597),X,31,219,6)
    for j in (-1,1):
        m.stack('Grab / fork','nickel',[[(x+j*k,y,z) for y,z in [
            (-178,599),(-104,633),(-126,456),(-212,441)]] for k in (18,79)],9)
        m.disc('Grab / pin','silver',(x+80*j,-172,478),X,42,17,4)
        m.disc('Grab / slot','onyx',(x+91*j,-172,478),X,24,9,3)
    m.box('Grab / ram','black',(x,-130,545),(27,54,141),6)
    m.box('Grab / keeper','chrome',(x,-175,575),(27,36,91),4)
    m.disc('Grab / fulcrum','chrome',(x,-172,478),X,52,144,9)
    m.disc('Grab / collar','rubber',(x,-172,478),X,46,103,6)

def jaws(m,s,lower):
    x=247*s
    sign=1 if lower else -1
    n=-172
    p=V((x,n,478))
    shape=[(0,4),(28,35),(58,29),(65,-26),(25,-96),(17,-79),(8,-54)]
    m.stack('Grab / hinged horn','silver',[[(x+k,n+sign*y,478+z)
               for y,z in shape] for k in (-66,66)],6)
    m.disc('Grab / elbow','nickel',p+Y*sign*46-Z*22,X,33,157,7)
    m.disc('Grab / elbow pin','black',p+Y*sign*46-Z*22,X,17,164,4)
    shape=[(74,-42),(72,-149),(43,-169),(11,-152),(14,-122),(33,-120),(36,-56)]
    for j in (-1,1):
        m.stack('Grab / fingertip','black',[[(x+j*k,n+sign*y,478+z)
                  for y,z in shape] for k in (16,77)],9)
        m.box('Grab / traction','rubber',p+V((48*j,sign*25,-139)),(57,33,33),6)
    m.box('Grab / bridge','onyx',p+V((0,sign*57,-92)),(125,39,90),7)
    if not lower:m.block('Grab / pad',GOLD,(x,-249,383),(42,11,79),3,rx(-2))

def thigh(m,s):
    x=247*s
    m.box('Thigh / inner sleeve','rubber',(x,0,817),(183,167,352),13,19)
    m.box('Thigh / plating','#9aa8bd',(x,0,823),(223,203,261),11,9)
    for u in (-1,1):m.box('Thigh / raised track','nickel',(x+u*84,-103,823),(18,13,220),4)
    for j in range(2):m.box('Thigh / seam','black',(x,-103,899-18*j),(112,5,6),1)
    m.disc('Thigh / pin','darkred',(x,0,704),X,78,217,11)
    # Side fairings wrap the folded silver slides in the compact mode.
    for j in (-1,1):
        d=side(s)+('A' if j>0 else 'B')
        m.bone('Fairing'+d,'Thigh'+side(s),(x+j*116,-113,827))
        m.box('Knee / folded fairing','red',(x+j*59,-121,830),(115,23,261),7,13)
        m.box('Knee / bevel','darkred',(x+j*71,-130,849),(67,12,162),4,9)
        m.box('Knee / cover','red',(x+j*71,-135,849),(55,10,154),4,9)


CHAPTERS=[(0,'履带待机'),(.38,'护目镜抬起'),(.79,'机械爪外伸'),(1.78,'收爪入槽'),
          (2.34,'头部分离'),(3.08,'支腿锁定'),(3.53,'单脚侧翻'),(5.46,'双履带着地'),
          (5.82,'背臂展开'),(6.49,'头盔升起'),(7.17,'驾驶舱开启'),(7.55,'卡布达入舱'),
          (8.29,'双门闭锁'),(8.74,'肩轮与足锁定位'),(9.24,'举拳亮相')]

def build(m):
    m.bone('Body','Master',C)
    trunk(m)
    m.bone('Bridge','Body',(0,0,921))
    bridge(m)
    p=V((0,-87,1281))
    m.bone('Pilot','Body',p)
    for s in (-1,1):
        m.bone('Pilot'+side(s),'Pilot',p+V((s*91,0,131)))
    kabu(m,True,'Pilot',572,(0,-87,998),True)
    m.bone('Cockpit','Body',H)
    compact(m)
    m.bone('Goggles','Cockpit',(0,-9,1774))
    goggles(m)
    m.bone('Helmet','Body',H)
    helm(m)
    m.bone('Crest','Body',(0,-28,1830))
    crown(m)
    for s in (-1,1):
        q=side(s)
        m.bone('Door'+q,'Body',(s*225,-216,1307))
        door(m,s)
        m.bone('Pin'+q,'Body',(s*223,0,996))
        m.disc('Rig / axle','red',(s*223,-13,996),Y,70,414,11)
        m.disc('Rig / cover','darkred',(s*223,-222,996),Y,68,29,5)
        m.disc('Rig / race','silver',(s*223,-244,996),Y,58,20,4)
        m.disc('Rig / core','nickel',(s*223,-257,996),Y,47,8,2)
        m.box('Rig / key','black',(s*236,-263,996),(6,7,47),2)
        m.box('Rig / keeper','rubber',(s*196,-263,996),(35,7,47),2)
        m.box('Rig / cap','silver',(s*196,-269,996),(29,7,41),2)
        p=V((s*171,150,1493))
        m.bone('Rail'+q,'Body',p,p+Y*245)
        m.disc('Rail / carriage','black',p+Y*61,Y,68,181,9)
        m.disc('Rail / sleeve','red',p+Y*187,Y,57,131,9)
        m.disc('Rail / stop','silver',p+Y*156,Y,64,21,4)
        m.lens('Rail / ball','darkred',p,79,72,81)
        m.bone('Arm'+q,'Body',(s*389,0,1493),(s*389,0,1232))
        upper(m,s)
        m.bone('Roller'+q,'Arm'+q,(s*389,0,1643))
        rollers(m,s)
        m.bone('Wrist'+q,'Arm'+q,(s*389,0,1232),(s*389,0,879))
        wrist(m,s)
        m.bone('Track'+q,'Master',(s*247,0,0),(s*247,0,691))
        tracks(m,s)
        m.bone('Claw'+q,'Track'+q,(s*247,-98,597),(s*247,-172,478))
        claw(m,s)
        for j in range(2):
            m.bone(('Finger' if j else 'Thumb')+q,'Claw'+q,(s*247,-172,478))
            jaws(m,s,j)
        m.bone('Thigh'+q,'Pin'+q,(s*247,0,704))
        thigh(m,s)

def pose(m,t):
    # The cabin turns end over end about the pin of the grounded track.
    # The opposite track makes one full orbit. Both distance constraints
    # use the same hinge span, including at contact and during the recoil.
    f=lambda a,b:e(t,a,b)
    roll=f(3.22,5.52)
    a=ry(-180*(1-roll))
    reach=61
    span=hypot(292,reach)
    start=atan2(215,sqrt(span**2-215**2))
    stop=atan2(reach,292)
    lean=start-(start+stop)*roll
    pan=438+185*bump(t,3.22,4.51)-722*f(3.75,5.13)-184*bump(t,4.54,5.61)
    stay=V((pan,0,704))
    pin=stay+V((-sin(lean),0,cos(lean)))*span
    center=pin-a@(m.piv['Pin.R']-C)
    m.place('Body',center,a)
    m.move('Bridge',Z*(136*f(3.25,5.58)))
    sway=bump(t,5.47,5.99)
    swing=2*pi*roll+lean
    for s in (-1,1):
        q=side(s)
        if s<0:
            hinge=pin
            knee=stay
        else:
            hinge=pin+a@(446*X)
            knee=hinge+V((-sin(swing),0,-cos(swing)))*span
        tube=(-Z).rotation_difference(knee-hinge).to_matrix()
        m.place('Thigh'+q,knee,tube)
        for j in (-1,1):
            m.move('Fairing'+q+('A' if j>0 else 'B'),O,rz(-90*j*f(2.84,3.39)))
        turn=360*roll if s>0 else 0
        track=ry(turn)@rz(17*s*f(5.21,5.98))
        m.place('Track'+q,knee-track@Z*704,track)
        m.move('Pin'+q,O,ry(s*(167*roll+8*sway)))

    # Goggles and the face shield leave the hip sockets first, clearing
    # the path of the rotating cab. The rear carrier then raises the helmet.
    mask=f(.37,.91)-f(1.82,2.36)
    release=f(2.32,3.06)
    stow=f(2.97,3.77)
    head=f(6.54,7.31)
    look=bump(t,7.39,8.32)
    m.move('Goggles',O,rx(-40*mask))
    m.move('Cockpit',V((0,222*stow,-832-447*release+870*stow)),ry(180)@rx(19*stow),1-.34*stow)
    m.move('Helmet',V((0,217,-272))*(1-head)+Z*24*head,rx(163*(1-head))@rz(-17*look)@rx(9*look))
    seed=V((0,-28,-537-447*release))
    target=V((0,218,-67)).lerp(V((0,-28,540)),head)
    mast=seed.lerp(target,stow)
    mast.y+=167*sin(pi*stow)
    m.move('Crest',mast+C-m.piv['Crest'],ry(180*(1-stow))@rx(-97*(stow-head)))
    for s in (-1,1):
        q=side(s)
        m.move('Iris'+q,X*(s*5*bump(t,.15,.74)+11*bump(t,1.19,1.98)))
        m.move('Fin'+q,O,rx(5*(1-head)))
        m.move('Tip'+q,O,rx(-85*(1-head)))
    doors=f(7.11,7.77)-f(8.29,8.82)
    # Follow a tangent-continuous arc from behind the shell around the right
    # shoulder. Centre on the door opening before passing the two lock blocks.
    # In the last segment the sole is lowered onto the 1106.5 mm bridge.
    stops=[
        (7.08, (0,613,1252), (0,0,0)),
        (7.40, (-851,30,1180), (-280,-3600,-400)),
        (7.63, (-495,-741,1187), (4100,-220,700)),
        (7.84, (0,-672,1336), (0,1250,0)),
        (8.10, (0,-69,1330.4), (0,0,0)),
    ]
    pos=V(stops[0][1])
    for (a,p,v),(b,q,w) in zip(stops,stops[1:]):
        u=min(1,max(0,(t-a)/(b-a)))
        pos=V(p).lerp(V(q),u*u*(3-2*u))
        pos+=(b-a)*u*(1-u)*((1-u)*V(v)-u*V(w))
        if t<b:break
    pilot=f(7.41,7.86)
    glide=bump(t,7.09,7.83)
    tilt=rz(-29*bump(t,7.08,7.53)+34*bump(t,7.39,7.84))@ry(-16*glide)@rx(16*glide)
    m.move('Pilot',pos-m.piv['Pilot'],tilt,.001+.789*f(6.93,7.12))
    for s in (-1,1):
        q=side(s)
        m.move('Pilot'+q,O,rx(-31*(1-pilot)-18*glide))
        m.move('Door'+q,O,rz(s*95*doors))
        extension=f(.79,1.22)-f(1.73,2.33)
        grip=f(.91,1.42)-f(1.56,2.14)
        latch=bump(t,8.81,9.34)
        m.move('Claw'+q,O,rx(-82*extension-15*latch))
        m.move('Finger'+q,O,rx(28*grip))
        m.move('Thumb'+q,O,rx(-28*grip))
        deploy=f(5.72,6.71)
        ready=f(8.97,9.79)
        raise_=bump(t,9.17,9.83)
        p=V((s*(177+239*deploy+121*sin(pi*deploy)),405*(1-deploy),1493))
        link=p-m.piv['Rail'+q]
        m.move('Rail'+q,O,Y.rotation_difference(link).to_matrix(),link.length/245)
        m.move('Arm'+q,p-m.piv['Arm'+q],rz(s*90*(1-deploy))@ry(-s*(8*deploy+8*raise_)),.92+.08*deploy)
        m.move('Roller'+q,O,rx(-26*(1-deploy)+13*bump(t,8.69,9.19)))
        m.move('Wrist'+q,O,rx(-11*deploy-55*ready-15*raise_)@rz(s*43*deploy))

def camera_angles(t):
    return (20-20*e(t,0,.88)-46*e(t,.91,1.83)+58*e(t,1.87,3.48)
              -22*e(t,3.67,5.23)-51*e(t,5.41,6.33)+61*e(t,6.35,7.86)
              +22*e(t,8.1,8.91)-24*e(t,9.22,9.95),
            6+7*bump(t,.97,2.43)+4*bump(t,4.12,6.28)-2*bump(t,8.08,9.87))

