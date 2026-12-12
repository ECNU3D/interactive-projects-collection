"""CC0 Mint.gg base meshes, restyled and posed in Blender 5.2 for Tiangong.

blender -b --factory-startup --python-exit-code 1 --python blender/celestials.py -- --blend

The two original downloads are cached in tiangong/.cache/. Output meshes share
a ground pivot facing glTF +Z. Their total height, including regalia, is 1.
"""
from hashlib import sha256
from math import cos, pi, sin, tau
from pathlib import Path
import sys
from urllib.request import Request, urlopen

import bpy
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT/'public/models'
OUT.mkdir(parents=True, exist_ok=True)
CACHE = ROOT/'.cache'
CACHE.mkdir(exist_ok=True)
SOURCES = {
    'emperor': ('chinese-emperor', '03417e710e36388476c4e2002f3bccfb7718f50c4a188f2677cf58eb59231865'),
    'moon-maiden': ('chinese-woman-in-hanfu', '1c4784138063471067f417834faa50b1d5437b7a1fb089df44fe197b8f5ae6e8'),
}
bpy.ops.wm.read_factory_settings(use_empty=True)


def cached(name):
    slug, expected = SOURCES[name]
    path = CACHE/(slug+'.glb')
    if path.exists() and sha256(path.read_bytes()).hexdigest() == expected:
        return path
    url = 'https://mint.gg/free-3d-models/download/'+slug
    with urlopen(Request(url,headers={'User-Agent':'Mozilla/5.0 Tiangong/1.0'}), timeout=60) as res:
        data = res.read()
    if sha256(data).hexdigest() != expected:
        raise ValueError(f'{slug} source changed. Inspect the new geometry before re-posing it.')
    path.write_bytes(data)
    return path


def smooth(a,b,x):
    t = min(1,max(0,(x-a)/(b-a)))
    return t*t*(3-2*t)


def blend(c1,c2,f):
    return tuple((1-f)*a+b*f for a,b in zip(c1,c2))


# The design coordinates below are (horizontal, height, forward).
def blender(p):
    return p[0],-p[2],p[1]


def pose(p,royal):
    x,h,z = p
    # Ease the upper arms inwards and toward the viewer. Keep full-length
    # hanging sleeves clear of the skirt, allowing them to fall under gravity.
    # A broad lateral falloff keeps the sleeve mapping monotonic and
    # leaves the full width of the skirt attached below its hips.
    inner = (.106 if royal else .087) + .065*smooth(.58,.23,h)
    arm = smooth(inner,.313,abs(x))*smooth(.83,.723,h)*smooth(.23,.303,h)
    f = arm*smooth(.78,.5,h)
    # Translate the lower bell of each sleeve as one piece to preserve its opening.
    cuff = smooth(.53,.373,h)*smooth(.212,.266,h)
    rigid = smooth(.14,.191,abs(x))
    f = f*(1-cuff)+rigid*cuff*.70
    s = 1 if x>0 else -1
    if royal:
        x -= s*f*(.091 if s>0 else .103)
        z += f*(.102 if s>0 else .118)
        h -= f*(.024 if s>0 else .017)
    else:
        x -= s*f*(.089 if s>0 else .115)
        z += f*(.106 if s>0 else .144)
        h -= f*(.067 if s>0 else .009)
    # The original emperor has a texture-baked pair of flat veil panels.
    # Ease these outwards, naturally opening a space between the strands.
    if royal:
        panel = smooth(.943,.87,h)*smooth(.722,.756,h)*smooth(.008,.022,abs(x))
        panel *= smooth(.067,.073,z)*smooth(.094,.085,z)*smooth(.08,.065,abs(x))
        x += s*.011*panel
    # Slight turn of the head and a softer tilt towards the visitor.
    neck = smooth(.765,.855,h)
    angle = (.064 if royal else -.11)*neck
    x,z = x*cos(angle)+(z-.024)*sin(angle), .024+(z-.024)*cos(angle)-x*sin(angle)
    roll = (.009 if royal else -.066)*neck
    x,h = x*cos(roll)-(h-.819)*sin(roll), .819+x*sin(roll)+(h-.819)*cos(roll)
    return Vector((x,h,z))


