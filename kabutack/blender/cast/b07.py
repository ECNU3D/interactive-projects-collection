"""Gerotan. Double-ended diver with a sliding dorsal cradle and toe turbines.
Dimensions in mm. All poses are solved about the hinges in the normal hull.
"""
from fleet import *
L='#699f2a';D='#376017';G='#83b734';T='#ffbe19'
P='#416e23';W='#bcc4c8';F='#27411c'
CHAPTERS=[(0,'蛙掌招呼'),(.24,'开启腹舱'),(.94,'双蝌蚪探头'),(1.78,'回舱扣锁'),
          (2.35,'合掌蓄力'),(2.96,'跃起倒转'),(3.37,'蛙首后移'),(4.12,'腰胯下放'),
          (4.46,'双腿旋开'),(5.43,'蹼足翻腕'),(6.08,'潜水盔升起'),(6.83,'落地'),
          (7.24,'双掌划水'),(8.43,'展掌亮相'),(9.17,'收势')]

def setup(m):
    import build_kabutack as kit
    for key,rgb,metal,rough,coat in [
        ('Inlet',(.005,.048,.148),.64,.15,.81),
        ('Cobalt',(.009,.095,.26),.49,.195,.72),
        ('Oculus',(.243,.0015,.004),.38,.15,.84),
        ('Enamel',(.52,.58,.65),.48,.285,.31),
        ('Pewter',(.26,.305,.36),.8,.32,.16),
        ('Vulcan',(.019,.026,.012),.02,.52,.08),
        ('Lime',(.154,.333,.045),.09,.355,.13),
        ('Butter',(.988,.666,.122),.02,.35,.1),
        ('Iris',(.009,.006,.005),.07,.28,.15)]:
        m.m[key]=kit.mat('B07 | '+key,rgb,metal,rough,coat)

def oval(w,h,p=.82,n=48):
    return [(w*signpow(cos(2*pi*i/n),p),h*signpow(sin(2*pi*i/n),p)) for i in range(n)]

def loft(m,label,key,profile,power=.79,n=52):
    # Axially offset sections for aerodynamic, asymmetric shells.
    m.stack(label,key,[[(x,y+cy,z) for x,y in oval(w,d,power,n)] for z,w,d,cy in profile],smooth=True)

def path(m,label,key,points,r):
    m.tube(label,key,[V(p) for p in points],r)

def shell_panel(m,label,key,surface,rows,s=1,offset=0,thick=6,edge=1.4,n=30):
    layers=[]
    for z,a,b in rows:
        band=[]
        for i in range(n+1):
            x=s*mix(a,b,i/n)
            band.append(V((x,surface(x,z)+offset,z)))
        layers.append(band+[p+Y*thick for p in band[::-1]])
    return m.stack(label,key,layers,edge,True)

def mask(m):
    # The mouth rim rises at both cheeks. Keep the visor and bill as one silhouette.
    rows=[]
    for z,w,d,cy,k in [(-67,304,287,-10,1),(-63,316,299,-9,1),(-54,320,301,-9,1),
                         (-30,319,298,-8,.9),(8,312,287,-5,.77),(55,289,262,3,.6),
                         (100,251,228,15,.35),(145,186,179,20,.17),(174,111,114,27,.04),(183,47,63,28,0)]:
        rows.append([(x,y+cy,z+k*(14*(x/w)**2+max(0,y/d)*15)) for x,y in oval(w,d,.88,76)])
    m.stack('Face | upturned bill',L,rows,smooth=True)
    loft(m,'Face | lower shell',L,[(-214,137,107,72),(-202,197,143,71),(-160,264,184,69),
            (-106,295,200,68),(-64,309,206,66),(-41,311,202,66)],.81)
    m.lens('Face | mouth','line',(0,-42,-74),282,221,58,.84)
    m.lens('Face | chin ring','Vulcan',(0,-41,-184),176,141,71,.75)
    m.disc('Face | neck seal','black',-Z*215,Z,147,73,8)
    for s in (-1,1):
        p=V((s*149,0,139))
        m.round('Eye | tapered housing',L,p,-Y,[(-46,87,88),(-27,109,109),(71,117,118),
                (211,123,123),(249,124,124),(260,120,120),(265,115,115)],52)
        m.round('Eye | domed rear cap','Enamel',p,Y,[(-56,112,112),(-49,114,114),(23,109,108),
                (42,105,104),(60,96,96),(76,78,79),(87,52,53),(92,22,24)],48)
        m.disc('Eye | bead gasket',D,p-Y*263,Y,114,18,5)
        m.disc('Eye | warm sclera','Butter',p-Y*271,Y,109,13,4)
        m.lens('Eye | inward iris','Iris',p+V((-28*s,-277,-3)),65,6.3,78,.94)
        m.lens('Eye | highlight','ivory',p+V((-39*s,-284,-2)),30,3.8,31)
        # Rolled silver panels wrap the head instead of protruding boxes.
        panels=[]
        for j in range(10):
            z=-4+j*12.4
            a=(z+4)/114
            w=323-36*a-8*a*a
            panels.append([(s*(w-(y/115)**2*26+off),y+29,z)
                           for off,seq in [(5,range(-6,7)),(-28,range(6,-7,-1))] for n in seq for y in [n*17]])
        m.stack('Temple | curved radiator','Enamel',panels,5,True)
        for i in (-1.5,-.5,.5,1.5):
            y=21*i
            path(m,'Temple | gill','Pewter',[(s*(328-36*a-8*a*a-(y/115)**2*26),y+29,-4+a*114)
                 for a in (.21,.38,.55,.72,.82)],3.6)
        m.disc('Face | hinge pad',D,(s*285,29,-89),X,41,42,5)
        m.disc('Face | cheek pin','silver',(s*306,29,-89),X,30,11,3)

