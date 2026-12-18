"""Counter displays and hanging lamps in local metres for the 10 × 8 shop."""
from pathlib import Path
from math import sin, cos, pi
from random import Random
import bpy
from mathutils import Vector

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version = 0
root = Path(__file__).resolve().parents[1]
rng = Random(1957)
objects = []
mat = bpy.data.materials.new("漆木、织物与窑器")
if not mat.node_tree:
    mat.use_nodes = True
attr = mat.node_tree.nodes.new("ShaderNodeVertexColor")
attr.layer_name = "Color"
mat.node_tree.links.new(attr.outputs[0],mat.node_tree.nodes.get('Principled BSDF').inputs[0])
verts, faces, colors, smooth = [], [], [], []
silk = ['b54631','247575','e5c28a','8e3740','346275','d88933','b8caa1']
pottery = ['8cb4a5','c4c8a6','d2ac7c','6e5642','7a3923','4e796f']
wood, ink, gold, rose, milk = '9c5d37','392820','e4b054','b83926','f3e4bc'
top = 1.2825

def piece(v,f,c,rounded=False):
    offset = len(verts)
    verts.extend((x,-z,y) for x,y,z in v)
    faces.extend(tuple(i+offset for i in p) for p in f)
    rgb = [((int(c[k:k+2],16)/255+.055)/1.055)**2.4 for k in (0,2,4)]
    colors.extend((rgb+[1.])*len(v))
    smooth.extend([rounded]*len(f))

def box(x,y,z,w,h,d,c):
    v = [(x+a*w/2,y+b*h/2,z+l*d/2) for b in [-1,1] for a,l in [(-1,-1),(1,-1),(1,1),(-1,1)]]
    piece(v,[(0,1,2,3),(7,6,5,4)]+[(i,i+4,(i+1)%4+4,(i+1)%4) for i in range(4)],c)

def vessel(x,y,z,shape,c,n=12,axis='y'):
    v, f = [], [tuple(range(n))]
    for j,(h,r) in enumerate(shape):
        for i in range(n):
            u,l = r*cos(i*2*pi/n), r*sin(i*2*pi/n)
            if axis=='z':
                v.append((x+u,y-l,z+h))
            else:
                v.append((x+u,y+h,z+l))
            if j:
                a,b = j*n+i,j*n+(i+1)%n
                f.append((a-n,a,b,b-n))
    f.append(tuple(reversed(range(len(v)-n,len(v)))))
    piece(v,f,c,True)

def jar(x,y,z,s,c):
    vessel(x,y,z,[(a*s,b*s) for a,b in [(0,.117),(.039,.141),(.226,.186),(.302,.161),(.351,.091),(.387,.105)]],c)
    vessel(x,y+.386*s,z,[(0,.132*s),(.036*s,.139*s),(.047*s,.096*s)],rng.choice([wood,rose,gold,ink]))
    vessel(x,y+.432*s,z,[(0,.036*s),(.034*s,.034*s)],gold,8)

def common():
    # Keep the aisle, upper jar shelf and all three serving positions clear.
    for x in (-3.95,-.91,.91,3.95):
        z = 2.18
        vessel(x,2.42,z,[(0,.009),(.68,.009)],ink,5)
        vessel(x,2.32,z,[(0,.068),(.065,.136),(.27,.132),(.34,.076)],'ffcc68')
        for h,r in [(2.295,.084),(2.364,.133),(2.57,.144),(2.656,.073)]:
            vessel(x,h,z,[(0,r),(.018,r)],wood)
        vessel(x,2.18,z,[(0,.029),(.11,.018)],rose,6)
    for x in [-4.08,-2.56,-.85,.85,2.55,4.05]:
        for j in range(2):
            box(x,.855+j*.191,1.556,1.17,.18,.39,wood if j else '70442b')
            box(x,.855+j*.191,1.766,.162,.05,.04,gold)
    for x in (-3.2,0,3.2):
        box(x,top+.009,3.99,2.48,.018,.616,'613323')
        box(x,top+.019,4.257,2.38,.004,.018,gold)

def tea():
    for x in [-3.4,-2.72,-.63,.56,2.55,3.82]:
        jar(x,top+.018,3.95,rng.uniform(.74,1.25),rng.choice(pottery))
    for x in [-4.15,-3.85,-.21,.12,2.99,3.29]:
        for j in range(3):
            vessel(x,top+.018+j*.041,4.077,[(0,.069),(.035,.094),(.109,.137),(.119,.138),(.106,.119),(.049,.076)],milk)
        vessel(x,top+.185,4.077,[(0,.129),(.011,.135)],'397979')