def fabric(x,h,z,royal):
    # Multiply, never replace, the original diffuse textures. The unmodified
    # normal and packed roughness / metallic textures retain the embroidery.
    arm = smooth(.136,.222,abs(x))*smooth(.8,.62,h)
    if royal:
        c = blend((201,63,51),(255,231,172),smooth(.068,.37,h))
        c = blend(c,(220,66,48),smooth(.095,.087,h))
        c = blend(c,(217,79,60),arm*smooth(.52,.35,h))
        c = blend(c,(255,255,255),smooth(.16,.08,h)*smooth(.087,.06,h))
        c = blend(c,(255,255,255),smooth(.766,.814,h))
    else:
        c = blend((80,139,221),(228,245,255),smooth(.075,.59,h))
        c = blend(c,(68,157,214),arm*smooth(.52,.31,h))
        c = blend(c,(255,255,255),arm*smooth(.5,.54,h))
        c = blend(c,(255,255,255),smooth(.749,.832,h))
    return c


def pigment(mesh,colors):
    layer = mesh.color_attributes.new(name='Brocade',domain='POINT',type='BYTE_COLOR')
    for i,color in enumerate(colors):
        layer.data[i].color_srgb = tuple(v/255 for v in color)+(1,)


def import_base(name,royal):
    bpy.ops.object.select_all(action='DESELECT')
    bpy.ops.import_scene.gltf(filepath=str(cached(name)))
    obj = next(o for o in bpy.context.selected_objects if o.type=='MESH')
    obj.name = name
    mesh = obj.data
    mesh.transform(obj.matrix_world)
    obj.matrix_world = Matrix.Identity(4)
    xyz = [v.co.copy() for v in mesh.vertices]
    lo = [min(v[i] for v in xyz) for i in range(3)]
    hi = [max(v[i] for v in xyz) for i in range(3)]
    center = Vector(((lo[0]+hi[0])/2,(lo[1]+hi[1])/2,lo[2]))
    source = []
    for v,p in zip(mesh.vertices,xyz):
        x,y,h = (p-center)/(hi[2]-lo[2])
        source.append((x,h,-y))
        v.co = blender(pose((x,h,-y),royal))
    pigment(mesh,[fabric(*v,royal) for v in source])
    mesh.update()
    skin = BVHTree.FromPolygons(source, [p.vertices[:] for p in mesh.polygons])
    return obj,skin


GOLD=(242,182,74)
LIGHT=(255,231,164)
BRONZE=(159,82,32)
JADE=(77,209,174)
PEARL=(240,252,255)
ICE=(149,215,232)
CINNABAR=(202,56,48)
LAPIS=(29,73,102)
WINE=(121,29,31)


