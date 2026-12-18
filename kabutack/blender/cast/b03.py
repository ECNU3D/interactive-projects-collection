"""Tobimask. Shared turbine barrels, twin optics and retracting lifting surfaces."""
from math import sin,cos,pi,radians
from mathutils import Matrix,Vector as V
import bpy

def kabu(m,hero,part,h,base,spread=0):
    """Reuse the project B01 hard-surface sources as a pilot or flight partner."""
    import arms,legs,shell
    k=h/(834 if hero else 1036)
    for module in [arms,shell,legs]:
        old=set(bpy.context.scene.objects)
        module.build(hero,m.m)
        for ob in set(bpy.context.scene.objects)-old:
            tag=part
            if spread and module is arms:
                tag+=('.L' if '.L ' in ob.name else '.R')
            ob.name='Crew / '+ob.name
            ob['part']=tag
            ob.location=V(base)+ob.location*k
            ob.scale*=k


from b02.shell02 import X,Y,Z,side,signpow

def nacelle(m,s):
    c=V((193*s,0,535))
    m.round('Pod / shell','red',c,Z,[(-267,138,138),(-261,154,154),(-240,173,173),
               (-191,181,188),(180,186,193),(243,180,192),(258,171,177)],52,.74)
    for h in (-198,13,156):
        m.round('Pod / contour line','darkred',c+Z*h,Z,[(-3,183,190),(2,183,190)],48,.75)
    m.round('Pod / collar','silver',c+Z*267,Z,[(-14,174,177),(-12,182,182),(26,181,181),(32,166,166)],52,.86)
    m.disc('Neck / core','black',c+Z*309,Z,82,66,5)
    for h in (290,320,336):m.disc('Neck / flange','silver',c+Z*h,Z,95,9,3)
    for h in [113,129,145,161,177,193,209]:
        m.box('Pod / vent','darkred',(s*193,188,485-h/2),(124,7,5),1)
    m.plate('Pod / aft seam','red',[(94,733),(291,733),(279,672),(117,672)],184,17,5,s)
    for x in (142,235):m.disc('Pod / rivet','silver',(x*s,195,703),Y,9,8)
    m.plate('Pod / wing socket','red',[(350,362),(400,407),(438,601),(438,733),(352,740)],48,212,13,s)
    m.box('Inlet / return','darkred',(371*s,14,729),(95,112,33),7)
    m.box('Inlet / strake','red',(405*s,91,720),(57,114,176),12,14)

def eye(m,s):
    c=V((193*s,0,1025))
    m.round('Eye / casing','red',c,-Y,[(-196,64,65),(-193,108,112),(-161,147,147),(-102,173,173),
          (-65,180,180),(11,182,182),(26,174,174)],56)
    m.round('Eye / sunshade','gold',c,-Y,[(-3,181,181),(7,183,183),(16,183,183),(114,176,176),
                  (157,169,169),(178,159,159),(185,151,151),(186,146,146),(180,137,137),
                  (153,135,135),(134,134,134)],60)
    m.disc('Eye / gasket','cream',c-Y*141,-Y,137,8,2)
    m.lens('Eye / porcelain','white',c-Y*137,135,24,135)
    for h,r,key in [(182,74,'black'),(195,70,'silver'),(207,62,'chrome')]:
        m.disc('Ear / hinge',key,c+X*h*s+Y*27,X,r,22,4)
    m.lens('Ear / convex cap','silver',c+X*218*s+Y*27,22,57,57)
    m.disc('Eye / rear recess','darkred',c+Y*190,Y,94,12,3)
    m.disc('Eye / rear casting','red',c+Y*195,Y,84,14,4)
    m.disc('Eye / screw','black',c+Y*205,Y,19,10)
    m.disc('Eye / screw head','silver',c+Y*211,Y,15,4)
    m.box('Eye / slot','line',c+Y*214,(19,2,4),1)
    for j in (-1,1):
        m.box('Eye / rail','red',c+V((0,165,74+j*16)),(237,50,12),5)

