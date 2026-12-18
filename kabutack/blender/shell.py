"""Kabutack shell surfaces. Coordinates follow the two supplied front photographs.
X is image right, Z is up, front faces -Y. All decorative panels have depth.
"""
import bpy, bmesh
from mathutils import Vector
from math import sin, cos, sqrt, copysign, asin, pi, radians, exp, atan2

def put(name,verts,faces,mat,r=0,smooth=True):
    me=bpy.data.meshes.new(name)
    me.from_pydata(verts,[],faces)
    bm=bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=.00015)
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    bm.to_mesh(me)
    bm.free()
    me.update()
    ob=bpy.data.objects.new(name,me)
    bpy.context.collection.objects.link(ob)
    ob.data.materials.append(M[mat])
    for f in me.polygons: f.use_smooth=smooth
    if r:
        mod=ob.modifiers.new("Edge glint","BEVEL")
        mod.width=r; mod.segments=3; mod.limit_method='ANGLE';mod.angle_limit=.48
        mod.harden_normals=True
        normal=ob.modifiers.new("Face normals","WEIGHTED_NORMAL")
        normal.keep_sharp=True;normal.weight=65
    return ob

def closed(name,loops,mat,r=0,wrap=False):
    n=len(loops[0]);h=len(loops)
    faces=[]
    for j in range(h if wrap else h-1):
        a,b=j*n,((j+1)%h)*n
        for i in range(n):
            k=(i+1)%n
            faces.append((a+i,a+k,b+k,b+i))
    if not wrap:
        faces += [tuple(reversed(range(n))),tuple(range((h-1)*n,h*n))]
    return put(name,[v for a in loops for v in a],faces,mat,r)

def seq(a,b,n): return [a+(b-a)*i/n for i in range(n+1)]
def powr(x,a):return copysign(abs(x)**a,x)
def circle(n):return [2*pi*i/n for i in range(n)]
def smooth(path,n=4):
    # Catmull-Rom interpolation for gently bulged manufactured panels
    out=[]
    for j in range(len(path)-1):
        a,b,c,d=[path[min(len(path)-1,max(0,i))] for i in (j-1,j,j+1,j+2)]
        for t in seq(0,1,n)[:-1]:
            out.append(tuple(v+.5*t*((w-u)+t*(2*u-5*v+4*w-x+t*(3*v-3*w+x-u)))
                             for u,v,w,x in zip(a,b,c,d)))
    return out+[path[-1]]

def loft(name,rows,mat,power=1,n=64,steps=1,r=0,warp=None):
    # rows are (elevation, half width, half depth, y offset)
    rows=[row if len(row)==4 else (*row,0) for row in rows]
    def point(row,a):
        z,w,d,y=row
        xyz=(w*powr(sin(a),power),y-d*powr(cos(a),power),z)
        return warp(*xyz,a) if warp else xyz
    return closed(name,[[point(row,a) for a in circle(n)] for row in (smooth(rows,steps) if steps>1 else rows)],mat,r)

