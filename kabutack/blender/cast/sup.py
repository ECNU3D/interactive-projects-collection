"""Denden Roller. Spinning annular tread, cockpit, mirrored stalks and folding dolly."""
from fleet import *
H=Z*735
AX=V((0,449,367)); SMALL=V((0,816,116))
CHAPTERS=[(0,'驻车'),(.53,'探头'),(1.45,'左右观察'),(3.03,'升起天线'),(3.98,'收起支轮'),
          (4.96,'滚轮启动'),(7.58,'减速'),(8.62,'支轮复位'),(9.34,'眨眼')]
def arc(m,label,key,lo,hi,profile,bevel=1,samples=48):
    rings=[]
    for j in range(samples+1):
        n=rx(mix(lo,hi,j/samples))@Z
        rings.append([H+X*x+n*r for x,r in profile])
    m.stack(label,key,rings,bevel,True)
def tire(m):
    arc(m,'Tyre / core','rubber',0,360,[(-196,558),(-207,579),(-208,671),(-185,715),(-152,729),
                                        (152,729),(185,715),(208,671),(207,579),(196,558)],0,128)
    for s in (1,-1):
        arc(m,'Tyre / rolled lip','black',0,360,[(s*x,r) for x,r in
              [(205,574),(211,580),(211,661),(206,675),(202,674),(202,579)]],0,112)
        for j in range(27):
            a=j*360/27
            arc(m,'Tyre / tread','rubber',a+.24,a+360/27-.24,[(s*x,r) for x,r in
                [(4,703),(4,735),(146,735),(166,730),(189,711),(200,691),(191,688),(156,703)]],2.8,5)
    for i in range(18):
        a=i*20
        for s in (-1,1):
            m.disc('Tyre / pin','onyx',H+s*X*209+rx(a)@Z*627,X,11,5,1)
def cage(m):
    arc(m,'Rim / inner hoop','red',0,360,[(-189,566),(-189,534),(-166,516),(166,516),(189,534),(189,566)],0,124)
    for s in (1,-1):
        arc(m,'Rim / polish','darkred',0,360,[(s*193,549),(s*202,556),(s*202,570),(s*191,573)],0,104)
    arc(m,'Bridge / mudguard','red',-51,109,[(-73,747),(-73,781),(-65,788),(65,788),(73,781),(73,747)],3,80)
    for a in [-40,-21,24,53]:
        m.block('Bridge / seam','darkred',H+rx(a)@Z*788,(136,5,3),1,rx(a))
    m.block('Bridge / sensor','red',H+rx(62)@Z*801,(164,59,49),8,rx(62))
    m.block('Bridge / sensor lens','glass',H+rx(62)@Z*827,(129,35,6),3,rx(62))
    m.box('Bridge / base','red',(0,-724,461),(156,177,126),22)
    m.box('Receiver / foot','red',(0,0,1528),(170,212,61),11)
    m.box('Receiver / strip','silver',(0,0,1617),(281,85,117),12)
    m.box('Receiver / casing','red',(0,0,1603),(272,333,142),39,23)
    for sign in (-1,1):
        m.box('Receiver / plate','nickel',(0,158*sign,1601),(214,39,107),13,11)
        m.box('Receiver / panel','navy',(0,178*sign,1600),(168,12,83),8)
        for s in (-1,1):
            m.disc('Receiver / rim','chrome',(46*s,186*sign,1600),Y,34,17,5)
            m.disc('Receiver / lamp','blue' if sign==-1 else 'white',(46*s,195*sign,1600),Y,27,10,4)
        m.bone('Aerial'+side(sign),'Frame',(123*sign,56,1593))
        p=V((123*sign,56,1593))
        q=p+V((84*sign,173,111))
        m.rod('Receiver / base','red',p,p.lerp(q,.58),32,5)
        m.rod('Receiver / antenna','chrome',p.lerp(q,.54),q,15)
        m.lens('Receiver / tip','red',q,26,26,26)
        m.b='Frame'
def seat(m):
    m.box('Seat / support','red',(0,332,462),(406,285,431),49,28)
    m.block('Seat / backrest','black',(0,226,542),(396,110,338),26,rx(-16))
    m.box('Seat / cushion','black',(0,87,426),(341,302,92),34,14)
    m.box('Seat / deck','red',(0,64,340),(316,318,141),31)
    m.box('Seat / dashboard','red',(0,-425,494),(392,179,421),58,38)
    m.block('Seat / panel','onyx',(0,-344,635),(298,54,167),16,rx(-19))
    m.block('Seat / display','ice',(0,-314,643),(252,9,111),5,rx(-19))
    for j in range(4):
        m.box('Seat / key','silver',(45*j-68,-303,568),(32,28,13),4)
    for s in (-1,1):
        m.box('Seat / footwell','nickel',(s*167,0,241),(93,349,72),15)
        for i in (-1,0,1):
            m.disc('Seat / roller','silver',(s*192,101*i,242),X,43,63,6)
            m.block('Seat / groove','black',(s*224,101*i,242),(4,9,57),1,rx(25))
        p=V((s*158,-425,594));q=V((s*241,-195,683))
        m.rod('Steer / handle','chrome',p,q,15)
        m.rod('Steer / grip','rubber',q-s*X*13,q+s*X*104,27,5)
        m.disc('Steer / plug','black',q+s*X*101,X,32,18,4)
