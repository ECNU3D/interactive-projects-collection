"""Ganiran's optical chest, ridged mantle, articulated tail and belt.
All surfaces use millimetres. The two still models use the clip's exact end poses.
"""
from math import sin, cos, pi, radians, sqrt
from mathutils import Matrix as Mat, Vector as V
import bpy
from b02.shell02 import Skin, signpow, X,Y,Z,side
O=V((0,0,0))
I=Mat.Identity(3)
def rx(a):return Mat.Rotation(radians(a),3,'X')
def ry(a):return Mat.Rotation(radians(a),3,'Y')
def rz(a):return Mat.Rotation(radians(a),3,'Z')
def sym(p,s):return V((s*p[0],p[1],p[2]))
def mix(a,b,t):return a+(b-a)*t
def steps(n,m=1):return [m*i/n for i in range(n+1)]
def curve(rows,v):
    v=min(len(rows)-1,max(0,v))
    i=min(len(rows)-2,int(v))
    a,b,c,d=[rows[max(0,min(len(rows)-1,j))] for j in (i-1,i,i+1,i+2)]
    t=v-i
    return [q+.5*t*((r-p)+t*((2*p-5*q+4*r-s)+t*(3*q-3*r+s-p))) for p,q,r,s in zip(a,b,c,d)]
FRAME=V((0,-244,1348))
WING=V((224,172,1410))
TAIL=V((0,341,1056))
EYE=V((119,-192,1266))
SEG=(134,137,134,133,128,125,119,113,109,175)
# z at centre, depth at centre, half width, depth and height at each outer temple.
BROW=[(1113,-324,124,-196,1150),(1133,-336,178,-159,1170),
      (1174,-332,232,-125,1196),(1262,-315,286,-77,1279),
      (1378,-279,303,-33,1388),(1441,-243,308,5,1451),
      (1513,-191,298,29,1518),(1569,-132,274,46,1565),
      (1607,-46,229,85,1596),(1604,56,204,117,1584),
      (1585,119,186,151,1569)]
def shield(u,v):
    z,y,w,rear,high=curve(BROW,v)
    f=1-(max(0,1-u*u))**.67
    return V((u*w,mix(y,rear,.24*abs(u)+.76*f),mix(z,high,abs(u)**1.25)))
def eye(s,u,v,d=0):
    # A triangular aperture, with the inner edge leaning towards the centre ridge.
    lo=1178+u*(27+85*u)
    hi=1357+15*sin(u*pi)+25*u-27*u**7
    z=mix(lo,hi,v)
    x=27+213*u+11*u*(v-.42)-5*v
    # Follow the face plate over the full width.
    a,b=1.,5.
    for i in range(10):
        k=(a+b)*.5
        w=curve(BROW,k)[2]
        if shield(min(.999,x/w),k).z>z:a,b=a,k
        else:a,b=k,b
    p=shield(min(.997,x/curve(BROW,(a+b)*.5)[2]),(a+b)*.5)
    return V((s*x,p.y-9-d,z))