def bolts():
    for k,x in enumerate([-3.24,-.42,3.31]):
        layers=2 if k!=1 else 1
        for j in range(layers):
            w = rng.uniform(1.19,1.68)
            color = silk[(j+2*k)%len(silk)]
            box(x,top+.083+j*.13,3.99,w,.13,.49,color)
            for s in (-1,1):
                box(x+w*.37*s,top+.083+j*.13,4.239,.056,.126,.009,gold)
        for j in range(3):
            off = x+.24*(j-1)
            y = top+.121+.13*layers
            vessel(off,y,3.73,[(0,.102),(.5,.102)],rng.choice(silk),axis='z')
            vessel(off,y,4.228,[(0,.056),(.012,.057)],milk,axis='z')
            vessel(off,y,4.24,[(0,.03),(.005,.033)],ink,axis='z')
    for x in (-4.18,-2.25,2.29,4.25):
        for j in range(3):
            vessel(x,top+.018,3.78+j*.188,[(0,.089),(rng.uniform(.31,.59),.089)],rng.choice(silk))

def drugs():
    for x in (-3.76,3.76):
        for i in range(3):
            for j in range(3):
                u,v=x+(i-1)*.39,top+.138+j*.235
                box(u,v,3.94,.382,.222,.488,wood if (i+j)%2 else '794731')
                box(u,v+.025,4.186,.229,.101,.009,milk)
                box(u,v-.045,4.22,.04,.045,.071,gold)
    for x in (-2.68,-.96,-.57,.63,1.08,2.66):
        jar(x,top+.018,4.01,rng.uniform(.66,1.18),rng.choice(pottery))
    for i in range(4):
        box(.092,top+.071+i*.094,4,.56,.09,.37,milk if i%2 else 'cd9b61')
        box(.092,top+.071+i*.094,4.19,.031,.09,.01,rose)

def market():
    for k,x in enumerate((-3.32,-.69,.63,3.47)):
        vessel(x,top+.018,3.98,[(0,.24),(.18,.303),(.20,.30),(.158,.274)],'ca9251')
        for y in (.054,.152):
            vessel(x,top+y,3.98,[(0,.239+y*.345),(.021,.248+y*.345)],'70512c')
        for i in range(7):
            a = i*2*pi/7
            vessel(x+.192*cos(a),top+.177,3.98+.192*sin(a),[(0,.061),(.073,.091),(.144,.038)],['c74929','d1a438','71974a','f6d892'][k],7)
        vessel(x,top+.204,3.98,[(0,.146),(.116,.122),(.158,.03)],['d35632','d89a31','8ca149','ffe2ab'][k],8)
    for x in (-4.096,-2.62,2.72,4.085):
        jar(x,top+.018,3.93,rng.uniform(.74,1.05),rng.choice(pottery))

for name,fn in [('Lights',common),('Wine',tea),('Silk',bolts),('Herbs',drugs),('Goods',market)]:
    fn()
    mesh = bpy.data.meshes.new('ShopInterior'+name)
    mesh.from_pydata(verts,[],faces)
    mesh.polygons.foreach_set('use_smooth',smooth)
    c = mesh.color_attributes.new(name='Color',type='BYTE_COLOR',domain='POINT')
    c.data.foreach_set('color',colors)
    mesh.materials.append(mat)
    mesh.update()
    assert not mesh.validate()
    ob = bpy.data.objects.new(mesh.name,mesh)
    bpy.context.collection.objects.link(ob)
    objects.append(ob)
    verts.clear()
    faces.clear()
    colors.clear()
    smooth.clear()

bpy.ops.export_scene.gltf(filepath=str(root/'assets/shops.glb'),export_format='GLB',export_materials='NONE',
    export_vertex_color='ACTIVE',export_yup=True,export_animations=False)
for i,obj in enumerate(objects):
    obj.location=(0,4*i,0)
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        area.spaces.active.shading.color_type='VERTEX'
        area.spaces.active.region_3d.view_distance=18
        area.spaces.active.region_3d.view_location=Vector((0,5,1.3))
bpy.ops.wm.save_as_mainfile(filepath=str(root/'blender/source/shops.blend'),compress=True)
