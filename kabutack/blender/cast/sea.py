"""Sea Gaia. Pearl mantle, paired fins, and a trailing chain of jointed tendrils."""
from fleet import *
from .special import blade,gem
CHAPTERS=[(0,'立姿'),(1.8,'鳍片展开'),(3.3,'触腕伸出'),(5.1,'游动'),(6.6,'转身'),(8.4,'触腕回收'),(9.6,'归位')]
pearl='#aab2d5';rim='#7778aa';shade='#41466a';mist='#bccade';blue='#6d89bd'
def button(m,x,y,z,r=11):
    m.disc('Trim | socket','nickel',(x,y,z),Y,r*1.39,9,2)
    m.disc('Trim | ring','gold',(x,y-5,z),Y,r*1.09,6,2)
    m.disc('Trim | jewel',shade,(x,y-9,z),Y,r*.72,7,2)
def body(m):
    m.bone('Hip','Master',Z*905,Z*1055)
    m.round('Pelvis | hip shell',pearl,O,Z,[(775,88,105),(856,162,126),(951,168,141),(1032,143,127)],56,.77)
    m.round('Waist | bead','gold',O,Z,[(952,153,141),(965,170,147),(986,171,151),(993,153,140)],40,.8)
    m.round('Waist | collar','white',O,Z,[(966,157,144),(977,166,154),(986,165,150)],40,.81)
    m.bone('Trunk','Hip',Z*990,Z*1460)
    m.round('Bodice | shell',pearl,O,Z,[(971,127,113),(1006,132,130),(1087,122,136),(1255,182,170),
            (1377,220,169),(1465,213,148),(1522,125,103)],48,.75)
    m.round('Back | lining',mist,(0,99,0),Z,[(1057,71,32),(1160,123,55),(1377,178,86),
              (1468,164,61),(1491,111,50)],48,.85)
    m.disc('Neck | bearing','chrome',Z*1523,Z,79,139,6)
    m.disc('Neck | ring','gold',Z*1508,Z,99,15,4)
    m.plate('Chest | heart',rim,[(-34,1430),(0,1501),(34,1430),(0,1386)],-162,32,4)
    gem(m,0,-185,1408,20,'aqua')
    m.block('Chest | bar','gold',(0,-179,1312),(76,21,22),4)
    for i in range(3):button(m,0,-177+5*i,1263-i*61,10)
    m.plate('Waist | peak','white',[(-123,1000),(-47,1041),(0,1075),(55,1041),(123,1000),(0,981)],-132,39,6)
    gem(m,0,-151,1034,21,rim)
    for s in (-1,1):
        m.b='Hip'
        m.disc('Hip | pin','silver',(s*117,0,863),X,92,126,4)
        m.b='Trunk'
        blade(m,'Bodice | arch',mist,[(s*x,y,z) for x,y,z in [(48,-164,1480),(191,-126,1437),(186,-152,1341),
               (106,-175,1093),(126,-191,1377)]])
        m.rod('Chest | edge','nickel',(s*53,-174,1479),(s*124,-174,1403),6)
        for i in range(4):button(m,s*(166-18*i),-163,1330-73*i,8)
        m.plate('Chest | collar','silver',[(0,1500),(108,1544),(135,1527),(0,1483)],-98,83,5,s)
        m.bone('Flap'+side(s),'Hip',(s*120,0,948))
        blade(m,'Skirt | outer fin','silver',[(s*x,y,z) for x,y,z in [(108,-139,945),(159,-79,972),(256,5,627),
                        (134,-124,714),(184,-161,812)]],5)
        m.rod('Skirt | edge','chrome',(s*153,-80,951),(s*252,0,625),8)
        for j in range(3):button(m,s*(159+14*j),-151+j*9,885-j*47,7)

