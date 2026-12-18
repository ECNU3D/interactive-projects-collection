"""Spydon. Enamel drum, revolving face, silk frame and striped shoulder doors.
The rigid clip and both still poses share these castings. Units are millimetres.
"""
from math import sin,cos,pi,radians,sqrt
from mathutils import Matrix as Mat, Vector as V
import bpy
from b02.shell02 import Skin,X,Y,Z,side,signpow
I=Mat.Identity(3)
O=V((0,0,0))
ORIGIN=900*Z
FLIP=Mat.Diagonal(V((-1,1,-1)))
HEAD=V((0,-13,1325))
FAN=V((0,291,1290))
PIN=V((218,0,680))
def rx(a):return Mat.Rotation(radians(a),3,'X')
def ry(a):return Mat.Rotation(radians(a),3,'Y')
def rz(a):return Mat.Rotation(radians(a),3,'Z')
def mix(a,b,t):return a+(b-a)*t
def steps(n):return [i/n for i in range(n+1)]
def sym(p,s):return V((p[0]*s,p[1],p[2]))
def curve(rows,v):
    v=min(len(rows)-1,max(0,v))
    i=min(len(rows)-2,int(v))
    a,b,c,d=[rows[max(0,min(len(rows)-1,j))] for j in (i-1,i,i+1,i+2)]
    t=v-i
    return [q+.5*t*((r-p)+t*((2*p-5*q+4*r-s)+t*(3*q-3*r+s-p))) for p,q,r,s in zip(a,b,c,d)]
def surface(x,z):
    a=max(.026,1-abs(x/232)**2.2-abs((z-1321)/222)**2.13)
    return -43-190*sqrt(a)
def peak(s,i):return FAN+V((s*(42+13*i),0,36-45*i))
def fanrot(s,i):return ry(s*(33 if i==0 else 62))
HUB=V((0,344,1269))
SPOOL=V((0,287,910))
BOOMS=((-1,1),(-1,0),(1,0),(1,1))
def spoke(s,i):return ('Web.Inner' if i==0 else 'Web.Outer')+side(s)
def anchor(s,i):return peak(s,i)+fanrot(s,i)@Z*310+Y*54
def lines(pts,hub):
    a,b,c,d=pts
    return [(a,b),(b,c),(c,d),(d,hub),(hub,a),(SPOOL,hub)]