def lid(m):
    for key,w,y in [('Pewter',111,3),('Enamel',109,0)]:
        m.stack('Eye | half moon',key,[[(w*cos(i*pi/44),depth,w*sin(i*pi/44)+z) for i in range(45)]
                    for z,depth in [(0,y+3),(0,y-1),(1,y-4)]],1.7,True)
    m.block('Eye | lower seal','line',(0,2,-2),(214,5,3.2),1.5)

def jaw(m):
    # Jaw local origin is the hinge just beneath the outer eye corners.
    loft(m,'Jaw | crescent','Enamel',[(-133,65,60,-122),(-128,114,99,-122),(-109,169,134,-119),
            (-86,210,170,-116),(-58,236,199,-112),(-23,253,214,-109),(-6,258,218,-108),
            (1,257,217,-108),(5,253,214,-108)],.83)
    m.lens('Jaw | inner lip','line',(0,-109,5),252,211,16,.87)
    for s in (-1,1):
        m.rod('Jaw | hinge','nickel',(s*218,-99,-22),(s*271,0,0),31)

HINGE=V((0,-181,-237))
def locker(m):
    # A continuous U-section around a real recess. The lower jaw and the
    # folding head share the roof of this chamber.
    rows=[]
    for z,w,d,a,front in [(-278,194,184,141,-127),(-268,227,199,158,-156),
             (-248,250,219,183,-172),(-201,269,232,210,-182),(-131,282,241,235,-189),
             (-44,286,243,241,-188),(46,277,237,228,-184),(118,259,223,203,-177),
             (172,241,209,164,-166),(211,220,192,99,-151),(234,208,186,57,-144),
             (254,179,172,34,-122),(262,161,164,27,-108)]:
        flank=[(a+(w-a)*signpow(sin(i*pi/32),.83),front*signpow(cos(i*pi/32),.77)) for i in range(17)]
        flank+=[(w*signpow(cos(i*pi/40),.81),d*signpow(sin(i*pi/40),.81)) for i in range(1,21)]
        poly=flank+[(-x,y) for x,y in flank[-2::-1]]
        poly+=[(-a+9,front+3),(-a+15,front+13),(-a+18,-94),(-a+23,-68),(a-23,-68),
               (a-18,-94),(a-15,front+13),(a-9,front+3)]
        rows.append([(x,y,z) for x,y in poly])
    m.stack('Body | recessed clamshell',L,rows,4,True)
    m.disc('Body | pilot ring','nickel',Z*249,Z,165,25,5)
    m.disc('Body | neck seat',L,Z*267,Z,144,42,7)
    m.disc('Body | lower race',D,-Z*263,Z,167,52,9)
    m.disc('Body | throat','rubber',-Z*281,Z,130,21,5)
    border=[(-185,-222),(-220,-140),(-221,-5),(-194,84),(-112,169),(-48,181),
             (48,181),(112,169),(194,84),(221,-5),(220,-140),(185,-222)]
    for k,y,f in [(P,-76,1),(D,-83,.95)]:
        m.plate('Locker | mounting flange',k,[(x*f,z*f) for x,z in border],y,22,6)
    m.box('Locker | inner frame',L,(0,-95,-6),(257,26,297),10,28)
    m.box('Locker | intake',F,(0,-109,43),(192,18,165),6,16)
    for i in range(6):
        m.block('Locker | louver',P,(0,-117,-21+i*26),(179,20,18),5,rx(-15))
        m.block('Locker | louver edge',L,(0,-127,-16+i*26),(164,4,6),2)
    m.box('Locker | coupler',D,(0,-107,-101),(206,27,67),8,13)
    for j in (-1,0,1):
        m.box('Locker | socket','rubber',(j*63,-124,-97),(35,11,30),4)
    for s in (-1,1):
        m.box('Body | fold rail',D,(s*89,218,66),(91,123,311),16,19)
        m.disc('Body | cradle axle','nickel',(s*101,263,182),X,48,94,7)
        m.box('Body | side hatch',D,(s*272,34,-99),(22,132,120),9,6)
        for z in (-132,-100,-68):
            m.block('Body | side louver',P,(s*285,34,z),(12,103,13),5)
        m.disc('Locker | corner journal','nickel',HINGE+X*s*165,X,32,101,6)
        m.disc('Locker | pivot','Pewter',HINGE+X*s*215,X,24,8,3)
        m.disc('Shoulder | bearing','Pewter',(s*232,-17,164),X,85,75,9)
        m.rod('Shoulder | strap','Enamel',(s*236,-78,117),(s*194,-140,204),35)
        m.disc('Shoulder | lock','nickel',(s*197,-146,204),Y,32,56,5)
        m.disc('Shoulder | lock face','silver',(s*197,-177,204),Y,24,8,2)

