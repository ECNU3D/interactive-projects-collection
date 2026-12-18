"""Tentorina. Paired rose shell doors over an articulated white suit.
The AP717 officer shares only the figure proportions, armature and face blank.
"""
from fleet import *
CHAPTERS=[(0,'立定'),(.45,'转头'),(1.3,'抬手'),(2.3,'挥手'),(4.1,'展开背甲'),
          (5.24,'摊掌'),(6.7,'转身致意'),(8.01,'合甲'),(9,'叉腰')]
ROSE='#ef74a1'; PINK='#ffa6c6'; DEEP='#992052'
AZ='#22cbe0'; IND='#233c92'; MIST='#829eca'
COL=Z*1062; NECK=Z*1516
def vals(ap):
    return (AZ,IND,MIST) if ap else ('white',ROSE,PINK)

def face(m,ap):
    a,b,c=vals(ap)
    if not ap:a='#e7ddd4'
    p=Z*1650
    # Model the cheekbones, chin and brow as successive flattened egg sections.
    m.round('Mask / porcelain',a,p,Z,[(-123,25,76),(-118,37,84),(-104,50,88),
            (-86,65,91),(-55,80,91),(-30,90,92),(-9,93,91),(14,92,94),(37,91,98),
            (73,87,89),(99,65,58)],50,.82)
    m.stack('Mask / bridge',a,[[(-w,-87,z),(w,-87,z),(u,y,z),(-u,y,z)]
        for z,w,u,y in [(1589,19,9,-99),(1592,18,11,-107),(1601,16,8,-112),
                         (1611,12,6,-107),(1655,10,7,-94),(1664,12,8,-92)]],3)
    m.lens('Mask / upper lip',a,(0,-93,1578),23,7,5)
    m.lens('Mask / lower lip',a,(0,-93,1568),18,8,6)
    m.tube('Mask / seam','#6f6b74',[(x,-100+5*(x/21)**2,1573+1.5*(x/21)**2)
                                   for x in range(-21,22,3)],1.6)
    for s in (1,-1):
        p=V((47*s,-82,1647))
        eye=rz(s*21)@ry(-s*20)
        m.ball('Eye / surround','silver' if ap else '#89242f',p,(35,9,20),eye)
        m.ball('Eye / cabochon','gold' if ap else 'ruby',p+eye@(-Y*6),(31,11,17),eye)
        m.ball('Eye / sparkle','glint',p+eye@V((-10,-16,7)),(3,2,2),eye)
        m.tube('Mask / brow',a,[(s*x,y,z) for x,y,z in
             [(8,-92,1652),(38,-89,1673),(57,-82,1680),(71,-69,1677),(86,-45,1661)]],4)
    # Keep the officer's outer cowl proud of the black lining throughout
    # the overlap. The old, nearly coincident radii made a speckled seam.
    edge=[(1662,108,113),(1665,111,116),(1686,111,116)] if ap else [(1662,103,100),(1686,105,111)]
    m.round('Helmet / crown',c if ap else ROSE,(0,6,0),Z,edge+[
                 (1736,105 if ap else 103,110),(1767,89,94),(1790,64,68),(1803,40,39),(1809,4,4)],54)
    # Rear canopy flares below the ear, then sweeps forward into the brow.
    rings=[]
    for d,z,rx_,ry_,a0 in [(0,1545,104,103,112),(0,1549,109,108,111),(0,1573,110,110,112),
                           (0,1611,106,108,119),(0,1653,104,108,129),(0,1670,105,110,142),
                           (0,1692,105,112,162),(0,1705,104,110,173)]:
        row=[]
        for r in [0,9]:
            for i in (range(41) if not r else reversed(range(41))):
                angle=radians(a0*(2*i/40-1))
                row.append(((rx_-r)*sin(angle),7+(ry_-r)*cos(angle),z))
        rings.append(row)
    m.stack('Helmet / skirt','black' if ap else ROSE,rings,3,True)
    if ap:
        m.lens('Helmet / liner','black',(0,-95,1690),95,18,21)
        m.plate('Helmet / visor','silver',[(0,1684),(-88,1702),(-72,1766),(0,1804),(72,1766),(88,1702)],-102,30,8)
        m.plate('Helmet / crest','green',[(-29,1691),(0,1706),(29,1691),(0,1675)],-121,9,3)
        for s in (1,-1):
            m.tube('Helmet / cheek','silver',[(92*s,-31,1682),(94*s,-43,1595),(79*s,-50,1563),(65*s,-57,1553)],10)
        m.round('Helmet / cap',IND,(0,-11,0),Z,[(1783,72,75),(1792,70,73),(1841,46,59),(1846,39,55)],24,.55)
        m.disc('Helmet / top','white',(0,-11,1846),Z,55,13,5)
        m.disc('Helmet / badge','gold',(0,-80,1816),Y,17,12)
    else:
        m.lens('Helmet / sensor','silver',(0,-97,1716),58,32,43)
        for s in (-1,1):
            m.ball('Helmet / spot','white',(76*s,-41,1742),(16,44,42),ry(-39*s)@rz(-29*s))
            m.lens('Helmet / pin','onyx',(53*s,-112,1712),9,8,9,n=20)
            p=V((31*s,-98,1738));q=V((79*s,-88,1864));l=side(s)
            m.bone('Probe'+l,'Head',p,q)
            m.link('Probe / shaft','chrome',p,q,9,5)
            m.rod('Probe / cap','gold',q-Z*10,q+Z*12,7,3)

