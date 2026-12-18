"""Captain Tonbo. Twin mechanical score drums, hanging wings and a wrist bell."""
from fleet import *
CHAPTERS=[(0,'蓝白裁判'),(.81,'举臂'),(1.79,'比赛开始'),(2.4,'左侧计分'),(3.51,'右侧计分'),
          (4.6,'背翼展开'),(5.4,'红白换装'),(6.71,'双拳上举'),(8.03,'记分归零'),(9.2,'收势')]
BLUE='#1a4297'; SCARLET='#b3152b'; HONEY='#fab60e'; INK='#171922'
NECK=Z*1710; HEAD=Z*1847; WAIST=Z*1192
def colors(m,name,callback):
    # Concentric liveries follow the same loaded joint. The incoming finish
    # comes out from the carrier, then the previous one retracts inside it.
    for tag,c in (('Blue',BLUE),('Red',SCARLET)):
        m.bone(name+'.'+tag,name,m.piv[name],hidden=True)
        callback(c)
    m.b=name
def helmet(m):
    m.bone('Head','Chest',NECK,HEAD+Z*143)
    def dome(c):
        m.round('Helmet / cap',c,HEAD,Z,[(-91,84,88),(-74,104,105),(-12,115,119),(56,117,115),
                 (96,106,109),(126,88,87),(152,49,53),(161,22,25),(163,3,4)],45)
        m.disc('Helmet / rim',c,HEAD-Z*87,Z,91,27,6)
        for s in (-1,1):
            p=V((56*s,-175,1882))
            m.plate('Helmet / optic','ruby' if c==BLUE else 'green',
                    [(s*x,z) for x,z in [(17,1866),(69,1884),(89,1875),(75,1858),(22,1852)]],p.y,9,3)
    colors(m,'Head',dome)
    m.lens('Helmet / liner','onyx',HEAD-Z*43-Y*25,101,111,94)
    m.plate('Mask / jaw','chrome',[(-84,1829),(-69,1774),(-47,1752),(-30,1754),
           (-14,1761),(14,1761),(30,1754),(47,1752),(69,1774),(84,1829)],-117,55,11)
    m.plate('Mask / chin','silver',[(-70,1823),(-43,1769),(-17,1773),(0,1778),(17,1773),(43,1769),(70,1823)],-146,17,6)
    m.plate('Mask / nose','chrome',[(-9,1825),(-14,1804),(0,1800),(14,1804),(9,1825)],-157,15,4)
    m.lens('Mask / seam','line',(0,-156,1790),39,4,5,n=24)
    m.lens('Mask / lower lip','silver',(0,-155,1782),27,6,7,n=24)
    for s in (-1,1):
        m.disc('Helmet / ear','silver',(113*s,0,1854),X,44,18,6)
        m.disc('Helmet / pin','chrome',(124*s,0,1854),X,28,10,3)
        def prism(label,key,points,y,d,r):
            m.plate('Crest / '+label,key,[(s*x,z) for x,z in points],y,d,r)
        prism('ear brace','gold',[(78,1833),(122,1853),(136,1914),(65,1923)],-69,126,8)
        prism('visor',HONEY,[(1,1824),(85,1829),(194,1903),(190,1929),(1,1907)],-136,70,8)
        prism('visor border','gold',[(1,1896),(190,1929),(193,1943),(1,1913)],-142,70,6)
        prism('upper blade',HONEY,[(0,1909),(204,1943),(226,1981),(214,1988),(48,1973),(0,1964)],-146,64,8)
        prism('blade glint','#f7d759',[(2,1954),(211,1980),(214,1988),(48,1973),(2,1965)],-177,8,3)
    m.box('Crest / return','amber',(0,-171,1890),(6,13,134),2)
    m.lens('Crest / border','chrome',(0,-146,1970),47,39,43)
    m.lens('Crest / emerald','teal',(0,-158,1972),42,42,39)
    m.tube('Crest / bead','silver',[(0,-160-41*cos(j*pi/22),1971+39*sin(j*pi/22)) for j in range(-10,11)],3)