class Trim:
    def __init__(self, royal, surface):
        self.royal, self.surface = royal,surface
        self.free = False
        self.xyz, self.faces, self.colors = [],[],[]

    def vertex(self,p,c):
        self.xyz.append(blender(p if self.free else pose(p,self.royal)))
        self.colors.append(c)
        return len(self.xyz)-1

    def bridge(self,a,b,loop=True):
        for i in range(0 if loop else 1,len(a)):
            self.faces.append((a[i-1],a[i],b[i],b[i-1]))

    def strand(self,points,r,c,n=5):
        pts = [Vector(p) for p in points]
        ref = Vector((0,0,1))
        prev = None
        for i,p in enumerate(pts):
            axis = (pts[min(i+1,len(pts)-1)]-pts[max(i-1,0)]).normalized()
            if abs(axis.dot(ref))>.97: ref = axis.orthogonal()
            side = axis.cross(ref).normalized()
            ref = side.cross(axis)
            row = [self.vertex(p+r*(cos(k*tau/n)*ref+sin(k*tau/n)*side),c) for k in range(n)]
            if prev: self.bridge(prev,row)
            prev = row

    def bead(self,p,r,c,n=7):
        if isinstance(r,(float,int)): r=(r,r,r)
        x,h,z = p
        prev = None
        for j in range(5):
            a = (j/4-.5)*3.08
            row = [self.vertex((x+r[0]*cos(a)*cos(i*tau/n), h+r[1]*sin(a), z-r[2]*cos(a)*sin(i*tau/n)),c)
                   for i in range(n)]
            if prev: self.bridge(prev,row)
            prev = row

    def edge(self,x,h,offset=.0018):
        result = self.surface.ray_cast((x,h,.5),(0,0,-1))[0]
        return (x,h,(result.z if result else (.109 if self.royal else .13))+offset)

    def band(self,width,h,r,c,bow=0):
        self.strand([self.edge(width*i/16,h+bow*(i/16)**2) for i in range(-16,17)],r,c)

    def ribbon(self,points,widths,c1,c2,trim):
        prev = None
        edges = [[],[]]
        for j,(p,w) in enumerate(zip(points,widths)):
            t = j/(len(points)-1)
            c = blend(c1,c2,t)
            row = []
            for i in range(6):
                u = i/5-.5
                q = (p[0]+u*w,p[1],p[2]+.0028*sin(u*11+t*8))
                row.append(self.vertex(q,blend(c,PEARL,.14*cos(11*u+t*7)**2)))
                if i==0: edges[0].append(q)
                if i==5: edges[1].append(q)
            if prev: self.bridge(prev,row,False)
            prev = row
        for path in edges: trim.strand(path,.0011,LIGHT,4)

    def store(self,name,metal,roughness):
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(self.xyz,[],self.faces,shade_flat=False)
        mesh.update()
        pigment(mesh,self.colors)
        mat = bpy.data.materials.new(name)
        mat.use_nodes = True
        bsdf = mat.node_tree.nodes.get('Principled BSDF')
        bsdf.inputs['Base Color'].default_value = (1,1,1,1)
        bsdf.inputs['Metallic'].default_value = metal
        bsdf.inputs['Roughness'].default_value = roughness
        mesh.materials.append(mat)
        obj = bpy.data.objects.new(name,mesh)
        bpy.context.collection.objects.link(obj)
        return obj