class Shell(Skin):
    def patch(self,label,key,fn,n,m,delta,r=0):
        vs=[];fs=[]
        for j in range(m+1):
            for i in range(n+1):
                p=V(fn(i/n,j/m))
                vs.extend([p,p+(delta(i/n,j/m) if callable(delta) else delta)])
        w=2*(n+1)
        for y in range(m):
            for x in range(n):
                a=x*2+w*y
                fs.extend([(a,a+2,a+w+2,a+w),(a+1,a+w+1,a+w+3,a+3)])
        for row in (range(0,w,2),range(w*m,w*(m+1),2),range(0,w*(m+1),w),range(w-2,w*(m+1),w)):
            for i,j in zip(row,row[1:]):fs.append((i,i+1,j+1,j))
        self.solid(label,key,vs,fs,r,True)
    def face(self):
        self.b='Frame'
        # The nose comes to a rounded shallow V below the two optical recesses.
        sections=[]
        for k in steps(42,10):
            row=[shield(sin(a*pi/2),k) for a in steps(34)]
            half=row[-1]
            ring=[V((-p.x,p.y,p.z)) for p in reversed(row[1:])]+row
            rear=max(half.y+6,119+36*sin(pi*k/10))
            for a in steps(32,pi)[1:-1]:
                ring.append(V((half.x*cos(a),mix(half.y,rear,sin(a)**.58),half.z-12*sin(a))))
            sections.append(ring)
        self.stack('Carapace / domed brow','purple',sections,2.1,True)
        for s in (-1,1):
            # Chamfered gold cat eyes, warm black inner gasket and raised purple rim.
            boundary=[(.01,.024),(.22,.012),(.55,.012),(.79,.015),(.929,.136),
                      (.990,.496),(.971,.78),(.902,.944),(.749,.999),(.44,1.),
                      (.201,1.),(.088,.976),(.025,.889),(.004,.741)]
            poly=boundary[-1:]+boundary+boundary[:2]
            edge=[curve(poly,i) for i in steps(56,len(boundary))];edge=edge[1:]
            def lens(name,key,profile):
                rings=[]
                for a,d in profile:
                    rings.append([eye(s,.446+(u-.446)*a,.516+(v-.516)*a,d) for u,v in edge])
                self.stack(name,key,rings,smooth=True)
            lens('Optic / moulded surround','purple',[(1.107,-20),(1.119,-7),(1.097,1),(1.07,5),(1.027,7),(.998,3),(.963,-6),(.62,-6),(.03,-6)])
            lens('Optic / inner seal','line',[(1.046,-12),(1.053,5),(1.021,10),(.964,10),(.84,4),(.04,1)])
            lens('Optic / amber glass','gold',[(.938,-2),(.925,5),(.903,9),(.827,12),(.636,16),(.372,19),(.102,20),(.01,20)])
            # The eyelid covers the top of the pupil. Both have their own hinge tracks.
            self.b='Iris'+side(s)
            def pupil(name,key,cx,cy,wr,hr,bump):
                rings=[]
                for k,h in [(1,-6),(1,0),(.946,2),(.75,3),(.4,4),(.015,5)]:
                    q=[]
                    for a in steps(44,pi*2)[:-1]:
                        u=cx+wr*cos(a)*k
                        v=cy+hr*sin(a)*k
                        q.append(eye(s,u,v,bump+h-16*((u-.435)**2+(v-.478)**2)))
                    rings.append(q)
                self.stack(name,key,rings,smooth=True)
            pupil('Eye / pupil','pupil',.363,.423,.212,.349,22)
            pupil('Eye / highlight','glint',.296,.458,.074,.094,29)
            self.b='Lid'+side(s)
            def lid(u,v,d):
                a=.037+.771*u
                return eye(s,a,mix(.316+.604*u,.837+.109*sin(pi*u),v),d+4*sin(pi*v)+6*sin(pi*u))
            self.patch('Eyelid / rolled shadow','line',lambda u,v:lid(u,v,28),26,6,Y*15,1.)
            self.patch('Eyelid / gold shutter','lid',lambda u,v:lid(.006+.994*u,.034+.966*v,31),28,9,Y*20,1.3)
            self.b='Frame'
            self.tube('Shell / collar reveal','plum',[shield(s*(.68+.072*sin(i*pi)),5.8+3.8*i) for i in steps(29)],3.1)
            self.tube('Shell / crown ridge','lilac',[shield(s*(.655+.065*sin(i*pi)),5.8+3.8*i)+Z*1.5 for i in steps(29)],2.7)
        self.tube('Shell / centre ridge','purple',[shield(0,v)+V((0,-1,0)) for v in steps(31,6.4)],4.)
    def trunk(self):
        self.b='Pelvis'
        self.round('Trunk / bodysuit','rubber',O,Z,[(646,65,95),(687,132,113),(790,212,163),
                      (877,203,171),(969,202,168),(1026,208,173),(1140,218,175)],64,.78)
        self.round('Trunk / black enamel girdle','black',O,Z,[(636,57,107),(671,86,127),(730,152,160),
                      (782,216,173),(871,211,172),(922,203,164)],64,.69)
        self.plate('Trunk / keel','black',[(-98,832),(0,808),(98,832),(47,770),(25,643),(0,625),(-25,643),(-47,770)],-165,39,10)
        for s in (-1,1):
            self.tube('Trunk / welt','black',[V((s*x,y,z)) for x,y,z in [(14,-180,812),(66,-176,842),(120,-164,851),(182,-124,856),(208,-64,857)]],10)
        self.round('Belt / rubber seal','line',O,Z,[(883,183,152),(891,215,184),(971,215,184),(978,209,177)],64,.83)
        self.round('Belt / brushed band','silver',O,Z,[(886,207,170),(890,220,186),(895,222,187),
                       (969,222,187),(974,220,186),(978,205,177)],72,.80)
        for s in (-1,1):
            for x,y in ((123,-169),(181,-132)):
                axis=V((s*x*.0025,-1,0)).normalized()
                self.disc('Belt / rivet seat','black',(s*x,y,933),axis,10,8,2)
                self.disc('Belt / stud','chrome',(s*x,y-4,933),axis,8,9,2)
            self.box('Belt / keeper','plum',(s*211,52,930),(25,41,94),6,6)
        # Domed crest with two ruby sectors and individual gold flutes.
        self.lens('Crest / dark mount','black',(0,-180,931),95,32,81,.9)
        self.lens('Crest / coin','alloy',(0,-200,931),89,29,75,.88)
        for s in (-1,1):
            def badge(u,v,d):
                x=14+u*(52-16*v)
                h=31+11*u+v*(34-28*u)
                return V((s*x,-201-30*sqrt(max(0,1-(x/91)**2-(h/77)**2))-d,931+h))
            self.patch('Crest / crimson inlay','darkred',lambda u,v:badge(u,v,2),13,6,Y*7,1.1)
            for i in range(5):
                pts=[]
                for j in steps(13):
                    x=mix(13+2*i,82-4*i,j)
                    h=16-14*i+17*sin(j*pi*.6)
                    pts.append((s*x,-201-29*sqrt(max(0,1-(x/93)**2-(h/79)**2)),931+h))
                self.tube('Crest / gold relief','alloy',pts,5.)
        self.lens('Crest / spine','alloy',(0,-224,936),15,10,64,.72)
        self.b='Yoke'
        self.round('Cuirass / bodice','purple',O,Z,[(992,205,153),(1000,215,170),(1101,247,201),
                       (1223,266,202),(1322,245,186),(1390,209,160),(1412,165,140)],66,.68)
        self.plate('Jaw / recessed mouth','shadow',[(-186,1174),(186,1174),(134,1061),(0,1010),(-134,1061)],-213,65,10)
        for s in (-1,1):
            for q,key,d,w in [(1.12,'plum',-252,48),(1.,'silver',-268,28),(.87,'chrome',-280,8)]:
                outline=[(93+(x-93)*q,1110+(h-1110)*q) for x,h in
                         [(23,1098),(88,1122),(95,1144),(161,1162),(149,1100),(41,1044),(23,1043)]]
                self.plate('Mandible / bevel',key,outline,d,w,4,s)
            self.plate('Cuirass / lower hem','purple',[(58,1028),(182,1066),(221,1064),(210,1003),(129,983)],-159,73,6,s)
        self.plate('Jaw / centre latch','plum',[(-38,1111),(38,1111),(26,1062),(0,1049),(-26,1062)],-264,31,6)

    def mantle(self):
        # Sweep a thick continuous bridge over each shoulder. The transverse
        # section curls around the arm and leaves a hollow opening underneath.
        for s in (-1,1):
            self.b='Mantle'+side(s)
            def saddle(u,v):
                x,y,z=curve([(172,-102,1541),(233,-124,1544),(318,-163,1532),
                  (393,-155,1497),(458,-129,1460),(500,-115,1401),(526,-103,1345),
                  (534,-90,1288)],u*7)
                return V((s*(x-11*v+10*sin(pi*v)),mix(y,256-72*u*u,v),
                    z+(34+36*u)*sin(pi*v)-26*v**5-23*u*v+115*u**6*(1-v)**2))
            offset=lambda u,v:V((-s*23*u**3,0,-22*(1-u**3)))
            self.patch('Mantle / shoulder vault','purple',saddle,41,30,offset,4)
            self.patch('Mantle / underside','shadow',lambda u,v:saddle(u,v)+offset(u,v)*.55,
                       30,14,lambda u,v:offset(u,v)*.63,2)
            self.tube('Mantle / rim','purple',[saddle(u,.007)+offset(u,0)*.4 for u in steps(38)],8)
            # Scalloped flight of five stepped grooves across the fan.
            def edge(u):
                return curve([(212,1303,791),(278,1298,818),(311,1286,790),
                             (348,1281,751),(393,1269,717),(440,1263,696),
                             (480,1257,648),(495,1254,581),(507,1251,540)],u*8)
            def blade(u,v,d=0):
                x,top,bt=edge(u)
                h=mix(top,bt,v)
                return V((s*(x+(21-10*u)*u*sin(pi*v)+24*u*(1-v)),
                          340-127*u*u-21*v-40*v**3+32*sin(pi*v)+d,h))
            self.patch('Mantle / lining','plum',lambda u,v:blade(u,v,-29),35,17,Y*27,3.)
            # Morph the upper section into the domed shoulders.
            def arch(u,v):
                p=saddle(.065+.935*u,1)
                q=blade(u,0)
                k=mix(p,q,v)
                k.y+=46*sin(pi*v)
                k.z+=16*sin(pi*v)
                return k
            self.patch('Mantle / curved return','purple',arch,39,23,-Y*31,3)
            def groove(i,u):
                if i==0:return 0
                if i==6:return 1
                x,t,b=edge(u)
                return (33+43*i+(i-3)*31*u+37*sin(pi*u)**4+20*u)/(t-b)
            for i in range(6):
                def vane(u,v):
                    g=mix(groove(i,u),groove(i+1,u),v)
                    return blade(u,g,1.5+5*(v-.4)+1.7*sin(pi*v))
                self.patch('Mantle / ribbed panel','purple',vane,40,6,-Y*25,2)
                if i:
                    self.tube('Mantle / channel','plum',[blade(u,groove(i,u),2) for u in steps(42)],3.2)
                    self.tube('Mantle / inside channel','shadow',[blade(u,groove(i,u),-29) for u in steps(42)],2.6)
            self.tube('Mantle / rolled tip','purple',[blade(.992,v,-6) for v in steps(32)],9)
            # Two tapering sections alongside the exposed tail carriage.
        self.b='Back'
        for s in (-1,1):
            def saddleback(u,v):
                inner,y0,z0,x,y,z=curve([(1,48,1575,208,49,1558),(1,169,1581,232,196,1551),
                          (1,312,1530,265,263,1492),(1,383,1415,276,323,1388),
                          (6,401,1234,272,336,1256),(58,380,1092,249,348,1108),
                          (65,365,934,224,331,955),(74,344,788,179,318,832),
                          (77,323,701,117,304,736)],v*8)
                return V((s*mix(inner,x,u),mix(y0,y,u*u)+10*sin(pi*u),mix(z0,z,u*u)))
            self.patch('Back / curved dorsal housing','purple',saddleback,26,47,V((-s*11,-49,-25)),4)
            for offset,mat in [(0,'plum'),(.006,'lilac')]:
                self.tube('Back / seam',mat,[saddleback(.81+offset,v)+Y*1.5 for v in steps(26,.344)],2.4)
            # Twin indicator lights set into the curved surface.
            def pod(name,key,start,end,w,depth):
                rings=[]
                for i in steps(20):
                    v=mix(start,end,i)
                    width=w*(.19+.81*sin(i*pi)**.39)
                    q=[]
                    for a in steps(26,2*pi)[:-1]:
                        p=saddleback(.559+cos(a)*width/269,v)
                        p+=V((0,1,.68))*(sin(a)*width*.66+depth)
                        q.append(p)
                    rings.append(q)
                self.stack(name,key,rings,smooth=True)
            pod('Back / signal socket','plum',.232,.484,26,1)
            pod('Back / beacon','lilac',.242,.477,23,6)
            pod('Back / red lens','ruby',.239,.283,21,10)
            for j in range(3):
                v=.34+j*.013
                self.tube('Back / light ribs','purple',[saddleback(.56+.086*sin(a),v)+V((0,1,.68))*(7+15*cos(a)) for a in [i*pi/16 for i in range(-8,9)]],2)
        for key,start,end in [('silver',.11,.369),('purple',.37,.613)]:
            def spine(u,v):
                y,z,w=curve([(133,1602,54),(241,1572,61),(331,1520,68),(390,1436,78),
                       (410,1349,76),(420,1242,73),(420,1161,80),(402,1091,83)],7*(mix(start,end,v)-.11)/.503)
                return V(((2*u-1)*w,y+7*sin(pi*u),z+4*sin(pi*u)))
            self.patch('Back / sliding spine',key,spine,14,19,V((0,-44,-36)),5)
        self.box('Tail / latch','plum',(0,320,1109),(136,118,127),14,21)
        self.disc('Tail / hinge','black',TAIL,X,56,148,6)
        self.disc('Tail / joint','silver',TAIL,X,44,157,6)
    def tail(self):
        # Each section overlaps its successor at a recessed joint.
        p=TAIL.copy()
        for i,span in enumerate(SEG):
            self.b='Tail%02d'%i
            w=49-1.62*i
            self.disc('Tail / joint','plum',p,X,w*.86,w*1.62,5)
            if i<len(SEG)-1:self.round('Tail / flexible link','shadow',p,Y,[(-1,w*.63,w*.63),(span+9,w*.63,w*.63)],20,.67)
            if i==len(SEG)-1:
                outline=[(-22,8),(22,8),(39,39),(43,103),(21,153),(3,187),(-18,147),(-44,81),(-38,27)]
                self.stack('Tail / curved end','purple',[[p+V((x,d,offset+.00165*d*d)) for x,d in outline]
                    for offset in (-19,19)],8)
            else:
                rows=[(-8,.76,-.015),(3,.81,0),(span*.74,1,0),(span*.92,1.061,.03),(span*.97,1.034,.03)]
                rings=[]
                for d,r,h in rows:
                    rings.append([p+V((w*r*signpow(cos(a),.5),d,w*(h+r*signpow(sin(a),.59)))) for a in steps(28,2*pi)[:-1]])
                self.stack('Tail / flared segment','purple',rings,3,True)
                self.round('Tail / seam','plum',p,Y,[(span*.941,w*.99,w*.99),(span*.984,w*.986,w*.986)],28,.55)
            p+=Y*span
    def collar(self):
        self.b='Neck'
        self.round('Neck / slider','shadow',O,Z,[(1690,113,102),(1760,123,107),(1802,116,108),
                                      (1826,87,84),(1892,92,89)],50,.83)
        for i in range(3):
            self.disc('Neck / ring','plum',(0,0,1786+18*i),Z,103,13,4)
        self.disc('Neck / collar','silver',(0,0,1803),Z,118,9,3)

def build(hero,M,animated=False):
    from . import rig,helmet04
    if hero and animated:return
    before=set(bpy.context.scene.objects)
    sh=Shell(M,hero)
    sh.trunk();sh.face();sh.mantle();sh.tail();sh.collar()
    helmet04.build(M)
    if animated:return
    pose=rig.sample(10 if hero else 0)
    for ob in set(bpy.context.scene.objects)-before:
        key=ob['part']
        p,r,k=pose[key]
        if k<.002 or (hero and key.startswith(('Lid','Iris'))) or (not hero and key in ('Neck','Helmet','Visor')):
            bpy.data.objects.remove(ob,do_unlink=True)
            continue
        ob.location=p*1000+r@((ob.location-rig.rest(key))*k)
        ob.rotation_euler=(r@ob.rotation_euler.to_matrix()).to_euler()
        ob.scale*=k

