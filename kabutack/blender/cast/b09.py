"""B09 Sharkler. Local dimensions mm. Front is -Y. Hinges and sliding cores are separate parts."""
from fleet import *
from math import atan
B='deepsea';N='graphite';G='saffron';R='red';M='alloy';A='ice'
def paints(m):
    import build_kabutack as kit
    for key,colour,metallic,rough,coat in [
        (B,(.017,.033,.049),.60,.275,.36),(N,(.011,.016,.020),.58,.31,.29),
        (M,(.44,.467,.481),.76,.31,.24),('steel',(.079,.093,.104),.78,.30,.18),
        (G,(.98,.77,.058),.26,.29,.25),('garnet',(.196,.003,.009),.19,.37,.12),
        ('porcelain',(.76,.751,.69),.52,.277,.24),('jet',(.004,.006,.01),.09,.26,.22)]:
        m.m[key]=kit.mat('Sharkler | '+key,colour,metallic,rough,coat)

def smooth(rows,x):
    i=min(len(rows)-2,max(0,int(x)));q=x-i
    a,b,c,d=[rows[max(0,min(len(rows)-1,j))] for j in (i-1,i,i+1,i+2)]
    return [v+.5*q*(w-u+q*(2*u-5*v+4*w-y+q*(3*v-3*w+y-u))) for u,v,w,y in zip(a,b,c,d)]
def curve(rows,n=4):
    return [smooth(rows,i/n) for i in range((len(rows)-1)*n+1)]
def star(m,p,w,h,key=G,rot=I):
    points=[(1,1),(0,.33),(-1,1),(-.31,0),(-1,-1),(0,-.33),(1,-1),(.31,0)]
    m.stack('Star | inlay',key,[[p+rot@V((x*w,y,z*h)) for x,z in points] for y in (1,-7)],1.9)
def flare(m,key,name,tables,s=1,sharp=.76):
    """Swept shell, stations z, rx, ry, centre x, centre y."""
    m.stack(name,key,[[V((s*(cx+w*signpow(cos(t*pi/20),sharp)), cy+d*signpow(sin(t*pi/20),sharp),z))
               for t in range(40)] for z,w,d,cx,cy in curve(tables,3)],smooth=True)
def diamond(m,p,base,tip,width,thick,heading=I,key='porcelain'):
    points=[(-1,0),(-.77,-.67),(-.18,-1),(.18,-1),(.77,-.67),(1,0),(.6,.88),(-.6,.88)]
    m.stack('Dentition | enamel',key,[[p+heading@V((x*width*w,y*thick*w,l)) for x,y in points]
            for l,w in ((base,.94),(mix(base,tip,.09),1),(mix(base,tip,.87),.19),(tip,.047))],smooth=True)

# Coupled shell halves meet along the upper edge of the metal muzzle.
# Depth, beam, bottom of the muzzle, paint line, crown height.
PROFILE=[(-652,10,13,26,29),(-647,54,-11,44,46),(-637,83,-42,51,54),
   (-614,116,-69,58,64),(-565,143,-95,59,78),(-505,166,-103,58,103),
   (-412,196,-85,48,142),(-342,223,-60,34,181),(-276,247,-39,25,222),
   (-200,263,-70,17,260),(-136,266,-107,10,284),(-36,264,-89,9,300),
   (43,244,-65,7,281),(125,211,-63,0,227),(188,161,-56,-12,169),
   (229,91,-55,-21,98),(244,43,-50,-19,46)]