def jacket(m,ap):
    a,b,c=vals(ap)
    m.round('Torso / lacquer',c if ap else ROSE,O,Z,[(1035,116,104),(1076,123,105),
            (1140,134,113),(1211,146,118),(1276,153,125),(1331,154,127),(1380,149,118),
            (1435,142,108),(1470,95,75)],48,.72)
    # The breastplate insert follows the arc of the front shell.
    inset=[]
    for z,w,h,u in [(1045,117,104,82),(1076,123,105,83),(1140,134,113,91),
                    (1211,146,118,104),(1276,153,125,113),(1304,153,126,116)]:
        row=[]
        for j in (0,11):
            for i in (range(33) if not j else reversed(range(33))):
                x=u*(i/16-1)
                row.append((x,-h*(1-abs(x/w)**(2/.72))**(.72/2)-5+j,z))
        inset.append(row)
    m.stack('Torso / inset',a,inset,2,True)
    m.round('Torso / cuirass','silver' if ap else a,O,Z,[(1263,143,122),
            (1282,155,134),(1337,165,144),(1394,171,132),(1456,168,112),
            (1488,117,99),(1496,72,70)],48,.78)
    m.disc('Collar / band',IND if ap else 'yellow',Z*1485,Z,72 if ap else 97,31,6)
    if not ap:
        for s in (-1,1):
            m.block('Jacket / yoke',PINK,(s*121,-35,1471),(89,90,28),10,ry(s*17))
            m.lens('Jacket / fastener','nickel',(s*94,-85,1478),18,18,13,n=24)
    m.round('Collar / neck','nickel',O,Z,[(1495,63,62),(1534,54,53),(1593,51,49)],36)
    # Curved colour bands on a single formed chest plate, with visible return
    # along each edge. The central white divider follows both arcs.
    for s in (-1,1):
        def surface(u,v,layer,inset):
            w=sin(pi*u)**.73
            edge=1307+36*w+7*u
            rails=[1266,edge,edge+24+9*(1-u),edge+58+23*(1-u)]
            z=mix(rails[layer],rails[layer+1],v)
            x=14+139*u
            if layer==0:x+=8*(1-v)
            y=-139+74*u**3.6-13*w-18*sin(pi*(z-1263)/171)
            return V((x*s,y+inset,z))
        for layer,key in enumerate([b,'white',c]):
            rows=[]
            for j in range(27):
                row=[]
                for k in (0,24):
                    for i in (range(10) if not k else reversed(range(10))):
                        row.append(surface(j/26,i/9,layer,k))
                rows.append(row)
            m.stack('Chest / band',key,rows,2.6,True)
        if ap:m.lens('Jacket / stud','nickel',(s*102,-75,1468),17,17,11,n=20)
    if not ap:m.plate('Jacket / clasp','onyx',[(-9,1344),(9,1344),(6,1318),(-6,1318)],-147,10,2)
    else:
        m.plate('Jacket / enamel','#be5662',[(-25,1456),(0,1319),(25,1456)],-146,11,4)
        for i in range(4):
            m.box('Jacket / stripe','white',(0,-154,1434-23*i),(42-8*i,7,7),2)
            m.box('Jacket / seam','black',(0,-126,1218-46*i),(6,5,24),2)
        for s in (1,-1):
            for i in range(3):
                m.ball('Jacket / badge','gold',(s*145,-89-6*i,1370-i*30),(7,12,18),ry(-s*39))