def hatch(m):
    table=[(-10,125,44),(-5,169,67),(13,207,87),(39,235,109),(86,251,126),
           (140,259,140),(197,260,144),(245,257,143),(296,245,133),(344,224,115),
           (382,196,94),(414,159,76),(441,106,49),(449,76,37),(452,42,28)]
    def surface(x,z):
        for a,b in zip(table,table[1:]):
            if z<=b[0]:
                w,d=[mix(c,d,(z-a[0])/(b[0]-a[0])) for c,d in zip(a[1:],b[1:])]
                return -d*max(.005,1-abs(x/w)**2.57)**.43
        return -25
    grid=[]
    for z,w,d in table:
        band=[V((x,surface(x,z),z)) for j in range(57) for x in [w*sin((j-28)*pi/56)]]
        grid.append(band+[V((p.x,8,p.z)) for p in band[::-1]])
    m.stack('Hatch | wraparound fairing','Enamel',grid,2,True)
    # The gold portions stop above the latch, which becomes the top of
    # the breastplate after inversion. Follow the bulge of the metal.
    panel=[(87,95,226),(96,94,231),(119,86,235),(143,70,235),(158,50,235),
           (169,18,235),(197,18,235),(245,18,230),(295,18,218),(341,18,196),
           (377,18,166),(402,18,128),(416,18,94),(421,18,68),(423,18,46)]
    for s in (-1,1):
        shell_panel(m,'Hatch | insert seat','#a86b0d',surface,[(z,max(13,l-3),h+3) for z,l,h in panel],s,-3,9)
        shell_panel(m,'Hatch | enamel',T,surface,panel,s,-6,8)
    for h in (186,199):m.block('Hatch | index','line',(0,-146,h),(31,7,7),1.4)
    lock=[(-11,-73,73),(4,-76,76),(86,-76,76),(116,-68,68),(133,-56,56),
          (146,-39,39),(153,-24,24),(157,-8,8)]
    def lip(x,z):return -137-.048*z+.0012*x*x
    shell_panel(m,'Latch | stepped support',L,lip,lock,1,0,122,4)
    m.disc('Latch | seat',D,(0,-140,91),Y,58,14,4)
    m.disc('Latch | rolled rim','chrome',(0,-148,91),Y,54,16,4)
    m.disc('Latch | rubber seal','line',(0,-155,91),Y,48,9,2)
    m.lens('Latch | signal glass','Oculus',(0,-158,91),47,22,47)
    m.lens('Latch | catchlight','glint',(-16,-177,108),4,2,4,n=12)
    m.rod('Latch | axle','silver',(-172,0,0),(172,0,0),23)
    m.box('Hatch | tray','Pewter',(0,8,213),(319,23,346),10,56)
    m.box('Hatch | relief','silver',(0,22,216),(309,12,323),5,55)
    for s in (-1,1):
        m.box('Hatch | socket',D,(s*69,29,217),(105,11,233),5,27)
        m.box('Hatch | finger rest',L,(s*69,35,217),(98,10,226),5,26)
        m.rod('Hatch | polished rail','chrome',(s*140,29,94),(s*140,29,322),11)
        m.disc('Hatch | key',P,(s*72,41,292),Y,25,11,4)
    m.box('Hatch | top lock','nickel',(0,3,429),(94,25,34),7,6)

def tadpole(m,s):
    m.lens('Scout | body',G,O,50,34,53,.93,n=24)
    m.lens('Scout | throat','#cdea67',(0,-12,-14),41,27,29,n=20)
    path(m,'Scout | smile',F,[(-20,-34,2),(-13,-36,-2),(0,-38,-5),(13,-36,-2),(20,-34,2)],2)
    for q in (-1,1):
        m.lens('Scout | eye mound',G,(q*23,-14,30),23,21,25,n=18)
        m.lens('Scout | yellow eye','Butter',(q*23,-31,32),17,9,17,n=18)
        m.lens('Scout | eye','Iris',(q*21,-40,31),11,4,13,n=16)
        m.lens('Scout | sparkle','glint',(q*18,-44,36),4,2,4,n=10)
    m.b='Fin'+side(s)
    m.stack('Scout | tail',G,[[(x+s*o,y,z) for x,y in oval(w,d,.78,18)] for z,o,w,d in [
       (-124,-2,1,1),(-111,2,12,4),(-90,10,20,6),(-70,11,22,7),(-46,0,16,7),
       (-31,-7,12,10),(-16,-6,15,14),(4,0,17,15)]],smooth=True)
    path(m,'Scout | tail fold',L,[(0,-11,0),(-6*s,-12,-22),(s,-8,-45),(10*s,-6,-73),
          (10*s,-4,-87),(0,-2,-114)],3)