def regalia(a,s):
    # Crown slab, jade-tipped hairpin, beaded ceremonial fringe.
    for h,r,color in [(.996,.0025,LIGHT),(.989,.0017,GOLD)]:
        a.strand([(.069*cos(i*tau/32),h,.014+.080*sin(i*tau/32)) for i in range(33)],r,color)
    for sign in [-1,1]:
        a.bead((sign*.107,.927,.009),(.008,.011,.009),GOLD)
        a.bead((sign*.115,.927,.009),.0058,JADE)
        for i in range(5):
            x = sign*(.024+i*.0107)
            drop = .151+.044*(i/4)
            a.strand([(x,.995,.091),(x,.995-drop,.102)],.00095,GOLD,4)
            for j in range(13):
                t = (j+1)/13
                a.bead((x,.995-t*drop,.091+.011*t),.0035 if j<10 else .0042,
                       [PEARL,GOLD,CINNABAR,GOLD,JADE][j%5],5)
    a.bead(a.edge(0,.953,.005),(.013,.011,.005),GOLD)
    a.bead(a.edge(0,.953,.01),(.009,.008,.004),JADE)
    for h,r,col in [(.569,.0025,BRONZE),(.574,.0018,GOLD),(.599,.0024,GOLD)]:
        a.band(.093,h,r,col)
    # Paired curling clouds around a central jade sun on the chest.
    for sign in (-1,1):
        for tier in range(2):
            points = []
            for j in range(37):
                t = j/36
                x = .071*t+.011*sin(t*3*pi)
                h = .656+.042*t+.009*sin(t*4*pi)+tier*.012
                points.append(a.edge(sign*x,h,.003))
            a.strand(points,.00145,LIGHT)
    a.bead(a.edge(0,.698,.004),(.016,.016,.005),BRONZE)
    a.bead(a.edge(0,.698,.009),(.012,.012,.005),LIGHT)
    a.bead(a.edge(0,.698,.013),(.008,.008,.005),JADE)
    # Suspended silk knee cover and gilt, articulated dragon-cloud motif.
    points = [a.edge(0,.578-i*.018,.007) for i in range(22)]
    s.ribbon(points,[.077+.017*i/21 for i in range(22)],WINE,(102,27,30),a)
    for side in [-1,1]:
        a.strand([a.edge(side*(.009+.022*sin(i*pi/24)**2),.539-i*.013,.014) for i in range(25)],.0016,GOLD)
        path = [(side*(.059+.021*sin(i*pi/14)),.58-i*.013,.094+.015*i/14) for i in range(15)]
        a.strand(path,.0017,GOLD)
        for p in path[2::3]: a.bead(p,.0038,JADE)
        a.bead(path[-1],(.008,.016,.006),JADE)
        for i in range(3):
            a.strand([a.edge(side*j*.002,.119+.018*i+.011*cos(j*pi/20),.003) for j in range(66)],
                     .0017,LIGHT)
    for j in range(6):
        h = .493-j*.046
        curve = []
        for k in range(25):
            t = k*tau/24
            curve.append(a.edge(.017*sin(t)*cos(t),h+.016*cos(t),.015))
        a.strand(curve,.00145,LIGHT)
    a.bead(a.edge(0,.588,.006),(.027,.017,.009),GOLD)
    a.bead(a.edge(0,.588,.015),(.019,.012,.006),JADE)


def moon(a,s):
    # Crescent-shaped gold comb, carved floral pins, bobbing pearl strands.
    for sign in [-1,1]:
        for j in range(3):
            line = [(sign*(.007+t*.077),.944+.041*t**1.7+.008*j*sin(pi*t),
                     .089-.049*t**1.8) for t in (i/16 for i in range(17))]
            a.strand(line,.0016 if j else .0024,LIGHT)
        a.strand([(sign*.017,.956,.051),(sign*.085,.979,.027)],.0022,GOLD)
        a.bead((sign*.087,.98,.026),.0046,JADE)
        for j in range(2):
            x,h,z = sign*(.05+j*.016),.958+.012*j,.077-.017*j
            for k in range(7):
                t = k*tau/7
                a.bead((x+.009*cos(t),h+.009*sin(t),z),(.005,.006,.003),PEARL if j else ICE)
            a.bead((x,h,z+.004),.0056,GOLD)
            end = h-.094+.018*j
            a.strand([(x,h,z),(sign*.063,end,z-.005)],.00082,LIGHT,4)
            for k in range(4):
                f = (k+1)/4
                a.bead((x*(1-f)+sign*.063*f,h*(1-f)+end*f,z-.005*f),.0028,PEARL,5)
            a.bead((sign*.063,end-.009,z-.005),(.004,.011,.004),JADE)
        # Wind-blown streamers wrap behind the shoulders, emerging below the elbows.
        points = []
        for i in range(33):
            t = i/32
            x = .061+.185*sin(pi*t*.88)+.026*t+.017*sin(4*pi*t+sign)
            points.append((sign*x, .806-(.626+.028*sign)*t,
                           -.001-.107*sin(t*pi)+.013*cos(t*tau+sign)))
        a.free = s.free = True
        s.ribbon(points,[.043+.013*sin(i*.21)-.016*(i/32) for i in range(33)],PEARL,(103,186,234),a)
        a.free = s.free = False
        # Pleated waist ribbons with a pendant and scalloped embroidered skirt.
        points = [a.edge(sign*(.021+.025*(i/25)+.004*sin(i/5)),.63-i*.016,.01) for i in range(26)]
        s.ribbon(points,[.024+.008*i/25 for i in range(26)],ICE,(59,136,178),a)
        a.bead(points[-1],(.007,.016,.005),JADE)
        for j in range(2):
            a.strand([a.edge(sign*i*.002,.128+j*.009+.018*cos(i*pi/20),.002) for i in range(76)],.0014,LIGHT)
    for sign in (-1,1):
        path = [a.edge(sign*(.002+.042*(i/16)),.737+.065*(i/16),.0019) for i in range(17)]
        a.strand(path,.0015,PEARL)
        for j,p in enumerate(path[::3]):
            a.bead(p,.00195,ICE if j%2 else LIGHT,5)
        # A stylized frost blossom motif along the outer collar.
        x = sign*.047
        h = .774
        for k in range(5):
            theta = k*tau/5
            a.bead(a.edge(x+.006*cos(theta),h+.006*sin(theta),.0025),.0038,PEARL,5)
        a.bead(a.edge(x,h,.003),.0034,LIGHT)
    a.bead(a.edge(0,.734,.004),(.004,.008,.003),JADE)
    for h,col in [(.621,PEARL),(.631,GOLD),(.663,LIGHT)]:
        a.band(.068,h,.0019,col,.004)
    for i in range(7):
        a.bead(a.edge(.013*sin(i*tau/7),.639+.012*cos(i*tau/7),.007),(.006,.007,.004),LIGHT)
    a.bead(a.edge(0,.639,.012),(.011,.01,.005),JADE)
    a.bead((0,.947,.092),(.008,.012,.004),GOLD)
    a.bead((0,.947,.096),(.005,.008,.003),ICE)


