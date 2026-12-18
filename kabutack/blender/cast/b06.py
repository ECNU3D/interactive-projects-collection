"""Dangoron. The body is assembled around the through-axle of the closed wheel."""
from math import sin,cos,pi,radians,sqrt
from mathutils import Vector as V, Matrix as Mat
from b02.shell02 import X,Y,Z,side,signpow

def tread(m, label, lo,hi,R=525,inner=450,a=-263,b=263,mat='black',edge=9):
    # Circular segments with chamfered sides and a recessed shadow line.
    steps=max(3,int((hi-lo)/3))
    rings=[]
    for i in range(steps+1):
        t=radians(lo+(hi-lo)*i/steps)
        n=Z*cos(t)-Y*sin(t)
        rings.append([X*x+n*r for x,r in ((a,inner+8),(a,R-27),(a+10,R-10),(a+26,R),
                      (b-26,R),(b-10,R-10),(b,R-27),(b,inner+8),(b-8,inner),(a+8,inner))])
    m.stack(label,mat,rings,edge,True)

def dome(m,s):
    n=X*s
    # The shield remains a mechanical cup. A steel socket runs into the cuff.
    m.round('Shield | inner cup','rubber',O,n,[(-76,63,63),(-70,120,120),(-44,199,199),
            (-12,288,288),(-10,312,312),(23,314,314)],64)
    m.disc('Shield | retracting spindle','steel',n*-102,n,48,167,4)
    m.disc('Shield | spring retainer','line',n*-73,n,105,30,8)
    for t in (-89,-118,-153):
        m.disc('Shield | collar','nickel',n*t,n,62,13,4)
    m.ring('Shield | inner rolled bead','onyx',n*-15,n,272,9)
    m.disc('Shield | shock ring','red',O,n,320,44,9)
    m.round('Shield | lathed face','dish',O,n,[(14,307,307),(21,307,307),
            (32,297,297),(52,277,277),(78,243,243),(99,206,206),(116,166,166),
            (125,131,131),(129,116,116),(128,110,110),(119,104,104),(110,98,98),(102,82,82)],80)
    m.ring('Shield | rolled edge','darkred',n*20,n,307,4)
    m.ring('Shield | pressed recess','steel',n*125,n,108,3.8)
    m.disc('Shield | socket bed','line',n*106,n,90,10,4)
    m.ring('Shield | spindle ring','nickel',n*113,n,87,4)
    m.round('Shield | brass spindle','hub',n*107,n,
            [(0,79,79),(7,78,78),(28,65,65),(38,52,52),(46,30,30),(47,12,12)],48)
    m.disc('Shield | aperture','line',n*154,n,10,3)
    m.ring('Shield | bore edge','hub',n*155,n,10,2)
    for j in range(8):
        t=pi*j/4
        q=Y*cos(t)+Z*sin(t)
        w=Y*sin(t)-Z*cos(t)
        rows=[]
        for x,r,d in [(-20,347,21),(0,353,21),(25,340,18),(59,291,15),(86,252,11)]:
            rows.append([n*x+q*(r+dr)+w*dw for dr,dw in ((-25,-d),(-25,d),(8,d),(8,-d))])
        m.stack('Shield | cast red rib','vermilion',rows,6)
        m.disc('Shield | backing fastener','steel',n*-19+q*295,n,11,10,3)
        m.rod('Shield | socket web','onyx',n*-66+q*90,n*-11+q*270,9)