def shark(m):
    upper=[];lower=[];seam=[]
    for y,w,z,l,h in curve(PROFILE,5):
        u=[V((w*signpow(sin(a),.89),y,l+(h-l)*max(0,cos(a))**.82))
              for a in [(i/44-.5)*pi for i in range(45)]]
        upper.append(u+[V((p.x*.88,y,p.z-11)) for p in u[::-1]])
        b=[(1,0),(.997,.09),(.987,.38),(.958,.62),(.915,.79),(.854,.942),(.787,.996),(.74,1)]
        rim=[V((q*x*w,y,mix(l,z,v))) for q,values in [(-1,b),(1,b[::-1])] for x,v in values]
        lower.append(rim+[V((p.x*.86,y,p.z+11)) for p in rim[::-1]])
        seam.append((w,y,l))
    m.stack('Shark | vaulted brow',B,upper,0,True)
    m.stack('Shark | cast muzzle',M,lower,0,True)
    # The tip rolls under the nose instead of closing with a flat end cap.
    m.lens('Shark | nostril bridge',M,(0,-642,24),52,11,19,.73)
    m.lens('Mouth | palate','jet',(0,-400,-68),154,141,31,.6)
    m.lens('Mouth | tongue','jet',(0,-376,-82),132,115,18,.65)
    for j in range(7):
        x=40*(j-3)
        diamond(m,V((x,-521+46*(x/121)**2,0)),-94,-154+5*abs(j-3),23,11)
    for s in (-1,1):
        for i in range(5):
            diamond(m,V((s*(142+i*5),-433+43*i,0)),-76+i*8,-129+i*11,24,10,rz(s*74))
        m.tube('Muzzle | seal','steel',[(s*x,y,z) for x,y,z in seam[3:53]],2.3)
        m.tube('Jaw | cutting edge','chrome',curve([(s*106,-591,-83),(s*145,-500,-102),
            (s*169,-416,-82),(s*198,-287,-40),(s*205,-239,-47)],5),3)
        # Raked almond-like brow with a camera-facing black pupil.
        q=rz(50*s)@ry(s*15)
        p=V((s*193,-319,75))
        for name,key,a,b,c,w,d,h in [('Eyecup',N,0,-6,4,93,41,91),('Bezel',M,0,-21,-2,86,36,82),
                  ('Sight','line',0,-27,-2,82,35,77),('Iris',G,0,-34,-1,76,33,73),
                  ('Pupil','jet',-18,-59,6,42,16,61),('Key','glint',-33,-73,27,14,6,22),
                  ('Catch','glint',-2,-74,-3,6,4,8)]:
            m.ball('Shark | '+name,key,p+q@V((s*a,b,c)),(w,d,h),q)
        m.tube('Eye | arched brow',B,[p+q@V((x*s,y,z)) for x,y,z in curve([(-88,-30,10),
            (-57,-55,47),(-27,-50,76),(14,-41,87),(59,-31,69),(85,-25,27)],5)],12)
        m.rod('Cheek | hinge', (N), (s*155,-222,-45),(s*242,-222,-45),39)
        m.disc('Cheek | swivel',M,(s*240,-222,-45),X,28,21,4)
        m.disc('Cheek | pivot','steel',(s*251,-222,-45),X,18,8,2)
        m.disc('Cheek | axle',N,(s*255,-222,-45),X,9,4,2)
        for j in range(3):
            y=-198+j*40
            m.stack('Gill | swept slit',M,[[(s*x+side_x,y+dy,z) for x,dy,z in
                [(254,10,111),(229,29,176),(219,55,202),(226,39,167),(242,32,132),(256,23,111)]]
                for side_x in (s*(-17+4*j),s*(1+4*j))],2.2)
    # A curved inlay follows the dome rather than hovering above it.
    for s in (-1,1):
        pts=[(0,-283),(63,-245),(19,-304),(63,-358),(0,-325)]
        m.stack('Brow | brass flash',G,[[(s*x,y,199+(y+308)*.62-x*x*.002+dz) for x,y in pts]
              for dz in (0,13)],2)
    m.disc('Spine | pivot',B,(0,180,30),X,103,222,9)
    outer=[(-152,254),(-108,345),(-40,446),(48,533),(137,591),(167,583),(174,572),
           (153,526),(132,467),(124,395),(128,328),(146,229),(86,251),(74,338),(8,342),(-18,272)]
    for j,(rad,mat) in enumerate(((1,M),(.936,B))):
        m.stack('Shark | dorsal fin',mat,[[(x,y*rad,256+(z-256)*rad) for y,z in outer]
                for x in (-20-j*3,20+j*3)],6)
def wings(m,s):
    for aux in [0,1]:
        rows=[]
        stations=[(175,9,18,103,54),(225,10,26,129,73),(268,23,41,135,70),
            (347,62,77,123,57),(440,106,117,91,41),(517,168,139,59,26),
            (550,201,148,38,17),(564,224,145,19,11),(570,233,137,6,4)]
        for x,y,z,a,b in curve(stations,3):
            if aux:
                x,y,z,a,b=(x*.82,y+45,z*.6-60,a*.84,b*.66)
            rows.append([V((s*x,y+a*cos(t),z+b*sin(t)-min(25,a*.42)*cos(t))) for t in [pi*i/13 for i in range(26)]])
        m.stack('Shark | paired pectoral',N if aux else B,rows,0,True)
def jaw(m):
    rows=[]
    for y,w,z,r in curve([(-330,83,-67,22),(-322,112,-66,30),(-304,131,-63,40),
                           (-247,148,-55,46),(-164,162,-37,48),(-84,182,3,52),(-3,183,45,48),(16,155,47,27)],3):
        outline=[(-1,.23),(-.92,.46),(-.8,.48),(-.61,.42),(.61,.42),(.8,.48),(.92,.46),(1,.23),
             (.97,-.13),(.8,-.55),(.56,-.59),(-.56,-.59),(-.8,-.55),(-.97,-.13)]
        rows.append([(w*x,y,z+r*v) for x,v in outline])
    m.stack('Jaw | swept mandible',M,rows,0,True)
    m.lens('Jaw | lining','jet',(0,-147,-36),139,119,17,.72)
    for s in (-1,1):
        m.plate('Jaw | hinge',M,[(s*x,z) for x,z in [(132,31),(178,24),(210,46),(207,104),(190,125),(132,115)]],2,104,9)
        for i in range(4):diamond(m,V((s*(132+7*i),-221+i*53,0)),-42+i*17,11+i*21,24,10,rz(s*74))
    for i in range(6):
        x=(i-2.5)*40
        diamond(m,V((x,-290+35*(x/100)**2,0)),-55,5+abs(x)*.045,23,11)

def patch(m,name,key,levels,y,thickness,edge=0):
    # Parametric filled plate following an arbitrary x,z -> y resin mold.
    m.stack(name,key,[[(x,y(x,z)+a,z) for a,z in ((0,b),(0,c),(thickness,c),(thickness,b))]
                       for x,b,c in levels],edge,True)
def contour(points,n=4):
    for (x,b,t),(xx,bb,tt) in zip(points,points[1:]):
        for j in range(n):
            yield (mix(x,xx,j/n),mix(b,bb,j/n),mix(t,tt,j/n))
    yield points[-1]
def bilateral(points):
    return [(-x,a,b)for x,a,b in points[1:][::-1]]+points
