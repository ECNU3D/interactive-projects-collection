"""blender -b -t 4 --python blender/field.py. Metric Z up, +Y ahead."""
import bpy, math, random
from mathutils import Vector,noise
from math import sin,cos,pi
from pathlib import Path
root=Path(__file__).resolve().parents[1]
(root/'assets').mkdir(exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
rng=random.Random(8848)
rand=rng.uniform
V=Vector
P=[];F=[];C=[]
def add(p,f,c):
    k=len(P);P.extend(p)
    for face in f:
        F.append(tuple(i+k for i in face));C.append(c)
def finish(name):
    m=bpy.data.meshes.new(name);m.from_pydata(P,[],F);m.update()
    attr=m.color_attributes.new(name='Col',type='BYTE_COLOR',domain='CORNER')
    for face,col in zip(m.polygons,C):
        face.use_smooth=name in ("Partner","Pole","Axe","Mitten","Sleeve","Dome","Boot") and col!=steel or name.startswith(('Serac','Ledge'))
        rgb=[int(col[j:j+2],16)/255 for j in (0,2,4)]
        for i in face.loop_indices:attr.data[i].color_srgb=(*rgb,1)
    if name=='Pole':
        tags=m.attributes.new('grip_tag','INT','POINT')
        for digit,(lo,hi) in enumerate(digit_ranges,1):
            for j in range(lo,hi):tags.data[j].value=digit
    if name.startswith(('Serac','Ledge')) or name in ('Pole','Axe','Mitten','Sleeve','Dome','Boot'):
        import bmesh
        bm=bmesh.new();bm.from_mesh(m);bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=.00001);bm.to_mesh(m);bm.free()
    if name in ('Pole','Axe','Mitten','Sleeve'):
        # Cosine-weighted local visibility. Darken seams, undercuts and contact
        # between overlapping pads without relying on a distant shadow map.
        from mathutils.bvhtree import BVHTree
        tree=BVHTree.FromPolygons(P,F)
        m.update()
        occ=[]
        for v in m.vertices:
            n=v.normal
            u=n.orthogonal().normalized();w=n.cross(u)
            origin=v.co+n*.00028
            s=0
            for k in range(20):
                r=((k+.5)/20)**.5
                d=n*(1-r*r)**.5+(u*cos(2.4*k)+w*sin(2.4*k))*r
                hit=tree.ray_cast(origin,d,.041)[3]
                if hit is not None:s+=1-hit/.041
            occ.append(max(.42,1-.043*s))
        col=m.color_attributes['Col'].data
        for i,loop in enumerate(m.loops):
            rgb=col[i].color_srgb
            k=occ[loop.vertex_index]
            col[i].color_srgb=(rgb[0]*k,rgb[1]*k,rgb[2]*k,1)
    o=bpy.data.objects.new(name,m);bpy.context.collection.objects.link(o)
    if name=='Pole':
        shape_grip(o)
    o.location.x=len(bpy.context.scene.objects)*6
    P.clear();F.clear();C.clear()
def tube(a,b,r,c,n=9,r2=None):
    a,b=V(a),V(b);w=(b-a).normalized();u=w.orthogonal().normalized();v=w.cross(u)
    p=[pt+(u*cos(i*2*pi/n)+v*sin(i*2*pi/n))*s for pt,s in [(a,r),(b,r2 or r)] for i in range(n)]
    add(p,[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]+[tuple(reversed(range(n))),tuple(range(n,n*2))],c)
def box(x,y,z,a,b,h,c):
    add([(x+i*a/2,y+j*b/2,z+k*h/2) for k in [-1,1] for j in [-1,1] for i in [-1,1]],[(2,3,1,0),(4,5,7,6),(0,1,5,4),(1,3,7,5),(3,2,6,7),(2,0,4,6)],c)
def orb(x,y,z,a,b,h,c,n=12):
    p=[]
    for j in range(9):
        t=pi*(j/8-.5)
        for i in range(n):
            q=2*pi*i/n;p.append((x+a*cos(q)*cos(t),y+b*sin(q)*cos(t),z+h*sin(t)))
    add(p,[(i+n*j,(i+1)%n+n*j,(i+1)%n+n*j+n,i+n*j+n) for j in range(8) for i in range(n)],c)