def helmet(m):
    m.disc('Neck | rotating bearing','rubber',(0,0,-161),Z,100,135,10)
    for i in range(4):
        m.disc('Neck | gasket','onyx',Z*(-132-i*17),Z,103,13,4)
    m.round('Head | upper shell','red',O,Z,[(-123,82,85),(-112,102,96),(-73,119,112),
          (-32,129,130),(23,133,136),(61,127,126),(92,112,108),(121,88,83),
          (137,62,55),(145,36,32),(148,9,9)],56,.87)
    for z,r,w in [(72,122,2.4),(-64,120,2.8),(-96,110,3.1)]:
        m.tube('Head | split line','oxblood',[(r*sin(i*pi/40),-r*.97*cos(i*pi/40),z) for i in range(-39,41)],w)
    m.lens('Brow | escutcheon','steel',(0,-120,51),50,24,53)
    m.lens('Brow | forehead boss','nickel',(0,-127,55),46,24,46)
    m.plate('Sight | dark gasket','line',[(0,6),(-108,31),(-94,-13),(-25,-36),
             (0,-28),(25,-36),(94,-13),(108,31)],-122,26,5)
    for s in (-1,1):
        a=X*s
        m.disc('Ear | bearing','steel',a*117,a,63,28,6)
        m.disc('Ear | alloy cap','silver',a*132,a,55,13,4)
        m.disc('Ear | open boss','line',a*139,a,34,5,2)
        m.disc('Ear | inner ring','chrome',a*142,a,27,8,2)
        for i in range(10):
            q=rx(i*36)@Z
            m.block('Ear | fan tooth','nickel',a*136+q*54,(12,13,15),3,rx(i*36))
        # Wrap a tinted visor around the muzzle instead of a flat decal.
        rows=[]
        for x,y,lo,hi in [(0,-147,-24,7),(32,-146,-28,15),(70,-136,-22,23),(98,-120,-10,25),(117,-86,1,21)]:
            rows.append([(s*x,y+dy,z) for dy,z in ((0,lo),(0,hi),(19,hi),(19,lo))])
        m.stack('Sight | green glass','visor',rows,3,True)
        m.tube('Sight | alloy brow','nickel',[(0,-155,9),(s*26,-154,15),(s*65,-147,26),
               (s*99,-126,34),(s*114,-97,33),(s*130,-61,8)],9)
        m.tube('Aerial | stem','silver',[(0,-166,15),(s*88,-137,41),(s*147,-113,167)],8.5)
        for f in (.05,.12,.68,.76,.84,.92):
            p=V((s*88,-137,41));tip=V((s*147,-113,167))
            m.rod('Aerial | coupling','steel' if f in (.12,.76,.92) else 'chrome',p.lerp(tip,f),p.lerp(tip,f+.061),11.5)
        m.plate('Face | jaw wing','vermilion',[(48,-37),(100,-14),(114,-35),(107,-104),(55,-119)],-104,56,9,s)
        for z in (-56,-93):
            m.tube('Face | cheek louvre','oxblood',[(s*53,-136,z),(s*90,-133,z+1),(s*114,-105,z+11),(s*124,-38,z+26)],3.6)
    m.lens('Aerial | gold joint','gold',(0,-169,6),10,8,10)
    m.plate('Jaw | intake','line',[(-54,-40),(-33,-28),(0,-21),(33,-28),(54,-40),(42,-121),(-42,-121)],-141,42,6)
    for i in range(7):
        z=-33-i*14.3
        y=-167+i*.8
        m.tube('Jaw | vent','nickel',[(-49+i*1.2,y+20,z-5),(-40,y+5,z-2),(0,y,z+4),(40,y+5,z-2),(49-i*1.2,y+20,z-5)],6.3)
    m.box('Jaw | chin','silver',(0,-140,-126),(82,53,20),7)