def mask(m):
    m.bone('Head','Trunk',Z*1540,Z*1762)
    m.round('Mask | dome','silver',O,Z,[(1514,48,65),(1545,80,98),(1647,123,120),
              (1712,112,108),(1776,65,85)],46,.74)
    m.plate('Mask | veil','white',[(-88,1654),(0,1697),(88,1654),(82,1590),(0,1513),(-81,1590)],-100,65,8)
    m.plate('Mask | smile',shade,[(-47,1584),(0,1572),(47,1584),(0,1554)],-137,10,4)
    m.plate('Mask | chin','silver',[(-37,1555),(0,1543),(37,1555),(0,1514)],-116,26,3)
    m.bone('Mantle','Head',Z*1684,Z*1922)
    m.round('Mantle | bonnet',pearl,O,Z,[(1664,137,124),(1740,136,124),(1834,73,81),(1966,6,14)],48,.86)
    for s in (-1,1):
        def plate(n,k,pts,d,w=27):m.plate(n,k,pts,d,w,5,s)
        blade(m,'Mantle | spearhead',mist,[(s*x,y,z) for x,y,z in [
            (0,-6,1969),(201,-3,1651),(122,-44,1587),(43,-112,1733),(95,-167,1748)]])
        blade(m,'Mantle | stripe','silver',[(s*x,y,z) for x,y,z in [
            (0,-15,1954),(166,-60,1685),(123,-101,1671),(74,-148,1781)]],2)
        plate('Mask | brow',pearl,[(0,1820),(107,1705),(88,1664),(0,1629)],-123)
        plate('Mask | eye',shade,[(14,1642),(97,1688),(73,1623),(29,1619)],-138,21)
        plate('Mask | eye slit','ice',[(28,1639),(78,1664),(58,1631)],-151,8)
        m.rod('Mask | edge','gold',(s*81,-139,1622),(s*31,-119,1561),6)
        m.disc('Mask | ear','chrome',(s*109,0,1613),X,42,30,4)
    gem(m,0,-146,1712,17,blue)
    blade(m,'Mask | bridge','white',[(0,-148,1682),(23,-149,1626),(0,-131,1593),(-23,-149,1626),(0,-183,1621)])
def leg(m,s):
    q=side(s);H=V((s*76,0,866));K=V((s*59,-18,495));A=V((s*64,6,113))
    m.bone('Leg'+q,'Hip',H,K)
    m.round('Thigh | pearl shell',pearl,K,H-K,[(-33,39,53),(31,56,81),(167,70,111),
            (243,76,112),(331,79,101),(398,65,96)],42,.76)
    m.plate('Thigh | inlay','white',[(27,930),(103,947),(119,783),(78,582),(51,671)],-89,46,9,s)
    for j in range(3):button(m,s*(41+18*j),-120,880-45*j,11)
    m.ball('Knee | bearing','silver',K,(57,69,65))
    m.bone('Boot'+q,'Leg'+q,K,A)
    m.round('Boot | gaiter','white',A,K-A,[(-64,60,68),(28,52,63),(112,56,68),
              (245,62,95),(321,61,78),(387,55,63)],44,.93)
    gem(m,s*59,-95,502,31,'ice')
    m.plate('Boot | shin',pearl,[(24,453),(102,447),(77,169),(52,138)],-74,34,8,s)
    for i in range(4):button(m,s*64,-99,418-i*59,8)
    m.block('Foot | rubber pad','nickel',(s*81,-42,25),(131,285,49),18,rz(s*8))
    m.ball('Foot | slipper','white',(s*83,-52,68),(72,150,56))
    m.disc('Foot | trim','gold',(s*64,0,113),Z,62,12,2)