steel='b3c3cd';black='172332';red='e54318';gold='ffb322';tape='384859'
# D-shaped technical dome with a reinforced fly, zipper and guy lines
for j in range(6):
    for i in range(40):
        def arch(i,j):
            a=i*pi/20;t=1.54*j/6
            return (1.52*cos(a)*cos(t),1.35*sin(a)*cos(t),1.35*sin(t))
        col=black if j==0 or (27<=i<=32 and j<4) else ('c64616' if i in (25,26,33,34) else ('ff9814' if (i//5)%2 else 'ffc233'))
        add([arch(i,j),arch(i+1,j),arch(i+1,j+1),arch(i,j+1)],[(0,1,2,3)],col)
        if i in [4,9,16,24,27,33,36]:tube(arch(i,j),arch(i,j+1),.022,black)
        if j==4 and i%8==0:tube(arch(i,j),(2.1*cos(i*pi/20),2*sin(i*pi/20),0),.006,gold)
orb(0,0,1.33,.35,.3,.07,red)
box(0,-.99,.72,.34,.1,.05,gold)
finish('Dome')
for s in (-1,1):
    box(.216*s,0,0,.046,3,.075,steel)
    for y in [-1.42,1.42]:
        box(.216*s,y,0,.055,.14,.083,black)
        tube((.216*s,y,-.15),(.216*s,y,.12),.014,red)
    for i in range(10):
        y=-1.35+.3*i
        tube((s*.238,y,0),(s*.245,y,0),.017,tape)
for i in range(10):
    y=-1.35+.3*i
    box(0,y,0,.4,.049,.027,'96a8b6')
    for k in [-.016,.016]:box(0,y+k,.015,.39,.006,.005,steel)
# Rivets, locking plates and bright lashings across ladder joints
for s in (-1,1):
    for end in (-1,1):
        for k in range(5):
            y=end*(1.45-.012*k)
            tube((s*.183,y,.046),(s*.25,y,.046),.006,'d97424')
            tube((s*.25,y,.046),(s*.25,y,-.048),.006,'d97424')
    for i in range(10):
        y=-1.35+.3*i
        tube((s*.216,y,.037),(s*.216,y,.043),.011,'697f90',6)
finish('Bridge')
# Layered seracs and sedimentary rock. Rings displace along a coherent fracture field.
for kind in ['Serac','Ledge','Stone']:
 for variant in range(3):
    ice=kind=='Serac';small=kind=='Stone'
    N=9 if small else 31;H=4 if small else 23
    q=rand(0,9);lean=rand(-.27,.27)
    def point(i,j):
        t=j/H;a=2*pi*(i%N)/N
        x,y=cos(a),sin(a)
        n=noise.noise(V((x*2+q,y*2,t*2)))
        r=(1+.22*n+.06*sin(a*4+t*2+q))
        if ice:r*=1-.19*t-.33*max(0,sin(a*4+q)-.75)*3
        else:r*=1+.045*sin(t*25+q)+.029*sin(t*40+q)+.14*n
        if not small:r+=.073*noise.noise(V((x*6+q,y*6,t*5)))+.022*noise.noise(V((x*14,y*14,t*17)))
        if t>.84:r*=1-(t-.84)*2.2
        if t==0:r*=.76
        return (x*r+lean*t,y*r,2*t-1+.17*x+.12*y+.1*n)
    for j in range(H):
        for i in range(N):
            color=('dbeef6' if j>H*.78 else ('9acbdc' if j>H*.39 else '649bb1')) if ice else ['645c52','594f44','514a42','756854'][(j//2+variant)%4]
            if not small and j==H-1:color='e8f2ff'
            add([point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1)],[(0,1,2),(2,3,0)],color)
    for i in range(N):
        add([point(i,H),point(i+1,H),(lean,0,1.16)],[(0,1,2)],'ecf3ff' if not small else '68635d')
    finish(kind+str(variant))
exec((root/'blender'/'grip.py').read_text(encoding='utf8'))
# Forged pick with a bevelled cutting edge, alternating teeth and tool-steel rivets.
def plate(poly,w,c):
    n=len(poly)
    pts=[(x,y,z) for x in [-w,w] for y,z in poly]
    add(pts,[tuple(range(n)),tuple(reversed(range(n,2*n)))]+[(i,i+n,n+(i+1)%n,(i+1)%n) for i in range(n)],c)
top=[(-.084,.292),(-.063,.303),(-.025,.314),(.036,.318),(.063,.316),(.109,.304),(.172,.275),(.223,.242)]
edge=[(.218,.236),(.206,.237)]
for j in range(8):
    y=.201-.012*j
    z=.239+.47*(.201-y)
    edge.extend([(y,z+.006),(y-.009,z+.001)])
edge.extend([(.084,.283),(.06,.286),(.026,.269),(-.019,.263),(-.041,.282),(-.077,.285)])
plate(top+edge,.006,'303b41')
plate(top+[(.22,.24),(.169,.269),(.108,.298),(.06,.311),(.03,.312),(-.026,.308),(-.08,.287)],.0062,steel)
plate([(-.033,.306),(-.013,.313),(.039,.314),(.061,.309),(.055,.29),(.029,.269),(.018,.248),(-.015,.248),(-.026,.274)],.019,'222c32')
for s in [-1,1]:
    for y,z in [(-.012,.294),(.034,.297),(.001,.264)]:
        tube((s*.018,y,z),(s*.021,y,z),.0065,steel,12)
        tube((s*.021,y,z),(s*.0215,y,z),.003,'313c3f',6)
    for j in range(2):tube((s*.006,.08+j*.017,.303-j*.005),(s*.006,.09+j*.017,.299-j*.005),.0014,'b3bcb9',6)
# Flared adze
add([(-.012,-.021,.305),(.012,-.021,.305),(.041,-.105,.283),(-.041,-.105,.283),
     (-.012,-.021,.289),(.012,-.021,.289),(.041,-.105,.28),(-.041,-.105,.28)],
     [(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],'586369')
tube((-.041,-.105,.282),(.041,-.105,.282),.0016,steel,8)
for z in [.092,.107,.215,.237]:
    tube((0,0,z),(0,0,z+.003),.0186,'121c24',24)
for i in range(11):tube((0,0,.112+i*.009),(0,0,.114+i*.009),.0186,'9a3519',20)
for i in range(3):
    z=.144+i*.018
    tube((-.011,-.0148,z),(0,-.0186,z+.009),.001,'dbd3c2',6)
    tube((.011,-.0148,z),(0,-.0186,z+.009),.001,'dbd3c2',6)
finish('Axe')
orb(0,.009,0,.079,.153,.069,'e89c19')
orb(0,-.065,.086,.072,.087,.11,'303445')
orb(0,.052,-.017,.084,.128,.057,'272937')
for j in range(5):
    box(0,-.1+.06*j,-.068,.17,.026,.02,steel)
    for s in [-1,1]:tube((s*.076,-.1+.06*j,-.07),(s*.086,-.09+.06*j,-.105),.008,steel,5,.001)
for j in range(2):box(0,.04*j,.047,.139,.026,.016,red)
finish('Boot')
# Climber in hood, crampons, harness and twin cylinders
parts=[]
def bind(name):parts.append((len(P),name))
for s in [-1,1]:
 side='L' if s<0 else 'R'
 bind('Shin'+side)
 x=.108*s
 tube((x,0,.2),(x,-.045,.54),.091,black,15,.104)
 for i in range(3):orb(x,-.028,.27+.117*i,.099,.105,.105,'233242')
 tube((x,0,.19),(x,0,.243),.096,'c65d1c',16)
 bind('Thigh'+side)
 tube((x,-.045,.54),(x,0,.92),.11,tape,16)
 for i in range(3):orb(x,-.027,.63+.102*i,.119,.121,.104,'344457')
 tube((x,-.02,.755),(x,-.014,.793),.124,'171d25',16)
 bind('Boot'+side)
 orb(x,-.05,.12,.098,.171,.105,'de7916')
 box(x,-.05,.049,.19,.33,.05,black)
 for j in range(4):box(x,-.18+.09*j,.015,.205,.012,.034,steel)
 bind('Upper'+side)
 tube((s*.224,0,1.37),(.336*s,.02,1.06),.106,'b94719')
 for i in range(4):orb(s*(.228+i*.035),.003,1.354-i*.093,.114,.118,.116,'d85219')
 bind('Fore'+side)
 tube((.336*s,.02,1.06),(.31*s,-.24,1.01),.091,red)
 bind('Grip'+side)
 orb(.31*s,-.24,1.01,.074,.09,.077,black)
 tube((.31*s,-.24,1.06),(.41*s,-.37,.02),.012,steel)
bind('Torso')
for i in range(6):orb(0,0,.92+i*.097,.28,.21,.146,red)
bind('Head')
orb(0,-.045,1.62,.173,.175,.194,'c0491c');orb(0,-.106,1.62,.17,.137,.16,black)
orb(0,-.207,1.68,.16,.059,.068,'2d5976');orb(0,-.244,1.59,.074,.054,.065,tape)
bind('Hips')
box(0,0,.98,.57,.43,.068,black)
bind('Torso')
orb(0,.225,1.24,.263,.164,.394,'192431')
for i in range(4):orb(0,.25,1.013+.133*i,.222,.156,.168,'314757')
orb(0,.245,1.576,.233,.17,.109,'273542')
for x in [-.144,.144]:
 tube((x,.403,1.592),(x,.435,1.072),.016,'192125')
 box(x,.416,1.493,.049,.031,.061,black)
 box(x,.436,1.493,.032,.012,.016,steel)
for s in [-1,1]:
 tube((s*.221,.324,.982),(s*.215,.301,1.415),.061,'c89536',18)
 tube((s*.215,.301,1.415),(s*.215,.301,1.48),.024,steel)
 for k in range(3):
    orb(s*(.253+k*.025),.12,.917,.048,.043,.109,('b97913',steel,'165b67')[k])
 for k in range(2):tube((s*.124,.414,1.4-k*.165),(-s*.124,.414,1.231-k*.165),.008,'91a798')
 tube((s*.22,.389,1.073),(s*.286,.36,.888),.011,black)
for z in [1.08,1.39]:box(0,.348,z,.54,.14,.036,black)
for i in range(4):tube((-.189,.338+i*.022,1.564),(.189,.338+i*.022,1.564),.03,'855331',12)
tube((.13,.398,.89),(.134,.406,1.532),.012,'98a4ad')
tube((.13,.281,1.426),(.134,.477,1.503),.013,black)
finish('Partner')
exec((root/'blender'/'rig.py').read_text(encoding='utf8'))
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(root/'blender'/'field.blend'),compress=True)
rig.location=(0,0,0)
bpy.ops.export_scene.gltf(filepath=str(root/'assets'/'field.glb'),export_materials='NONE',export_vertex_color='ACTIVE',export_all_vertex_colors=True,export_yup=True)