def shell(m):
    m.box('Face / cowling','red',(0,-658,420),(621,434,249),46,43)
    m.block('Face / bumper','silver',(0,-867,429),(641,124,185),27,rx(13))
    for s in (-1,1):
        m.block('Face / grille','glass',(s*203,-928,411),(174,26,103),12,rx(13))
        for h in (-1,0,1):
            m.block('Face / slat','black',(s*203,-943-7*h,409+29*h),(155,12,13),3,rx(13))
        m.box('Face / reflector','yellow',(s*309,-698,440),(7,109,32),2)
        m.disc('Face / plug','chrome',(s*312,-549,445),X,18,7,1)
    m.block('Face / light','blue',(0,-941,446),(151,12,39),3,rx(13))
    for i in range(4):
        m.block('Face / vent','rubber',(-55+37*i,-925,375),(22,12,53),2,rx(13))
    m.box('Tail / bracket','red',(0,512,512),(449,397,293),56,28)
    for s in (-1,1):
        outline=[(302,382),(259,411),(283,653),(500,721),(713,538),(534,362),(396,357)]
        rows=[[(s*x,y,z) for y,z in outline] for x in (185,312)]
        m.stack('Tail / fairing','red',rows,23)
        rows=[[(s*x,461+.85*(y-461),523+.83*(z-523)) for y,z in outline] for x in (302,326)]
        m.stack('Tail / plate','silver',rows,10)
        for i in range(3):
            m.block('Tail / slot','black',(s*326,350+44*i,532+11*i),(12,26,112),4,rx(-9))
        p=V((s*215,539,612));q=V((s*274,1084,1193))
        u=(q-p).normalized()
        m.round('Tail / swept fin','red',p,u,[(-80,57,76),(0,82,92),(311,85,98),(507,85,102),
                        (659,89,128),(748,89,145),(788,86,143),(843,72,114)],32,.55)
        m.round('Tail / end cap','silver',q,u,[(-17,85,146),(41,82,134),(63,69,122)],32,.53)
        for j in (-1,1):
            a=q+u*65+V((0,-u.z,u.y))*j*54
            m.disc('Tail / inlet','chrome',a,u,45,10,2)
            m.disc('Tail / port','black',a+u*6,u,32,12,3)
            m.disc('Tail / iris','nickel',a+u*13,u,17,8,2)
def build(m):
    m.bone('Frame','Master',H)
    seat(m);shell(m);cage(m)
    m.bone('Wheel','Frame',H)
    tire(m)
    m.bone('Strut','Frame',AX)
    for s in (-1,1):
        p=AX+X*(s*236);q=SMALL+X*(s*204)
        m.disc('Support / pin','silver',p,X,80,138,7)
        m.disc('Support / cover','chrome',p+s*X*71,X,56,9,4)
        m.rod('Support / link','silver',p,q,48,9)
        m.rod('Support / piston','chrome',p.lerp(q,.4),p.lerp(q,.65),58,5)
        m.disc('Support / hub','nickel',q,X,84,131,8)
    m.bone('Roller','Strut',SMALL)
    m.disc('Roller / tyre','rubber',SMALL,X,116,311,19)
    for s in (-1,1):
        l='Eye'+side(s)
        p=V((s*207,-742,548));q=p+V((s*103,-69,312))
        m.bone(l,'Frame',p,q)
        m.disc('Stalk / ball','red',p,X,55,128,12)
        m.link('Stalk / tube','red',p,q,60,38)
        m.bone('Pod'+side(s),l,q)
        m.round('Eye / shell','red',q,-Y,[(-111,12,12),(-97,41,41),(-60,65,65),
                   (-16,79,79),(41,84,84),(70,81,81)],42)
        m.disc('Eye / trim','silver',q-Y*77,Y,83,45,7)
        m.lens('Eye / lens','white',q-Y*98,77,25,76)
        m.bone('Pupil'+side(s),'Pod'+side(s),q-Y*119)
        m.lens('Eye / pupil','pupil',q-Y*120,44,8,51)
        m.lens('Eye / glint','glint',q+V((-12,-128,16)),12,3,14)
        m.lens('Eye / point','white',q+V((11,-129,-15)),6,2,6,n=18)
def pose(m,t):
    def f(a,b):return e(t,a,b)
    gaze=bump(t,1.28,2.31)-bump(t,2.31,3.45)
    roll=f(4.96,8.52)
    up=f(3.98,4.92)-f(8.62,9.49)
    m.move('Wheel',rot=rx(910*roll))
    m.move('Strut',rot=rx(22*up))
    m.move('Roller',rot=rx(703*roll))
    for s in (1,-1):
        l=side(s)
        alpha=(1-f(.53,1.36))*(46 if s>0 else 25)+7*bump(t,4,5.7)+6*bump(t,7.64,8.91)
        beta=7*s*sin(6*t)*(f(4.4,5.3)-f(7.65,8.54))
        m.move('Eye'+l,rot=ry(s*alpha+beta))
        m.move('Pod'+l,rot=ry(-s*alpha-beta)@rz(23*gaze)@rx(6*bump(t,2.1,3.15)))
        m.move('Pupil'+l,X*10*gaze,scale=1-.94*(bump(t,1.04,1.32)+bump(t,9.34,9.64)))
        m.move('Aerial'+l,rot=rx(29*(1-f(3.03,3.72))-6*bump(t,3.59,3.87)))
def camera_angles(t):
    return 35-43*e(t,.22,2.72)+115*e(t,2.9,5.2)+139*e(t,5.2,7.41)+96*e(t,7.41,10),9+5*bump(t,2.7,7.8)