def diver(m):
    m.disc('Neck | graphite swivel','rubber',-Z*164,Z,108,112,6)
    for i in range(3):m.disc('Neck | seat','steel',-Z*(138+22*i),Z,114,13,4)
    m.round('Diver | helmet',N,O,Z,curve([(-133,66,62),(-104,100,94),(-36,117,107),(18,124,116),
          (66,112,114),(101,86,91),(130,32,40)],4),56,.86)
    # Three swept cheek louvres sit between the silver mandible and the flared neck cowl.
    for s in (-1,1):
        flare(m,N,'Helmet | cheek cowl',[(-109,18,51,106,-19),(-103,24,81,111,-20),(-77,31,109,116,-10),
          (-28,26,112,116,-1),(12,23,105,111,6),(61,24,76,88,19),(93,16,48,66,8)],s)
        panel=[(-137,-93),(-118,-134),(-6,-64),(43,-24),(65,5),(6,16),(-91,17)]
        def cheek(part,key,points,d):
            m.stack('Helmet | '+part,key,[[(s*(143+(z+56)*.08-(y+36)**2*.00155+a),y,z) for y,z in points]
                          for a in (d-17,d)],1.7)
        cheek('cheek panel','jet',panel,4)
        for j in range(3):
            y=-114+26*j
            z=-104+13*j
            cheek('intake blade','steel',[(y+9,z),(y-1,z+33),(y+40,15),(y+58,13),(y+18,z+38),(y+26,z+12)],9)
        cheek('intake fairing',B,[(-26,-57),(3,4),(56,7),(27,-23)],9)
        m.tube('Helmet | cowl piping','steel',[(s*x,y,z) for x,y,z in [(117,-126,12),(147,-85,19),(153,-20,17),(141,21,9),(129,57,2)]],3.)
    face=lambda x,z:-187+x*x*.0069+max(0,-z)*.21
    m.ball("Diver | eye socket",'jet',(0,-96,42),(122,75,54))
    # The visor sweeps into a pointed prow. A shorter return on the lower rim sits above the teeth.
    crown=[]
    for i in range(37):
        z,w,d,y=smooth([(8,133,172,-55),(21,135,170,-50),(52,129,157,-40),
                  (91,106,131,-23),(128,63,89,-7),(145,14,42,8)],5*i/36)
        ring=[]
        for j in range(72):
            t=pi*j/36
            x=w*cos(t)
            a=max(0,-sin(t))
            ring.append((x,y+d*sin(t),z+max(0,1-z/91)*(1-a**7)*21))
        crown.append(ring)
    m.stack('Diver | helmet crown',B,crown,0,True)
    m.stack('Crest | fin keel',B,[[(s*9,y,z) for y,z in [(-136,88),(-136,107),(-63,143),(-10,157),(35,161),(36,115),(-22,95)]] for s in (-1,1)],2.2)
    m.stack('Crest | scarlet ridge',R,[[(-w,y,z),(0,y-8,z+9),(w,y,z),(0,y+12,z-13)]
           for w,y,z in curve([(1,-225,10),(7,-216,34),(13,-190,67),(17,-140,107),
                (17,-65,146),(15,4,163),(13,37,166),(10,38,126)],3)],2.2)
    for s in (-1,1):
        # Recessed black masks and amber slits curve across the prow.
        glass=lambda x,z:-230+.56*z+.00532*x*x
        patch(m,'Visor | cutout','jet',[(s*x,b,t) for x,b,t in contour([(13,31,32),(37,38,56),
             (63,46,72),(86,48,72),(110,45,55),(125,33,34)])],glass,22,1.3)
        patch(m,'Visor | lens',G,[(s*x,b,t) for x,b,t in contour([(24,40,41),(50,46,59),
          (73,51,67),(88,50,59),(99,48,49)])],lambda x,z:glass(x,z)-5,13,1.2)
        m.tube('Visor | lower rim','steel',[(s*x,glass(x,z)-3,z) for x,z in [(19,34),(52,42),(76,46),(97,44),(115,38)]],2.5)
    border=bilateral([(0,-99,18),(61,-92,24),(88,-71,24),(114,-37,22),(121,7,20)])
    patch(m,'Helmet | mouth border','jet',contour(border),face,60,2)
    patch(m,'Helmet | mouth recess','garnet',contour(bilateral([(0,-84,16),(56,-82,19),
           (77,-65,21),(96,-39,21),(110,-4,19),(114,13,17)])),lambda x,z:face(x,z)-4,13,1.4)
    path=[(0,-80),(55,-81),(75,-67),(96,-41),(111,-7),(116,17)]
    for s in (-1,1):
        m.tube('Helmet | lower lip',M,[(s*x,face(x,z)-8,z) for x,z in path],3.8)
    # Radial teeth turn into the sides of the jaw, maintaining their full width in profile.
    def fang(x,z,h,half):
        y=face(x,z)-11
        r=rz(atan(.0138*x)*180/pi)
        m.stack('Helmet | inset fang','porcelain',[[V((x,y+(6-12*u if h>0 else .13*abs(h)*u),z+u*h))+r@V((a*half*k,b*8*k,0))
             for a,b in [(-1,-.57),(-.63,-1),(.63,-1),(1,-.57),(1,1),(-1,1)]]
             for u,k in [(0,.94),(.15,1),(.69,.61),(.96,.18),(1,.04)]],1.15)
    for j,x in enumerate([0,19,38,56,73,88,100,110]):
        for s in ([1] if j==0 else (-1,1)):
            fang(x*s,12+min(10,j*2),-(34+4*(j%2)-max(0,j-4)*4),8.3)
    for j in range(-3,4):fang(j*17,-75-4*abs(j)/3,32+4*(j%2),8.1)
    patch(m,'Helmet | jaw joint','jet',contour(bilateral([(0,-136,-71),(49,-135,-76),(69,-107,-75)])),
            lambda x,z:face(x,z)-9,67,2)
    for j in range(3):
        w=67-j*8
        z=-65-j*23
        patch(m,'Helmet | jaw guard',M,contour(bilateral([(0,z-19,z),(.64*w,z-21,z-2),(w,z-23,z-4)]),5),
              lambda x,z:face(x,z)-19+4*j,39,2.2)