def bead(name,xyz,rad,mat,n=32):
    x,y,z=xyz;u,v,w=rad
    return closed(name,[[(x+u*cos(b)*sin(a),y+v*cos(b)*cos(a),z+w*sin(b))
                          for a in circle(n)] for b in seq(-1.5706,1.5706,n//2)],mat)
def plate(name,pts,y,thick,mat,r=0):
    return closed(name,[[(x,(y(x,z) if callable(y) else y)+t,z) for x,z in pts] for t in (0,thick)],mat,r)
def disc(name,center,axis,radius,depth,mat,edge=0,n=40):
    v=Vector(axis).normalized()
    u=v.orthogonal().normalized()
    b=u.cross(v)
    return closed(name,[[Vector(center)+v*t+radius*(u*cos(a)+b*sin(a)) for a in circle(n)] for t in (-depth/2,depth/2)],mat,edge)
def strand(name,pts,r,mat,rounds=10,loop=False):
    pts=[Vector(p) for p in pts]
    rows=[]
    for i,p in enumerate(pts):
        d=pts[(i+1)%len(pts) if loop else min(i+1,len(pts)-1)]-pts[i-1 if i>0 or loop else 0]
        d.normalize()
        if i==0: x=d.orthogonal().normalized()
        else: x=(x-d.dot(x)*d).normalized()
        y=d.cross(x)
        rows.append([p+r*(x*cos(a)+y*sin(a)) for a in circle(rounds)])
    return closed(name,rows,mat,wrap=loop)

def moulding(name,points,mat,power=.72,steps=3,n=20):
    # variable-width sweep in the XZ plane 
    a=smooth(points,steps)
    rings=[]
    for j,(x,y,z,w,d) in enumerate(a):
        before=a[max(0,j-1)]; after=a[min(len(a)-1,j+1)]
        angle=atan2(after[2]-before[2],after[0]-before[0])
        rings.append([(x-sin(angle)*w*powr(cos(t),power),y+d*powr(sin(t),power),z+cos(angle)*w*powr(cos(t),power)) for t in circle(n)])
    return closed(name,rings,mat)

def ribbon(name,tracks,mat,r=0,wrap=False):
    # Four vertices per station give the strip a real bevel and solid side wall
    return closed(name,tracks,mat,r,wrap)

def strip_xz(name,points,front,thick,mat,r=0,wrap=False):
    return ribbon(name,[[(x,front(x,z)+t,z) for (x,z),t in [(a,0),(b,0),(b,thick),(a,thick)]] for a,b in points],mat,r,wrap)

def band(name,ex,depth,cy,power,zfunc,theta,mat,offset=2,thick=3,bevel=.55,loop=False):
    def xy(a,d,z):
        return ((ex+d)*powr(sin(a),power),cy-(depth+d)*powr(cos(a),power),z)
    return ribbon(name,[[xy(a,q,zfunc(a)[i]) for q,i in [(offset,0),(offset,1),(offset-thick,1),(offset-thick,0)]] for a in theta],mat,bevel,loop)

def yfront(x,a,b,p=1,cy=0):
    return cy-b*max(.00001,1-(abs(x)/a)**(2/p))**(p/2)

def torso(s):
    # The two halves have the same inverted crest and convex gold borders.
    if not s:
        loft('01 | Barrel',[(374,135,120),(376,143,128),(380,146,131),(393,147,132),(543,147,132),
            (555,146,131),(561,144,129),(678,143,128),(687,141,126),(689,139,124)],'red',.66,96,r=1.45,
             warp=lambda x,y,z,a:(x,y,z+9*max(0,cos(a))**2*max(0,(421-z)/47)))
        loft('01 | Neck gasket',[(683,125,116),(693,125,116),(697,122,113)],'darkred',.81,r=1.5)
        loft('01 | Base gasket',[(371,119,98),(376,128,102),(385,127,101)],'rubber',.68,r=1.7)
        for sign in (-1,1):
            a=sign*1.96
            strand('01 | Rear case separation',[(146.15*powr(sin(a),.66),-131.7*powr(cos(a),.66),z) for z in (384,556)],.95,'darkred')
        badge(False)
    else:
        loft('02 | Lower cowl',[(393,70,56),(394,78,62),(397,81,65),(447,83,68),(458,82,67),(460,79,65)],'red',.63,80,r=.95)
        loft('02 | Abdomen',[(455,58,53),(482,64,57),(493,65,59),(516,69,61),(559,74,65)],'red',.76,80,r=.8)
        loft('02 | Girdle',[(456,63,59),(460,67,62),(484,67,62),(489,66,61)],'black',.82,r=1.4)
        loft('02 | Belt',[(463,68,63),(481,68,63)],'silver',.82,r=.75)
        for scale,depth,mat in [(1.06,-66,'chrome'),(.94,-67,'line')]:
            pts=[(x*scale,472+z*scale) for x,z in [(-31,12),(-26,-13),(26,-13),(31,12)]]
            plate('02 | Insignia bed',pts,depth,7,mat,1.05)
        plate('02 | K crest',[(-20,480),(-11,480),(-10,474),(7,480),(21,480),(1,472),(19,464),(6,464),(-10,470),(-9,464),(-17,464)],-68,2.2,'ice',.38)
        def abfront(x,z):
            return yfront(x,65+(z-493)*.136,59+(z-493)*.10,.76)-.48
        for sign in (-1,1):
            for track in [[(32,488),(34,548)],[(33,513),(47,518),(62,529),(65,531)],[(65,531),(60,488)],[(60,488),(32,488)]]:
                coords=[(x*sign,abfront(x,z),z) for x,z in smooth(track,10)]
                strand('02 | Fillet inlay',coords,1.34,'silver')
            side=[(sign*72,3,z) for z in (446,487)]
            moulding('02 | Waist return',[(x,y,z,w,d) for (x,y,z),w,d in [(side[0],10,30),(side[1],10,27),((sign*73,3,505),9,18),((sign*73,3,510),5,6)]],'red')
        loft('02 | Breastplate',[(551,83,67),(554,88,72),(574,88,72),(646,88,72),(653,86,70),(656,81,66)],'red',.67,96,r=1.6,
             warp=lambda x,y,z,a:(x,y,z+6*max(0,cos(a))**2*max(0,(574-z)/23)))
        loft('02 | Back cover',[(468,41,17,50),(484,64,25,50),(533,75,31,49),(551,85,34,48),(645,85,33,48),(654,73,29,48)],'red',.7,64,r=3)
        loft('02 | Back hinge cover',[(397,11,10,44),(401,25,15,44),(410,41,20,44),(423,51,25,44),(440,56,28,44),(486,56,27,44)],'red',.88,56,r=2)
        for sign in (-1,1):
            disc('02 | Back latch',(sign*11,71,430),(1,0,0),10,21,'darkred',1.3)
        disc('02 | Centre hinge',(0,72,430),(1,0,0),10.5,20,'red',1.3)
        loft('02 | Collar ring',[(654,27,25),(662,27,25),(674,22,21)],'darkred',.92,r=1)
        badge(True)
    frame(s)

def badge(s):
    m=1 if s else -1
    z=398 if s else 684
    w=19 if s else 37
    gety=lambda x,z: yfront(x,81,65,.63) if s else yfront(x,143,128,.66)
    vs=[(-w,z),(w,z),(0,z+w*m)]
    plate('Inset | Triangular key',vs,lambda x,z:gety(x,z)-1.4,5,'red',.85)
    for i in (-1,1):
        strand('Inset | Reveal',[(i*w*t,gety(w*t,z)-1.5,z+w*(1-t)*m) for t in seq(0,1,10)],.54 if s else .82,'darkred')
    dz=z+(.22*w)*m
    disc('Inset | Status light',(0,gety(0,z)-1.7,dz),(1,0,0),1.38 if s else 2.7,26 if s else 44,'ice',1 if s else 2.5)

def frame(s):
    x,d,p=(88,72,.67) if s else (147,132,.66)
    base=553 if s else 557
    height=102 if s else 178
    m=1 if s else -1
    width=11 if s else 17.4
    inset=22 if s else 25
    for side in (-1,1):
        # The outside edge sits on the curved side wall, the other three follow the front arc
        def polar(a,z,delta=0):
            lip=6*max(0,cos(a))**2*max(0,(24-z)/24) if s else 0
            return (side*(x+delta)*powr(sin(a),p),-(d+delta)*powr(cos(a),p),base+m*z+lip)
        def angle(xx):return asin((xx/x)**(1/p))
        beg=angle(1 if s else 1.5)
        inner=angle(width+.7)
        stop=1.26
        def rise(a):
            return 25*max(0,sin(a))**1.75
        def outerZ(a):return height-10+8*sin(a)**2 if s else height-25+rise(a)
        def bottom(a):return max(0, inset-(x*max(0,sin(a))**p)*.93)
        def rib(name,pairs):
            ribbon(name,[[polar(a,z,off) for ((a,z),off) in ((a1,2.3),(a2,2.3),(a2,-1.4),(a1,-1.4))] for a1,a2 in pairs],'gold',.55,True)
        # Continuous band, diagonal shoulder at the central V.
        outer=[(beg,inset),(angle(inset),.4)]+[(a,.4) for a in seq(angle(inset),stop,37)[1:]]
        join=angle(inset+width*.47)
        inner_edge=[(inner,inset+width*.48),(join,width)]+[(a,width) for a in seq(join,stop-.24,37)[1:]]
        coords=list(zip(outer,inner_edge))
        a1=stop;a2=stop-.24
        coords+=[((a1,outerZ(a1)),(a2,outerZ(a2)-width))]
        coords+=[((a,outerZ(a)),(b,outerZ(b)-width)) for a,b in zip(seq(stop,beg,51)[1:],seq(stop-.24,inner,51)[1:])]
        rib('Frame | Gold bezel',coords)
        # rear waist pinstripe
        band('Frame | Rear return',x,d,0,p,lambda a:(base,base+m*(width*.75)),seq(side*(stop-.012),side*pi,46),'gold',1.75,4,.5)
    if s:
        band('Frame | Back stripe',85,34,48,.7,lambda a:(553,561),seq(1.32,2*pi-1.32,64),'gold',1.45,4,.5)
        for side in (-1,1):
            plate('Frame | Back stripe link',[(side*u,v) for u,v in [(82,553),(86.4,553),(86.4,561),(82,561)]],32,18,'gold',.37)


def helmetRadius(z):
    return 151.5*max(.00001,1-(max(z-703,0)/168)**2)**.487

def normalHead():
    def frontpos(x,z,delta=0):
        return -sqrt(max(.01,(helmetRadius(z)+delta)**2-x*x))
    def helmet(t,z,ofs):
        # eased flare over the two shoulder cut-outs
        r=helmetRadius(z)+ofs
        return (r*sin(t),-r*cos(t),z)
    # Hollow dome built from the horseshoe-shaped rim up to the crown.
    def edge(a):
        return 89*cos(a)**.92+11*sin(a*2)**1.4,692+119*sin(a)
    def cross(x,z):
        a=asin(x/helmetRadius(z))
        return [helmet(t,z,offset) for offset,ts in [(0,seq(a,pi,70)),(-10,seq(pi,a,70))] for t in ts]
    ribs=[cross(*edge(a)) for a in seq(0,pi/2,32)]
    ribs.extend(cross(0,z) for z in seq(811,865,16)[1:])
    # End before degeneracy at the top of the inner surface.
    for side in (-1,1):
        closed('01 | Helmet ear to brow', [[(side*x,y,z) for x,y,z in row] for row in ribs],'red')
    loft('01 | Crown plug',[(863,45,45),(866,39,39),(869,26,26),(870.3,14,14),(871,1,1)],'red')
    # Back collar sits outside the inner head, terminating just behind the cheek trim.
    band('01 | Rear helmet liner',142,142,0,1,lambda t:(684.5,695),seq(.56,2*pi-.56,72),'darkred',1.8,20,.8)
    # Inner light-coloured face surface with physically raised eyes
    loft('01 | Ceramic face',[(z,helmetRadius(z)-12,helmetRadius(z)-12) for z in seq(686,827,45)],'ivory',1,92,r=1.3)
    def face(x,z,raiseby=0):return frontpos(x,z,-12-0.05)-raiseby
    def eye_patch(name,s,x0,z0,rx,rz,slant,offset,bulge,mat,power=1):
        def p(a,t):
            z=z0+rz*powr(sin(a),power)*t
            x=x0+rx*powr(cos(a),power)*t+slant*(z-z0)
            return s*x,face(x,z,offset+bulge*(1-t*t)),z
        rings=[[p(a,t) for a in circle(44)] for t in (.02,.32,.57,.76,.91,.965,1)]
        rings+=[[(x,y+2.5,z) for x,y,z in rings[-1]]]
        return closed(name,rings,mat)
    for side in (-1,1):
        eye_patch('01 | Eyepiece reveal',side,40,741,36,40.5,-.17,.8,3,'cream',.8)
        eye_patch('01 | Eyepiece white',side,40,741,34.6,39.3,-.17,1.4,5,'white',.8)
        eye_patch('01 | Expressive iris',side,29.5,743,12.3,16.6,-.21,7.2,1.4,'pupil')
        for i,(ox,oz,rx) in enumerate([(-4.2,5.5,3.95),(2,-7,1.95)]):
            bead('01 | Catchlight',(side*(29.5+ox),face(29.5+ox,743+oz,8.88),743+oz),(rx,.9,rx*1.15),'glint',20)
        # brows built as a spline on the upper eye housing 
        moulding('01 | Brow',[(side*x,face(x,z,2),z,r,r*.64) for x,z,r in [(5,784,2.1),(10,784,5.7),(30,789,6.4),(49,787,5.8),(60,782,1.9)]],'black',.86,5)
        # face reveal, reflective edge and black seal
        tracks=[]
        for a in seq(0,pi/2,53):
            x,z=edge(a)
            n1=sin(a);n2=cos(a)
            # arch: outer red flange is covered by 14 mm gold trim
            outer=(x+8*n2,z+7*n1); inner=(x-8*n2,z-8*n1)
            tracks.append([ (u,frontpos(u,v,q),v) for ((u,v),q) in [(outer,3),(inner,3),(inner,-14),(outer,-10)] ])
        ribbon('01 | Arched face surround',[[(x*side,y,z) for x,y,z in row] for row in tracks],'gold',1.5)
        band('01 | Skirt trim',151.5,151.5,0,1,lambda t:(692,707),seq(side*.565,side*pi,80),'gold',2.9,13,1.3)
        # ear flange and socket arch
        def arch(a,outer):
            x=(151+outer)*side
            y=54*sin(a); z=693+64*cos(a)
            return (x,y,z)
        curve=[arch(a,0) for a in seq(-pi/2,pi/2,40)]
        disc('01 | Pivot housing',(side*140,0,702),(1,0,0),58,25,'red',4)
        strand('01 | Side reveal',curve,4,'gold')
        # mould parting line from visor to the back panel
        # parametrize the upper seam as a meridian, keeping it tangent to the dome
        pts=[]
        for a in seq(-.92,1.19,52):
            z=703+168*cos(a)*cos(.555)
            x=helmetRadius(z)*sin(.555)/sqrt(1-(cos(a)*cos(.555))**2)
            y=copysign(sqrt(max(.001,helmetRadius(z)**2-x*x)),a)
            pts.append((x*side,y,z))
        strand('01 | Helmet seam',pts,.79,'darkred',8)
    bead('01 | Nose',(0,face(0,711,1),711),(12.2,9,7.6),'blue')
    # Rounded latch at the back of the shell
    for x in (-34,34):
        plate('01 | Hinge lug',[(x+a,z) for a,z in [(-29,724),(29,724),(29,783),(-29,783)]],122,23,'red',8)
    disc('01 | Rear pin',(0,145,750),(1,0,0),12,103,'darkred',1.7)
    disc('01 | Rear clasp',(0,145,750),(1,0,0),20,42,'red',3.6)
    horn(False)

def horn(s):
    if not s:
        # Swept backwards in profile. The gold insert follows the leading edge.
        rows=[(825,38,52,-52),(839,38,62,-48),(860,34.4,61,-39),
              (890,29,47,-33),(922,24,42,-25),(970,16.6,32,-14),(995,11,22,-4),(1004,8,16,0)]
        segments=[(885,923),(931,964),(971,1001)]
        strap=5.7
    else:
        rows=[(721,3,7,-36),(728,10.9,18,-28),(742,15.4,23,-18),
              (759,12,24.2,-12),(777,9.5,20,-5),(792,7.9,14,1),(802,5.3,9.5,4)]
        segments=[(727,739),(743,754),(758,780),(784,796)]
        strap=3.1
    def bevel(x,y,z,a):
        return x*(.7+.3*abs(sin(a))),y,z
    path=smooth(rows,5)
    loft('02 | Lance crown' if s else '01 | Beetle crest',path,'red',.71,56,r=.78 if s else 1.8,warp=bevel)
    def front(z):
        for (zz,_,d,y),(zz1,_,d1,y1) in zip(path,path[1:]):
            if zz<=z<=zz1:return y-d+(z-zz)/(zz1-zz)*((y1-d1)-(y-d))
        return path[-1][3]-path[-1][2]
    def channel(a,b,w,depth,mat):
        ribbon('Crest | '+mat,[[(x,front(z)+off,z) for x,off in ((-w,-depth),(w,-depth),(w,3),(-w,3))] for z in seq(a,b,24)],mat,.39 if s else .7)
    channel(724 if s else 882,799 if s else 1003,strap,.55,'line')
    for a,b in segments:channel(a,b,strap*.64,1.26 if s else 2.0,'yellow')
    for sign in (-1,1):
        if not s:
            pts=[(6,0,979,14.7,14.5),(30,4,986,13.1,13),(56,6,997,9,11),(80,8,1008,7,10)]
            hook=[(49,7,1029,2,4),(53,7,1027,7.4,11),(71,8,1015,10,14),(87,9,997,10.3,15),(94,9,975,8.8,14),(94,9,963,6,11),(93.5,9,959,2,4)]
            for a in (pts,hook):
                moulding('01 | Curved crest tip',[(sign*x,y,z,r,d) for x,y,z,r,d in a],'red',.65,6)
        else:
            pts=[(3,3,796,5.7,5.1),(25,5,801,4.8,4.7),(49,5,807.2,3.4,4.5)]
            moulding('02 | Dihedral antenna',[(sign*x,y,z,r,d) for x,y,z,r,d in pts],'red',.55,5)
            plate('02 | Forked tip',[(sign*x,z) for x,z in [(40,803),(52,811),(63,832),(65,833),(65.6,830),(57.6,808),(62,793),(60,792),(49,803)]],.52,9,'red',.67)


def superHead():
    # A wrap-around flared neck guard with the chin cut out. 
    shell=[(658,27,27,2),(668,32,30.5,1),(683,35,35,0),(702,37,38,0),
           (718,36,38,0),(730,33,34,1),(740,27,28,2),(748,17,18,2),(751,7,7,2),(752,1,1,2)]
    loft("02 | Helmet bowl",shell,"red",.95,80,4)
    def nape(a,t,d=0):
        radial=36.5-3.5*t+19*t*t+d
        return radial*sin(a),-radial*cos(a)+4*t,690-34*t+5*t*cos(a)
    for side in (-1,1):
        closed("02 | Flared nape",
            [[nape(a,t,d) for d,angles in [(0,seq(side*(.9-.29*t),side*pi,35)),(-3.3,seq(side*pi,side*(.9-.29*t),35))] for a in angles] for t in seq(0,1,20)],'red',.65)
        strand('02 | Temple to collar',[nape(side*(.9-.29*t),t,.15) for t in seq(0,1,30)],1.45,'silver')
        strand('02 | Helmet hem',[nape(a,.97,.1) for a in seq(side*.61,side*pi,42)],1.64,'silver')
        strand('02 | Rear chevron',[nape(side*a,.49+.39*((a-1.7)/1.45)**2,.05) for a in seq(.705,pi,46)],1.26,'silver')
    # cheeks and jaw have a central folded ridge, while the visor is curved cylindrical glass
    levels=[(655,10,-41,-37,-26),(658,14,-43,-37,-20),(668,22,-43,-36,-21),
            (682,27,-43,-34,-17),(689,29,-44,-33,-16),(696,30,-44,-32,-16)]
    def chin(t,z,w,f,side,back):
        return (w*t,f+(side-f)*abs(t)**1.22,z)
    closed('02 | Chin shield',
        [[chin(t,z,w,f,sy,by) for t in seq(-1,1,28)]+[(w*.88,by,z),(-w*.88,by,z)] for z,w,f,sy,by in levels],'red',.8)
    def vy(x):return -44.1+.0122*x*x
    def visor(half,rows,depth,mat):
        if half<0: return
        full=[(-x,z1,z2) for x,z1,z2 in reversed(rows[1:])]+rows
        # Sample the cylindrical front evenly to avoid ridges in the reflection.
        cut=[]
        for (x1,a1,b1),(x2,a2,b2) in zip(full,full[1:]):
            for t in seq(0,1,max(1,int(x2-x1)))[:-1]:
                cut.append((x1+(x2-x1)*t,a1+(a2-a1)*t,b1+(b2-b1)*t))
        cut.append(full[-1])
        strip_xz("02 | "+mat+" visor",[((x,z1),(x,z2)) for x,z1,z2 in cut],lambda x,z:vy(x)+depth,20 if mat=='line' else 3.2,mat,.38)
    for s in (-1,1):
        visor(s,[(0,691.5,720),(9,689,720),(17,686.5,720),(26,687,720),(30,691,718),(35,699,710),(36,701,706)],.3,'line')
        visor(s,[(0,692.7,718),(9,690,718),(17,687.4,718),(26,688,718),(30,692,716),(34,699,710),(35.4,702,705)],-.05,'glass')
        upper=[(0,718),(12,718),(27,718),(30,716),(35,707),(36,704)]
        lower=[(0,693.7),(9,690.2),(17,687.4),(26,688),(29,691),(36,704)]
        if s==1:
            for path in [upper,lower]:
                contour=[(-x,z) for x,z in reversed(path[1:])]+path
                rounded=[(x,vy(x)-.72,z) for x,z in smooth(contour,4)]
                strand('02 | Goggle seal',rounded,2.47,'silver',12)
        strand('02 | Cheek return',[(s*26.9,vy(26)-.45,687),(s*27.2,-35,676),(s*28.4,-33.5,660)],1.85,'silver')
        strand('02 | Jaw chevron',[(s*x,y,z) for x,y,z in [(0,-43.1,666),(9,-41.1,666.2),(12,-39.9,668),(20,-37.5,677),(27,-35,682)]],1.96,'silver')
        # ear cassettes
        disc('02 | Ear socket',(35*s,0,697),(1,0,0),14.1,9,'darkred',1.0)
        disc('02 | Ear trim',(38.8*s,0,697),(1,0,0),13.4,6,'silver',.9)
        disc('02 | Ear cap',(43*s,0,696.2),(1,0,0),11.9,10,'red',1.4)
        for z in (690.7,701.6):
            bead("02 | Ear rivet",(s*43,-11.4,z),(1.95,1.9,1.95),'chrome',16)
        strand('02 | Temple seal',[(s*35.8,vy(36),703.7),(s*36,-18,702),(s*39,-11,700)],1.62,'silver')
        # raised arcing silver stripe from nose to rear
        def curved(theta):
            z=706+22*sin(theta)
            y=-22.35*cos(theta)
            shape=smooth(shell,4)
            for first,last in zip(shape,shape[1:]):
                if first[0]<=z<=last[0]:
                    t=(z-first[0])/(last[0]-first[0])
                    w,d,cy=[a+t*(b-a) for a,b in zip(first[1:],last[1:])]
                    break
            x=w*max(.001,1-(abs(y-cy)/d)**(2/.95))**(.95/2)+.31
            return s*x,y,z
        strand("02 | Temple arch",[curved(a) for a in seq(.49,pi,32)],1.84,'silver')
        strand('02 | Brow return',[(s*27,vy(27),718),curved(.49)],1.95,'silver')
        strand("02 | Rear rim",[(s*37.3*sin(a),-38*cos(a),706) for a in seq(2.16,pi,17)],2.7,'silver')
        # Curved trapezoid plaques above the goggles
        def hfront(x,z):
            radius=37.2-(z-715)**2*.015
            return -sqrt(max(4,radius**2-x*x))-2.15
        for start,mat,off in [(0,'darkred',-.45),(1.1,'silver',-1.15)]:
            rows=[]
            for t in seq(.05,.95,15):
                z=723+20*t
                x1=7.4+7*t+start
                x2=(23.5+6*t if t<.55 else 26.8-17*(t-.55))-start
                rows.append([(s*x,hfront(x,z)+q+off,z) for x,q in [(x1,0),(x2,0),(x2,6),(x1,6)]])
            ribbon("02 | Forehead inlay",rows,mat,.53)
    horn(True)

def build(super_mode,materials):
    global M
    M=materials
    torso(super_mode)
    if super_mode:superHead()
    else:normalHead()