def trunk(m):
    # Faceted chest with a stepped red keystone and a distinct lower bumper.
    levels=[(-166,191,125),(-139,239,162),(-102,261,183),(-66,262,182),
            (-46,273,195),(52,273,195),(124,248,151),(157,224,114)]
    def body_ring(z,w,d):
        return [(x,y,z) for x,y in [(-w+65,-d),(w-65,-d),(w,-d+60),(w,87),(w-55,148),(-w+55,148),(-w,87),(-w,-d+60)]]
    m.stack('Chest | octagonal shell','ceramic',[body_ring(*p) for p in levels],13)
    for z,w,d in [(-170,202,134),(-187,189,124)]:
        m.stack('Chest | lower rim','red',[body_ring(z,w,d),body_ring(z+23,w+11,d+10)],7)
    m.stack('Chest | enamel badge plate','vermilion',
        [[(-95,-d+11,z),(95,-d+11,z),(95,-d-9,z),(-95,-d-9,z)]
         for z,w,d in levels[3:]],4)
    m.box('Chest | badge seam','oxblood',(0,-173,106),(4,14,83),1)
    for s in (-1,1):
        m.stack('Chest | raised orange strap','vermilion',[
            [(x*s,y,z) for y,z in ((-180,18),(-179,81),(-142,153),(-102,178),(10,178),(36,137),(44,14))]
            for x in (157,193)],8)
        m.disc('Chest | collar stud','steel',(s*195,-62,164),Z,11,14,3)
        m.block('Chest | lower slot','line',(s*133,-182,-94),(85,6,8),3)
        m.disc('Chest | ball socket','line',X*245*s+Z*71,X,117,62,5)
        m.disc('Chest | shoulder bushing','steel',X*272*s+Z*71,X,105,24,6)
    for i in range(6):
        m.tube('Chest | emblem','line',[(39*sin(t),-205,5+37*cos(t)) for t in ((i+.08)*pi/3,(i+.92)*pi/3)],5)
    m.tube('Chest | slash','line',[(-22,-206,-10),(23,-206,18)],4.7)
    m.round('Abs | bellows','rubber',O,Z,[(-306,163,135),(-289,177,150),(-180,181,151),(-145,173,158)],48,.75)
    for i in range(3):
        z=-213-i*32
        m.round('Abs | sealing lip','red',O,Z,[(z-6,171,145),(z-5,184,155),(z+6,184,155),(z+7,169,143)],48,.75)

def pelvis(m):
    m.round('Waist | girdle','black',(0,0,0),Z,[(-143,55,94),(-113,123,123),(-41,212,143),
            (-26,228,145),(21,227,143),(68,204,131)],44,.59)
    m.plate('Waist | tab','black',[(-112,35),(-53,-145),(0,-165),(53,-145),(112,35)],-118,65,7)
    for s in (-1,1):
        m.disc('Waist | pivot','steel',X*s*215,X,55,30,4)
        m.disc('Waist | cap','nickel',X*s*232,X,40,12,4)
    for i,(r,y,mat) in enumerate([(73,-145,'black'),(60,-161,'chrome'),(56,-165,'line')]):
        m.disc('Waist | seal',mat,(0,y,0),Y,r,21,4)
    m.lens('Waist | green core','green',(0,-176,0),54,24,54)


def rimface(m):
    tread(m,'Mask | casing',54.8,125.2,489,370,mat='ceramic')
    m.plate('Mask | gasket','line',[(-217,132),(0,113),(217,132),(217,-112),(0,-138),(-217,-112)],-488,42,10)
    m.plate('Mask | red lightbox','red',[(-206,121),(0,85),(206,121),(206,-101),(0,-125),(-206,-101)],-505,12,5)
    for s in (-1,1):
        m.lens('Eye | porcelain','white',(s*91,-511,6),80,6,99)
        m.lens('Eye | pupil','pupil',(s*79,-517,9),47,4,65)
        m.lens('Eye | key light','glint',(s*63,-520,30),14,2,23)
        m.lens('Eye | glimmer','glint',(s*90,-520,-18),8,2,8,n=20)
        m.block('Mask | temple','ceramic',(s*236,-429,0),(64,150,347),16)
        m.block('Mask | seam','line',(s*227,-503,-9),(32,12,193),6)
        m.plate('Mask | cheek chamfer','ceramic',[(204,147),(252,134),(246,-131),(201,-143)],-486,54,11,s)
    m.plate('Mask | visor','ceramic',[(-211,119),(0,80),(211,119),(211,226),(-211,226)],-457,158,11)
    m.plate('Mask | jaw','ceramic',[(-211,-85),(0,-116),(211,-85),(211,-226),(-211,-226)],-457,158,11)
    for z in (183,228):
        m.box('Mask | brow vent','line',(0,-529,z),(404,7,24),4)
        m.block('Mask | upper brow','gunmetal',(0,-521,z+14),(408,41,24),5,rx(-11))
    for z in (-233,250):
        m.box('Mask | rolled edge','ceramic',(0,-430,z),(404,120,29),7)