def body(m):
    m.round('Torso | shell',N,O,Z,curve([(-258,154,125),(-236,185,137),(-188,198,149),(-87,236,174),
               (43,257,192),(129,237,166),(180,194,156),(193,161,131)]),56,.78)
    m.disc('Torso | collar','nickel',Z*182,Z,147,31,8)
    m.disc('Torso | neck lip','onyx',Z*198,Z,123,25,4)
    m.ring('Torso | collar fluting',M,Z*165,Z,147,5)
    for j in range(3):
        z=-221+j*30
        m.round('Torso | telescoping joints','rubber',Z*z,Z,[(-13,189+j*9,158+j*4),(-10,198+j*9,163+j*4),
            (6,198+j*9,163+j*4),(11,185+j*9,158+j*4)],44,.71)
    for s in (-1,1):
        m.rod('Torso | trunnion','steel',(s*173,0,81),(s*303,0,81),69,7)
        m.disc('Torso | mounting cup','black',(s*260,0,81),X,91,51,5)
        for i in range(3):
            m.tube('Torso | upper rib',B,curve([(s*95,153,-126+33*i),(s*171,140,-88+41*i),
                   (s*211,73,-54+35*i),(s*202,-48,-90+36*i)],5),15.)
        m.box('Torso | dorsal rail','steel',(89*s,154,57),(53,61,245),9)
        m.rod('Torso | pin','chrome',(89*s,184,-56),(89*s,184,128),12)
def breastplate(m):
    # Double-curved enamel and a separate silver rim, meeting at the center notch.
    face=lambda x,z:-263+.00165*x*x+.00116*(z-35)**2
    shape=[(0,29,163),(84,-113,153),(154,-37,143),(188,-125,131),(221,-71,93),(233,-18,47)]
    patch(m,'Chest | recessed mold',N,contour(bilateral([(x*1.033,b-18,t+15) for x,b,t in shape]),6),face,99,5)
    patch(m,'Chest | silver edge',M,contour(bilateral([(x*1.019,b-9,t+10) for x,b,t in shape]),6),
        lambda x,z:face(x,z)-5,14,3)
    patch(m,'Chest | red enamel',R,contour(bilateral(shape),7),lambda x,z:face(x,z)-13,14,4)
    collar=[(0,125,193),(42,101,190),(73,70,189),(107,34,181),(153,68,175),(188,100,170),(206,158,168)]
    patch(m,'Chest | jaw setting',M,contour(bilateral(collar),6),lambda x,z:face(x,z)-26,51,4.2)
    patch(m,'Chest | ceramic jaw','white',contour(bilateral([(x*.997,b+18,t+7) for x,b,t in collar]),6),
          lambda x,z:face(x,z)-31,29,3.)
def belt(m):
    m.round('Pelvis | shell','onyx',O,Z,curve([(-178,58,102),(-141,116,127),(-80,176,145),
         (-4,195,155),(55,187,154),(102,186,144)]),44,.65)
    face=lambda x,z:-164+x*x*.00112+max(0,-z)**2*.00149
    patch(m,'Pelvis | scarlet rim',R,contour(bilateral([(0,37,66),(62,37,66),(88,62,85),
        (148,57,81),(199,40,66)])),face,66,4)
    patch(m,'Pelvis | scarlet keel',R,contour(bilateral([(0,-140,65),(23,-140,65),(35,22,65)])),
        lambda x,z:face(x,z)-3,45,4)
    m.round('Belt | leather','line',O,Z,[(81,187,153),(95,196,157),(190,190,160)],48,.71)
    m.round('Belt | nickel',M,O,Z,[(97,188,157),(103,198,162),(173,198,162),(179,188,157)],48,.64)
    for s in (-1,1):
        for j in range(2):
            m.lens('Belt | ring','steel',(s*(85+j*54),-158+10*j,138),14,11,13)
            m.lens('Belt | stud',R,(s*(85+j*54),-162+10*j,138),11,12,10)
        for j in range(4):
            patch(m,'Pelvis | stepped piping','nickel',[(s*x,b-j*31,h-j*31) for x,b,h in contour(
                   [(47,-74,-66),(98,-40,-10),(144,-17,13),(191,-1,27)])],lambda x,z:face(x,z)-4,57,3)
        m.disc('Hip | axle','steel',(174*s,0,-31),X,98,61,8)
    m.plate('Belt | jaw badge','chrome',[(-59,104),(-51,149),(-29,184),(0,209),(29,184),(51,149),(59,104)],-176,40,9)
    m.plate('Belt | teeth','line',[(-46,119),(-27,160),(-17,137),(0,186),
              (17,137),(28,162),(45,119),(0,138)],-199,10,2.)
    for i in (-2,-1,0,1,2):
        diamond(m,V((i*17,-202,0)),128-abs(i)*6,172-abs(i)*23,6,5,key=M)