def arm(m,s):
    q=side(s);A=V((s*217,0,1415));B=V((s*329,0,1170));C=V((s*481,-66,1014))
    m.bone('Arm'+q,'Trunk',A,B)
    m.link('Arm | core',shade,A,B,67,62)
    m.link('Arm | lining','ice',A+X*s*19,B+X*s*12,57,43)
    m.disc('Arm | lower edge','silver',B.lerp(A,.28),A-B,72,18,4)
    m.ball('Arm | cover','silver',A,(117,123,111))
    m.bone('Fin'+q,'Arm'+q,A)
    blade(m,'Fin | scallop','silver',[(s*x,y,z) for x,y,z in [(115,-47,1445),(269,-72,1526),(327,-16,1496),
          (381,-21,1328),(265,-138,1380),(172,-109,1372),(235,-158,1454)]])
    m.plate('Fin | edge',pearl,[(271,1503),(327,1481),(373,1352),(306,1409)],-74,46,6,s)
    m.rod('Fin | piping',rim,(s*274,-96,1521),(s*193,-153,1464),5)
    button(m,s*235,-162,1443,13)
    m.bone('Fore'+q,'Arm'+q,B,C)
    m.ball('Elbow | bearing',pearl,B,(76,75,77))
    m.link('Arm | bracer',mist,B,C,71,47)
    m.disc('Arm | clasp','gold',C,C-B,51,14,3)
    m.bone('Hand'+q,'Fore'+q,C,C+V((s*109,-15,-107)))
    m.ball('Hand | shell','silver',C+V((s*41,-4,-29)),(63,43,52),ry(44*s))
    for i in range(4):
        p=C+V((s*(62+18*i),-18,(-73+16*i)))
        stem='Tendril'+str(i)
        for j,length in enumerate((45,33,22)):
            tip=p+V((s*(.41+.18*i),0,-.76)).normalized()*length
            m.bone(stem+'.'+str(j)+q,stem+'.'+str(j-1)+q if j else 'Hand'+q,p,tip,True)
            m.ball('Tendril | swivel','silver',p,(11,12,11))
            m.rod('Tendril | shell','nickel',p,tip,12-j,4)
            m.disc('Tendril | trim','gold',p.lerp(tip,.21),p-tip,13-j,4,1)
            if j==2:m.ball('Tendril | tip','white',tip,(11,12,11))
            p=tip
    m.b='Hand'+q
    m.rod('Hand | thumb','nickel',C+X*(75*s),C+V((124*s,-21,8)),17,7)
def build(m):
    body(m);mask(m)
    for s in (-1,1):arm(m,s);leg(m,s)
def pose(m,t):
    unfurl=e(t,1.36,3.35)-e(t,7.45,9.4)
    swim=e(t,2.35,4.1)-e(t,7.2,9.51)
    tr=e(t,5.52,7.67)
    m.lift=134*swim+52*bump(t,4.4,7.2)
    m.move('Hip',rot=rz(-8*bump(t,.12,1.62)+24*tr)@rx(17*swim))
    m.move('Trunk',rot=rz(19*bump(t,1.36,3.78)-21*bump(t,5.42,8.92)))
    m.move('Head',rot=rx(-9*swim+8*bump(t,.2,1.7))@rz(19*bump(t,.24,1.76)-22*tr))
    for s in (-1,1):
        l=side(s)
        follow=sin(t*4.45+s*.8)*swim
        m.move('Flap'+l,rot=ry(-s*17*swim))
        m.move('Leg'+l,rot=ry(-s*(9*swim+4*tr))@rx((10+s*16)*swim))
        m.move('Boot'+l,rot=ry(s*4*tr)@rx(9*swim))
        m.move('Arm'+l,rot=ry(-s*(28*unfurl+9*follow+9*s*tr))@rx(-18*swim-s*16*tr))
        m.move('Fin'+l,rot=ry(-s*28*unfurl))
        m.move('Fore'+l,rot=rx(-36*swim-8*follow-16*tr))
        m.move('Hand'+l,rot=ry(-s*(27*unfurl+11*follow))@rx(-17*swim))
        for j in range(3):
            for i in range(4):
                u=sin(5.1*t-.52*j+.35*i)*swim
                m.move('Tendril'+str(i)+'.'+str(j)+l,rot=ry(s*((i-1.5)*5*unfurl+7*u))@rx(13*u+8*tr))
def camera_angles(t):
    return -18+57*e(t,0,3.6)+248*e(t,3.6,7.8)+73*e(t,7.8,10),8+11*bump(t,3.4,8.1)