def face_parts(m):
    for s in (-1,1):
        m.b='Lid'+side(s)
        # A sliding white eyelid changes the expression, just before the rim shuts.
        m.plate('Eye | lid','white',[(15,6),(164,48),(153,70),(135,88),(111,99),(83,101),(50,95),(29,75),(17,40)],-524,5,2,s)
        m.tube('Eye | frown','line',[(s*15,-527,6),(s*164,-527,48)],2.7)
    for title,s,a,b in [('Shutter',1,54.6,90),('Chin',-1,90,125.4)]:
        m.b=title
        tread(m,'Mask | sliding shell',a,b,525,494,mat='ceramic',edge=5)
        for i in (-1,1):
            m.tube('Mask | door edge','gunmetal',[X*231*i+rx(mix(a,b,k/19))@Z*523 for k in range(20)],2.6)
        m.tube('Mask | lock edge','line',[rx(90-.3*s)@Z*523+X*x for x in (-227,227)],2)

def calf(m,s):
    m.disc('Knee | knuckle','rubber',O,X,112,217,10)
    outline=[(-182,110),(-137,126),(76,72),(125,50),(165,-263),(111,-381),(-115,-372),(-182,-287),(-208,-116)]
    m.stack('Shin | shield','ceramic',[[(x,y,z) for y,z in outline] for x in (-127,127)],20)
    m.stack('Shin | insert','gunmetal',[[(x,y,z) for y,z in [(-139,109),(37,62),(96,4),
                (123,-245),(78,-317),(-114,-295),(-176,-155)]] for x in (121*s,135*s)],10)
    m.disc('Knee | outer seal','line',(s*125,0,0),X,86,36,6)
    m.disc('Knee | rotating socket','gunmetal',(s*141,0,0),X,72,12,4)
    m.disc('Knee | axle','steel',(s*149,0,0),X,35,8,3)
    m.box('Knee | pivot groove','line',(s*154,0,0),(6,47,7),2)
    m.disc('Ankle | knuckle','rubber',(0,-4,-339),X,89,265,10)
    m.disc('Ankle | pin','steel',(132*s,-4,-339),X,43,10,3)
    m.ring('Ankle | gasket','gunmetal',(136*s,-4,-339),X,57,6)
    m.block('Shin | heel brace','gunmetal',(0,132,-144),(146,85,213),11,rx(7))
    for i in range(4):
        m.block('Shin | cooling slot','line',(0,167+3*i,-81-i*29),(117,17,12),4,rx(7))
    m.block('Shin | knee lip','gunmetal',(0,-180,82),(222,40,29),7,rx(7))
    # A folded sheet with a shallow raised spine follows the curved boot.
    rows=[]
    for z,y,w in [(87,-188,102),(-38,-209,110),(-115,-216,112),(-215,-201,105),(-261,-192,101),(-291,-181,88)]:
        rows.append([(x,yy,z) for x,yy in [(-w,y+6),(-w+17,y-2),(0,y-10),(w-17,y-2),(w,y+6),(w-8,y+34),(-w+8,y+34)]])
    m.stack('Shin | folded face','ceramic',rows,6)
    for j in (-1,1):
        m.tube('Shin | folded margin','gunmetal',[(j*99,-185,78),(j*108,-208,-38),
               (j*112,-214,-115),(j*102,-201,-215),(j*86,-185,-287)],4)
    m.tube('Shin | ankle seal','line',[(-99,-189,-261),(0,-200,-266),(99,-189,-261)],4)
    for i in range(3):
        m.block('Shin | relief','ceramic',(s*131,32+i*23,-138-i*18),(19,83,15),4,rx(21))

def boot(m,s):
    m.round('Boot | collar','rubber',O,Z,[(37,118,117),(90,134,125),(139,134,118),(156,104,106)],40,.48)
    outline=[(-210,17),(-175,121),(-79,170),(69,145),(135,102),(149,12)]
    m.stack('Foot | heel','ceramic',[[(x,y,z) for y,z in outline] for x in (-133,133)],12)
    m.block('Foot | instep','gunmetal',(0,-147,123),(268,119,53),11,rx(21))
    for i in (-1,1):
        m.stack('Foot | silver toe','nickel',[[(x+i*56,y,z) for y,z in [(-276,19),(-274,61),(-184,109),(-124,16)]] for x in (-54,54)],7)
        m.block('Foot | split tread','gunmetal',(i*62,-66,14),(123,424,25),8)
        for j in range(6):
            m.block('Foot | grip','rubber',(i*63,-232+j*67,8),(117,43,16),5,rz(-s*6))
    m.box('Foot | heel cap','black',(0,139,48),(216,38,53),8)
    m.box('Foot | hinge','steel',(0,155,59),(147,12,13),4)