def diver(m):
    m.disc('Neck | seal','rubber',-Z*152,Z,100,91,6)
    for i in range(3):m.disc('Neck | ring','nickel',-Z*(132+20*i),Z,104,13,4)
    loft(m,'Helmet | green hood',L,[(-144,64,86,4),(-123,108,115,0),(-55,136,134,4),
         (39,145,147,3),(93,132,133,-3),(131,103,101,-15),(152,67,65,-25)],.78)
    # Visor is a convex, wraparound shield with a lifted nose bridge.
    loft(m,'Helmet | metal band','Enamel',[(-60,104,94,-44),(-52,133,123,-30),
        (-31,145,133,-23),(31,151,139,-22),(76,151,139,-21),
        (92,141,130,-20),(101,134,119,-21)],.70)
    for s in (-1,1):
        m.stack('Helmet | raised crown',L,[[(s*(x+offset),y+cy,z) for x,y in oval(w,d,.48,28)] for z,w,d,cy,offset in [
              (82,44,94,-16,70),(114,42,84,-21,71),(164,35,66,-23,70),(168,31,59,-24,70)]],smooth=True)
        m.block('Helmet | crown recess','Vulcan',(s*70,-95,135),(58,25,53),9,rx(-19))
        m.lens('Helmet | amber optic','Butter',(s*70,-112,135),23,17,23)
        m.disc('Helmet | ear seal','Pewter',(s*144,-7,0),X,61,24,6)
        m.disc('Helmet | earpiece','silver',(s*151,-7,0),X,57,36,7)
        m.disc('Helmet | recessed cap','Pewter',(s*168,-7,0),X,42,6,3)
        m.disc('Helmet | cushion','Enamel',(s*172,-7,0),X,37,7,3)
        m.disc('Helmet | screw','Pewter',(s*146,-64,30),X,8,14,1)
        for dy,dz,h in [(-13,0,36),(3,18,12),(3,-18,12)]:
            m.block('Helmet | side marks','Pewter',(s*149,-65+dy,30+dz),(5,3,h),1)
    m.stack('Helmet | crown spline',L,[[(x,y,z) for x,y in points] for z,points in [
        (82,[(-35,-161),(35,-161),(35,-70),(-35,-70)]),
        (100,[(-36,-158),(36,-158),(36,-65),(-36,-65)]),
        (125,[(-32,-145),(32,-145),(32,-45),(-32,-45)]),
        (154,[(-31,-103),(31,-103),(31,24),(-31,24)])]],4,True)
    path(m,'Helmet | silver stripe','silver',[(0,-148,125),(0,-129,144),(0,-106,155),(0,-71,155)],6)
    def shield(x,z):return -176+49*(x/151)**2.0+.0028*(z-12)**2
    shell_panel(m,'Helmet | visor header','line',shield,[(62,-131,131),(66,-145,145),
                (73,-145,145),(76,-132,132)],1,-4,52,1.8,50)
    def glass(key,w,h,offset):
        # Loft continuous top-to-bottom nested curved bands across the nose.
        rows=[]
        for a in (-.997,-.986,-.954,-.84,-.68,-.42,0,.42,.68,.84,.954,.986,.997):
            band=[]
            for j in range(61):
                x=w*signpow(2*j/60-1,.86)*max(.001,1-abs(a)**3.35)**.33
                z=7+h*a+28*(1-a)*.5*exp(-(x/39)**2)
                band.append(V((x,shield(x,z)+offset+4*a*a,z)))
            rows.append(band+[p+Y*32 for p in reversed(band)])
        m.stack('Goggles | '+key,key,rows,1.4,True)
    glass('Pewter',138,55,-3)
    glass('silver',135,53,-7)
    glass('line',127,48,-11)
    glass('Inlet',121,44,-14)
    # Lower blue-green tint beneath the horizon.
    glass('Cobalt',116,39,-15)
    m.lens('Mask | collar','nickel',(0,-128,-81),87,54,58,.8)
    m.plate('Mask | nose bridge','silver',[(-45,-58),(-15,-22),(15,-22),(45,-58)],-174,25,4)
    m.disc('Mask | gasket','rubber',(0,-176,-83),Y,53,18,5)
    m.disc('Mask | regulator','silver',(0,-193,-83),Y,48,28,5)
    m.disc('Mask | inset','Pewter',(0,-207,-82),Y,38,7,3)
    m.disc('Mask | grill','Enamel',(0,-212,-82),Y,34,6,2)
    m.rod('Mask | handle','chrome',(0,-220,-125),(0,-220,-64),6)
    m.disc('Mask | bolt','silver',(0,-220,-70),Y,13,12,3)
    m.disc('Mask | pad',D,(0,-208,-124),Y,9,15,2)
    for s in (-1,1):
        m.disc('Mask | coupling','Pewter',(s*72,-146,-84),X,36,39,6)
        m.disc('Mask | flange','silver',(s*88,-146,-84),X,30,18,5)
        def tube_pos(t):
            return V((s*(86+86*sin(pi*t*.7)),-146+154*t**2,-84-88*t**1.85))
        path(m,'Mask | flexible hose','Pewter',[tube_pos(i/24) for i in range(25)],12)
        for i in range(26):
            t=sqrt(.105+i*.895/26)*1.3-.3
            m.disc('Mask | hose rib','silver',tube_pos(t),tube_pos(t+.01)-tube_pos(t-.01),13,5,1.3)
    m.disc('Snorkel | hinge','nickel',(168,10,35),Z,20,152,4)
    m.disc('Snorkel | concertina','Pewter',(168,10,131),Z,15,102,3)
    for i in range(6):
        m.disc('Snorkel | sleeve','silver',(168,10,95+i*13),Z,18,10,3)
    m.box('Snorkel | air intake','silver',(168,10,216),(49,61,89),7,4)
    m.box('Snorkel | lining','Pewter',(168,-21,217),(34,8,69),3)
    m.box('Snorkel | filter','sky',(168,-26,217),(26,6,57),2)

def hand(m,s,kind):
    d=side(s)
    if kind=='Digits':s=-s
    # +Y is the palm. When the elbow bends the web rotates towards camera.
    m.b=kind+d
    m.disc('Hand | cuff',D,Z*2,Z,56,46,7)
    m.disc('Hand | hinge',L,-Z*16,Z,50,22,5)
    loft(m,'Hand | mitt','Lime',[(-108,58,24,4),(-96,66,33,2),(-63,68,38,0),
       (-37,58,33,1),(-19,48,31,0),(-9,43,26,0)],.7,32)
    m.lens('Hand | grip pad',L,(s*16,24,-68),43,16,32,n=24)
    m.lens('Hand | thumb pad','Lime',(-41*s,18,-58),27,22,35,n=24)
    for i in range(5):
        thumb=i==4
        rad=17 if thumb else (13.9 if i!=3 else 12.6)
        m.b=kind+'Base'+str(i)+d
        m.lens('Hand | knuckle','Lime',O,rad,rad,rad,n=14)
        m.disc('Hand | phalanx',L,-Z*17,Z,rad,32,5)
        m.disc('Hand | first flex',D,-Z*34,Z,rad*.84,12,3)
        m.b=kind+'Tip'+str(i)+d
        h=(31,37,32,24,26)[i]
        m.disc('Hand | mid phalanx',L,-Z*(h*.46),Z,rad*.97,h,5)
        m.disc('Hand | second flex',P,-Z*h,Z,rad*.82,9,2)
        m.rod('Hand | distal',L,(0,0,-h),(0,4,-h-20),rad*.93,4)
        if kind=='Palm':
            m.lens('Hand | frog suction bulb',G,(0,6,-h-23),rad*1.29,rad*1.24,rad*1.23,n=16)
            m.disc('Hand | disc',L,(0,19,-h-23),Y,rad*.71,6,2)
        else:
            m.lens('Hand | fingertip',L,(0,5,-h-20),rad*.94,rad,rad,n=16)