def score(m):
    m.box('Score / bezel','black',(0,-146,1445),(357,111,256),17,8)
    for s in (-1,1):
        p=V((s*79,-205,1425))
        m.box('Score / rim',HONEY,p,(134,17,177),7,13)
        m.box('Score / aperture',INK,p-Y*7,(116,12,159),5,6)
    m.plate('Score / lip','black',[(-119,1329),(119,1329),(95,1274),(0,1261),(-95,1274)],-161,63,10)
    # Raised START lettering. Each line is a cast gold stroke.
    glyphs=[[(1,1),(-1,1),(-1,0),(1,0),(1,-1),(-1,-1)],
            [(-1,1),(1,1),(0,1),(0,-1)],
            [(-1,-1),(0,1),(1,-1),(.5,0),(-.5,0)],
            [(-1,-1),(-1,1),(.9,1),(1,.2),(-1,.1),(1,-1)],
            [(-1,1),(1,1),(0,1),(0,-1)]]
    for j,shape in enumerate(glyphs):
        for (x0,z0),(x1,z1) in zip(shape,shape[1:]):
            u=(j-2)*33
            m.rod('Score / START',HONEY,(u+10*x0,-197,1291+12*z0+abs(u)*.095),
                              (u+10*x1,-197,1291+12*z1+abs(u)*.095),3.6,.5)
    for s in (-1,1):
        p=V((s*79,-176,1425))
        m.bone('Counter'+side(s),'Chest',p,p+X*73)
        m.box('Score / flip card',HONEY,p,(115,88,160),9,5)
        for h in (-1,1):
            for f in (-1,1):
                m.plate('Score / digit 0',INK,[(p.x+h*x,1425+f*z) for x,z in
                        [(22,40),(39,54),(39,8),(33,1),(22,8)]],-221,6,1.8)
            m.plate('Score / bridge 0',INK,[(p.x+x,1425+h*z) for x,z in
                        [(-37,63),(37,63),(21,46),(-21,46)]],-221,6,1.4)
        m.box('Score / digit 1',INK,p+V((6,45,0)),(19,7,120),2)
        m.plate('Score / flag 1',INK,[(p.x+x,1425+z) for x,z in
            [(-24,-25),(-24,-41),(0,-60),(8,-44)]],-131,6,2)
def wings(m):
    for s in (-1,1):
        l=side(s)
        m.bone('Wing'+l,'Chest',(s*152,127,1624),(s*180,266,886))
        start=237+s*18
        for j in (0,1):
            points=([(211,1597),(256,1481),(279,1045),(187,917),(121,961),(79,1197),(98,1534)]
                 if j else [(146,1597),(216,1379),(174,1154),(50,838),(-12,923),(-36,1031),(93,1453)])
            def poly(out):
                return [(s*x,z) for x,z in out]
            m.plate('Wing / vane','nickel',poly(points),start-j*31,30,10)
            m.tube('Wing / line','silver',[(s*x,start-j*31+14,z+89) for x,z in points[2:5]],6)
        m.tube('Wing / join','silver',[(s*157,122,1624),(s*165,208,1572),(s*173,start-7,1527)],39)
def body(m):
    m.bone('Waist','Master',Z*1044)
    def lower(c):
        m.round('Hip / cowl',c,O,Z,[(896,53,83),(923,96,103),(1013,197,145),(1097,202,153),
          (1137,182,145),(1157,162,137)],48,.63)
        m.plate('Hip / apron',c,[(-146,1135),(-130,1026),(-40,911),(0,901),(40,911),(130,1026),(146,1135)],-132,54,16)
    colors(m,'Waist',lower)
    m.disc('Waist / lining','onyx',Z*1193,Z,158,127,8)
    m.round('Waist / strap','gold',O,Z,[(1157,165,151),(1161,181,160),(1206,181,160),(1214,169,152)],44,.75)
    for key,w,d in [('black',221,163),('gold',205,176),('black',174,181),('teal',166,186)]:
        m.box('Waist / buckle',key,(0,-d,1184),(w,20,95-(221-w)*.62),6,16)
    m.box('Waist / centre','chrome',(0,-197,1184),(4,4,56),1)
    m.bone('Chest','Waist',WAIST,Z*1610)
    m.round('Torso / enamel','white',O,Z,[(1227,169,126),(1244,180,133),(1405,226,156),
        (1504,235,160),(1604,222,145),(1627,198,127),(1641,93,85)],56,.71)
    # Wrap vertical bands over the round breastplate and back panel.
    def stripe(c):
        for i in range(12):
            rows=[]
            for h,w,d in [(1231,177,134),(1260,191,142),(1403,230,163),(1507,241,164),
                            (1607,228,147),(1630,199,133),(1642,93,87)]:
                row=[]
                for r in (0,13):
                    for j in (range(9) if not r else reversed(range(9))):
                        t=radians(30*i+j*1.31-5.24)
                        row.append(((w-r)*signpow(sin(t),.71),-(d-r)*signpow(cos(t),.71),h))
                rows.append(row)
            m.stack('Torso / stripe',c,rows,2,True)
    colors(m,'Chest',stripe)
    for s in (1,-1):
        m.tube('Body / harness','black',[(s*156,-139,1529),(s*161,-113,1604),(s*163,-37,1633),
                  (s*163,55,1631),(s*163,145,1609)],35)
    m.box('Back / counter','black',(0,157,1498),(62,35,137),6)
    for i in range(4):m.box('Back / cog','rubber',(0,175,1455+26*i),(54,12,13),2)
    for j in range(4):m.disc('Neck / collar','silver',Z*(1645+j*20),Z,87-j*2,19,5)
    m.disc('Neck / liner','black',Z*1714,Z,72,95,7)
    score(m);wings(m);helmet(m)