def leg(m,s):
    # Thigh is one rigid piston with a nested knee, drawn up behind the upper greave.
    m.rod('Leg | axle',A,O,-Z*360,72,5)
    m.round('Thigh | satined tube',M,O,Z,curve([(-355,94,100),(-331,108,109),(-277,112,112),
          (-112,121,118),(-41,123,117),(6,116,108),(23,99,93)]),40,.82)
    for z in (-31,-56,-311,-331):
        m.disc('Thigh | lip','steel' if z<-275 else 'line',-Z*abs(z),Z,117 if z>-277 else 112,9,2)
    m.lens('Thigh | inset','steel',(0,-95,-246),67,22,76,.76)
    m.lens('Thigh | kneecap','nickel',(0,-96,-246),64,24,73,.78)
def greave(m,s):
    # Two nested halves, polished inner gills and an outside reversible spar.
    stations=[(-362,129,139,3,0),(-345,142,149,5,0),(-223,161,154,9,0),
        (-102,150,159,10,0),(34,136,159,8,0),(105,128,158,6,0),
        (219,126,156,3,0),(315,137,158,0,0),(352,143,156,0,0)]
    flare(m,N,'Shin | lower shell',stations,s,.69)
    # Locking skirt sweeps down into the knee rather than a painted-on shield.
    rings=[]
    for z,w,h,dip in [(93,141,158,40),(101,144,161,38),(119,145,164,35),(235,146,166,14),
                   (336,158,171,-7),(351,159,171,-13),(360,153,166,-15)]:
        rings.append([(s*w*signpow(cos(a),.76),h*signpow(sin(a),.76),
                       z-dip*max(0,-sin(a))**3+15*cos(a))for a in [pi*i/24 for i in range(48)]])
    m.stack('Shin | knee shroud',B,rings,0,True)
    m.stack('Shin | rolled lip',M,[[(x*1.011,y*1.012,z+zz) for x,y,z in rings[0]]
             for zz in (0,9)],2)
    m.disc('Shin | lock barrel','rubber',Z*351,Z,132,31,4)
    m.ring('Shin | hinge bearing','steel',Z*364,Z,117,7)
    for d in (-1,1):
        if d==1:
            stations=[(-345,39,44,26,116),(-297,50,52,26,121),(-202,54,48,25,131),
              (-32,57,50,23,144),(105,54,51,18,151),(239,51,49,11,161)]
        else:
            stations=[(-246,59,65,11,151),(-171,66,65,8,145),(-83,63,54,8,150),
             (-33,41,23,8,142),(-28,18,12,8,131)]
        flare(m,N,'Shin | ankle rib',[(z,w,h,c,d*y) for z,w,h,c,y in stations],s)
    def arc(x,z):return -183+.0032*x*x
    point=lambda v:[(s*(x+8),b+.025*x,t+.025*x)for x,b,t in contour(bilateral(v))]
    patch(m,'Shin | star bezel','steel',point([(0,169,352),(60,205,352),(80,290,352)]),arc,52,5)
    patch(m,'Shin | crest',R,point([(0,178,345),(56,215,345),(74,292,345)]),lambda x,z:arc(x,z)-5,36,4)
    star(m,V((s*8,-187,271)),44,53,G,rz(s*3)@ry(-s*7))
    # Tilted polished pleats are cast into the inside wall, flush along the outside edge.
    for j in range(9):
        z=265-j*71
        r=145 if z>40 else 152
        rows=[]
        for t,f in [(-35,.953),(-32,1),(31,1),(34,.953)]:
            pts=[(-.56,-116),(-.76,-104),(-.9,-87),(-.99,-69),(-1.007,-12),(-1,47),(-.92,100),
               (-.76,109),(-.67,114),(-.53,83),(-.35,0),(-.46,-86)]
            rows.append([(s*(r*f*x-11),y*f*1.28,z+t) for x,y in pts])
        m.stack('Shin | inner edge pleat',M,rows,0,True)
    # Blade-shaped toe guards with a keel and return at the sole.
    for d in (-1,1):
        points=[(-360,76,102,29,183),(-353,77,102,29,183),(-321,74,99,26,181),
               (-269,68,88,19,163),(-197,58,61,11,145),(-148,45,41,9,131)]
        for i,(name,key,levels) in enumerate([
            ('Sole','rubber',[(-371,72,99,29,183),(-368,77,103,29,183),(-355,78,103,29,183)]),
            ('Keel',M if d==1 else R,points)]):
            flare(m,key,'Toe | '+name,[(z*-d,w+(13 if d<0 else 0),h,c,y*d) for z,w,h,c,y in levels],s,.55 if d==1 else .79)
        m.round('Shin | sole','rubber',O,Z*-d,[(-371,126,138),(-366,136,146),(-347,137,147)],40,.77)
        m.stack('Shin | plate seam','steel',[[(s*x,y*d,-d*(z+q)) for x,y,z in
            [(-52,168,-252),(-53,207,-246),(-1,240,-238),(71,214,-241),(75,168,-251),(31,158,-264)]]for q in (0,5)],2)

def panel(m,s):
    # A hollow gauntlet folds back about the elbow to expose the silver slider.
    shell=[(-334,35,52,26,-28),(-313,72,81,40,-23),(-235,102,99,38,-13),
       (-130,121,114,31,-3),(-55,125,117,16,3),(-17,115,106,2,8),(14,85,81,0,11)]
    flare(m,N,'Fin | shell',shell,s)
    flare(m,B,'Fin | leading bevel',[(-325,31,21,37,-88),(-291,41,32,53,-81),(-191,48,41,73,-71),
              (-88,43,41,76,-68),(-43,21,31,61,-69)],s,.89)
    m.stack('Fin | underside',N,[[(s*(x+q),y,z)for y,z,x in
            [(87,-31,36),(136,-35,66),(161,-143,85),(143,-257,82),(96,-335,69),
             (45,-318,50),(71,-181,36)]] for q in (-8,38)],9)
    m.lens('Fin | elongated inlet','jet',(s*73,-106,-158),24,15,50,.83)
    m.lens('Fin | inlet lip','steel',(s*73,-116,-147),15,9,32,.85)
    for i in range(3):
        m.tube('Fin | vent',M,curve([(s*(-84+18*i),-81-i*8,-62),(s*(-73+16*i),-95,-109),
                         (s*(-62+i*13),-89,-157),(s*(-53+16*i),-75,-195)],4),4)
    m.rod('Panel | link',M,O,(s*73,30,-96),22,3)
    m.disc('Panel | barrel','steel',O,X,67,173,7)
    m.disc('Panel | bearing',M,X*s*89,X,43,17,4)
    m.disc('Panel | hub',N,X*s*97,X,33,11,2)