def arms(m,s):
    d=side(s)
    m.b='Upper'+d
    m.lens('Arm | shoulder bearing','Vulcan',O,68,68,70)
    loft(m,'Arm | shoulder fairing',L,[(-158,61,60,0),(-140,68,67,0),(-53,77,76,0),
        (-24,73,72,0),(-4,64,63,0),(15,44,43,0)],.93)
    for h in (154,175):m.disc('Arm | elbow sleeve','Enamel',-Z*h,Z,62,14,4)
    m.b='Fore'+d
    m.lens('Arm | joint','Vulcan',O,56,60,56)
    m.disc('Arm | pivot','nickel',O,X,46,124,7)
    loft(m,'Arm | forearm',L,[(-190,42,43,0),(-173,48,47,0),(-124,61,61,0),
            (-79,64,66,0),(-44,58,59,0),(-36,49,50,0)],.93)
    m.disc('Arm | upper ferrule','Enamel',-Z*42,Z,61,23,6)
    m.disc('Arm | cuff','silver',-Z*174,Z,51,18,4)
    hand(m,s,'Palm')
    m.b='Plate'+d
    # Folded C channel. Inner stop and root socket engage the edge of the hull.
    m.disc('Shoulder | cam','rubber',(s*60,0,-44),X,71,126,9)
    m.box('Shoulder | hinge','Pewter',(s*42,0,-6),(87,182,127),13,22)
    m.stack('Shoulder | aerofoil','Enamel',[[(s*x,y,z) for y,z in [(-w,top),(-w,top-29),
            (-w+16,low),(w-16,low),(w,top-29),(w,top)]] for x,w,low,top in [
            (0,98,-23,9),(53,130,-44,47),(86,137,-41,87),(288,121,24,105),
            (341,103,42,109),(359,87,70,107)]],6)
    m.stack('Shoulder | top rail','silver',[[(s*x,y,z) for y,z in [(-w,h-30),(-w,h),
          (w,h),(w,h-30)]] for x,w,h in [(72,140,83),(88,144,99),(329,112,119),(355,95,115)]],5)
    m.stack('Shoulder | inset','Pewter',[[(s*x,y,h+z) for y,z in [(-w,0),(w,0),(w,-7),(-w,-7)]]
            for x,w,h in [(102,105,104),(318,80,121)]],3)
    m.b='Pod'+d
    m.lens('Thigh | pivot','rubber',O,79,83,81)
    m.disc('Thigh | hydraulic shaft','Vulcan',-Z*157,Z,67,280,11)
    loft(m,'Thigh | shell',L,[(-155,87,84,0),(-141,91,91,0),(-58,94,93,0),
               (-31,87,86,0),(-14,71,70,0)],.79)
    for i in range(5):m.disc('Thigh | flexible segment',L,-Z*(159+i*26),Z,81,15,4)
    m.b='Strap'+d
    m.box('Thigh | articulated strap',G,(0,-77,-207),(86,48,171),16,17)
    for z in (-157,-253):
        m.disc('Thigh | stud seat',L,(0,-100,z),Y,32,8,3)
        m.lens('Thigh | stud',L,(0,-105,z),25,11,25)

def gauntlet(m,s):
    m.disc('Knee | roller',L,O,X,87,192,11)
    for q in (-1,1):
        for key,r,w,x in [('Pewter',89,19,94),('Enamel',87,47,117),('nickel',67,9,142),
                          ('silver',61,6,147)]:
            m.disc('Knee | side pivot',key,X*q*x,X,r,w,min(6,w*.38))
    m.stack('Shin | tapered shell','Enamel',[[(x,y,z) for y,z in [
        (-126,24),(-143,-8),(-118,-251),(104,-251),(120,-37),(75,-12),
        (72,-57),(36,-92),(-38,-92),(-89,-62),(-91,21)]] for x in (-111,111)],13)
    for h,w,dep,height,k in [(-229,114,239,39,L),(-260,118,241,37,'Enamel'),(-280,96,196,18,'line')]:
        m.box('Shin | cuff',k,(0,-7,h),(w*2,dep,height),7,13)
    m.block('Shin | cuff edge',L,(0,-126,-236),(211,13,23),4)
    m.block('Shin | throat','Vulcan',(0,-127,-3),(147,16,54),6,rx(-9))
    m.block('Shin | lip','Enamel',(0,-142,-23),(211,17,24),5,rx(-9))
    m.disc('Shin | piston',P,-Z*281,Z,63,98,9)
    m.disc('Shin | green bezel',L,-Z*314,Z,69,19,6)
    m.disc('Shin | ankle bridge',L,(0,31,-298),X,43,177,5)
    for q in (-1,1):
        m.disc('Shin | ankle fork','nickel',(q*95,31,-298),X,47,55,6)
        m.disc('Shin | ankle cap','silver',(q*123,31,-298),X,36,7,3)

def flipper(m):
    outline=[(-133,-244),(-113,-270),(113,-270),(133,-244),(134,-140),(109,-45),
            (107,87),(83,110),(-83,110),(-107,87),(-109,-45),(-134,-140)]
    m.stack('Foot | flipper body',L,[[(x*w,(y+78)*d-78,h) for x,y in outline]
            for h,w,d in [(9,.97,.98),(15,1,1),(44,1,1),(92,.91,.93),(106,.88,.91)]],7)
    m.block('Foot | sole bed',P,(0,-80,12),(212,355,16),6)
    for h,d in [(67,72),(-53,112),(-196,108)]:
        m.block('Foot | traction block',L,(0,h,11),(206,d,22),5)
        for q in (-1,1):m.block('Foot | edge cleat',G,(98*q,h,8),(11,d-11,15),3)
    m.box('Foot | binding',L,(0,-12,111),(167,173,69),16,19)
    m.stack('Foot | silver instep','Enamel',[[(x,y,z) for y,z in [
        (-275,6),(-273,49),(-260,89),(-245,107),(-117,113),(-92,138),(-63,151),(38,151),
        (38,104),(-105,87),(-225,49),(-240,7)]] for x in (-36,36)],5)
    m.block('Foot | toe division',P,(0,-191,109),(209,3,7),1)
    m.box('Foot | heel recess',F,(0,101,47),(134,19,46),7,6)
    m.box('Foot | heel flange',P,(0,106,26),(124,12,12),4)
    m.disc('Foot | locking pin',P,(0,32,151),X,37,146,4)
    m.box('Foot | axle carriage',L,(0,38,126),(151,108,65),16,16)

