"""Paired glove, pivot and armour assemblies. Dimensions in reference plate units."""
import math
import bpy
import bmesh
from mathutils import Vector as V

X, Y, Z = V((1,0,0)), V((0,1,0)), V((0,0,1))
pi = math.pi


def axes(w, ref=X):
    w = V(w).normalized()
    if abs(w.dot(ref)) > .99:
        ref = Y
    u = (ref - w*ref.dot(w)).normalized()
    v = u.cross(w).normalized()
    return u,v,w


def spow(x,p):
    return math.copysign(abs(x)**p, x)



# Shared landmarks for shell construction, digit paths and armature rest pivots.
# Measured in the reference images, before mirroring and scaling to metres.
COMPACT_SHOULDER = (149,0,688)
COMPACT_ELBOW = (223,-9,611)
COMPACT_CUFF = (230,-15,591)
COMPACT_WRIST = (279,-50,523)
SUPER_SHOULDER = (136,0,625)
SUPER_ELBOW = (151,-7,513)
SUPER_CUFF = (155,-13,503)
SUPER_WRIST = (177,-57,442)
_COMPACT_SCALE, _SUPER_SCALE = .996, .596


_SUPER_PALM_AXIS = V((-.175,-.20,-1)).normalized()
SUPER_PALM_TIP = V(SUPER_WRIST) + _SUPER_PALM_AXIS*(59*_SUPER_SCALE)


def _glove_frame(armoured):
    # One +X rest pose for mesh and phalanges. Limb.mesh and _posed_hand
    # each apply the sagittal reflection once, after constructing the grip.
    if armoured:
        # Leave all four curled fingers visible even a little off the front axis.
        return axes(_SUPER_PALM_AXIS,V((1,1.48,0)))
    return axes(V((.185,-.09,-1)),V((1,.48,0)).normalized())


def _joint_paths(P, armoured):
    paths={}
    if armoured:
        for i,(y,length) in enumerate([(-26,1),(-8.5,1.045),(9.2,.995),(25,.85)]):
            splay=(i-1.5)*.85
            paths['Digit %d'%(i+1)]=[P(x,y+splay*(d-45)/50,45+(d-45)*length)
                                 for x,d in [(13,47),(14,75),(-8,89),(-25,76),(-24,57)]]
        paths['Thumb']=[P(-6,-22,20),P(-23,-34,37),P(-27,-36,58),P(-12,-36,74)]
    else:
        # Four interleaved arcs fan out as the finger ends turn towards the palm.
        # The short first section emerges under the back plate at the knuckle.
        profiles=[
            (-29,[(13,47),(15,76),(-2,100),(-26,105),(-35,85)]),
            (-9.55,[(15,49),(16,79),(-6,107),(-32,108),(-41,86)]),
            (10.2,[(14,48),(16,76),(-6,102),(-31,101),(-38,79)]),
            (28.7,[(12,45),(14,70),(-5,92),(-27,91),(-32,73)])
        ]
        for i,(y,samples) in enumerate(profiles):
            paths['Digit %d'%(i+1)]=[P(x,y+(i-1.5)*.7*j,d) for j,(x,d) in enumerate(samples)]
        paths['Thumb']=[P(-8,-23,24),P(-28,-38,44),P(-51,-45,65),P(-59,-44,87)]
    return paths


def _posed_hand(side, armoured):
    # Bone heads and tips in the same reference units as all other arm components.
    origin=V(SUPER_WRIST if armoured else COMPACT_WRIST)
    k=_SUPER_SCALE if armoured else _COMPACT_SCALE
    u,v,w=_glove_frame(armoured)
    def posed(x,y,z):
        p=origin+(u*x+v*y+w*z)*k
        return V((side*p.x,p.y,p.z))
    return _joint_paths(posed,armoured)


def compact_hand_points(side):
    return _posed_hand(side,False)


def super_hand_points(side):
    return _posed_hand(side,True)


