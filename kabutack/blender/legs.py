"""Kabutack's two sets of articulated boot shells. Coordinates follow the suit photographs."""
import bpy
from math import cos, sin, pi
from mathutils import Matrix, Vector


TAU = 2*pi


def t(x, y, z):
    return Matrix.Translation((x, y, z))


def rot(angle, axis):
    return Matrix.Rotation(angle, 4, axis)


def cubic(x):
    x = max(0., min(x, 1.))
    return x*x*(3.-2.*x)


class Boot:
    def __init__(self, super_mode, side, materials):
        self.materials = materials
        self.side = side
        self.label = ('S' if super_mode else 'N') + ('.R ' if side < 0 else '.L ')
        if super_mode:
            self.super_leg()
        else:
            self.normal_leg()

    def mesh(self, label, space, vertices, faces, material, bevel=0., smooth=True):
        name = self.label + label
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata([space @ Vector(v) for v in vertices], [], faces)
        mesh.update()
        obj = bpy.data.objects.new(name, mesh)
        bpy.context.scene.collection.objects.link(obj)
        indices = {}
        keys = material if isinstance(material, list) else [material]*len(faces)
        for f, k in zip(mesh.polygons, keys):
            if k not in indices:
                indices[k] = len(indices)
                mesh.materials.append(self.materials[k])
            f.material_index = indices[k]
            f.use_smooth = smooth and (len(f.vertices) <= 4 or bevel > 0)
        if bevel > 0:
            b = obj.modifiers.new('Moulded edges', 'BEVEL')
            b.segments = 4
            b.width = bevel
            b.limit_method = 'ANGLE'
            b.angle_limit = .38
            b.harden_normals = True
            n = obj.modifiers.new('Shell normals', 'WEIGHTED_NORMAL')
            n.keep_sharp = True
        return obj

    def loft(self, name, space, rings, mat, bevel=0.):
        # Each ring runs CCW looking from the top. Its vertex count stays constant.
        count = len(rings[0])
        verts = [p for ring in rings for p in ring]
        faces = []
        mats = []
        for j in range(len(rings)-1):
            for i in range(count):
                a, b = j*count+i, j*count+(i+1)%count
                faces.append((a,b,b+count,a+count))
                mats.append(mat(j,i) if callable(mat) else mat)
        faces += [tuple(reversed(range(count))),tuple(range(len(verts)-count,len(verts)))]
        mats += [mats[0],mats[-1]]
        return self.mesh(name, space, verts, faces, mats, bevel)

    def spin(self, name, space, profile, mat, sides=48):
        rings = []
        for h, r, *rest in profile:
            d = rest[0] if rest else r
            rings.append([(r*sin(i*TAU/sides), -d*cos(i*TAU/sides),h) for i in range(sides)])
        return self.loft(name,space,rings,mat)

    def hub(self, name, space, r, h, mat, edge=1.2, sides=40):
        a, b = h*.5,min(h*.48,edge)
        profile = [(-a,r-b),(-a+b*.28,r-b*.28),(-a+b,r),
                   (a-b,r),(a-b*.28,r-b*.28),(a,r-b)]
        return self.spin(name,space,profile,mat,sides)

    def block(self, name, space, width, depth, height, mat, bevel):
        x, y, z = width*.5, depth*.5, height*.5
        return self.loft(name,space,[[(-x,-y,k),(x,-y,k),(x,y,k),(-x,y,k)] for k in (-z,z)],mat,bevel)

    def shoe(self, name, frame, cross_sections, mat, bevel=2.3):
        # Front-to-back sections: station, bottom, half-width, shoulder, roof height, roof half-width.
        rings=[]
        for y,z,w,h,a,b in cross_sections:
            rings.append([(-w,y,z),(-w,y,h),(-b,y,a),(b,y,a),(w,y,h),(w,y,z)])
        return self.loft(name,frame,rings,mat,bevel)

    def sole(self, frame, length, front, front_w, rear_w):
        for j in range(7):
            y = (j+0.5)/7
            w = (1-y)*front_w+y*rear_w
            self.block('Foot · tread %02d'%j,frame @ t(0,front+y*length,2),
                       w*2,length/8.5,4,'rubber',1.1)

    def normal_leg(self):
        s = self.side
        base = t(s*60.5,0,0)
        joint = t(s*55,0,346) @ rot(s*.09,'Z')
        self.hub('Hip · socket',joint @ t(0,0,36),34,32,'black',3)
        # The short form carries round black knee housings with a shallow, domed face.
        axis = joint @ rot(pi/2,'X')
        self.spin('Hip · pivot disc',axis,
                  [(-49,28),(-47,36),(-40,43),(-29,48),(-17,50),(19,50),(30,48),
                   (40,44),(47,38),(51,33),(53,21),(54,6)],'black')
        self.hub('Hip · inset',axis @ t(0,0,52.8),31.2,3.8,'rubber',1.1)
        self.hub('Hip · fascia',axis @ t(0,0,54.8),29.7,2.4,'black',.86)
        self.block('Hip · separation',axis @ t(0,0,56),59,1.9,1.5,'line',.6)
        for z in (8.,16.):
            self.block('Hip · vent',axis @ t(0,z,55.9),33,4.7,1.85,'line',.8)
            self.block('Hip · vent lining',axis @ t(0,z,56.9),29,2.7,1.2,'darkred',.5)
        rear = joint @ rot(-pi/2,'X')
        self.hub('Hip · rear boss',rear @ t(0,0,47),27,12,'black',2.5)
        self.hub('Hip · rear cap',rear @ t(0,0,53),17,4,'rubber')
        self.hub('Hip · hub',rear @ t(0,0,55),9,3,'black')
        self.hub('Shin · suspension', base @ t(0,0,297),34,60,'rubber',2.)
        for z in (287,295,303,311):
            self.hub('Shin · gaiter',base @ t(0,0,z),38,6.5,'black',2.6)

        boot = base @ rot(s*.208,'Z')
        self.spin('Shin · tapered lacquer',boot,[
            (144,32,37),(145,38,42),(147,40,44),(151,40.6,44.1),
            (172,41.2,46),(185,42.2,47.5),(195,44.6,49.6),
            (205,47,51.8),(229,50.6,55.4),(253,52.2,57.2),
            (267,53.7,58.1),(273,54.2,58.5),(280,52.6,56),(282,47,50)],'red')
        self.spin('Shin · silver lip',boot,[(265,51.2,56),(265.5,54.7,59.2),(266.5,56.4,60.8),
            (268,57.1,61.4),(280,58.4,62.6),(282.3,58,62.2),(284,56.5,60.7),
            (285,53.9,58),(285,42,46),(284,40.2,44),(281,39.7,43.4)],'silver')
        self.hub('Shin · dark recess',base @ t(0,0,283.5),43,2.2,'line',.5)
        self.hub('Shin · upper seat',base @ t(0,0,286),38.2,2.3,'rubber')
        jewel = boot @ t(0,-60,280) @ rot(pi/2,'X')
        self.loft('Shin · lens crest',jewel,[
            [(-27,y,z),(-21,18,z),(-18,32,z),(18,32,z),(21,18,z),(27,y,z)]
            [::-1] for z,y in [(-22,-8),(1,-8)]],'silver',2.8)
        self.hub('Shin · lens bezel',jewel @ t(0,0,-1),23.7,9,'silver',2)
        self.hub('Shin · lens seal',jewel @ t(0,0,3),18.8,3.4,'line',1.2)
        self.spin('Shin · teal glass',jewel,[(3.6,17.4),(5.3,17.2),(7.8,16.3),
                  (10,14.4),(11.5,11.4),(12.8,7),(13.5,2.2)],'teal')

        foot = base @ rot(s*.107,'Z')
        self.hub('Ankle · dark joint',base @ t(0,0,143),34,23,'rubber',1.8)
        self.hub('Ankle · silver swivel',base @ t(0,0,137),36.5,8.3,'silver',1.3)
        self.block('Ankle · upper cover',foot @ t(0,0,119),77,92,32,'red',6.8)
        self.block('Ankle · heel bushing',foot @ t(0,27,89),66,54,38,'silver',3.2)
        self.block('Ankle · front bushing',foot @ t(0,-40,88),68,30,24,'rubber',3.2)
        self.block('Ankle · front plate',foot @ t(0,-56,86),55,5,10,'silver',1.1)
        spindle = foot @ t(0,-43,109)
        self.hub('Ankle · cross hinge',spindle @ rot(pi/2,'Y'),16.3,79,'red',2.)
        for side in (-1,1):
            axis = spindle @ rot(side*pi/2,'Y')
            self.hub('Ankle · cylindrical cap',axis @ t(0,0,49),16,20.7,'black',2.6)
            self.hub('Ankle · axle seat',axis @ t(0,0,59.5),10.8,2.5,'rubber')
            self.hub('Ankle · pin',axis @ t(0,0,61),6.7,2.8,'black',1)
            self.shoe('Ankle · gusset',foot @ t(45.3*side,0,0),[
                (-88,31,5,53,58,3.9),(-58,40,5,92,96,3.9),
                (-49,40,5,106,114,3.9),(-35,40,5,106,113,3.9),
                (-8,40,5,69,74,3.9),(44,31,5,47,51,3.9)],'black',1.8)
        self.shoe('Foot · upper',foot,[
            (-108,3,56,34,51,43),(-88,3,56,48,61,45),(-52,3,55,61,74,44),
            (-30,3,54,64,76,43),(39,3,51,62,69,43),(65,3,50,52,62,41),
            (72,3,48,41,54,39)],'black',3)
        self.shoe('Foot · toe armour',foot,[
            (-137,3,53,34,40,45),(-130,3,56,39,46,46),
            (-105,3,57,45,58,46),(-90,3,56.5,46,60,45)],'red',3.4)
        self.block('Foot · inset',foot @ t(0,-76,66.1) @ rot(.345,'X'),39,15,3,'rubber',1.2)
        self.block('Foot · tread plate',foot @ t(0,-76.6,67.6) @ rot(.345,'X'),35,12,2.2,'silver',1.)
        self.sole(foot,201,-134,53,46)

    def super_leg(self):
        s = self.side
        # The two thighs lean out from a common pelvic bearing.
        pelvis = t(0,0,389)
        if s == 1:
            self.spin('Pelvis · undershell',pelvis,[
                (-32,9,12),(-28,28,21),(-23,39,29),(-19,55,34),
                (-12,67,39),(0,71,42),(19,70,44)],'black')
        thigh = t(s*58.,0.,312.) @ rot(-s*.169,'Y')
        self.spin('Thigh · upper',thigh,[(-7,38,43),(-4,41,46),(2,42,47),
                  (30,43,48),(61,42,46),(88,40,43),(95,32,34)],'black')
        self.spin('Thigh · lower',thigh,[(-68,25,31),(-63,31,37),(-57,33,39),
                  (-33,35,41),(-10,39.2,44.2),(4,40,45)],'black')
        self.spin('Thigh · silver cuff',thigh,[(-11.8,38.6,43.8),(-11.5,40.1,45.8),
                  (-10,41.8,47.2),(-8.7,42.1,47.6),(8.4,43.1,48.9),(10,42.6,48.3),
                  (11.2,41.6,47.3),(11.5,40,45)],'silver')
        shin = t(s*78,0,166) @ rot(-s*.109,'Y') @ rot(s*.175,'Z')
        self.block('Knee · elastomer',shin @ t(0,0,88),49,51,56,'rubber',9)
        self.hub('Knee · bearing',shin @ t(0,0,75) @ rot(pi/2,'Y'),30,83,'red',4)
        for side in (-1,1):
            hinge = shin @ t(0,0,75) @ rot(side*pi/2,'Y')
            self.hub('Knee · side cover',hinge @ t(0,0,41.4),23.7,1.7,'darkred',.7)
            self.hub('Knee · seal',hinge @ t(0,0,42.1),21.7,2.5,'red',1.)
        self.spin('Ankle · black gaiter',shin,[
            (-127,26,32),(-116,31,36),(-89,34,42),(-64,39,44),
            (-36,43,47),(22,44,47),(49,41,44)],'black')
        self.shin_case(shin)
        foot = t(s*88,0,0) @ rot(s*.32,'Z')
        self.shoe('Foot · outsole',foot,[
            (-139,2.1,31,7,11,27),(-129,2.1,35,21,26,31),(-106,2.2,37,23,28,33),
            (-55,2.2,41,30,33,37),(-22,2.2,42,41,44,37),(-11,2.2,41,43,46,36),
            (-4,2.2,39,24,26,34),(6,2.2,38,13,16,33),
            (48,2.2,37,14,18,32),(55,2.2,32,9,14,29)],'red',2.6)
        self.shoe('Foot · instep',foot,[
            (-125,12,29,24,26,24),(-115,11,31,30,38,26),(-90,10,34,40,57,25),
            (-69,10,36,51,72,23),(-44,10,37,63,81,22),
            (-16,10,37,68,86,23),(11,8,36,65,77,23),(37,8,33,43,56,25),
            (52,8,32,29,39,25)],'black',2.4)
        self.sole(foot,184,-133,28,29)
        for side in (-1,1):
            axle=foot @ t(0,4,39) @ rot(side*pi/2,'Y')
            self.hub('Heel · hinge',axle @ t(0,0,35),15.4,4.4,'rubber',1.8)
            self.hub('Heel · stud',axle @ t(0,0,37),10.1,3.3,'black')
        for z, y in ((22,51), (30,51), (38,49)):
            self.block('Heel · rib',foot @ t(0,y,z),46,7,4.7,'rubber',1.3)

    def shin_case(self, space):
        # Silver saddle and shaped lower cuff are built into one continuous curved shell.
        n=120
        columns=[]
        for j in range(n):
            a=TAU*j/n
            x=sin(a)*(1+.18*cos(a)**2)
            y=-cos(a)*(1+.18*sin(a)**2)
            front=max(0,cos(a))
            cap=67.0+13.5*cos(a)
            rim=cap-20.-4.*front
            # The front arches up at the instep. The return around the rear is horizontal.
            rise=cubic((.753-abs(x))/.278) if front>.1 else 0.
            rise_outer=cubic((.925-abs(x))/.29) if front>.1 else 0.
            base=-59+68*rise
            lower=-49+70*rise_outer
            def pt(z,extra):
                d=(z-15.)/82
                return (x*(54-7*d*d+extra), y*(55-7*d*d+extra), z)
            coords=[
                (0,-26),(base+1,-10),(base,-3),(base,-.6),(base+.55,.5),(base+1.4,.8),
                (lower-1.4,.9),(lower-.35,.68),(lower,.2),
                (lower+.03,-.19),(lower+1,-.25),
                *[(lower+(rim-lower)*i/8,0) for i in range(1,8)],
                (rim-1,-.25),(rim,-.25),(rim+.05,.25),(rim+.5,.84),
                (rim+1.4,1.1),((rim+cap)*.5,1.1),(cap-1.6,1.1),
                (cap-.4,.6),(cap,-.7),(cap,-3),(cap-1,-7),
                (cap-2,-9),(cap-8,-10),(44,-22)]
            columns.append([pt(z,e) for z,e in coords])
        def colour(k,j):
            if k==0 or k>=29: return 'rubber'
            if k<8 or k>=19: return 'silver'
            if min(j,n-j-1) < 3: return 'silver'
            return 'red'
        self.loft('Shin · silver and lacquer',space,list(zip(*columns)),colour)
        # Recessed louvres under the front arch, with narrow dark shadow lines.
        for j in range(3):
            z=-33+j*14
            span=34.3-2.2*j
            ring=[]
            for i in range(19):
                x=(1-i/9)*span
                y=-49.8-j*.65+.0064*x*x
                ring.append((x,y))
            ring.reverse()
            ring += [(span,-27),(-span,-27)]
            self.loft('Shin · louvre %i'%j,space,[
                [(x,y+d,z+h) for x,y in ring] for h,d in [(0,2),(.5,1),(1.7,0),(12,-.5),
                      (13,0),(13.6,1)]],'red')


def build(super_mode, M):
    for side in (-1,1):
        Boot(super_mode,side,M)