def export(name):
    royal = name=='emperor'
    base,skin = import_base(name,royal)
    metal,silk = Trim(royal,skin),Trim(royal,skin)
    (regalia if royal else moon)(metal,silk)
    objects = [base,metal.store(name+'-jewels',.55,.31),silk.store(name+'-silk',.085,.59)]
    bpy.ops.object.select_all(action='DESELECT')
    bottom = min(v.co.z for obj in objects for v in obj.data.vertices)
    height = max(v.co.z for obj in objects for v in obj.data.vertices)-bottom
    transform = Matrix.Scale(1/height,4) @ Matrix.Translation((0,0,-bottom))
    for obj in objects:
        obj.data.transform(transform)
        obj.select_set(True)
    bpy.ops.export_scene.gltf(filepath=str(OUT/(name+'.glb')), export_format='GLB',use_selection=True,
                              export_meshopt_compression_enable=True, export_vertex_color='ACTIVE',
                              export_animations=False,export_lights=False,export_cameras=False)
    return objects


sets = [export(name) for name in SOURCES]
if '--blend' in sys.argv:
    bpy.context.preferences.filepaths.save_version = 0
    for i,objects in enumerate(sets):
        for obj in objects:
            obj.location.x = (i-.5)*.81
            mat = obj.data.materials[0]
            graph = mat.node_tree
            base = next(n for n in graph.nodes if n.type=='BSDF_PRINCIPLED').inputs['Base Color']
            colors = graph.nodes.new('ShaderNodeVertexColor')
            colors.layer_name = 'Brocade'
            colors.location = (-670,520)
            output = colors.outputs['Color']
            if base.is_linked:
                mix = graph.nodes.new('ShaderNodeMixRGB')
                mix.location = (-315,410)
                mix.blend_type = 'MULTIPLY'
                mix.inputs[0].default_value = 1.0
                graph.links.new(base.links[0].from_socket,mix.inputs[1])
                graph.links.new(output,mix.inputs[2])
                output = mix.outputs['Color']
            graph.links.new(output,base)
    bpy.ops.file.pack_all()
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type=='VIEW_3D':
                view = area.spaces.active.region_3d
                view.view_distance = 2.6
                view.view_location = (0,0,.5)
                view.view_rotation = Matrix.Rotation(pi/2,3,'X').to_quaternion()
    bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'blender/celestials.blend'),compress=True)