def hand(m,s):
    m.round('Hand | base','rubber',O,Z,[(-108,55,68),(-85,67,77),(-24,67,73),(-2,52,67),(15,56,54)],32,.65)
    m.disc('Hand | wrist','gunmetal',O,Z,68,39,9)
    for i in range(4):
        y=-60+40*i
        z=abs(i-1.2)*7
        m.block('Glove | knuckle','oxblood',(s*48,y,-70+z),(50,37,82),12,ry(-s*11))
        m.block('Glove | armour','vermilion',(s*70,y,-68+z),(17,28,58),7,ry(-s*11))
        m.box('Glove | joint','rubber',(15*s,y,-109+z),(98,38,44),12)
        m.block('Glove | fingertip','line',(-s*36,y,-96+z),(50,37,57),13,ry(s*24))
    m.block('Glove | thumb base','rubber',(-51*s,-45,-54),(66,64,68),21,rx(-16))
    m.block('Glove | thumb','oxblood',(-57*s,-71,-83),(58,73,52),16,ry(s*16))

I=Mat.Identity(3)
O=V((0,0,0))
def rx(q):return Mat.Rotation(radians(q),3,'X')
def ry(q):return Mat.Rotation(radians(q),3,'Y')
def rz(q):return Mat.Rotation(radians(q),3,'Z')
def mix(a,b,u):return a+(b-a)*u
def ease(t,a,b):
    q=max(0,min(1,(t-a)/(b-a)));return q*q*(3-2*q)