def bell(m,s):
    c=V((193*s,0,0))
    m.round('Exhaust / polished bell','silver',c,Z,[(0,171,171),(4,182,182),(19,183,183),
          (85,175,175),(143,161,161),(205,140,140),(219,128,128),(251,126,126),
          (276,141,141),(291,146,146),(314,123,123)],60)
    for i,h in enumerate((17,39,62,91,118,145,172,201,244)):
        r=191-.12*h-.00047*h*h
        m.disc('Exhaust / ring','chrome',c+Z*h,Z,r,10,3)
        m.disc('Exhaust / gap','black',c+Z*(h+7),Z,r-1,4,1)
    m.disc('Exhaust / shadow','line',c-Z*3,Z,157,9,1)
    m.disc('Exhaust / recess','darkred',c-Z*8,Z,121,8,1)
    m.disc('Exhaust / jack','chrome',c-Z*12,Z,41,9,1)
    m.plate('Toe / fin','red',[(131,35),(255,35),(243,229),(142,229)],-166,97,10,s)
    m.stack('Toe / swept vane','red',[[(s*x,y,z) for x,y in ring] for z,ring in [
      (27,[(132,-296),(254,-296),(254,-144),(132,-144)]),
      (60,[(132,-296),(254,-296),(254,-144),(132,-144)]),
      (246,[(150,-141),(236,-141),(236,-99),(150,-99)])]],9)
    m.box('Toe / trim','darkred',(193*s,-286,41),(112,33,7),2)


def wing(m,s):
    # Lift surfaces are defined in the vertical rest frame, then feathered
    # out when the body and bells are lifted parallel to the ground.
    def section(dx,y,width,h):
        return [(s*(dx+380),y+q*h,565+v*width) for q,v in [
            (-.46,-.41),(-.51,-.10),(-.43,.34),(-.23,.48),(0,.5),
            (.27,.45),(.48,.20),(.46,-.41),(.02,-.50)]]
    m.stack('Wing / aerofoil','silver',[section(dx,50,w,h) for dx,w,h in [
             (-48,367,68),(8,362,66),(229,239,52),(452,130,40),(477,126,35)]],5,True)
    for dx in (124,214,307,387):
        h=32-16*dx/477
        m.box('Wing / stiffener','chrome',(s*(380+dx),47+h,545),(8,7,274-.46*dx),2)
    m.plate('Wing / winglet','silver',[(837,502),(873,510),(873,608),(840,628)],110,160,7,s)
    m.box('Wing / edge light','red',(860*s,198,571),(19,12,60),4)
    m.disc('Wing / axle','black',(396*s,48,565),Y,51,116,6)
    m.disc('Wing / collar','silver',(396*s,107,565),Y,42,11,3)
    m.disc('Wing / bolt','darkred',(396*s,118,565),Y,17,12,2)

def rack(m):
    m.box('Shell / junction','darkred',(0,31,544),(176,211,393),24)
    m.box('Shell / bridge','red',(0,0,766),(242,192,68),14)
    m.box('Display / frame','red',(0,-184,599),(829,114,323),19,18)
    m.box('Display / well','darkred',(0,-242,599),(661,34,282),7,15)
    m.box('Display / screen','glass',(0,-251,600),(635,30,259),7,11)
    m.plate('Display / arrow','yellow',[(-161,640),(-161,677),(-22,677),(0,701),(22,677),
           (161,677),(161,613),(47,613),(47,498),(-47,498),(-47,613),(-161,613)],-273,21,6)
    for s in (-1,1):
        m.box('Display / runner','red',(s*370,-253,603),(90,73,276),15,8)
        for h in (551,641):
            m.box('Display / key','silver',(s*367,-291,h),(55,28,67),7,6)
            m.box('Display / seam','line',(s*367,-306,h),(43,4,6),1)
        m.box('Display / side guide','red',(s*417,-133,595),(62,188,299),14)


from fleet import *
CHAPTERS=[(0,'搜索'),(.88,'镜片收拢'),(1.64,'双喷口起飞'),(2.46,'机身翻转'),
    (3.18,'两翼展开'),(4.25,'滑翔'),(5.53,'卡布达靠近'),(7.16,'背部对接'),(8.17,'合体飞行'),(9.16,'降落')]