def hero_leg(m,s):
    m.lens('Hip | ball','Vulcan',-Z*63,118,118,124)
    for i in range(6):
        m.disc('Hip | bellows','Enamel',-Z*(27+i*33),Z,110+11*sin((i+1)*pi/7),20,5)
    # Cut the upper thigh diagonally to expose the flexible hip bellows.
    m.stack('Leg | cutaway thigh','Enamel',[[(x,y,z-rise*x*s/114) for x,y in oval(w,d,.48,40)] for z,w,d,rise in [
             (-359,90,90,0),(-346,101,101,0),(-183,115,119,0),(-158,117,123,-37),
             (-139,118,125,-62),(-133,115,122,-62)]],smooth=True)
    m.disc('Leg | stem','Vulcan',-Z*397,Z,89,140,9)
    for i in range(4):m.disc('Leg | flex','Enamel',-Z*(344+30*i),Z,100,19,4)

def shin(m):
    loft(m,'Boot | barrel','Enamel',[(-364,99,107,0),(-337,94,102,0),(-263,97,104,1),
        (-227,111,117,0),(-213,119,121,0),(-58,119,125,0),(-22,107,109,0),(4,75,81,0)],.69)
    m.disc('Boot | ankle','Pewter',-Z*339,Z,103,64,6)
    for z in (-355,-320):m.disc('Boot | retaining ring','silver',Z*z,Z,110,13,4)
    loft(m,'Boot | heel','Enamel',[(-602,140,148,0),(-596,144,151,0),(-405,133,131,4),
               (-391,126,126,2),(-367,114,116,0),(-360,101,102,0)],.57)
    m.plate('Boot | knee plate',L,[(-57,-166),(-61,-11),(-52,16),(-29,35),(29,35),
             (52,16),(61,-11),(57,-166)],-120,78,10)
    m.disc('Boot | latch','Pewter',(0,-161,-23),Y,35,8,3)
    m.disc('Boot | face','silver',(0,-170,-23),Y,29,17,4)
    for s in (-1,1):
        m.disc('Boot | hinge',D,(s*110,0,-74),X,84,37,6)
        m.disc('Boot | knee face',L,(s*129,0,-74),X,72,22,6)
        m.disc('Boot | bearing',P,(s*139,0,-74),X,62,5,2)
        m.disc('Boot | center',L,(s*141,0,-74),X,57,6,2)
    for w,y,k in [(91,0,L),(70,-4,P),(64,-7,T)]:
        m.stack('Boot | diving toe',k,[[(x,y+a,z) for a,z in [(-257,-619),(-247,-564),
              (-151,-369),(-116,-356),(-39,-394),(-38,-618)]] for x in (-w,w)],5)
    for i in range(4):
        z=-393-i*14
        m.block('Boot | toe groove','#a56c18',(0,-161+(z+369)*.492,z),(114,6,3),1.2,rx(-26))
    m.disc('Boot | foot rim','Pewter',-Z*601,Z,144,32,4)
    m.disc('Boot | outlet','line',-Z*611,Z,128,13,4)
    m.disc('Boot | impeller','Pewter',-Z*616,Z,105,4,1)
    m.disc('Boot | gold bearing','gold',-Z*617,Z,25,4,1)
    for i in range(9):
        q=rz(i*40)
        m.stack('Boot | turbine vanes','silver',[[q@V((x,y,h)) for x,y in [
            (18,8),(90,18),(98,-19),(66,-3),(18,3)]] for h in (-618,-614)],1)

def assembly(m):
    m.b='Hull';locker(m)
    m.b='Door';hatch(m)
    m.b='Frog';mask(m)
    m.b='Jaw';jaw(m)
    m.b='Head';diver(m)
    m.b='Hip'
    loft(m,'Pelvis | waist',L,[(-120,85,94,0),(-73,152,108,0),(-36,179,122,0),
                   (25,177,126,0),(119,150,125,0),(152,143,125,0)],.67)
    m.disc('Waist | collar','nickel',Z*62,Z,164,25,5)
    m.disc('Waist | seal',D,Z*74,Z,157,19,5)
    outline=[(-190,46),(-184,-57),(-102,-70),(-72,-113),(-47,-194),
             (0,-201),(47,-194),(72,-113),(102,-70),(184,-57),(190,46)]
    m.plate('Pelvis | silver plate','Enamel',outline,-121,71,8)
    m.plate('Pelvis | green plate',L,[(x*.933,z*.93) for x,z in outline],-156,22,5)
    m.disc('Pelvis | seal',D,(0,-164,43),Y,48,9,3)
    m.disc('Pelvis | lock',L,(0,-169,43),Y,41,9,3)
    for s in (-1,1):
        m.disc('Pelvis | lock pin','silver',(s*134,-174,-5),Y,28,18,4)
        d=side(s)
        m.b='Lid'+d;lid(m)
        m.b='Tad'+d;tadpole(m,s)
        arms(m,s)
        m.b='Glove'+d;gauntlet(m,s)
        m.b='Flip'+d;flipper(m)
        hand(m,s,'Digits')
        m.b='Leg'+d;hero_leg(m,s)
        m.b='Boot'+d;shin(m)
        m.b='Yoke'+d
        m.disc('Yoke | crossbar','Pewter',X*(s*90),X,24,179,6)
        m.disc('Yoke | outer carriage',P,X*(s*58),X,31,119,6)
        m.disc('Yoke | sleeve','silver',X*(s*115),X,34,15,3)
        m.b='Brace'+d
        m.disc('Cradle | cylinder','Pewter',-Z*130,Z,25,276,5)
        m.disc('Cradle | sliding sleeve','nickel',-Z*87,Z,29,177,7)
        m.disc('Cradle | head pin',D,-Z*258,X,32,82,5)