def leg(m,s):
    l=side(s)
    q=V((112*s,0,1012));k=V((220*s,-22,596));p=V((315*s,0,143))
    down=(k-q).normalized();lower=(p-k).normalized()
    m.bone('Thigh'+l,'Waist',q,k)
    def thigh(c):
        m.round('Thigh / sleeve',c,q,down,[(-28,62,70),(20,97,109),(96,109,117),(197,112,118),
                  (311,104,108),(359,93,101),(393,81,88)],42)
        m.ball('Thigh / plate',c,q.lerp(k,.456)+V((s*19,-89,0)),(72,41,163),ry(-s*16))
        for i in range(5):
            m.disc('Thigh / knuckle',c,k-down*(79-i*25),down,87-i*3,21,5)
        m.lens('Thigh / knee',c,k-Y*73,66,49,67)
    colors(m,'Thigh'+l,thigh)
    m.disc('Thigh / hinge','onyx',k,down,71,176,7)
    m.bone('Shin'+l,'Thigh'+l,k,p)
    def calf(c):
        m.round('Calf / shell',c,k,lower,[(1,65,69),(61,82,87),(124,94,106),(174,106,123),
                    (225,100,119),(303,79,92),(359,61,69),(459,65,69)],44)
        for i in range(4):m.disc('Ankle / gaiter',c,p-Z*(i*18-65),Z,70,15,4)
    colors(m,'Shin'+l,calf)
    m.disc('Calf / band',HONEY,k+lower*121,lower,113,86,16)
    rows=[]
    for d,w,y in [(85,85,70),(123,87,76),(157,72,95),(198,40,123),(271,26,106),
                    (371,23,88),(412,22,84)]:
        a=k+lower*d
        rows.append([a+V((w*x,-y+v,-6*x*s)) for x,v in
                    [(-1,36),(-1,-7),(-.71,-18),(0,-25),(.71,-18),(1,-7),(1,36)]])
    m.stack('Calf / greave',HONEY,rows,6,True)
    m.bone('Boot'+l,'Shin'+l,p,p-Y*209)
    def boot(c):
        m.round('Boot / shell',c,p-Z*62,-Y,[(-106,62,69),(-90,76,80),(-27,82,82),(17,86,79),
                (93,93,60),(151,101,55),(211,94,50),(244,76,47),(263,39,39)],40,.75)
        m.round('Boot / sole',INK,p-Z*127-Y*72,Z,[(-16,80,167),(-11,89,177),(8,93,181),(16,89,176)],40,.5)
        m.round('Boot / welt',c,p-Z*102-Y*72,Z,[(-15,91,177),(-10,95,181),(8,93,181),(18,86,169)],40,.5)
        m.disc('Boot / cuff',c,p,Z,75,109,12)
    colors(m,'Boot'+l,boot)
    m.block('Boot / buckle',HONEY,p-Y*78-Z*4,(91,48,105),9,rx(-14))
    m.box('Boot / light','red',p-Y*104+Z*15,(39,8,13),3)