def wing(m,s):
    # The sliding lug remains on the back rail while the shell opens.
    p=V((s*6,190,1339))
    m.rod('Wing / web','nickel',p,p+V((22*s,47,0)),16,3)
    m.disc('Wing / slide',PINK,p,X,29,21,4)
    # Ladybird wing case, paired seam and raised white inlays.
    rows=[]
    for v in range(22):
        a=radians(-77+155*v/21)
        row=[]
        for depth in (0,18):
            for j in (range(31) if not depth else reversed(range(31))):
                q=radians(114*j/30)
                x=(318-depth)*cos(a)*sin(q)
                y=36+(212-depth)*cos(a)*cos(q)
                z=1339+(185-depth)*sin(a)
                row.append((s*(2+x),y,z))
        rows.append(row)
    m.stack('Wing / rounded case',ROSE,rows,4,True)
    for az,el in [(20,-21),(67,-4),(55,50)]:
        theta=radians(az)
        phi=radians(el)
        p=V((s*(2+318*cos(phi)*sin(theta)),36+212*cos(phi)*cos(theta),1339+185*sin(phi)))
        normal=V((s*cos(phi)*sin(theta)/318,cos(phi)*cos(theta)/212,sin(phi)/185)).normalized()
        m.ball('Wing / nacre','white',p-normal*3,(49,15,50),Y.rotation_difference(normal).to_matrix())
def epaulette(m,s):
    p=V((s*206,0,1452));r=ry(-s*10)
    for mat,w,d,z in [('navy',211,232,0),('white',207,226,23),('silver',200,218,44)]:
        m.block('Shoulder / pauldrons',mat,p+Z*z,(w,d,40),10,r)
    m.ball('Shoulder / rivet','#b74c58',p+V((s*66,0,79)),(21,23,17))