def schedule(t):
    ev=lambda a,b:e(t,a,b)
    bp=lambda a,b:bump(t,a,b)
    salute=bp(.03,.65)
    peek=ev(.24,.99)-ev(1.78,2.35)
    gather=bp(2.1,2.91)
    burst=bp(2.51,3.48)
    sink=bp(2.49,3.12)
    tuck=ev(2.97,4.31)
    turn=ev(2.96,4.36)
    shuttle=ev(3.37,4.38)
    return_=ev(5.11,6.21)
    hips=ev(4.12,4.89)
    knees=ev(4.46,5.7)
    spread=ev(5.43,6.65)
    visor=ev(6.08,6.85)
    land=bp(6.7,7.37)
    reach=ev(7.24,7.8)-ev(7.96,8.41)+ev(8.43,9.01)-ev(9.17,9.79)
    pull=bp(7.04,7.79)+bp(8.15,9.01)
    # roll around the longitudinal axis of the shot, bank through the dive
    roll=rz(6*salute-13*bp(3.07,4.12)-12*bp(7.75,8.78))@rx(-18*bp(2.8,4.28))@ry(180*turn)
    out={}
    def part(name,p,r=I,k=1):out[name]=(roll@V(p),roll@r,k)
    flip=ry(180)
    def hero(name,p,r=I,k=1):part(name,flip@V(p),flip@r,k)
    part('Hull',O)
    gate=rx(87*peek)
    part('Door',HINGE,gate)
    # Hinge connecting the neck to two slides. It waits outside the leg bay
    # until the rear boots have cleared, then seats above the lumbar panel.
    h=shuttle
    fg=V((0,-42,481)).lerp(V((0,849,48)),h)+V((0,129,360))*sin(pi*h)+V((0,-498,-42))*return_
    tilt=rx(-95*ev(3.57,4.29)+4*bp(.43,1.84)-8*gather)@ry(-6*salute)
    scale=1-.184*h
    def face(key,p,r=I):part(key,fg+tilt@(V(p)*scale),tilt@r,scale)
    face('Frog',O)
    face('Jaw',(0,29,-81),rx(4+5*bp(.38,1.1)+5*bp(1.19,2.12)+4*burst))
    hero('Head',(0,-24*visor,141+310*visor+19*bp(6.39,6.94)),rz(-14*bp(7.69,8.72)+6*bp(8.78,9.63))@rx(9*land),.32+.68*ev(5.73,6.59))
    hero('Hip',(0,75*(1-hips),-280-137*hips),I,.57+.43*hips)
    def hand_pose(kind,s,p,r,k,curl):
        d=side(s)
        part(kind+d,p,r,k)
        a=s if kind=='Palm' else -s
        for i in range(5):
            if i==4:
                start=V((-51*a,12,-53))
                base=ry(a*(44-38*curl))@rx(23+13*curl)
                tip=ry(-a*47*curl)@rx(10+53*curl)
            else:
                start=V(((i-1.5)*29*a,0,-94+abs(i-1.2)*2.5))
                base=ry((1.5-i)*a*(11-9*curl))@rx(6+59*curl)
                tip=rx(5+(79+i*4)*curl)
            u=p+r@(start*k)
            part(kind+'Base'+str(i)+d,u,r@base,k)
            part(kind+'Tip'+str(i)+d,u-r@base@Z*(36*k),r@base@tip,k)
    for s in (-1,1):
        d=side(s)
        u=ev(.9+.1*(s>0),1.39)-ev(1.62,1.92+.09*(s>0))
        nose=rx(-180+87*peek+86*u)@ry(s*6*u)@rz(s*18*u)
        root=HINGE+gate@V(((70+16*u)*s,44,296+37*u))
        tad=root+nose@Z*147
        part('Tad'+d,tad,nose)
        part('Fin'+d,tad-nose@Z*37,nose@ry(s*13*u*sin(15*t)))
        face('Lid'+d,(149*s,-291,139),ry(s*(5*salute-10*peek-14*ev(2.27,2.87))))
        anchor=V((s*98,157,190))
        neck=fg+tilt@(V((s*104,98,-165))*scale)
        part('Brace'+d,anchor,rx(degrees(atan2((neck-anchor).y,-(neck-anchor).z))),(neck-anchor).length/258)
        shoulder=V((s*242,-7,161)).lerp(fg+tilt@(V((s*213,0,-184))*scale),tuck)
        clear=ev(3.37,3.9)-ev(4.33,4.87)
        shoulder+=X*(s*118*clear)
        root=V((s*108,shoulder.y,shoulder.z))
        part('Yoke'+d,root,I,(abs(shoulder.x)-108)/180)
        elbow=V((s*(375-91*gather+31*burst),-108-91*gather,50-32*peek+98*burst))
        wrist=V((s*(492-336*gather+89*burst-44*peek),-251-79*gather-42*peek,101+18*salute+62*gather+81*burst-64*peek))
        elbow=elbow.lerp(fg+tilt@(V((s*182,148,-225))*scale),tuck)+X*(s*(77*bp(3.22,4.19)+138*clear))
        wrist=wrist.lerp(fg+tilt@(V((s*104,327,-145))*scale),tuck)+X*(s*(137*bp(3.09,4.19)+233*clear))
        def link(key,a,b,length):
            part(key+d,a,(-Z).rotation_difference(b-a).to_matrix(),(b-a).length/length)
        # Two-segment IK preserves the elbow diameter while the arms follow the carriage.
        upper,fore=mix(192,159,tuck),mix(195,151,tuck)
        delta=wrist-shoulder
        axis=delta.normalized()
        length=min(delta.length,upper+fore-4)
        wrist=shoulder+axis*length
        along=(upper**2-fore**2+length**2)/(2*length)
        pole=(elbow-shoulder)+X*(s*(62+91*tuck))
        pole=(pole-axis*pole.dot(axis)).normalized()
        elbow=shoulder+axis*along+pole*sqrt(max(0,upper**2-along**2))
        link('Upper',shoulder,elbow,188)
        link('Fore',elbow,wrist,189)
        pr=rx(-167-22*salute+66*peek+35*gather+16*burst)@ry(-s*(42-56*gather-19*peek))
        pr=pr.to_quaternion().slerp((rx(-104+117*bp(3.14,4.24))@ry(-s*18*bp(3.18,4.22))).to_quaternion(),tuck).to_matrix()
        hand_pose('Palm',s,wrist,pr,.86-.19*tuck,.05+.06*peek+.13*tuck)
        a=ev(5.88,6.64)
        hero('Plate'+d,(s*(113+97*a),4,117+103*a),ry(-s*77*(1-a)),.19+.81*a)
        # Normal thighs become the upper arms. Keep the same knee axis, feed
        # the folded hand out through the shin while the foot hinges behind it.
        pivot=V((s*(136+211*spread),0,-238+53*spread+44*sink))
        bend=(1-spread)
        f=ry(-s*(20+143*spread+14*sink-9*land-19*reach+28*pull))@rx(-19*bend-8*spread-20*sink-26*pull-32*reach)
        joint=pivot-f@Z*280
        c=ry(-s*(8+162*spread+2*reach+46*pull))@rx(11*bend-26*spread+21*sink-103*reach-74*pull)
        wrist=joint-c@Z*298
        part('Pod'+d,pivot,f)
        part('Strap'+d,pivot,f,1-.997*ev(5.29,5.99))
        part('Glove'+d,joint,c)
        shoe=ev(5.57,6.39)
        start=rz(s*9).to_quaternion()
        end=(c@ry(s*(3+20*reach))@rx(90)).to_quaternion()
        fr=start.slerp(end,shoe).to_matrix()
        size=1-.125*shoe
        ankle=wrist+c@V((-s*(55+64*reach)*shoe,31+(41-21*reach)*shoe,0))
        part('Flip'+d,ankle-fr@V((0,31,151))*size,fr,size)
        palm=ev(5.92,6.58)
        p=wrist+c@V((0,-21*palm,165-199*palm))
        rot=c@rx(-6-37*reach-6*pull)@rz(-s*(40-36*reach))
        hand_pose('Digits',s,p,rot,.07+.93*palm,.76-.72*reach-.23*pull)
        # The two calf assemblies swing out laterally. Their ribbed joints
        # and turbines remain exposed on the backpack in normal mode.
        q=bp(4.43,5.59)
        hip=V((s*(124+8*hips),212*(1-hips),-63-396*hips))
        thigh=ry(-s*(1+15*hips+9*q+10*land))@rx(23*(1-hips)-8*hips-12*land)
        length=.61+.39*hips
        knee=hip-thigh@Z*(421*length)
        boot=ry(-s*180*(1-knees))@rz(-s*180*(1-knees))@rx(-14*(1-knees))
        hero('Leg'+d,hip,thigh,length)
        hero('Boot'+d,knee,boot,.91+.09*hips)
    return out