class Limb:
    """Geometry is authored on the +X side. Mirroring is baked into the mesh."""
    def __init__(self, side, mats, super_mode):
        self.sign = side
        self.mats = mats
        self.prefix = ('S' if super_mode else 'N') + ('.L ' if side > 0 else '.R ')

    def mesh(self, label, mat, pts, faces, edge=0, tags=None, smooth=True):
        data=bpy.data.meshes.new(self.prefix+label)
        data.from_pydata([(self.sign*x,y,z) for x,y,z in pts],[],faces)
        data.materials.append(self.mats[mat])
        if tags:
            for idx, key in tags.items():
                if self.mats[key].name not in data.materials:
                    data.materials.append(self.mats[key])
                data.polygons[idx].material_index=data.materials.find(self.mats[key].name)
        bm=bmesh.new()
        bm.from_mesh(data)
        bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
        bm.to_mesh(data)
        bm.free()
        data.update()
        ob=bpy.data.objects.new(data.name,data)
        bpy.context.scene.collection.objects.link(ob)
        if smooth or edge:
            for p in data.polygons:
                p.use_smooth=True
        if edge:
            b=ob.modifiers.new('Rolled perimeter','BEVEL')
            b.width=edge
            b.segments=3
            b.harden_normals=True
            b.limit_method='ANGLE'
            b.angle_limit=.57
            n=ob.modifiers.new('Face weighted','WEIGHTED_NORMAL')
            n.keep_sharp=True
        return ob

    def wheel(self,label,mat,center,axis,rings,n=40,ref=X,power=1):
        """Axial closed turned surface with custom edge radii."""
        u,v,w=axes(axis,ref)
        center=V(center)
        verts=[]; faces=[]
        for j,ring in enumerate(rings):
            for i in range(n):
                angle=2*pi*i/n
                x=spow(math.cos(angle),power)
                y=spow(math.sin(angle),power)
                rv=ring[-1]
                verts.append(center+u*(x*ring[1])+v*(y*rv)+w*ring[0])
                if j:
                    b=j*n+i; c=j*n+(i+1)%n
                    faces.append((b-n,c-n,c,b))
        faces.extend([tuple(range(n)), tuple(range(len(verts)-n,len(verts)))])
        ob=self.mesh(label,mat,verts,faces)
        ob.data.polygons[-1].use_smooth=False
        ob.data.polygons[-2].use_smooth=False
        return ob

    def disc(self,label,mat,pt,axis,r,h,edge,n=36):
        edge=min(r*.45,h*.49,edge)
        prof=[]
        for j in range(4):
            a=j*pi/6
            prof.append((-h/2+edge*(1-math.cos(a)),r-edge*(1-math.sin(a))))
        self.wheel(label,mat,pt,axis,prof+[(-z,v) for z,v in prof[::-1]],n)

    def ball(self,label,mat,pt,axis,r,h=None,n=32):
        h=h or r
        a=[pi*(j/14-.5) for j in range(1,14)]
        self.wheel(label,mat,pt,axis,[(math.sin(t)*h,math.cos(t)*r) for t in a],n)

    def plate(self,label,mat,pt,u,v,w,outline,thick,r):
        count=len(outline)
        verts=[V(pt)+u*x+v*y+w*z for z in [-thick/2,thick/2] for x,y in outline]
        faces=[tuple(range(count)),tuple(range(count,count*2))]
        for i in range(count):
            j=(i+1)%count
            faces.append((i,j,j+count,i+count))
        self.mesh(label,mat,verts,faces,r,smooth=False)

    def link(self,label,mat,a,b,r,ref=Y,power=.66):
        a=V(a); b=V(b)
        length=(b-a).length
        f=.43*r
        profile=[(-.15*r,.58*r),(-.05*r,.82*r),(.18*r,.98*r),(f,r),
                 (length-f,.96*r),(length-.12*r,.92*r),(length+.035*r,.79*r),(length+.12*r,.5*r)]
        self.wheel(label,mat,a,b-a,profile,12,ref,power)


    def glove(self,origin,k,armoured):
        u,v,w=_glove_frame(armoured)
        def P(x,y,z): return V(origin)+(u*x+v*y+w*z)*k
        points=_joint_paths(P,armoured)
        if not armoured:
            self.compact_glove(P,u,v,w,k,points)
            return
        self.wheel('Palm / flexible core','rubber',P(0,0,0),w,
            [(k*t,k*r,k*h) for t,r,h in [(-12,16,24),(-2,18,27),(10,20,32),(32,21,34),
                                          (50,22,34),(62,18,32),(69,14,26)]],28,u,.68)
        self.disc('Wrist / bearing','line',P(0,0,3),w,30*k,18*k,3*k)
        self.disc('Wrist / seal','black',P(0,0,12),w,28*k,6*k,1.6*k)
        outline=[(-35,16),(-23,6),(25,6),(35,17),(35,48),(26,58),(-28,58),(-35,50)]
        def cover(name,mat,x,poly,thick,r):
            self.plate(name,mat,P(x,0,0),v*k,w*k,u*k,poly,thick,r*k)
        cover('Metacarpal gasket','rubber',19,outline,14,4)
        cover('Dorsal plate','silver',25,outline,11,3.7)
        for t in (-24,24):
            self.disc('Tendon pin','line',P(30,t,21),u,4.6*k,2.4*k,.75*k,20)
            self.disc('Tendon pin / insert','chrome',P(31,t,21),u,3.5*k,2.1*k,.65*k,16)
        for i,rad in enumerate([9.25,9.6,9.3,8.8]):
            pts=points['Digit %d'%(i+1)]
            for t in pts:
                self.ball('Digit %d / flexure'%(i+1),'rubber',t,v,k*rad*.87,n=12)
            for j in range(4):
                self.link('Digit %d.%d'%(i+1,j+1),'silver',pts[j],pts[j+1],rad*k*(1-j*.031),v,.6)
        pts=points['Thumb']
        for j in range(3):
            self.ball('Thumb joint','rubber',pts[j],v,k*(11-j),n=14)
            self.link('Thumb / articulated plate','silver',pts[j],pts[j+1],k*(12.1-j*.9),v,.76)

    def compact_glove(self,P,u,v,w,k,points):
        # A compliant palm fills the opening of the sleeve. The top edge of the
        # sleeve, its gasket and the wrist bearing can rotate independently.
        self.wheel('Palm / flexible core','rubber',P(0,0,0),w,
            [(k*t,k*r,k*h) for t,r,h in [(-12,18,23),(3,22,30),(15,24,35),
             (32,25,37),(44,24,38),(55,20,37),(61,15,34),(65,9,26)]],32,u,.77)
        self.disc('Wrist / bearing','line',P(0,0,4),w,34*k,20*k,4*k)
        self.disc('Wrist / seal','black',P(0,0,15),w,32*k,9*k,2.5*k)
        self.wheel('Palm / thenar pad','black',P(-17,-16,35),w,
             [(-17,7,9),(-11,13,20),(2,16,22),(12,12,18),(18,7,12)],18,u,.86)
        self.wheel('Palm / heel pad','black',P(-14,15,37),w,
             [(-18,5,9),(-11,10,15),(2,12,17),(15,8,13),(20,3,8)],18,u,.82)
        def cover(name,mat,x,poly,thick,r):
            self.plate(name,mat,P(x,0,0),v*k,w*k,u*k,poly,thick,r*k)
        cover('Metacarpal gasket','rubber',20,[(-40,18),(-30,3),(30,3),(39,15),
                                                (40,62),(31,75),(-33,77),(-40,68)],13,3.4)
        cover('Dorsal plate','red',29,[(-42,21),(-32,6),(31,6),(41,21),
                                       (41,68),(33,77),(-33,78),(-42,69)],13,3.5)
        cover('Cuff tongue','red',27,[(-19,-13),(19,-13),(23,21),(22,32),(-23,32)],14,3.5)
        for t in (-1,1):
            # Raised red cheek on each side of the glove and black wrist socket.
            self.plate('Dorsal plate / side lip','red',P(0,t*39,0),u*k,w*k,v*k,
                [(10,9),(26,8),(34,20),(34,65),(25,75),(4,75),(-8,64),(13,47)],9,2.4)
            self.disc('Tendon pin','line',P(5,t*41,32),v*t,13*k,7.4*k,1.9*k,24)
            self.disc('Tendon pin / insert','rubber',P(5,t*44,32),v*t,10.8*k,3*k,1.3*k,24)
        def pad(name,a,b,r,fingertip):
            # Crown each joint cover, leaving a hairline band over a softer flexure.
            length=(b-a).length
            profile=[(.1*r,.65*r,.61*r),(.22*r,.84*r,.85*r),(.39*r,.96*r,.95*r),
                     (.53*r,.98*r,.99*r),(length-.53*r,.95*r,.94*r),
                     (length-.36*r,.92*r,.9*r),(length-.19*r,.8*r,.78*r)]
            if fingertip:
                profile.extend([(length+.05*r,.79*r,.72*r),(length+.3*r,.58*r,.51*r),
                                (length+.42*r,.33*r,.3*r)])
            self.wheel(name,'black',a,b-a,profile,16,v,.52)
        for i,rad in enumerate([9.75,9.9,9.5,8.8]):
            key='Digit %d'%(i+1)
            pts=points[key]
            for j,t in enumerate(pts):
                self.ball(key+' / flexure','rubber',t,v,k*rad*(.87-.025*j if j<4 else .48),n=12)
            for j in range(4):
                pad(key+'.%d'%(j+1),pts[j],pts[j+1],rad*k*(1-j*.027),j==3)
        pts=points['Thumb']
        for j in range(3):
            self.ball('Thumb joint','rubber',pts[j],v,k*(12.4-j),n=14)
            pad('Thumb / articulated plate',pts[j],pts[j+1],k*(13.8-j*.87),j==2)

    def mantle(self,pt,w,length,r0,r1,special):
        """Double wall bracer with rolled silver lip and flared elbow clearance."""
        u,v,w=axes(w)
        n=64
        verts=[]; faces=[]; tags={}
        # Each meridian has its own lip height. The side rises to cradle the elbow.
        for i in range(n):
            a=i*2*pi/n; x,y=math.cos(a),math.sin(a)
            if special:
                wing=max(0,min(1,(abs(x)-.61)*7.5))
                rim=-17*wing
                band=8+wing*2
                stop=length
            else:
                wing=max(0,min(1,(x-.10)*1.1))
                rim=-13*wing
                band=9+5*wing
                stop=length-4*max(x,0)
            brim=r0*(1-.015*wing)
            profiles=[
                (rim+5,brim-5),(rim+2,brim-5),(rim+.4,brim-4.2),
                (rim,brim-2.6),(rim+.3,brim-1.2),(rim+1.6,brim-.25),(rim+3,brim),
                (rim+band-.9,brim),(rim+band,brim-.4),(rim+band+.48,brim-1.3),
                (rim+band+2,brim-1.35),
                (.42*length,.69*r0+.31*r1-1.3),(.72*length,.33*r0+.67*r1-1),
                (stop-4,r1+.6),(stop-1.3,r1),(stop-.36,r1-.8),(stop,r1-2),
                (stop,r1-4),(stop-.7,r1-5),(stop-2,r1-5.4),
                (.54*length,.5*(r0+r1)-6)]
            for z,r in profiles:
                verts.append(pt+w*z+(u*x+v*y)*r)
        m=len(profiles)
        for i in range(n):
            for j in range(m):
                h=(i+1)%n; j2=(j+1)%m
                if j in range(1,9):
                    tags[len(faces)]='silver'
                elif j in (0,18,19,20):
                    tags[len(faces)]='darkred'
                faces.append((i*m+j,h*m+j,h*m+j2,i*m+j2))
        self.mesh('Vambrace / rolled lip','red',verts,faces,tags=tags)
        self.disc('Wrist / dark inlay','rubber',pt+w*(length-5),w,r1-3,9,1.2)
        if special:
            self.disc('Wrist / joining rim','darkred',pt+w*length,w,r1-.3,3.5,.7)
        else:
            self.disc('Wrist / alloy lip','silver',pt+w*(length-2.5),w,r1+1.9,9,1.5)
        self.disc('Wrist / axle','black',pt+w*(length+3),w,r1*.76,14,1.7)
        return u,v,w

    def compact(self):
        top=V(COMPACT_SHOULDER); elbow=V(COMPACT_ELBOW)
        axis=(elbow-top).normalized()
        self.disc('Shoulder coupling / axle','black',top-X*7,X,34,38,3)
        self.ball('Shoulder coupling','rubber',top,axis,43)
        self.disc('Shoulder coupling / bearing','line',top+axis*19,axis,46.8,12,1.7)
        self.wheel('Humerus','black',top,axis,
            [(-5,34),(-1,43),(6,46),(18,47),(30,47),(51,46),(61,43),(86,37),(96,35),(98,31)])
        self.disc('Bicep / seal','line',top+axis*51,axis,48,24,2)
        self.disc('Bicep / ring','silver',top+axis*51,axis,49,20,1.9)
        self.ball('Elbow / cuff','black',elbow,axis,43,42)
        radial=V((.78,-.20,.61)).normalized()
        self.disc('Elbow pivot','line',elbow+radial*25,radial,33,12,4)
        self.ball('Elbow / clamshell','red',elbow+radial*32,radial,32,16)
        start=V(COMPACT_CUFF); end=V(COMPACT_WRIST)
        length=(end-start).length
        u,v,w=self.mantle(start,end-start,length,55,51,False)
        # Flap and visible rib along the outer side of the forearm.
        self.plate('Forearm / silver spine','silver',start+u*54.1,v,w,u,
            [(-7,-4),(7,-4),(7,26),(20,53),(16,60),(-16,60),(-20,53),(-7,26)],4.6,1.65)
        self.plate('Forearm / dorsal fin','red',start+u*52,v,w,u,
            [(-13,34),(13,34),(28,61),(28,95),(19,119),(-19,119),(-28,95),(-28,63)],11,3.6)
        self.plate('Forearm / fin liner','black',start+u*44,v,w,u,
            [(-17,48),(17,48),(31,78),(27,107),(-27,107),(-31,78)],10,2.5)
        self.plate('Forearm / black return','black',start+u*42,v,w,u,
            [(-19,65),(19,65),(34,85),(32,116),(25,121),(-25,121),(-32,116),(-34,85)],10,3.8)
        self.disc('Pivot cabochon','darkred',start+u*57+w*86,u,12,3,1.3,24)
        self.disc('Pivot insert','red',start+u*59+w*86,u,8,3,1.4,24)
        self.glove(end,_COMPACT_SCALE,False)

    def hero(self):
        center=V(SUPER_SHOULDER)
        # Telescoping trunnion engages the chest side at x=88. The rotary axis
        # of the arm passes through the centre of the outer shoulder drum.
        self.wheel('Pauldron / shaft','black',center,X,
              [(-61,17),(-58,23),(-51,23),(-49,25),(-40,25),(-38,21),(-21,21),(-18,16)])
        self.disc('Pauldron / thrust ring','rubber',center-X*45,X,27.6,5.6,1.35)
        self.disc('Pauldron / bearing lip','silver',center-X*41.4,X,24.7,2.4,.85)
        self.ball('Pauldron / socket','rubber',center,Y,42,41)
        # The exposed front disc is divided by a shallow horizontal brow.
        axis=V((.08,-1,.008)).normalized()
        self.wheel('Pauldron / drum','black',center,axis,
              [(-42,30),(-41,34),(-37,39),(-31,41),(0,42),(24,42),(31,41),(37,37),(39,33),(39.4,30)],48)
        self.disc('Pauldron / face','line',center+axis*39,axis,34,5,2.4,48)
        r=V((1,.08,.054)).normalized(); h=r.cross(-axis).normalized()
        crown=[(-44,-4),(-43,5)]
        crown.extend([(44*math.cos(t*pi/32),44*math.sin(t*pi/32)) for t in range(30,1,-1)])
        crown.extend([(43,5),(44,-4),(43,-6),(-43,-6)])
        self.plate('Pauldron / arch','black',center+axis*9,r,h,axis,crown,58,2.6)
        cap=[(-34,-5),(34,-5)]
        cap.extend([(34.5*math.cos(t*pi/28),34*math.sin(t*pi/28)) for t in range(0,29)])
        self.plate('Pauldron / front shield','black',center+axis*40,r,h,axis,cap,7,1.8)
        self.plate('Pauldron / transverse bead','black',center+axis*42.25,r,h,axis,
                  [(-34,-6.6),(34,-6.6),(34,-4.8),(-34,-4.8)],3,.6)
        for z in (8,18):
            pos=center+axis*43.3+h*z
            self.plate('Pauldron / slot','line',pos,r,h,axis,
                        [(-23,-3.8),(23,-3.8),(23,3.8),(-23,3.8)],2,.8)
            self.plate('Pauldron / red louver','red',pos+axis*1.1,r,h,axis,
                        [(-21,-2.55),(21,-2.55),(21,2.55),(-21,2.55)],2,1)
        self.disc('Pauldron / rear seal','black',center-axis*40,axis,32,6,2.6)
        self.disc('Pauldron / rear hinge','line',center-axis*43,axis,18,3,1)
        self.disc('Pauldron / rear cap','black',center-axis*45,axis,15,3.4,1.3)
        top=center
        elbow=V(SUPER_ELBOW)
        arm=(elbow-top).normalized()
        length=(elbow-top).length
        # Captive ball, turned lower socket and a short flexible bellows.
        self.wheel('Upper arm','black',top,arm,
          [(3,17),(8,22),(34,23.5),(38,25.3),(41,26.2),(47,26.6),
           (69,26.3),(73,25.5),(75,22),(length-4,17.8),(length+2,15)])
        self.disc('Upper arm / swivel','rubber',top+arm*38,arm,28,9,2)
        self.disc('Upper arm / collar','black',top+arm*72.5,arm,27,5,1.1)
        for t in [78,84.5,91,97.5,104]:
            self.disc('Elbow / flexible rib','rubber',top+arm*t,arm,21.4,5.7,1.5,32)
        self.ball('Elbow / roll joint','rubber',elbow,X,22,28)
        self.disc('Elbow / hinge','black',elbow,X,20,51,2.8,32)
        self.disc('Elbow / outer cap','line',elbow+X*25,X,15.7,4,1.4)
        self.disc('Elbow / keeper','black',elbow+X*27,X,11,3,.95)
        start=V(SUPER_CUFF); end=V(SUPER_WRIST)
        length=(end-start).length
        u,v,w=self.mantle(start,end-start,length,34,22,True)
        self.disc('Wrist / seal','red',end+w*4,w,19.6,11,2.1)
        # Back-mounted heel plate is a vestige of the compact form's foot.
        self.plate('Wrist / hinge','black',start+v*25,u,w,v,
           [(-17,31),(17,31),(17,71),(13,82),(-13,82),(-17,71)],20,3)
        self.disc('Wrist / hinge barrel','black',start+v*26+w*68,u,10,48,1.5)
        self.disc('Wrist / hinge pin','silver',start+v*26+w*68+u*24,u,5,2,.7,20)
        shield=[(24,29),(31,23),(47,24),(57,51),(60,82),(58,101),(50,105),(28,101),(22,80),(21,50)]
        self.plate('Wrist / folded foot','black',start,v,w,u,shield,47,4.5)
        self.plate('Wrist / sole','rubber',start,v,w,u,
                   [(49,30),(54,29),(64,53),(66,82),(62,105),(52,105),(52,82)],46,2)
        self.plate('Wrist / toe cap','red',start,v,w,u,
                   [(25,16),(47,16),(55,24),(61,44),(29,41),(24,30)],47.6,2.6)
        self.disc('Elbow / jewel seat','silver',start+v*32+w*7,v,12,3,1.2)
        self.ball('Elbow / jade insert','teal',start+v*33+w*7,v,9.7,4.5,n=24)
        self.glove(end,_SUPER_SCALE,True)


def build(super_mode: bool, M: dict):
    for side in (-1,1):
        limb=Limb(side,M,super_mode)
        if super_mode:
            limb.hero()
        else:
            limb.compact()