def shoulder(m,s):
    # Compound shell, concave upper arm opening softened by an inner gunmetal return.
    flare(m,N,'Shoulder | steel cap',[(-52,139,141,48,4),(-47,155,161,49,4),
      (-34,159,165,54,5),(1,140,157,46,2),(38,105,131,21,0),
      (56,61,96,7,0),(61,26,40,0,0)],s,.91)
    flare(m,'steel','Shoulder | lining',[(-61,144,150,48,6),(-59,149,153,46,5),
        (-45,148,152,42,0),(-28,142,149,29,0)],s)
    m.disc('Shoulder | socket','rubber',-Z*51+X*24*s,Z,128,43,6)
def upper(m,s):
    m.disc('Arm | trunnion',M,O,X,72,191,5)
    m.lens('Arm | pivot','rubber',O,117,106,116)
    flare(m,N,'Arm | barrel',[(-264,91,91,3,15),(-235,107,109,5,7),(-187,114,110,3,0),
            (-119,112,122,1,-1),(-57,108,118,0,0),(11,99,94,0,10)],s)
    for z in (-89,-68,-46):m.disc('Arm | shoulder flex','rubber',Z*z,Z,112,17,5)
    m.tube('Arm | polished piping',M,[(s*91,45,-219),(s*106,30,-146),(s*101,43,-83)],5)
    m.disc('Arm | elbow joint','steel',-Z*263,X,75,213,7)
def cuff(m,s):
    m.disc('Arm | roller','rubber',O,X,81,168,4)
    m.disc('Arm | roller rim',M,X*s*81,X,53,15,4)
    m.disc('Arm | roller core',N,X*s*88,X,42,13,4)
    flare(m,M,'Sleeve | silver forearm',[(-271,63,62,1,0),(-218,78,79,1,0),(-132,96,93,1,-1),
                (-69,98,91,1,-4),(-26,76,67,1,-4),(0,51,55,1,-3)],s)
    m.tube('Cuff | fold','steel',[(s*7,-81,-36),(s*60,-63,-65),(s*93,-30,-106),
                 (s*87,-22,-151),(s*72,-34,-204)],3)
    m.lens('Sleeve | elbow pad','nickel',(0,-67,-47),58,29,68,.71)
    m.disc('Sleeve | seal','steel',-Z*222,Z,77,14,3)
    m.disc('Sleeve | red cuff',R,-Z*241,Z,78,33,7)
    m.disc('Sleeve | swivel','rubber',-Z*263,Z,67,23,4)
def fist(m,s):
    m.lens('Hand | back',N,(0,1,-46),71,72,62,.65)
    m.disc('Hand | bracelet','steel',O,Z,56,32,4)
    # Individual knuckles and index curl. The thumb closes toward the inside.
    for i in range(4):
        y=35*i-54
        v=abs(i-1.36)*6
        a=V((s*42,y,-56+v));b=V((s*53,y,-101+v));c=V((s*-3,y,-121+v))
        m.ball('Hand | knuckle',N,a,(25,20,28))
        m.block('Hand | outer phalanx',N,(a+b)*.5,(46,35,58),13,ry(-s*14))
        m.ball('Hand | joint','jet',b,(21,17,21))
        m.block('Hand | middle phalanx',N,(b+c)*.5,(75,34,36),13,ry(-s*17))
        m.block('Hand | inner phalanx',N,c+V((-s*11,1,14)),(34,33,37),11,ry(21*s))
    m.ball('Hand | thumb base',N,(-s*40,-47,-48),(33,33,45))
    m.block('Hand | thumb',N,(-s*31,-57,-84),(52,51,63),16,ry(-s*26))
    m.block('Hand | thumb tip',N,(-s*4,-55,-107),(54,41,37),13,ry(-s*12))

def tail_piece(m,i):
    r=83-7*i
    m.round('Spine | vertebra',B,O,Z,[(-122,r*.81,r*.75),(-115,r*.99,r*.92),(-80,r,r),(-13,r,r),(0,r*.83,r*.85)],32,.54)
    m.disc('Spine | joint','rubber',O,X,r*.77,2*r,6)
    for s in (-1,1):m.disc('Spine | pin','nickel',X*s*r,X,r*.3,6,2)
def tail(m):
    m.lens('Tail | flexible joint','black',O,36,45,53)
    outline=[(-16,-9),(44,-18),(146,83),(273,148),(389,168),(449,152),
              (316,104),(217,49),(118,-49),(92,-122),(54,-227),(38,-280),(11,-151),(-38,-73)]
    m.stack('Tail | fin','black',[[(x,y,z) for y,z in outline]for x in (-21,21)],11)
    m.stack('Tail | stripe','nickel',[[(x,y,z) for y,z in [(42,-271),(53,-178),(85,-77),(178,33),
         (290,93),(386,131),(447,152),(314,102),(219,48),(118,-49),(93,-123)]] for x in (-23,23)],4)