def build(m):
    import bpy
    old=set(bpy.context.scene.objects)
    setup(m)
    parents={'Hull':'Master','Frog':'Hull','Jaw':'Frog','Lid':'Frog','Door':'Hull','Tad':'Door',
             'Fin':'Tad','Hip':'Hull','Head':'Hull','Upper':'Hull','Fore':'Upper','Palm':'Fore','Pod':'Hull',
             'Glove':'Pod','Flip':'Glove','Digits':'Glove','Plate':'Hull','Leg':'Hip','Boot':'Leg',
             'Brace':'Hull','Yoke':'Hull','Strap':'Pod'}
    for k in ('Palm','Digits'):
        for i in range(5):
            parents[k+'Base'+str(i)]=k
            parents[k+'Tip'+str(i)]=k+'Base'+str(i)
    for key,(p,r,k) in schedule(0).items():
        parent=parents[key.split('.')[0]]
        if parent not in ('Master','Frog','Door','Hull','Hip'):parent+=key[-2:]
        m.bone(key,parent,p,hidden=key.startswith(('Lid','Tad','Fin')) or 'Tip' in key or 'Base' in key)
    assembly(m)
    # Per-joint support points keep the jump on a continuous trajectory. During
    # the roll the lowest part switches rapidly from flippers to elbow to head.
    import numpy as np
    support={}
    for ob in set(bpy.context.scene.objects)-old:
        values=np.empty(3*len(ob.data.vertices),'f')
        ob.data.vertices.foreach_get('co',values)
        support.setdefault(ob['part'],[]).append(values.reshape((-1,3)))
        ob.location+=m.piv[ob['part']]
    m.support={k:np.vstack(v) for k,v in support.items()}

def pose(m,t):
    positions=schedule(t)
    for key,(p,r,k) in positions.items():m.place(key,p,r,k)
    lift=347*(e(t,2.86,3.83)-e(t,6.26,6.88))
    weight=e(t,3.13,3.49)-e(t,5.59,6.15)
    if weight>0:
        import numpy as np
        bottom=min(float(np.min(m.support[key]@np.asarray(r[2],'f')))*k+p.z
                   for key,(p,r,k) in positions.items() if k>.006)
        arc=1067+209*e(t,3.13,3.88)+550*e(t,4.09,5.59)
        lift=mix(lift,max(80.,arc+bottom),weight)
    m.lift=lift

def camera_angles(t):
    return (-21+26*e(t,0,1.34)+23*e(t,1.75,2.87)-17*e(t,2.96,4.16)
          -65*e(t,4.17,4.79)+67*e(t,4.81,5.91)+16*e(t,6.02,7.28)-32*e(t,7.41,8.38)+5*e(t,9.08,9.8),
          5+16*(e(t,.26,.97)-e(t,1.96,2.67))+6*bump(t,3.95,5.46))