C=V((0,0,535))
K=V((0,-92,1190))
A=V((0,0,1160))
def build(m):
    m.bone('Flight','Master',A)
    m.bone('Chassis','Flight',C)
    rack(m)
    m.bone('Lenses','Chassis',(0,0,1025))
    m.box('Eye / bridge','red',(0,49,1025),(143,165,143),24,16)
    for s in (-1,1):
        q=side(s)
        c=V((193*s,0,1025))
        m.bone('Eye'+q,'Lenses',c)
        eye(m,s)
        m.bone('Pupil'+q,'Eye'+q,c-Y*133)
        m.lens('Pupil / rim','pupil',c+V((-53*s,-158,0)),58,9,79)
        m.lens('Pupil / sparkle','glint',c+V((-59*s,-167,36)),17,4,17)
        m.lens('Pupil / fleck','glint',c+V((-77*s,-166,-14)),7,3,7)
        m.bone('Lid'+q,'Eye'+q,c-Y*155+Z*129)
        rows=[]
        for i in range(31):
            v=-.995+1.99*i/30
            a=(1-v*v)**.5
            rows.append([c+V((s*v*141,y,140*z)) for y,z in
                         ((-181,.30*a),(-168,.30*a),(-168,a),(-181,a))])
        m.stack('Eye / flight visor','gold',rows,3,True)
        m.bone('Antenna'+q,'Lenses',(67*s,71,1110))
        m.plate('Antenna / mast','silver',[(39,1068),(106,1073),(164,1310),(132,1313)],71,43,6,s)
        m.disc('Antenna / tip','silver',(s*149,71,1314),Y,33,94,6)
        m.lens('Antenna / cap','chrome',(s*149,21,1314),26,7,26)
        m.bone('Pod'+q,'Chassis',(193*s,0,535))
        nacelle(m,s)
        m.bone('Exhaust'+q,'Pod'+q,(193*s,0,278))
        bell(m,s)
        m.bone('Wing'+q,'Pod'+q,(398*s,50,565),(850*s,50,565))
        wing(m,s)
    m.bone('Rider','Flight',K)
    for s in (-1,1):m.bone('Rider'+side(s),'Rider',K+V((s*272,0,60)),K+V((s*354,-114,-306)))
    kabu(m,True,'Rider',1668,(0,-92,0),True)

def pose(m,t):
    take=e(t,1.64,3.39)
    flight=e(t,2.42,3.91)
    wingout=e(t,3.12,4.35)
    bank=bump(t,4.25,5.45)
    shutter=e(t,.88,1.62)-e(t,5.65,7.26)
    docking=e(t,5.50,7.62)
    rider=e(t,5.53,6.95)
    # Both bodies bank as one once the collars meet behind Kabutack.
    glide=e(t,7.37,8.18)-e(t,8.64,9.9)
    yaw=-17*bump(t,.07,1.64)+6*bank-11*glide
    m.move('Flight',O,rz(yaw)@ry(12*bank-9*glide)@rx(64*glide))
    root=C.lerp(V((0,0,1150)),take)
    # On the combined figure the collars sit level with the visor and
    # the nozzle bells reach the thigh. Leave the optics pointing upward.
    root=root.lerp(V((0,279,1054)),docking)
    size=1-.262*docking
    m.move('Chassis',root-C,rx(90*flight*(1-docking)),size)
    m.move('Lenses',V((0,8,-30))*flight,rx(-90*flight-6*glide))
    for s in (-1,1):
        q=side(s)
        m.move('Pupil'+q,V((s*18*bump(t,.1,.85),0,-24*shutter)))
        m.move('Lid'+q,V((0,3,-6))*shutter+V((0,16,22))*(1-shutter),rx(73*(1-shutter))@ry(-s*5*shutter),.003+.997*e(shutter,.035,.41))
        m.move('Antenna'+q,Z*104*docking,rx(-9*bump(t,1.36,1.99)-18*flight-72*docking)@ry(s*8*bump(t,.38,1.15)))
        m.move('Exhaust'+q,V((0,0,15*bump(t,1.17,1.72)-12*flight)),rz(s*94*flight))
        m.move('Wing'+q,V((0,0,135*(1-wingout))),ry(s*(87*(1-wingout)+18*docking)),.81+.19*wingout)
        m.move('Rider'+q,O,ry(-s*(44*glide+16*rider-10*e(t,8.63,9.79))))
    p=root.lerp(K,rider)
    # Fly in laterally and settle forward of the two vertical pods.
    lead=e(t,5.53,6.38)
    p+=V((1053,-539,-113))*(e(t,5.26,5.79)-e(t,6.02,7.39))
    p+=V((0,-358,-52))*bump(t,5.88,7.45)
    m.move('Rider',p-K,ry(-23*bump(t,5.39,7.22))@rx(32*bump(t,5.63,7.5)),.001+.999*lead)
    m.lift=252*take-252*e(t,8.78,9.84)+38*bump(t,1.52,2.31)

def camera_angles(t):
    return (-22+32*e(t,.04,2.49)+33*e(t,2.45,4.91)-71*e(t,4.91,7.37)+59*e(t,7.48,9.81),
            6+12*e(t,2.54,4.56)-11*e(t,5.13,6.84)+9*bump(t,7.3,9.64))