def assembly(m):
    paints(m)
    for name,fn in [('Shark',shark),('Jaw',jaw),('Chest',body),('Plate',breastplate),
                    ('Belt',belt),('Diver',diver),('Tail',tail)]:
        m.b=name;fn(m)
    for i in range(6):
        m.b='Spine'+str(i)
        tail_piece(m,i)
    for s in (-1,1):
        d=side(s)
        for name,fn in [('Wing',wings),('Leg',leg),('Boot',greave),('Panel',panel),
                   ('Shoulder',shoulder),('Upper',upper),('Cuff',cuff),('Hand',fist)]:
            m.b=name+d;fn(m,s)
        m.b='Hinge'+d
        m.lens('Leg | swivel','rubber',O,96,97,98)
        m.disc('Knee | through pin',N,O,Y,76,177,10)
        m.round('Knee | compression gaiter','rubber',O,Z,[(-59,116,95),(-32,121,113),(24,124,112),(65,117,106),(83,105,91)],36,.62)
        m.disc('Knee | sleeve ring','steel',Z*57,Z,102,20,4)
        m.b='Slider'+d
        m.disc('Knee | pivot','steel',O,Y,64,205,5)
        m.rod('Knee | slider','steel',O,-Z*324,57)
        m.b='Elbow'+d
        m.rod('Elbow | sliding piston','steel',O,-Z*164,59)
        m.disc('Elbow | gland',M,-Z*97,Z,65,54,6)
        for i in range(3):
            m.disc('Elbow | sleeve ring','rubber',-Z*(92+18*i),Z,67,12,4)

CHAPTERS=[(0,'鲨口开合'),(1.08,'甩尾转身'),(2.27,'腾空'),(2.62,'臂甲外翻'),(2.85,'双腿错位翻转'),
    (3.66,'银色前臂推出'),(4.79,'鲨首后翻'),(5.33,'头盔升起'),(6.09,'展臂落地'),
    (7.11,'交臂蓄力'),(7.97,'举拳亮相'),(9.08,'收势')]