def schedule(t):
    e=lambda a,b:ease(t,a,b)
    bump=lambda a,b:sin(pi*e(a,b))
    latch=e(1.24,2.77)
    unlock=e(4.21,5.84)
    wheel=latch-unlock
    fold=e(1.72,2.73)-e(4.49,5.85)
    tall=e(4.48,6.1)
    shell=e(4.12,5.64)
    glove=e(4.15,5.42)
    face=e(4.23,5.58)
    impulse=bump(.02,1.19)
    strike=e(5.65,6.63)-e(8.56,9.64)
    spread=bump(7.58,8.32)
    salute=bump(7.03,7.78)
    bow=bump(7.56,8.37)
    # Rotate the closed drum as one assembly. The front shutter travels along
    # the circumference. Keep the limbs within the rim until the back lifts.
    # The boots sweep forward as the axle tumbles. A further revolution
    # on the same axis brings the tread back to its opening index.
    roll=rx(-720*e(1.53,4.16))
    pivot=V((0,0,1160-635*fold+300*tall-41*impulse))
    body=rz(8*impulse-17*bump(5.4,6.63)+17*bump(6.42,7.51)-9*bump(8,9.24))@rx(9*bow)
    out={}
    def part(name,p,r=I,k=1.):
        out[name]=pivot+roll@p,roll@r,k
    aft=Y*(110*shell)
    part('Axle',Y*224*shell,I,1-.41*shell)
    part('Back',aft+Z*18*shell,rx(-12*shell),1-.112*shell)
    part('Crown',Y*102*shell+Z*126*shell,rx(-14*shell))
    mask=Y*(126*latch+25*shell)+Z*8*shell
    angle=rx(134*shell)
    part('Mask',mask,angle,1-.38*shell)
    part('Door',Y*94*shell,rx(99*shell),1-.28*shell)
    lid=e(.13,.49)-e(.89,1.19)
    for s in (-1,1):
        part('Lid'+side(s),mask+angle@Z*(70-63*lid),angle,1-.996*e(1.38,1.94))
    shutter=e(.96,1.62)
    for s,key in [(1,'Shutter'),(-1,'Chin')]:
        r=rx(-s*37*(1-shutter)+130*shell)
        part(key,Y*151*shell+Z*48*shell,r,(.82+.18*e(.87,1.20))*(1-.35*shell))
    part('Chest',body@V((0,-114*shell,-27+40*tall)),body,.72+.28*shell)
    head=body@rx(22*(1-face)+23*bow-9*bump(8.19,9.17))@rz(12*bump(6.10,7.49)-9*bump(7.97,9.28))
    part('Head',body@V((0,-153*shell,-35+357*face+15*bump(5.42,5.92))),head,.39+.64*face)
    part('Belt',V((0,-83*shell,-406+106*fold+111*tall)),body,.73+.27*tall)
    for s in (-1,1):
        label=side(s)
        reach=bump(6.09,7.24) if s>0 else bump(6.70,7.75)
        punch=bump(8.11,9.12) if s<0 else 0
        sh=body@V((s*(283+73*tall-59*wheel-12*salute),-106*shell,66+30*tall))
        shoulder=body@rx(-18+17*wheel-39*strike-18*reach-26*punch-s*9*strike)@ry(-s*(37-12*tall-30*wheel+31*impulse+49*spread-24*reach))
        arm=body@rz(-s*27*reach)@rx(-28-49*impulse+27*wheel+5*tall-66*strike-15*punch)@ry(-s*(26-19*tall-25*wheel+10*impulse+42*spread-12*reach))
        if salute>0:
            def sweep(old,new):return old.to_quaternion().slerp(new.to_quaternion(),salute).to_matrix()
            shoulder=sweep(shoulder,body@rx(-95)@ry(-s*3))
            arm=sweep(arm,body@rz(-s*49)@rx(-137))
        length=1-.52*wheel
        el=sh-shoulder@Z*((245+27*tall)*length)
        wrist=el-arm@Z*((224+34*tall)*length)
        part('Ball'+label,sh,body,length)
        part('Shoulder'+label,sh,shoulder,length)
        part('Cuff'+label,el,arm,length)
        part('Hand'+label,wrist+arm@Z*(114*(1-glove)),arm@rz(-s*24*glove),.015+.985*glove)
        for j,d in enumerate((-1,1)):
            part(('HookA' if j==0 else 'HookB')+label,wrist+arm@V((42*d*(1-glove),0,-40+123*glove)),
               arm@ry(10*d*impulse+147*d*glove),(.96-.95*glove)*length)
        # Offset the arm pivots for the high and low shield catch.
        swivel=30*(1-tall)-13*tall-53*strike-14*reach+17*spread
        axis=body@rz(s*swivel*(1-wheel))@ry(-s*(8-23*strike)*(1-wheel))
        if salute>0:axis=sweep(axis,body@rz(-s*84))
        center=el.lerp(wrist,.51+.17*salute)+axis@X*s*(156-23*tall+57*strike)+Y*26*(1-tall)
        center+=Z*(s*48*strike*(1-salute))
        center=center.lerp(V((s*258,0,0)),wheel)
        part('Shield'+label,center,axis,1-.235*tall)
        knee=V((s*(206+29*tall),-30-35*bow,-691-217*tall+40*impulse))
        knee=knee.lerp(V((95*s,176,-131)),fold)
        hip=V((s*126,-51,-416+61*tall+115*fold))
        vec=knee-hip
        part('Thigh'+label,hip,(-Z).rotation_difference(vec).to_matrix(),.74-.4*fold+.302*tall)
        leg=ry(-s*(10-2*tall))@rx(112*fold+4*bow)
        part('Calf'+label,knee,leg,(1-.52*fold)*(.93+.20*tall))
        part('Bolt'+label,knee+leg@V((0,-208*(.93+.2*tall)*(1-.52*fold)+43*tall,-34)),leg,.004+.996*(1-tall))
        shoe=V((s*(273+38*tall),4,-1160-300*tall+40*impulse))
        shoe=shoe.lerp(V((s*84,87,148)),fold)
        part('Boot'+label,shoe,rz(s*(11+5*tall))@rx(111*fold),1-.54*fold)
    return out

def paint(m):
    import build_kabutack as kit
    for key,colour,metal,rough,coat in [
        ('steel',(.24,.25,.265),.76,.29,.18),
        ('ceramic',(.019,.021,.026),.21,.35,.21),
        ('gunmetal',(.039,.046,.053),.32,.36,.18),
        ('vermilion',(.58,.018,.019),.19,.29,.33),
        ('oxblood',(.17,.004,.009),.18,.41,.09),
        ('dish',(.64,.66,.69),.71,.235,.22),
        ('visor',(.005,.165,.035),.31,.19,.54),
        ('hub',(.82,.416,.053),.65,.245,.26)]:
        m.m[key]=kit.mat('06 | '+key,colour,metal,rough,coat)
    bs=m.m['visor'].node_tree.nodes.get('Principled BSDF')
    bs.inputs['Emission Color'].default_value=(.011,.52,.119,1)
    bs.inputs['Emission Strength'].default_value=.42