def arm(m,s):
    l=side(s)
    a=V((290*s,0,1489));b=a-Z*272;w=b-Z*246
    m.bone('Pauldron'+l,'Chest',a,a+Z*125)
    m.round('Arm / cap','white',a,Z,[(-49,124,140),(-42,131,147),(25,130,142),(80,104,114),
          (108,74,78),(124,39,44),(130,5,6)],45)
    m.disc('Arm / return','rubber',a-Z*49,Z,116,29,6)
    # Parallel coloured ribs run front to rear along ellipsoid meridians.
    def ribs(c):
        for i in (-1,0,1):
            rows=[]
            for j in range(11):
                row=[]
                u=i*.56+(j-5)*.032
                rad=sqrt(max(.0,1-u*u))
                for ow in (0,19):
                    for jj in (range(36) if not ow else reversed(range(36))):
                        t=radians(-105+210*jj/35)
                        row.append(a+V((s*u*134,-(150-ow)*rad*sin(t), (137-ow)*rad*cos(t)-3)))
                rows.append(row)
            m.stack('Pauldron / stripe',c,rows,2,True)
    colors(m,'Pauldron'+l,ribs)
    m.bone('Upper'+l,'Chest',a,b)
    m.lens('Upper / hinge','black',a-Z*16,95,98,94)
    m.round('Upper / chrome','nickel',a,-Z,[(26,69,70),(67,88,88),(111,89,92),(209,75,78),
                 (241,70,72),(251,55,56)],38,.84)
    m.disc('Elbow / flex','black',b+Z*9,Z,69,121,8)
    for j in range(4):m.disc('Elbow / bellows','silver',b+Z*(39-j*24),Z,74,19,5)
    m.bone('Fore'+l,'Upper'+l,b,w)
    m.round('Fore / vambrace','silver',b,-Z,[(41,63,65),(57,78,81),(104,81,80),
                    (160,67,69),(206,53,55),(236,49,52)],38,.8)
    m.disc('Fore / bracelet','gold',w+Z*21,Z,63,42,7)
    if s==1:
        p=b+V((61,-40,-106));n=V((.56,-.82,0)).normalized()
        m.bone('Bell','Fore'+l,p,p+n*133)
        m.round('Bell / polished brass',HONEY,p,n,[(-18,100,100),(0,119,119),(15,121,121),
                (31,114,114),(63,97,97),(78,63,63),(84,34,34)],46)
        m.ring('Bell / rim','gold',p+n*11,n,117,6)
        m.disc('Bell / axle','gold',p+n*87,n,34,16,4)
        m.disc('Bell / button',HONEY,p+n*99,n,26,13,4)
    m.bone('Hand'+l,'Fore'+l,w,w-Z*118)
    m.box('Glove / palm','black',w-Z*66,(115,89,117),17,8)
    m.box('Glove / knuckles','nickel',w-Z*45-Y*33,(116,44,68),11,9)
    for j in range(4):
        p=w+V((s*(j*28-42),-21,-83))
        m.bone('Digit'+str(j)+l,'Hand'+l,p,p-Z*71,True)
        m.box('Glove / finger','silver',p-Z*23,(26,43,56),6,4)
        m.block('Glove / phalanx','onyx',p+Y*17-Z*51,(26,51,28),6,rx(19))
        m.block('Glove / pad','silver',p+Y*46-Z*36,(25,27,45),5,rx(18))
    m.rod('Glove / thumb','silver',w+V((-s*48,3,-34)),w+V((-s*62,39,-86)),18,5)
def build(m):
    body(m)
    for s in (-1,1):
        arm(m,s)
        leg(m,s)
def pose(m,t):
    f=lambda a,b:e(t,a,b)
    start=f(.81,1.76)-f(2.21,3.04)
    score1=f(2.4,2.83)-f(8.03,8.53)
    score2=f(3.51,3.95)-f(8.17,8.71)
    wings=f(4.60,5.64)-f(6.42,7.66)
    hands=f(6.71,7.75)-f(8.12,9.37)
    left=bump(t,2.24,3.42);right=bump(t,3.25,4.47)
    m.move('Counter.R',rot=rx(180*score1))
    m.move('Counter.L',rot=rx(180*score2))
    m.move('Chest',rot=rz(8*start+11*(right-left)-7*hands)@rx(-4*hands+4*wings))
    m.move('Head',rot=rz(-23*start+29*(left-right)+8*hands)@rx(9*bump(t,1.94,2.62)-5*wings))
    m.move('Bell',rot=rx(8*sin(25*t)*bump(t,1.72,2.42)+5*sin(20*t)*bump(t,7.7,8.45)))
    for s in (-1,1):
        l=side(s)
        high=1 if s==-1 else .15
        indicate=left if s<0 else right
        raise_=start*high+hands
        m.move('Wing'+l,rot=ry(-s*(39*wings+9*hands))@rx(9*wings))
        m.move('Boot'+l,rot=rz(s*13))
        spread=17+36*raise_+55*indicate+25*wings
        m.move('Pauldron'+l,rot=ry(-s*(16+.57*(spread-17))))
        upper=ry(-s*spread)@rx(-4-31*raise_-14*indicate)
        fore=ry(-s*(3+156*raise_+86*indicate+26*wings))@rx(-21-12*raise_-4*indicate)
        m.move('Upper'+l,rot=upper)
        m.move('Fore'+l,rot=upper.transposed()@fore)
        m.move('Hand'+l,rot=rz(s*17*(1-raise_)))
        for j in range(4):
            m.move('Digit'+str(j)+l,rot=rx(-19*indicate+6*raise_))
    # A travelling coat change presents the two versions in a single study.
    for name in m.piv:
        if not name.endswith('.Blue'):continue
        bone=name[:-5]
        at=5.4+(1720-m.piv[bone].z)*.00056
        m.move(name,scale=1-.999*f(at+.125,at+.24))
        m.move(bone+'.Red',scale=.001+.999*f(at,at+.134))
def camera_angles(t):
    return -18+25*e(t,0,1.9)-15*e(t,2.31,4.36)+26*e(t,4.5,6.13)-36*e(t,6.82,8.48)+18*e(t,8.55,9.92),4.8+5*bump(t,3.6,6.6)