def schedule(t):
    ev=lambda a,b:e(t,a,b)
    bp=lambda a,b:bump(t,a,b)
    pivot=bp(1.04,1.83)-bp(1.68,2.51)
    jawbeat=bp(.07,.81)+.76*bp(.77,1.44)
    breath=bp(.04,2.27)
    open_arms=bp(.18,1.89)
    jump=ev(2.23,2.84)-ev(5.83,6.58)
    rise=ev(2.61,4.53)
    spread=ev(2.65,4.5)
    arch=ev(4.72,5.98)
    hood=ev(5.22,6.1)
    lunge=ev(5.72,6.74)-ev(6.79,7.53)
    drive=ev(7.12,7.67)-ev(7.68,8.27)
    wave=ev(7.67,8.29)-ev(9.04,9.91)
    ready=ev(9.04,9.91)
    turn=bp(7.7,8.39)
    recoil=bp(6.25,6.95)
    yaw=19*pivot-28*lunge+16*drive+9*wave-18*turn
    coat=rz(yaw)@rx(5*breath-5*jump+14*lunge+7*drive)
    base=Z*(846+212*rise-102*lunge-88*recoil-67*wave)+Y*(-69*lunge)
    top=base+coat@Z*(345+68*rise)
    out={}
    out['Belt']=(base,rz(6*pivot-12*lunge+6*drive),.914+.094*rise)
    out['Chest']=(top,coat,.78+.22*rise)
    # Feed the compact badge to the front socket. Expand clear of the shell,
    # then ease the curved sides back into their mounting recesses.
    stow=ev(5.15,5.34)-ev(5.69,5.80)
    compact=ev(5.15,5.29)-ev(5.69,5.80)
    unfold=ev(5.32,5.705)
    size=.042+.958*unfold
    tray=Y*(-194*(1-size)-15*sin(pi*unfold))+Z*(103*(1-size))
    offset=Y*(116*(1-arch)*(1-stow))+tray*stow
    out['Plate']=(top+coat@offset,coat@rx(7*stow*(1-unfold)),mix(.57+.43*arch,size,compact))
    out['Diver']=(top+coat@(Z*(41+311*hood)+Y*(-41*hood+39*bp(5.29,5.80))),coat@rz(-13*wave-10*turn)@rx(-6*wave-6*lunge),.54+.57*hood)
    # Keep the whole head pinned to the rear collar. The nose sweeps back, then the helmet rises.
    fish=top+coat@V((0,-48+287*arch,154-214*arch+76*bp(4.8,5.8)))
    rot=coat@rz(11*pivot)@rx(-.8-96*arch-7*jawbeat)
    k=.994-.12*arch
    out['Shark']=(fish,rot,k)
    for s in (-1,1):
        out['Wing'+side(s)]=(fish,rot@ry(-s*(4*breath+7*jump)),k)
    jaw_p=V((0,-220,-127))
    out['Jaw']=(fish+rot@(jaw_p*k),rot@rx(1+13*jawbeat+4*jump-48*arch),k*(1-.976*arch))
    hinge=fish+rot@V((0,164*k,0))
    for i in range(6):
        flutter=bp(.76+i*.058,2.78+i*.059)
        swish=sin(t*5.55-i*.5)*flutter
        bend=16+2.3*i+flutter*(35+6*i)+6*arch
        angle=rz(yaw+swish*51)@ry(swish*18+arch*(5+4.67*i))@rx(bend)
        out['Spine'+str(i)]=(hinge,angle,.97)
        hinge=hinge-angle@Z*102
    out['Tail']=(hinge,rz(yaw+swish*54-31*arch)@ry(swish*15+31*arch)@rx(15*flutter+16*arch),.89)
    for s in (-1,1):
        d=side(s)
        shift=.25 if s<0 else 0
        swing=bp(2.80+shift,4.28+shift)
        flip=ev(2.79+shift,4.18+shift)
        feet=199+32*rise+89*wave+66*lunge
        hip=base+rz(-12*lunge+6*drive)@V((s*125,0,-18))
        knee=V((s*(feet+167*swing),-31+206*s*lunge+38*swing-65*recoil,715-66*swing-65*lunge-46*recoil))
        vec=knee-hip
        lr=(-Z).rotation_difference(vec).to_matrix()
        out['Leg'+d]=(hip,lr,max(.33,min(1.25,vec.length/350)))
        out['Hinge'+d]=(knee,lr,.93-.1*rise)
        orient=rz(s*(13+4*rise+9*wave+9*lunge))@ry(-s*(12+180*(1-flip)+5*wave+7*lunge))@rz(-180*s*(1-flip))
        foot=knee+V((s*(64+21*swing),39+72*s*swing,-349+163*swing))
        out['Slider'+d]=(knee,(-Z).rotation_difference(foot-knee).to_matrix(),1-.39*swing)
        out['Boot'+d]=(foot,orient,1.)
        # Arm hatch rises outboard around its elbow bearing, the silver cuff slides forward.
        sweep=ev(2.53+shift,3.71+shift)
        silver=ev(3.61+shift,4.48+shift)
        lever=top+coat@V((s*(247+50*spread),-4,26+75*spread))
        shoulder_rot=coat@ry(-s*(7+5*jump+13*wave))
        pose=wave if s<0 else 0
        elbow=coat@ry(-s*(33-12*spread+8*jump+15*breath+21*lunge+14*wave-35*drive+9*ready))@rx(
            -6-28*open_arms-(40-13*s)*drive+41*lunge*s-83*pose)
        cuff=coat@rz(-s*(74*drive)-18*pose+s*11*ready)@ry(-s*(41-28*spread+18*jump+11*breath+32*lunge-12*drive-15*pose+20*ready))@rx(
            -9-60*open_arms-19*spread-(58-13*s)*drive+41*s*lunge-123*pose-12*wave-19*ready)
        out['Shoulder'+d]=(lever+coat@Z*38,shoulder_rot,.80+.2*spread)
        out['Upper'+d]=(lever,elbow,.85+.15*spread)
        el=lever-elbow@Z*(224+39*spread)
        # Sleeve sockets remain on the fixed stub until the covers have cleared.
        out['Elbow'+d]=(el,cuff,.63+.37*silver)
        out['Cuff'+d]=(el+cuff@Z*(72*(1-silver)),cuff,.54+.46*silver)
        out['Hand'+d]=(el-cuff@Z*(62+198*silver),cuff@rz(14*s*wave),.39+.61*silver)
        # Outer fin hinges around local Y, turning up first and then pivoting behind the elbow.
        front=41-28*spread+18*jump+11*breath+32*lunge-69*drive
        fwd=-9-60*open_arms-19*spread-79*drive+41*s*lunge-132*pose-15*wave
        cover=coat@ry(-s*mix(front,204-34*lunge,sweep))@rx(mix(fwd,157,sweep))
        out['Panel'+d]=(el+elbow@V((s*149*sweep,132*sweep,149*sweep)),cover,.944+.08*spread)
    return out

def build(m):
    import bpy
    old=set(bpy.context.scene.objects)
    parents={'Belt':'Master','Chest':'Belt','Diver':'Chest','Plate':'Chest','Shark':'Chest','Wing':'Shark',
            'Jaw':'Shark','Tail':'Spine5','Leg':'Belt','Hinge':'Leg','Slider':'Hinge','Boot':'Hinge','Shoulder':'Chest','Upper':'Shoulder',
            'Panel':'Upper','Elbow':'Upper','Cuff':'Elbow','Hand':'Cuff'}
    for i in range(6):parents['Spine'+str(i)]='Spine'+str(i-1) if i else 'Shark'
    for key,(p,r,k) in schedule(0).items():
        parent=parents[key.split('.')[0]]
        if parent in ('Upper','Shoulder','Cuff','Hinge','Leg','Elbow'):parent+=key[-2:]
        m.bone(key,parent,p)
    assembly(m)
    for ob in set(bpy.context.scene.objects)-old:
        key=ob['part']
        if key.startswith("Boot."):
            s=1 if key.endswith(".L") else -1
            for v in ob.data.vertices:
                if abs(v.co.z)>274:
                    ratio=min(1,(abs(v.co.z)-274)/73)
                    v.co.z=(1 if v.co.z>0 else -1)*(min(abs(v.co.z),363)+s*.212557*v.co.x*ratio)
            ob.data.update()
        ob.location+=m.piv[key]

def pose(m,t):
    for key,(p,r,k) in schedule(t).items():m.place(key,p,r,k)
    m.lift=215*(e(t,2.19,2.92)-e(t,5.77,6.51))

def camera_angles(t):
    return (25-43*e(t,.13,1.58)+21*e(t,1.79,2.82)+7*e(t,3.07,4.28)
          +57*e(t,4.25,5.3)-40*e(t,5.49,6.91)-48*e(t,6.9,8.39)+13*e(t,8.83,9.88),
          5+4*bump(t,2.5,4.58)-4*bump(t,5.2,8.48))