def wall(m,s):
    n=X*s
    m.disc('Wheel | wall','onyx',n*239,X,445,38,10)
    m.disc('Wheel | reveal','line',n*258,X,365,7,3)
    m.disc('Wheel | bearing','rubber',n*261,X,324,14,3)
    for i in range(8):
        # Chevron treads frame the axle, as visible on the archive's wheel view.
        t=rx(45*i)
        q=t@Z
        start=t@rx(-19)@Z
        bend=t@rx(-4)@Z
        end=t@rx(9)@Z
        shape=[start*446,bend*446,end*385,t@rx(1)@Z*365,t@rx(-10)@Z*407,start*414]
        m.stack('Wheel | direction lug','gunmetal',[[n*x+p for p in shape] for x in (251,274)],6)
        m.disc('Wheel | pivot','line',n*259+t@rx(15)@Z*414,X,21,8,3)
        m.disc('Wheel | pin','steel',n*264+t@rx(15)@Z*414,X,12,6,2)
    m.ring('Wheel | inner channel','ceramic',n*260,X,352,6)

def assembly(m):
    m.b='Axle'
    m.disc('Wheel | inside','rubber',O,X,451,486,14)
    for s in (-1,1):wall(m,s)
    for key,a,b in [('Crown',-38,54),('Back',-168,-39),('Door',126,191)]:
        m.b=key
        k=3 if key=='Back' else 2
        for j in range(k):
            start=a+(b-a)*j/k
            end=a+(b-a)*(j+1)/k
            tread(m,'Casing | segment',start+.6,end-.6)
            m.tube('Casing | seam','line',[rx(mix(start,end,k/28))@Z*525 for k in range(29)],1.7)
        tread(m,'Casing | rubber band',a-.6,b+.6,485,428,-235,235,'rubber',4)
    m.b='Crown'
    for s in (-1,1):
        m.stack('Roof | carrier','black',[[(x*s,y,z) for y,z in [(278,383),(310,361),(144,88),(103,86)]] for x in (169,205)],7)
        for y,z in [(272,343),(138,110)]:
            m.disc('Roof | hinge','black',(192*s,y,z),X,39,58,5)
            m.disc('Roof | pin','chrome',(222*s,y,z),X,17,5,1)
    m.b='Mask';rimface(m)
    face_parts(m)
    m.b='Head';helmet(m)
    m.b='Chest';trunk(m)
    m.b='Belt';pelvis(m)
    for s in (-1,1):
        d=side(s)
        m.b='Shield'+d;dome(m,s)
        m.b='Ball'+d
        m.lens('Arm | shoulder pad','ceramic',O,132,139,138)
        m.disc('Arm | bearing','steel',X*s*-79,X,113,24,4)
        m.disc('Arm | socket','rubber',X*s*-95,X,105,22,5)
        m.b='Shoulder'+d
        m.disc('Arm | core','rubber',-Z*152,Z,82,243,11)
        m.round('Arm | cap','ceramic',O,Z,[(-41,139,136),(-17,142,142),(36,136,137),
                       (84,116,117),(114,85,88),(135,58,58),(143,13,13)],42)
        m.ring('Arm | welt','gunmetal',-Z*40,Z,137,6)
        for i in range(7):
            m.disc('Arm | red fold','vermilion',-Z*(87+i*24),Z,92-i*1.5,17,5)
        m.b='Cuff'+d
        m.lens('Arm | elbow','rubber',O,90,91,88)
        m.disc('Arm | housing','steel',X*s*68,X,69,37,5)
        m.disc('Arm | bolt','nickel',X*s*86,X,56,22,5)
        m.disc('Arm | pin','steel',X*s*98,X,20,8,3)
        m.round('Arm | sleeve','ceramic',O,Z,[(-241,77,77),(-222,88,88),(-120,98,98),(-72,101,101),(-30,85,85)],40,.84)
        m.disc('Arm | trim','nickel',-Z*67,Z,103,29,6)
        m.disc('Arm | wrist','nickel',-Z*224,Z,90,22,6)
        m.disc('Arm | bellows','rubber',-Z*236,Z,76,51,6)
        for h in (87,197,244):
            m.ring('Arm | sleeve seal','steel',-Z*h,Z,98 if h==87 else 87 if h==197 else 77,4)
        m.b='Hand'+d;hand(m,s)
        for j,q in enumerate((-1,1)):
            m.b=('HookA' if j==0 else 'HookB')+d
            m.plate('Claw | jaw','silver',[(-12,13),(29,19),(85,-16),(94,-54),(94,-114),
                                     (28,-136),(21,-95),(54,-83),(49,-49),(0,-36)],0,76,10,q)
            m.disc('Claw | swivel','silver',O,Y,32,98,7)
            m.disc('Claw | socket','chrome',-Y*51,Y,19,6,2)
        m.b='Thigh'+d
        m.round('Hip | extension','vermilion',O,Z,[(-559,82,83),(-509,103,106),(-436,119,116),
               (-182,121,122),(-103,118,119),(-68,116,116),(0,106,106),(54,84,91)],40,.77)
        for i in range(4):
            m.disc('Hip | flex rings','oxblood',-Z*(69+i*27),Z,125,12,4)
        for i in range(2):
            m.disc('Hip | knee gasket','oxblood',-Z*(463+i*26),Z,113,14,6)
        m.block('Hip | vertical crease','red',(s*118,0,-317),(11,14,257),4)
        m.b='Calf'+d;calf(m,s)
        m.b='Bolt'+d
        m.disc('Knee | cover','black',O,Y,70,33,10)
        m.disc('Knee | pin','silver',-Y*13,Y,55,34,5)
        m.b='Boot'+d;boot(m,s)