def legs(m,s,ap):
    l=side(s)
    a,b,c=vals(ap)
    q=V((s*92,0,979))
    k=V((s*88,-16,596))
    t=V((s*62,0,142))
    m.bone('Thigh'+l,'Hips',q,k)
    m.round('Thigh / suit',a,q,-Z,[(-54,53,76),(-5,78,98),(65,89,98),(121,91,100),
        (228,78,83),(307,69,71),(371,59,63),(397,53,59),(421,38,43)],40)
    if not ap:
        rings=[]
        for d,w,h in [(-38,76,92),(4,88,101),(96,95,106),(145,95,104),(256,79,84),
                      (351,65,71),(391,61,65)]:
            row=[]
            for j in (0,11):
                for i in (range(23) if not j else reversed(range(23))):
                    u=radians(179*i/22-74)
                    row.append(q+V((s*((w-j)*cos(u)+1), (h-j)*sin(u),-d)))
            rings.append(row)
        m.stack('Thigh / guard',ROSE,rings,3,True)
    else:
        m.disc('Thigh / stripe',IND,q-Z*54,Z,94,18,3)
        m.disc('Thigh / piping','white',q-Z*72,Z,95,12,3)
    m.disc('Hip / socket','nickel',q+X*s*81+Z*5,X,56,34,7)
    m.disc('Hip / button','onyx' if not ap else 'white',q+X*s*96+Z*5,X,39,9,2)
    m.bone('Calf'+l,'Thigh'+l,k,t)
    m.lens('Knee / guard',b if ap else a,k,68 if ap else 56,75 if ap else 59,72)
    rings=[]
    for h,w,d in [(-22,62,61),(30,67,68),(126,75,79),(206,67,72),(329,51,53),(406,42,45),(446,40,41)]:
        row=[]
        for j in range(36):
            u=2*pi*j/36
            lip=(31+98*max(-.63,s*cos(u)))*max(0,1-h/150) if not ap else 0
            row.append(k+V((w*cos(u)-s*h*.058,d*sin(u)+h*.04,-h+lip-39)))
        rings.append(row)
    m.stack('Boot / greave',a if ap else ROSE,rings,6,True)
    m.ball('Knee / medallion',IND if ap else 'silver',k+V((s*41 if ap else s*55,-48 if ap else -42,8 if ap else 67)),(31 if ap else 22,15,32 if ap else 23),rz(24*s))
    m.bone('Shoe'+l,'Calf'+l,t,t-Y*152)
    m.disc('Ankle / gaiter',b,t,Z,57,68,12)
    m.disc('Ankle / trim','white' if ap else 'silver',t+Z*31,Z,58,19,4)
    m.round('Shoe / instep',b if ap else 'silver',t-Z*83,-Y,[(-66,38,56),(-40,52,59),
          (3,55,60),(42,54,55),(79,51,45),(123,52,36),(171,47,23),(186,37,17)],32,.74)
    m.round('Shoe / toe',b,t-Z*101,-Y,[(76,55,39),(105,56,39),(132,57,40),
        (178,51,35),(199,43,22),(203,34,13)],32,.74)
    m.box('Shoe / sole',IND if ap else DEEP,t+V((0,-119,-136)),(94,137,12),3,5)
    m.round('Shoe / tread','white' if ap else ROSE,t-Z*116,-Y,[(55,42,26),(104,49,26),
            (154,50,26),(178,45,22),(195,39,18)],28,.78)
    m.box('Shoe / heel',b,t+V((0,34,-113)),(69,55,58),8,8)
    if ap:
        m.round('Shoe / welt','white',t-Z*126,-Y,[(21,46,6),(54,55,6),(99,59,6),
            (144,58,6),(173,54,6),(195,44,6),(201,30,5)],32,.67)
        m.disc('Shoe / piping','white',t-Z*15,Z,62,16)
        m.block('Shoe / stripe','white',t+V((0,-47,-54)),(30,33,108),4,rx(-30))