class Spider(Skin):
    def patch(self,label,key,fn,n,m,delta,r=0):
        rings=[]
        for v in steps(m):
            p=[V(fn(u,v)) for u in steps(n)]
            rings.append(p+[pt+delta for pt in reversed(p)])
        self.stack(label,key,rings,r,True)
    def cap(self,label,key,fn,thick,bulge=0,n=60):
        rows=[]
        for k,d in [(.78,-8),(.968,-4),(1,0),(.996,thick*.7),(.945,thick),(.83,thick+bulge*.48),
                   (.587,thick+bulge*.82),(.275,thick+bulge*.978),(.035,thick+bulge)]:
            rows.append([fn(k*cos(a*2*pi),k*sin(a*2*pi),d) for a in steps(n)[:-1]])
        self.stack(label,key,rows,smooth=True)
    def drum(self):
        self.b='Frame'
        # Gently barrelled trunk; the alternating shells have their own rounded lips.
        profile=[(609,185,140),(632,223,174),(691,242,190),(758,260,209),
                 (844,269,221),(924,265,218),(1014,232,199),(1073,209,187),
                 (1107,184,168),(1142,135,138)]
        self.round('Body / dark substrate','onyx',O,Z,[(h,w-6,d-6) for h,w,d in profile],82,.808)
        def section(z):
            for i,(h,w,d) in enumerate(profile[:-1]):
                if z<=profile[i+1][0]:
                    return curve(profile,i+(z-h)/(profile[i+1][0]-h))[1:]
            return profile[-1][1:]
        for i,(start,end) in enumerate(zip([630,754,839,922,1007],[753,838,921,1006,1111])):
            heights=[(start,-9),(start+.8,-2),(start+3,0)]
            heights.extend((mix(start+6,end-6,t),0) for t in steps(7))
            heights.extend([(end-2,-.3),(end-1,-1),(end,-8)])
            self.round('Body / enamel band','sun' if i%2 else 'onyx',O,Z,[(z,w+q,h+q)
                    for z,q in heights for w,h in [section(z)]],80,.805)
        self.round('Thorax / narrow socket','rubber',O,Z,[(1081,151,155),(1098,157,155),(1163,149,148),
                  (1193,126,123),(1203,103,97)],58,.81)
        self.disc('Thorax / collar','black',Z*1112,Z,167,28,6)
        self.disc('Thorax / polished lip','chrome',Z*1119,Z,158,9,2)
        self.disc('Thorax / bearing','onyx',Z*1138,Z,151,36,6)
        self.round('Front / apron','sun',O,Z,[(583,65,111),(590,99,133),(606,171,169),
                  (626,213,179),(638,222,178),(649,216,175)],68,.73)
        for s in (-1,1):
            self.disc('Drum / arm spindle','rubber',(s*183,0,1138),X,78,97,11)
            self.disc('Drum / lateral boss','onyx',(s*214,0,1138),X,66,63,13)
            self.disc('Drum / waist spindle','rubber',(s*215,0,683),X,78,112,12)
            self.disc('Drum / ribbed axle','onyx',(s*245,0,683),X,73,60,9)
            self.round('Hatch / pivot sleeve','onyx',sym(PIN,s),Y,[(-175,19,19),(-170,36,36),
                       (-156,51,51),(-136,57,57),(125,57,57),(153,51,51),(174,32,32)],42)
            for j in (-1,1):
                self.disc('Hatch / cap','black',(s*218,156*j,680),Y,51,22,8)
                self.lens('Hatch / plug','onyx',(s*218,173*j,680),41,15,41)
            self.box('Spool / frame','onyx',(s*50,224,929),(27,75,104),8,8)
        self.disc('Spool / winch','rubber',(0,239,910),Y,41,85,6)
        self.disc('Spool / back','black',(0,277,910),Y,48,14,5)
        self.disc('Spool / axle','chrome',(0,285,910),Y,17,9,3)
    def mask(self):
        self.b='Face'
        # Smooth scarlet faceplate fitted into the yellow rotating drum.
        rows=[]
        for v in steps(52):
            a=pi*(v-.5)*.995
            z=1321+222*signpow(sin(a),2/2.13)
            radius=sqrt(max(0,1-abs((z-1321)/222)**2.13))
            row=[]
            for j in steps(88)[:-1]:
                x=232*radius**(2/2.2)*signpow(sin(j*2*pi),2/2.2)
                y=-43-(190 if cos(j*2*pi)>0 else 153)*radius*cos(j*2*pi)
                row.append((x,y,z))
            rows.append(row)
        self.stack('Face / cherry dome','red',rows,smooth=True)
        # The yellow rim sweeps under the cheeks and rises around the temples.
        self.round('Rotor / yellow cradle','sun',(0,9,0),Z,[(1094,159,132),(1104,181,155),
                  (1129,198,171),(1182,207,177),(1237,216,167),(1317,219,142),
                  (1421,187,136),(1487,141,106),(1508,94,83)],66,.73)
        def cheek(u,v):
            a=(u-.5)*pi
            c=cos(a)
            z=mix(1105+8*c,1293-161*c**1.4,v)
            x=(182+41*v+10*sin(v*pi))*sin(a)
            y=1-(172+12*v)*c**.81
            return V((x,y,z))
        self.patch('Face / rolled jaw','sun',cheek,54,10,Y*20,3)
        self.lens('Optic / bridge','onyx',(0,-226,1343),58,21,36,.72)
        for s in (-1,1):
            def optic(u,v,d):
                x=s*(82+69*u+4*v)
                z=1346+84*v-5*u
                return V((x,surface(x,z)-d,z))
            self.cap('Optic / black rim','onyx',lambda u,v,d:optic(1.126*u,1.099*v,d-1),10,14)
            self.cap('Optic / white glass','white',lambda u,v,d:optic(u,v,11+d),6,19)
            def pupil(u,v,d):
                a=-.253+.57*u
                b=.135+.604*v
                return optic(a,b,36-15*(a*a+b*b)+d)
            self.cap('Optic / black pupil','pupil',pupil,3,4,46)
            self.cap('Optic / white glint','glint',lambda u,v,d:pupil(-.37+.33*u,.48+.339*v,d+5.3),2,1.4,28)
            def tick(u,v):
                x=76+45*u+29*v
                z=1459+59*v-14*u+5*sin(pi*u)
                return V((s*x,surface(x,z)-7-4*sin(pi*u),z))
            self.patch('Face / yellow brow','sun',tick,13,20,Y*23,5)
        def jewel(u,v,d):
            x=39*u;z=1456+31*v
            return V((x,surface(x,z)-d,z))
        self.cap('Forehead / gasket','onyx',lambda a,b,d:jewel(1.144*a,1.144*b,d-1),8,3)
        self.cap('Forehead / teal glass','teal',lambda a,b,d:jewel(a,b,d+8),4,10)
        self.cap('Forehead / jewel','aqua',lambda a,b,d:jewel(.74*a,.74*b,d+13),3,7)
        self.cap('Forehead / spark','glint',lambda a,b,d:jewel(-.234+.116*a,.387+.105*b,d+20),1,1,20)
        self.lens('Mouth / dark reveal','line',(0,-179,1154),77,19,29,.84)
        self.lens('Mouth / inset','darkred',(0,-191,1150),69,11,22,.89)
        self.tube('Mouth / lower lip','red',[(x,-191+7*(x/66)**2,1129+9*(x/66)**2) for x in range(-66,67,4)],5)
        for s in (-1,1):
            self.round('Mouth / fang','nickel',(s*34,-200,1155),V((-s*.24,-.103,-1)),
                [(-22,19,15),(-19,21,16),(9,18,14),(19,15,11),(24,10,9),(26,6,5)],38,.73)

    def crest(self):
        # The shield is cast on the reverse of the normal head. Its artwork
        # is drawn upright in the tall form's coordinates.
        self.b='Face'
        def on(x,z,d):
            return V((x,210+d-44*(x/201)**2-9*(z/201)**2,1325-z))
        rim=[(-177,181),(-96,188),(0,191),(96,188),(177,181),(187,175),(190,151),(189,60),(180,-25),(165,-78),
             (137,-120),(94,-153),(45,-173),(0,-179),(-45,-173),(-94,-153),(-137,-120),(-165,-78),(-180,-25),(-189,60),(-190,151),(-187,175)]
        def plate(label,key,outline,d,width,edge):
            self.stack('Badge / '+label,key,[[on(x,z,k) for x,z in outline] for k in (d-width,d)],edge)
        def shell(label,key,k,d,width,edge):
            # Closed contours taper to the centre with a shallow dome.
            rings=[]
            for scale,depth in ((.922,d-width),(.986,d-width*.48),(1,d-edge),(.98,d),(.84,d+2),(.6,d+3),(.15,d+4),(.01,d+4)):
                rings.append([on(x*k*scale,z*k*scale,depth) for x,z in rim])
            self.stack('Badge / '+label,key,rings,smooth=True)
        shell('cast frame','sun',1.124,-5,111,10)
        shell('inner bevel','creamgold',.974,2,19,5)
        shell('edge shadow','darkred',.919,6,14,4)
        shell('lacquer','red',.881,10,12,4)
        for s in (-1,1):
            plate('upper eye','silver',[(s*x,z) for x,z in [(44,131),(61,150),(139,147),(150,137),
                  (151,121),(143,111),(75,103),(53,108)]],21,12,3.8)
            for i in range(2):
                plate('brow','silver',[(s*x,z-18*i) for x,z in [(11,82),(81,88),(156,96),(156,86),(75,77),(11,73)]],21,11,2)
            plate('cheek','silver',[(s*x,z) for x,z in [(85,40),(150,49),(148,34),(99,30),(99,21),
                  (147,25),(145,13),(100,10),(100,-1),(143,2),(135,-36),(118,-73),
                  (100,-90),(67,-113),(80,-47)]],20,11,2.4)
        plate('central key','silver',[(-43,23),(43,23),(43,-49),(0,-36),(-43,-49)],22,12,3)
    def fan(self):
        self.b='Web'
        self.box('Web / dorsal rail','black',(0,255,1224),(109,102,297),18,16)
        for s in (-1,1):
            self.box('Web / hinge plate','onyx',(57*s,275,1263),(31,77,151),5,8)
            self.disc('Web / pin','nickel',(s*69,258,1308),X,26,19,3)
        self.round('Web / axle','onyx',FAN,Z,[(-208,28,29),(-173,37,35),(-50,36,39),(65,46,40),
                   (102,45,37),(109,36,33),(137,32,30)],42,.8)
        for h in (-111,-59,38,93):
            self.disc('Web / lock','black',FAN+Z*h,Z,46,22,4)
        self.disc('Web / rear cover','onyx',(0,327,1298),Y,39,16,4)
        self.disc('Web / pearl','silver',(0,337,1298),Y,9,5,1)
        for s in (-1,1):
            for j in (0,1):
                self.b=spoke(s,j)
                axis=fanrot(s,j)@Z
                p=peak(s,j)
                self.round('Web / black spar','onyx',p,axis,[(-64,47,46),(-43,52,50),(-7,51,50),
                       (24,40,42),(215,38,40),(263,40,40),(272,50,50),(321,51,51),(342,41,40)],46,.91)
                self.round('Web / ferrule','black',p,axis,[(248,36,39),(253,49,49),(258,53,53),(311,53,53),
                       (328,52,52),(342,45,45),(346,41,41)],46,.84)
                self.disc('Web / connector','onyx',p+axis*338,axis,44,22,4)
                self.disc('Web / latch','amber',p+axis*345,axis,39,12,3)
                self.disc('Web / thread anchor','nickel',p+axis*310+Y*48,Y,14,12,2)
                # Rounded hook curls over the tip towards the camera.
                rows=[]
                for d,w,dy,pitch in [(328,34,0,0),(355,38,0,0),(395,41,-3,10),
                        (417,41,-10,25),(436,40,-22,39),(449,36,-38,54),(457,29,-56,71),(461,20,-70,78),(462,7,-78,87)]:
                    ring=[]
                    for a in steps(32)[:-1]:
                        v=rx(pitch)@V((w*cos(2*pi*a),w*sin(2*pi*a),0))
                        ring.append(p+fanrot(s,j)@(v+V((0,dy,d))))
                    rows.append(ring)
                self.stack('Web / curled gold tip','sun',rows,smooth=True)
        self.b='Web'
        self.disc('Web / thread guide','nickel',HUB,Y,12,13,2)
        self.box('Web / rail extension','onyx',(0,220,1148),(76,111,127),12,7)
        self.box('Web / lower link','black',(0,186,1109),(57,169,68),11,6)
        for i,(p,q) in enumerate(lines([anchor(*k) for k in BOOMS],HUB)):
            self.b='Silk.%d'%i
            self.tube('Web / draw cord' if i==5 else 'Web / fine silk','ivory' if i==5 else 'white',
                      [p.lerp(q,u)+Y*(1.7*sin(pi*u)) for u in steps(10)],3.6 if i==5 else 3.1)
    def hatches(self):
        # Split the two stripes at the apex. Their inner surfaces are gold,
        # with raised flanges concealed behind the paired black pivots.
        for s in (-1,1):
            self.b='Panel'+side(s)
            def door(u,v,d=0):
                x=1.6+u*207
                yy=170-6*u-26*u**4
                y=yy*signpow(cos(v*pi),.72)
                height=275-7*u-188*u**4.6
                z=676-height+min(85,.40*height)*(1-sin(pi*v))
                return V((s*x,y+.84*d*cos(v*pi),z-d*sin(v*pi)))
            # Outer portions wrap around the underside, arching over both arms when open.
            def bridge(u,v,d=0):
                x=1.6+u*207
                yy=170-6*u-26*u**4
                if v<.25:
                    p=door(u,0,d)
                    return V((s*x,p.y,mix(658,p.z,4*v)))
                if v>.75:
                    p=door(u,1,d)
                    return V((s*x,p.y,mix(p.z,658,(v-.75)*4)))
                return door(u,(v-.25)*2,d)
            def ribbon(name,key,x0,x1,d,w):
                rings=[]
                for t in steps(25):
                    u=mix(x0,x1,t)
                    row=[bridge(u,v,d) for v in steps(40)]
                    row.extend(bridge(u,v,d-w) for v in reversed(steps(40)))
                    rings.append(row)
                self.stack('Panel / '+name,key,rings,2,True)
            ribbon('inside','sun',0,1,-3,16)
            # Circumferential enamel bands across the two shell halves.
            for key,lo,hi in [('sun', .013,.111),('onyx',.111,.20),('sun',.20,.322),
                              ('onyx',.322,.678),('sun',.678,.80),('onyx',.80,.889),('sun',.889,.987)]:
                rings=[]
                for t in steps(18):
                    u=t
                    def pt(v,d):
                        return bridge(u,v,d)
                    # Split by cross-section to keep the stripes continuous over the curved shell.
                    row=[pt(v,1.7) for v in [mix(lo,hi,k) for k in steps(16)]]
                    row.extend(pt(v,-5) for v in [mix(lo,hi,k) for k in reversed(steps(16))])
                    rings.append(row)
                self.stack('Panel / stripe',key,rings,1.4,True)
            for j in (-1,1):
                self.plate('Panel / pivot lug','sun',[(s*x,z) for x,z in [(163,579),(199,608),(250,651),(245,704),(203,717),(172,680)]],j*133,32,8)
                self.disc('Panel / bushing','sun',(s*218,j*130,680),Y,62,34,5)
    def neck(self):
        self.b='Neck'
        self.round('Neck / piston','rubber',O,Z,[(1540,84,80),(1625,99,94),(1728,99,97),
                        (1753,103,99),(1811,85,81),(1840,83,82)],56,.8)
        for i in range(3):
            self.disc('Neck / ring','onyx',Z*(1733+i*26),Z,104-i*5,24,5)
        self.disc('Neck / edge','nickel',Z*1775,Z,94,6,1)
        self.b='Cowl'
        self.round('Pelvis / black shell','onyx',O,Z,[(904,78,82),(938,137,121),(975,205,157),
            (1028,224,165),(1101,227,156),(1139,184,142),(1146,161,138)],62,.68)
        for s in (-1,1):
            self.plate('Pelvis / tapered apron','black',[(s*x,z) for x,z in [(0,957),(119,976),(210,997),(206,1117),(76,1138),(0,1112)]],-107,86,9)

def build(hero,M,animated=False):
    from . import rig, helmet05
    if animated and hero:return
    existing=set(bpy.context.scene.objects)
    sh=Spider(M,hero)
    sh.drum();sh.mask();sh.crest();sh.fan();sh.hatches();sh.neck()
    helmet05.build(M)
    if animated:return
    pose=rig.sample(10 if hero else 0)
    for ob in set(bpy.context.scene.objects)-existing:
        key=ob['part']
        p,r,k=pose[key]
        if not hero and key in ('Helmet','Neck','Visor','Cowl'):
            bpy.data.objects.remove(ob,do_unlink=True)
            continue
        ob.location=p*1000+r@((ob.location-rig.rest(key))*k)
        ob.rotation_euler=(r@ob.rotation_euler.to_matrix()).to_euler()
        ob.scale*=k