CHAPTERS=[(0,'举钳蓄力'),(.27,'眼神变化'),(.96,'面窗闭合'),(1.24,'双盾合轴'),(1.55,'翻身卷腿'),
          (2.77,'轮甲锁定'),(2.92,'滚轮加速'),(4.12,'背甲开启'),(4.49,'双腿下放'),
          (5.07,'头盔抬起'),(5.92,'落地'),(6.25,'双盾交替'),(7.08,'合盾上举'),(7.63,'俯身展臂'),(8.15,'举盾亮相'),(9.19,'收势')]

def build(m):
    import bpy
    old=set(bpy.context.scene.objects)
    paint(m)
    starts=schedule(0)
    parents={'Axle':'Master','Back':'Axle','Crown':'Axle','Door':'Axle','Mask':'Axle',
             'Shutter':'Axle','Chin':'Axle','Lid':'Mask','Chest':'Axle','Head':'Chest','Belt':'Chest',
             'Ball':'Chest','Shoulder':'Ball','Cuff':'Shoulder','Hand':'Cuff','HookA':'Cuff','HookB':'Cuff','Shield':'Cuff',
             'Thigh':'Belt','Calf':'Thigh','Bolt':'Calf','Boot':'Calf'}
    for key,(p,r,k) in starts.items():
        parent=parents[key.split('.')[0]]
        if key.endswith(('.L','.R')) and parent not in ('Chest','Belt','Mask'):parent+=key[-2:]
        m.bone(key,parent,p,hidden=key.startswith(('Bolt','Hook','Shutter')))
    assembly(m)
    for ob in set(bpy.context.scene.objects)-old:
        ob.location+=m.piv[ob['part']]

def pose(m,t):
    for key,(p,r,k) in schedule(t).items():m.place(key,p,r,k)
    m.lift=178*(sin(pi*ease(t,1.39,2.79))+sin(pi*ease(t,4.12,5.95)))

def camera_angles(t):
    return (17-22*ease(t,0,1.23)+90*ease(t,.98,2.75)-15*ease(t,3.25,4.05)
        -70*ease(t,4.19,6.1)-24*ease(t,6.13,7.34)+36*ease(t,7.38,8.79)-12*ease(t,8.86,9.7),
        5+9*ease(t,1.3,2.51)-8*ease(t,2.65,4.1)+6*ease(t,6.42,7.89)-7*ease(t,8.1,9.77))
