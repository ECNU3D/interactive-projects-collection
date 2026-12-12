"""Build the shared botanical library. From tiangong/ run
blender -b --factory-startup --python blender/gardens.py
Requires Python 3 with Pillow and NumPy on PATH for procedural atlas bakes.
Supply -- --blend to save the packed, editable .blend in blender/.
"""
from math import cos, pi, sin, tau
from pathlib import Path
from random import Random
import shutil
import subprocess
import sys

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[1]
BAKES = ROOT / 'build' / 'gardens'
TARGET = ROOT / 'public' / 'models' / 'gardens.glb'
TARGET.parent.mkdir(parents=True, exist_ok=True)
subprocess.run([shutil.which('python') or 'python3', str(ROOT/'blender/garden_atlas.py')], check=True)
bpy.ops.wm.read_factory_settings(use_empty=True)


def material(name, texture=None, metal=0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    shader = mat.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value = (1,1,1,1)
    shader.inputs['Roughness'].default_value = .37 if metal else .84
    shader.inputs['Metallic'].default_value = metal
    if texture:
        tex = mat.node_tree.nodes.new('ShaderNodeTexImage')
        tex.image = bpy.data.images.load(str(BAKES/texture))
        tex.location = (-380,300)
        mat.node_tree.links.new(tex.outputs['Color'], shader.inputs['Base Color'])
        if texture == 'sprays.png':
            mat.node_tree.links.new(tex.outputs['Alpha'], shader.inputs['Alpha'])
    return mat


FOLIAGE = material('Blossoms and bark', 'sprays.png')
MEADOW = material('Orchard floor', 'meadow.jpg')
PETAL = material('Garden petals')
GILT = material('Gilt peony', metal=.83)
UP = Vector((0,0,1))
O = Vector((0,0,0))
WHITE = (255,255,255)


def radial(a):
    return Vector((cos(a),sin(a),0))


def tint(c, f):
    return tuple(min(255, x*f) for x in c)


class Surface:
    """One material and indexed primitive per plant. Y-up conversion is left to Blender."""
    def __init__(self):
        self.vertices, self.colors, self.uvs, self.faces = [], [], [], []

    def point(self, pos, color, uv=(.96875,.25)):
        self.vertices.append(tuple(pos))
        self.uvs.append(uv)
        self.colors.append(tuple(v/255 for v in color)+(1,))
        return len(self.vertices)-1

    def bridge(self, a, b, wrap=True):
        for j in range(0 if wrap else 1,len(a)):
            self.faces.append((a[j-1],a[j],b[j],b[j-1]))

    def tube(self, pts, radii, n, col=WHITE, bark=False):
        if bark and n>=6:
            # Catmull–Rom interpolation through each knot avoids angular elbows.
            smooth, widths = [], []
            for i in range(len(pts)-1):
                p0,p1,p2,p3 = pts[max(i-1,0)],pts[i],pts[i+1],pts[min(i+2,len(pts)-1)]
                for j in range(3):
                    t = j/3
                    smooth.append(p1+.5*t*((p2-p0)+t*(2*p0-5*p1+4*p2-p3+t*(3*p1-p0-3*p2+p3))))
                    widths.append(radii[i]*(1-t)+t*radii[i+1])
            pts,radii = smooth+[pts[-1]],widths+[radii[-1]]
        prior, ref = None, Vector((1,0,0))
        for j,p in enumerate(pts):
            tangent = (pts[min(len(pts)-1,j+1)]-pts[max(0,j-1)]).normalized()
            if abs(ref.dot(tangent))>.99:
                ref = tangent.orthogonal()
            side = tangent.cross(ref).normalized()
            ref = side.cross(tangent)
            ring = []
            v = j/(len(pts)-1)
            for i in range(n):
                a = tau*i/n
                d = cos(a)*ref+sin(a)*side
                k = 1+.12*sin(5*a+j*.7) if bark else 1
                # Mirror the bark once around the trunk to hide its seam.
                uv = (.525+.37*abs(1-2*i/n), .023+.454*v) if bark else (.96,.25)
                ring.append(self.point(p+d*radii[j]*k, tint(col,(.63+.37*v)*k), uv))
            if prior:
                self.bridge(prior, ring)
            prior = ring
        self.faces.append(tuple(prior))

    def spray(self, kind, p, a, length, width, lift, tilt, brightness, segments=1):
        """Non-coplanar folded shoots, with a hard silhouette for both shadow and color."""
        axis = radial(a)
        ortho = (UP*length-axis*lift).normalized()
        axis2 = radial(a+pi*.5)*cos(tilt)+ortho*sin(tilt)
        if segments>1:
            # A gently drooping, irregularly cupped bough. Split up its
            # silhouette with actual shoots and small flowers below.
            tip = axis*length+UP*lift
            center = p+tip*.55 + UP*(.10*length)
            tx,ty = kind%2*.5,(.5 if kind<2 else 0)
            n = self.point(center,tint(WHITE,brightness), (tx+.25,ty+.26))
            ring = []
            for j in range(9):
                theta = j*tau/9-pi/2
                x,y = .5*cos(theta), .5*sin(theta)
                edge = p + tip*(y+.5) + axis2*(x*width)
                edge -= UP*length*(.27*x*x + .073*sin(a+theta*3))
                edge -= axis*length*.065*cos(a+theta*2)
                ring.append(self.point(edge,tint(WHITE,brightness*(.77+.32*(y+.5))),
                                       (tx+.25+x*.46,ty+.25+y*.46)))
            for j in range(9):
                self.faces.append((n,ring[j-1],ring[j]))
            return
        prev = None
        for t in (0,1):
            spine = p + (axis*length+UP*lift)*t
            verts = []
            for u in (0,1):
                uv = (kind%2*.5 + .019+u*.462, (.5 if kind<2 else 0)+.019+t*.462)
                pos = spine + axis2*width*(u-.5) - UP*width*.115
                verts.append(self.point(pos,tint(WHITE,brightness*(.77+.23*t)),uv))
            if prev:
                self.bridge(prev,verts,False)
            prev = verts

    def store(self, name, mat=PETAL):
        data = bpy.data.meshes.new(name)
        data.from_pydata(self.vertices,[],self.faces,shade_flat=False)
        data.update()
        data.materials.append(mat)
        if mat in (MEADOW,FOLIAGE):
            uv = data.uv_layers.new(name='UVMap')
            for loop in data.loops:
                uv.data[loop.index].uv = self.uvs[loop.vertex_index]
        color = data.color_attributes.new(name='Pigment',type='BYTE_COLOR',domain='POINT')
        for i,c in enumerate(self.colors):
            color.data[i].color_srgb = c
        obj = bpy.data.objects.new(name,data)
        bpy.context.collection.objects.link(obj)
        print(name, len(data.vertices),'vertices',sum(len(p)-2 for p in self.faces),'tris')
        return obj


def peach(b, p, section, detail, phase, r):
    # Flattened, bilobed top, deep blush towards a pointed blossom end.
    tip = [(171,197,82),(236,109,109),(183,47,82)][section]
    stem = [(215,227,142),(255,219,163),(254,187,150)][section]
    profile = [(-1.28,.02),(-.86,.55),(-.39,.92),(.2,1),(.71,.75),(.9,.44),(.77,.02)]
    seg = 10 if detail else 5
    if not detail:
        profile = profile[::2]
    prev = None
    for z,w in profile:
        ring = []
        for j in range(seg):
            a = j*tau/seg
            groove = cos(a)**16
            t = min(1,max(.0,.4-z*.63+.13*sin(a)+.2*groove))
            color = tuple((1-t)*base+t*c for base,c in zip(stem,tip))
            point = p+r*(UP*z+radial(phase+a)*w*(1-.11*groove))
            ring.append(b.point(point,tint(color,1-.23*groove)))
        if prev:
            b.bridge(prev,ring)
        prev = ring


def twig(b,base,tip,a,bark,seed):
    mid = base.lerp(tip,.45)+UP*.116
    b.tube([base,mid,tip],[.017,.01,.002],3,bark,True)
    for j in range(5):
        stem = mid.lerp(tip,.21*j)
        az = a+(-1)**j*(1.05+j*.16)
        v,w = radial(az),radial(az+1.57)
        end = stem+v*(.23+.044*sin(a*2+j))-UP*.11
        q = stem.lerp(end,.45)+UP*.058
        col = tint((102,145,72),.84+.22*sin(az*4+seed))
        b.faces.append(tuple(b.point(x,c) for x,c in [(stem,(62,85,37)),(q-w*.039,col),(end,(142,171,73)),(q+w*.039,col)]))
        if j%2==0:
            p = stem+UP*.018
            color = [(255,218,213),(248,158,174),(255,187,197)][(seed+j)%3]
            center = b.point(p,(194,42,70))
            for k in range(5):
                theta = k*tau/5 + az
                axis = radial(theta)*(.053+.013*sin(theta+a))
                axis.z = .025+.02*cos(theta+az)
                side = radial(theta+pi*.5)*.024
                b.faces.append((center,b.point(p+axis*.81-side,color),
                                b.point(p+axis,(255,222,220)),b.point(p+axis*.81+side,color)))


def tree(species, section=1, lod=0):
    pine, moon = species == 'Pine', species == 'Osmanthus'
    kind = 1 if pine else (2 if moon else 0)
    size = 1.35 if pine else (1.55 if moon else 1)
    bark = (213,218,197) if pine else ((195,225,236) if moon else (207,199,195))
    n = 12 if pine else (10 if moon else 7)
    b = Surface()
    rng = Random(1951+section*27+11*kind)
    u = rng.uniform
    bend = u(.28,.67)
    path = [(-.07,0,-.10),(.01,.04,.21),(.18,-.05,.68),(.21,-.15,1.04),
            (.08,.02,1.49),(-bend*.58,.19,1.98),(-bend,.24,2.46),(-bend*.82,.13,3.11),
            (-bend*.59,.19,3.49),(-bend*.22,.40,3.85),(-.42,.38,4.2)]
    path = [Vector((x*(.63 if pine else .95),y*.62,z*(1.24 if pine else 1)))*size for x,y,z in path]
    radii = [r*size for r in (.346,.24,.175,.169,.161,.141,.129,.109,.085,.055,.018)]
    stride = (1,2,5)[lod]
    b.tube(path[::stride],radii[::stride],(10,5,3)[lod],bark,True)
    if lod==0:
        for i in range(8):
            d = radial(i*tau/8)
            b.tube([path[2],path[1]+d*.15*size,d*.48*size,d*(.85+.24*sin(i*14))*size-.04*UP],
                   [k*size for k in (.091,.115,.071,.014)],6,bark,True)

        for k in range(3):
            # Spiral bark ridges follow the stem up through the crown.
            ps,rs = [], []
            for j,center in enumerate(path):
                d = radial(k*2.4+j*.42+.18*sin(j))
                ps.append(center + d*radii[j]*.81)
                rs.append(radii[j]*(.22+.15*cos(k+j)))
            b.tube(ps,rs,5,tint(bark,.86),True)

    for i in range(n):
        # Identical seed per arm at every LOD keeps the silhouette coherent.
        u = Random(1379+section*97+kind*23+i*151).uniform
        f = i/(n-1)
        a = i*2.4+u(-.32,.32)
        arm = radial(a)
        reach = u(1.47,2.55)*(1-f**2*.80)*size
        root = path[4+int(f*6)]
        elbow = root + arm*(reach*.46)+UP*size*u(.12,.64)
        point = root + arm*reach+UP*size*(u(.15,.42) if pine else u(.61,1.34))
        crook = elbow.lerp(point,.47)+radial(a+1.57)*u(-.32,.23)*size
        if lod==2:
            b.spray(kind,root,a,reach+size*1.36,2.54*size,(point-root).z+size,.48*(-1)**i,.96)
            b.spray(kind,elbow,a+.42,reach*.68+size,2.15*size,size*.55,-1.08,.96)
            continue
        if lod==0:
            b.tube([root,elbow,crook,point],[r*size*(1-.57*f) for r in (.119,.092,.064,.029)],6,bark,True)
        else:
            b.tube([root,elbow,point],[r*size*(1-.57*f) for r in (.115,.078,.025)],3,bark,True)

        for k in range(5):
            d = a+(-1)**k*u(.61,1.6)
            fork = [elbow,elbow,crook,crook,point][k]
            end = fork + (radial(d)*u(.39,.96) + UP*u(-.11,.65))*size
            if lod==0:
                b.tube([fork,fork.lerp(end,.42)+.11*UP,end],[size*.044,size*.024,size*.009],4,bark,True)
                if not pine:
                    for leaf in range(5):
                        direction = d + (-1)**leaf*(.6+leaf*.12)
                        base = fork.lerp(end,(leaf+1)/7)
                        v,side = radial(direction),radial(direction+pi*.5)
                        tip = base + v*size*.34 - UP*size*.17
                        q = base.lerp(tip,.47)+UP*size*.065
                        center = b.point(q+UP*.031,(137,162,89) if not moon else (131,170,121))
                        ring = [b.point(pos,(68,113,59) if not moon else (51,117,86)) for pos in
                                [base,q-side*size*.054,tip,q+side*size*.054]]
                        for j in range(4):
                            b.faces.append((center,ring[j-1],ring[j]))
            for j in range(4):
                az = d + [-.79,.28,.93,-.1][j] + u(-.32,.32)
                height = u(-.32,.81) if not pine else u(-.20,.23)
                length = u(.64,1.04)*size
                tilt = (-1)**j*u(.38,1.53) if not pine else (-1)**j*u(.23,.87)
                brightness = u(.82,1.25)
                if lod==0 or j<2:
                    m = 1.33 if lod else 1
                    origin = fork.lerp(end,.15+.27*j)
                    if not kind and not lod and j%2:
                        # A real outer shoot carries both leaves and five-petal blossoms.
                        out = origin + radial(az)*length + UP*size*height
                        twig(b,origin,out,az,bark,k+j)
                    b.spray(kind,origin,az,length*m,length*1.17*m,height*size,tilt,
                            brightness, 2 if lod==0 else 1)
            if not kind and k in (0,2,4):
                scale = [.069,.099,.118][section]*u(.63,1.11)
                origin = fork.lerp(end,.64)
                stem = origin-UP*.145
                if not lod or k==2:
                    if not lod:
                        b.tube([fork,origin,stem],[.019,.014,.009],3,bark,True)
                    peach(b,stem-UP*.67*scale,section,not lod,d,scale)
    name = species + (['Front','Mid','Back'][section] if not kind else '')
    b.store(name+str(lod),FOLIAGE)


def flower(b,p,r,colors,lotus=False):
    """Cupped petals in overlapping whorls. A darker throat and paler margins."""
    for layer,count in enumerate((9,7,5)):
        for i in range(count):
            a = i*tau/count+.58*layer
            axis,side = radial(a),radial(a+pi*.5)
            prev = None
            for j in range(4):
                t = j/3
                w = [.05,.27,.38,.043 if lotus else .24][j]*(1-layer*.14)
                w *= 1+.17*sin(i*1.76)
                length = (.12+.88*t)*(1-layer*.24)
                h = (.5 if lotus else .31)*t+.32*layer*t+.16*sin(t*pi)+.05*t*sin(i*5)
                row = []
                for s in (-1,0,1):
                    pos = p + r*(axis*length+side*(w*s)+UP*(h+.09*abs(s)))
                    row.append(b.point(pos,tint(colors[j],.96+.04*sin(a)+.03*s)))
                if prev:
                    b.bridge(prev,row,False)
                prev = row
    b.tube([p,p+UP*r*.38,p+UP*r*.47],[r*.11,r*.22,r*.18],9,(248,193,71))


def herbs():
    b = Surface()
    u = Random(116).uniform
    for i in range(56):
        a = i*2.4
        d = radial(a)
        s = radial(a+pi*.5)
        base = d*u(.0,.33)
        height = u(.29,.78)
        length = u(.12,.44)
        width = u(.013,.046)
        col = [(.18,(43,73,38)),(.55,(73,123,73)),(.8,(109,146,78)),(1,(174,185,101))]
        prev = None
        for j,(k,color) in enumerate(col):
            p = base+d*length*k*k+UP*height*[-.03,.53,.83,u(.57,1)][j]
            if j==3:
                row = [b.point(p,color)]*2
            else:
                row = [b.point(p+s*width*f*(1-k**4),color) for f in (-1,1)]
            if j==3:
                b.faces.append((prev[0],prev[1],row[0]))
            elif prev:
                b.bridge(prev,row,False)
            prev = row
    b.store('Sedge')


def flowers():
    rose = [(132,30,67),(210,62,104),(255,162,168),(255,214,206)]
    lotus = [(248,170,150),(255,239,215),(255,226,227),(237,103,139)]
    gold = [(135,71,27),(230,147,36),(252,205,83),(255,226,142)]
    b = Surface()
    flower(b,O,.108,gold)
    b.store('Tribute', GILT)
    b = Surface()
    for i in range(3):
        d = radial(i*2.4)
        p = d*.22+UP*(.42+i*.146)
        b.tube([d*.12,p*.6,p],[.021,.017,.01],4,(82,112,46))
        for j in range(7):
            a = j*2.4+i
            base = p*(.31+j*.08)
            dr,side = radial(a),radial(a+1.57)
            q = base+dr*.16+UP*.067
            center = b.point(q+UP*.04,(111,149,74))
            ring = [b.point(v,(49,98,51)) for v in (base,q+side*.089,q+dr*.157-UP*.02,q-side*.089)]
            for k in range(4):
                b.faces.append((center,ring[k],ring[k-1]))
        flower(b,p,.18+.026*sin(i*4),rose if i else lotus)
    b.store('Peony')
    b = Surface()
    p = Vector((.16,0,.59))
    b.tube([O-UP*.06,UP*.25,p],[.018,.016,.012],5,(82,131,74))
    flower(b,p,.244,lotus,True)
    for i in range(4):
        c = radial(i*2.4)*(.47+.15*sin(i)) + UP*(.03+.045*i)
        r = .41+.12*sin(i*7)
        prev = None
        for j in range(3):
            ring = []
            for k in range(19):
                a = tau*k/19+i
                d = radial(a)
                f = [.01,.57,1][j]
                h = f*(.049+.051*sin(3*a+i)+.018*cos(k*7))
                ring.append(b.point(c+d*f*r+UP*h,tint([(51,101,79),(60,131,86),(96,143,84)][j],
                                                       1+.12*(k%2))))
            if prev:
                b.bridge(prev,ring)
            prev = ring
    b.store('Lotus')


def rockery():
    b = Surface()
    u = Random(765).uniform
    # A low mossy mound and three fluted limestone outcrops.
    for i,(x,y,r,h,n,col) in enumerate([(0,0,2.28,.28,24,(83,110,53)),(.78,.23,.59,1.42,11,(119,122,106)),
                                       (1.29,.12,.45,.74,9,(142,143,126)),(-1.1,-.5,.45,.56,8,(101,114,92))]):
        prev = None
        radii = [u(.77,1.13) for _ in range(n)]
        for j,(w,z) in enumerate([(1,-.09),(.93,.29),(.68,.72),(.48,.93),(.03,1)]):
            ring = []
            for k in range(n):
                a = k*tau/n
                p = Vector((x+z*.17,y,h*z))+radial(a)*r*w*radii[k]*u(.83,1.14)
                p.z += .11*h*sin(k*2.42)
                ring.append(b.point(p,tint(col,u(.70,1.15)*(.63+.41*j/4))))
            if prev:
                b.bridge(prev,ring)
            prev = ring
        b.faces.append(tuple(prev))
    b.store('MossRock')


def understory():
    b = Surface()
    rng = Random(1311)
    u = rng.uniform
    # Vary tuft size and direction within dense groups. The entire four metre
    # radius patch is a single instance including fallen blossom fragments.
    for k in range(175):
        r = u(.42,4.3)**1.05
        origin = radial(u(0,tau))*r
        if r>2.4 and k%2:
            origin.x*=1.48
        h = u(.12,.42) * (1.37 if r<1.26 else .91)
        n = rng.randint(7,15)
        for i in range(n):
            a = i*2.4+u(-1,1)
            d,w = radial(a),radial(a+pi*.5)*u(.007,.028)
            base = origin+d*u(.02,.25)-UP*.02
            tip = base+d*h*u(.18,.78)+UP*h*u(.49,1.28)
            root = (56,75,31)
            col = tint(rng.choice([(138,167,75),(117,151,78),(174,182,92),(119,153,54)]),u(.78,1.13))
            b.faces.append((b.point(base-w,root),b.point(base+w,root),b.point(tip,col)))
    for i in range(380):
        a = u(0,tau)
        p = radial(a)*u(.37,3.96)+UP*u(.012,.022)
        v,w = radial(a*4)*u(.02,.061),radial(a*4+pi/2)*u(.018,.038)
        c = rng.choice([(255,198,190),(214,121,125),(248,173,179)])
        b.faces.append((b.point(p-v,c),b.point(p-w,c),b.point(p+v+UP*.015,c),b.point(p+w,c)))
    b.store('Understory')


def meadow():
    b = Surface()
    u = Random(478).uniform
    center = b.point(O,WHITE,(0,0))
    for layer in range(1,26):
        r = layer/25
        ring = []
        for i in range(96):
            p = radial(tau*i/96)*r
            ring.append(b.point(p,tint(WHITE,u(.76,1)),(p.x*31,p.y*31)))
        if layer>1:
            b.bridge(ring,prev)
        else:
            for k in range(len(ring)):
                b.faces.append((center,ring[k-1],ring[k]))
        prev = ring
    b.store('Meadow',MEADOW)


for level in range(3):
    for section in range(3):
        tree('Peach',section,level)
    tree('Pine',lod=level)
    tree('Osmanthus',lod=level)
herbs()
flowers()
rockery()
understory()
meadow()

bpy.ops.export_scene.gltf(filepath=str(TARGET),export_format='GLB',export_vertex_color='ACTIVE',
                          export_meshopt_compression_enable=True,export_animations=False,export_lights=False,export_cameras=False)
if '--blend' in sys.argv:
    bpy.context.preferences.filepaths.save_version = 0
    # glTF already multiplies COLOR_0 and the texture. Recreate that
    # combination for Blender's material preview after the web export.
    for mat in (FOLIAGE,MEADOW,PETAL,GILT):
        nodes,links = mat.node_tree.nodes,mat.node_tree.links
        tint_node = nodes.new('ShaderNodeVertexColor')
        tint_node.layer_name = 'Pigment'
        tint_node.location = (-720,-80)
        socket = nodes.get('Principled BSDF').inputs['Base Color']
        base = tint_node.outputs['Color']
        if socket.is_linked:
            tex = socket.links[0].from_node
            tex.location = (-720,300)
            mix = nodes.new('ShaderNodeMixRGB')
            mix.location = (-380,260)
            mix.blend_type = 'MULTIPLY'
            mix.inputs[0].default_value = 1.0
            links.new(tex.outputs['Color'],mix.inputs[1])
            links.new(base,mix.inputs[2])
            base = mix.outputs['Color']
        links.new(base,socket)
    bpy.ops.file.pack_all()
    for i,obj in enumerate(bpy.context.scene.objects):
        obj.location = (15*(i%5-2),15*(i//5-2),0)
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type=='VIEW_3D':
                area.spaces.active.region_3d.view_distance = 84.0
                area.spaces.active.shading.color_type = 'VERTEX'
    bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'blender/gardens.blend'),compress=True)