def arms(m,s,ap):
    l=side(s)
    a,b,c=vals(ap)
    shoulder=V((s*174,-8,1418));elbow=shoulder-Z*228;w=elbow-Z*195
    m.bone('Upper'+l,'Body',shoulder,elbow)
    m.round('Arm / casing',a,shoulder,-Z,[(-59,14,18),(-42,53,55),(-10,66,69),(50,66,68),
            (88,62,62),(144,53,54),(181,49,50),(220,44,47)],36)
    m.disc('Arm / trim','silver' if not ap else IND,shoulder-Z*131,Z,61,16,4)
    m.lens('Elbow / bulb',a,elbow,51,50,51)
    m.bone('Fore'+l,'Upper'+l,elbow,w)
    rows=[]
    for h,r in [(-13,43),(-6,53),(10,58),(52,57),(92,51),(152,43),(185,37)]:
        row=[]
        for j in range(30):
            u=2*pi*j/30
            z=h-(104 if not ap else 14)*max(0,s*cos(u))**4*max(0,1-h/81)
            row.append(elbow+V((r*cos(u),r*sin(u),-z)))
        rows.append(row)
    m.stack('Arm / vambrace',b,rows,5,True)
    m.lens('Elbow / centre','silver',elbow-Y*48,27,15,27,n=24)
    m.disc('Cuff / bracelet','white' if ap else 'silver',w+Z*13,Z,46,33,6)
    if ap:
        # Sweep the two stripes over the tapered bracer. Both V tips
        # follow the wrist direction on the front and return on the back.
        for d,key in [(26,'white'),(42,a),(58,'white')]:
            bands=[]
            for j in range(53):
                u=j*pi/26
                ring=[]
                for t,k in [(0,-7),(0,0),(16,0),(16,-7)]:
                    h=d+t+39*(1-abs(cos(u)))
                    r=60-.118*max(0,h-50)+k
                    ring.append(elbow+V((r*cos(u),r*sin(u),-h)))
                bands.append(ring)
            m.stack('Arm / chevron',key,bands,1.7,True)
    m.bone('Hand'+l,'Fore'+l,w,w-Z*119)
    # Pearl grey fingers stay readable in the high-key setup.
    if not ap:a='#bdc3ce'
    m.round('Hand / glove',a,w,-Z,[(-19,30,27),(4,34,27),(24,41,23),(62,44,20),(71,39,14)],24,.69)
    m.block('Hand / inset',b,w-Y*21-Z*34,(61,13,51),6)
    for j in range(4):
        p=w+V((s*(-29+j*19),0,-60+abs(j-1)))
        q=p+V((s*(-4+j*3),3,-32+j*2))
        u=q+V((s*(-3+j*2),7,-30+j*3))
        m.bone('Finger%d'%j+l,'Hand'+l,p,u,True)
        m.rod('Finger / proximal',a,p,q,10,4)
        m.lens('Finger / joint',a,q,10,10,10,n=12)
        m.rod('Finger / distal',a,q,u,9,5)
        m.lens('Finger / pad',a,u,9,9,9,n=12)
    p=w-s*X*28-Z*23
    q=p+V((-s*27,8,-19));u=q+V((-s*14,11,-24))
    m.rod('Thumb / root',a,p,q,15,5)
    m.rod('Thumb / pad',a,q,u,12,5)
def assemble(m,ap):
    a,b,c=vals(ap)
    m.bone('Hips','Master',Z*969)
    m.round('Hips / shell',b,O,Z,[(858,42,53),(882,93,90),(936,151,120),
                (995,171,132),(1044,159,126),(1082,144,121)],52,.83)
    m.stack('Hips / apron',b,[[(140*cos(pi*j/16)*w, -128+74*cos(pi*j/16)**2+offset,
            z+12*cos(pi*j/16)**2) for offset in (0,48) for j in (range(17) if not offset else reversed(range(17)))]
            for z,w in [(850,.08),(862,.19),(910,.50),(994,1.05),(1030,1.07)]],5,True)
    if not ap:
        m.round('Belt / strap','silver',O,Z,[(1041,147,127),(1046,152,132),(1081,147,131),(1089,143,121)],48,.74)
        m.lens('Belt / surround','chrome',(0,-134,1050),69,24,41)
        m.lens('Belt / enamel','black',(0,-144,1049),61,21,35)
        m.lens('Belt / top','red',(0,-157,1063),55,12,18)
        m.box('Belt / letter','red',(0,-161,1040),(24,15,45),6)
    m.bone('Body','Hips',COL,NECK)
    jacket(m,ap)
    if not ap:
        m.box('Wing / carrier',PINK,(0,139,1339),(113,103,93),11,7)
        m.disc('Wing / track','silver',(0,190,1339),X,18,153,2)
    m.bone('Head','Body',NECK,Z*1762)
    face(m,ap)
    for s in (-1,1):
        l=side(s)
        m.bone('Wing'+l,'Body',(s*6,190,1339),(s*307,36,1339))
        if ap:epaulette(m,s)
        else:wing(m,s)
        legs(m,s,ap)
        arms(m,s,ap)
def build(m):assemble(m,False)


def track(t,keys):
    a,p=keys[0]
    for b,q in keys[1:]:
        if t<=b:
            u=e(t,a,b)
            return [mix(x,y,u) for x,y in zip(p,q)]
        a,p=b,q
    return p

def act(m,t,ap):
    f=lambda a,b:e(t,a,b)
    wave=f(.96,2.27)-f(3.42,4.69)
    sweep=f(4.03,5.61)-f(7.39,8.88)
    waist=f(8.38,9.91)
    nod=bump(t,6.09,7.28)
    swivel=-11*bump(t,.47,2.6)+9*bump(t,3.24,5.45)-13*bump(t,5.46,8.17)
    chest=rz(swivel)@rx(9*nod-2*sweep)
    m.move('Body',rot=chest)
    m.move('Head',rot=rz(-swivel*1.27-16*bump(t,.35,1.84)+14*bump(t,3.63,5.22))@rx(-3*wave+9*nod)@ry(6*wave))
    rest=(20,-9,7,-22,3,-21,-38)
    hip=(44,-11,-50,-38,-60,-9,3)
    opened=(57,-6,136,-28,119,-8,-92)
    for s in (-1,1):
        l=side(s)
        if not ap:
            # The shells slide slightly apart to clear their raised centre rims.
            m.move('Wing'+l,V((s*50,7,4))*sweep,ry(-19*s*sweep)@rz(47*s*sweep))
            m.move('Probe'+l,rot=ry(s*(3*sin(13*t)*wave+7*nod)))
        m.move('Shoe'+l,rot=rz(s*(18 if s<0 else 6)))
        if s<0:
            hi=(100,-34,-136,-21,-116,-8,123) if ap else (65,-11,162,-32,182+15*sin(10*t),-6,175)
            offer=(72,-10,102,-19,96,-6,-90) if ap else opened
            movement=[(0,rest),(.97,rest),(1.64,(52,-21,98 if not ap else -90,-64,94 if not ap else -100,-58,86)),
                      (2.24,hi),(3.48,hi),(4.04,(48,-19,31,-70,16,-65,16)),
                      (5.36,offer),(7.49,offer),(8.39,(45,-11,12,-57,5,-42,-27)),(9.65,hip)]
        else:
            movement=[(0,rest),(.44,rest),(1.97,hip),(3.82,hip),
                      (4.63,(55,-9,51,-69,52,-51,-51)),(5.58,hip if ap else opened),
                      (7.34,hip if ap else opened),(8.15,(43,-11,19,-51,8,-45,-22)),(9.38,hip)]
        u,v,r,p,x,y,z=track(t,movement)
        upper=ry(-s*u)@rx(v)
        fore=ry(-s*r)@rx(p)
        palm=ry(-s*x)@rx(y)@rz(s*z)
        m.move('Upper'+l,rot=upper)
        m.move('Fore'+l,rot=upper.transposed()@fore)
        m.move('Hand'+l,rot=fore.transposed()@palm)
        for i in range(4):
            curl=13*(1-waist)+7*bump(t,.36,.91)-wave*9-sweep*7
            m.move('Finger%d'%i+l,rot=ry(s*(1.5-i)*6*(sweep+(0 if ap else wave)))@rx(curl))
def pose(m,t):act(m,t,False)
def camera_angles(t):
    return 21-32*e(t,0,3.71)-335*e(t,3.75,9.82),5+9*bump(t,4.13,9.06)

