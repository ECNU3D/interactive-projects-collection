"""Blender 5.2 · 天宫外景及陈设。Z 向上，米制，局部原点在落地处。
blender -b --factory-startup -P blender/court.py
"""
from pathlib import Path
from math import sin, cos, pi, tau, sqrt
from random import Random
import bpy
import sys
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'public' / 'models'
OUT.mkdir(exist_ok=True, parents=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
rng = Random(17)
GOLD, BRONZE, LACQUER, JADE, STONE, INK = 0xf2bc62, 0x786849, 0x8c2117, 0x347773, 0xe9dfca, 0x243236
MATS = []


def material(name, metal, rough, light=0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    m.use_backface_culling = True
    tree = m.node_tree
    shader = tree.nodes.get('Principled BSDF')
    shader.inputs['Metallic'].default_value = metal
    shader.inputs['Roughness'].default_value = rough
    attr = tree.nodes.new('ShaderNodeVertexColor')
    attr.layer_name = 'Tint'
    tree.links.new(attr.outputs[0], shader.inputs['Base Color'])
    if light:
        shader.inputs['Emission Color'].default_value = (1, .27, .046, 1)
        shader.inputs['Emission Strength'].default_value = light
    MATS.append(m)


material('CourtStone', .03, .72)
material('CourtGilding', .76, .32)
material('CourtSilk', 0, .64, 2.5)
material('CourtEnamel', .08, .26)
V, F, C, S = [], [], [], []


def add(p, col, shade=1):
    V.append(tuple(p))
    C.extend([min(1, ((col >> k & 255)/255)**2.2*shade) for k in (16, 8, 0)] + [1])


def face(poly, mat, smooth=False):
    F.append(tuple(poly))
    S.append((mat, smooth))


def end(name):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(V, [], F)
    used = sorted({i for i, _ in S})
    for i in used:
        mesh.materials.append(MATS[i])
    for poly, (index, smooth) in zip(mesh.polygons, S):
        poly.material_index = used.index(index)
        poly.use_smooth = smooth
    attr = mesh.color_attributes.new(name='Tint', type='BYTE_COLOR', domain='POINT')
    attr.data.foreach_set('color', C)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    V.clear()
    F.clear()
    C.clear()
    S.clear()


def bridge(base, n, mat, smooth):
    for j in range(n):
        a, b = base+j, base+(j+1)%n
        face([a, b, b+n, a+n], mat, smooth)


def lathe(profile, col, mat=0, n=24, x=0, y=0, scale_y=1, angle=0, caps=True):
    first = len(V)
    for i, (z, r) in enumerate(profile):
        for j in range(n):
            a = tau*j/n+angle
            add((x+r*cos(a), y+r*scale_y*sin(a), z), col, .76 if i == 0 else 1)
        if i:
            bridge(len(V)-2*n, n, mat, n > 10)
    if caps:
        face(reversed(range(first, first+n)), mat)
        face(range(len(V)-n, len(V)), mat)


def band(z, r, d=.018, col=GOLD, n=24, **kw):
    lathe([(z-d, r), (z-d*.47, r+d), (z+d*.47, r+d), (z+d, r), (z-d, r)], col, 1, n, caps=False, **kw)


def beam(pos, dims, col, mat=0, a=0):
    x, y, z = pos
    w, d, h = (n/2 for n in dims)
    i = len(V)
    for k in [-1, 1]:
        for u, v in [(-w,-d), (w,-d), (w,d), (-w,d)]:
            add((x+u*cos(a)-v*sin(a), y+u*sin(a)+v*cos(a), z+k*h), col, 1 if k>0 else .75)
    bridge(i, 4, mat, False)
    face(reversed(range(i, i+4)), mat)
    face(range(i+4, i+8), mat)


def fillet(points, radius, col=GOLD, mat=1, n=6):
    pts = list(map(Vector, points))
    axis = Vector((0,0,1))
    for i, pt in enumerate(pts):
        t = (pts[min(i+1,len(pts)-1)]-pts[max(0,i-1)]).normalized()
        u = t.cross(axis)
        if u.length < .00001:
            u = t.cross(Vector((0,1,0)))
        u.normalize()
        axis = u.cross(t)
        rad = radius[i] if isinstance(radius, list) else radius
        for k in range(n):
            a = tau*k/n
            add(pt+rad*(u*cos(a)-axis*sin(a)), col)
        if i:
            bridge(len(V)-2*n, n, mat, True)


def radial(points, a, radius, col=GOLD, mat=1, n=6):
    fillet([(x*cos(a)-y*sin(a), x*sin(a)+y*cos(a), z) for x,y,z in points], radius, col, mat, n)


# 阶前宫灯。宝珠、攒尖六角盖、挑檐、宫绦、通透纱窗。
lathe([(0,.46),(.1,.46),(.12,.38),(.2,.36),(.24,.28),(.36,.34),(.42,.34),(.47,.21),
       (.62,.19),(1.09,.14),(1.14,.23),(1.22,.23),(1.3,.37),(1.4,.4)], INK, 1, 8)
for z,r,d in [(.12,.4,.02),(.38,.35,.03),(.55,.2,.03),(1.06,.17,.02),(1.2,.24,.023),(1.36,.44,.04)]:
    band(z,r,d,n=8)
lathe([(1.39,.345),(1.98,.37)], 0xffaf45, 2, 6)
lathe([(1.97,.49),(2.04,.48),(2.1,.27),(2.31,.1),(2.4,.025)], JADE, 1, 6)
for i in range(6):
    a = i*pi/3
    radial([(.346,0,1.38),(.376,0,2)], a, .033, BRONZE, 1, 5)
    radial([(.09,0,2.31),(.29,0,2.11),(.46,0,2.06),(.59,0,2.11),(.6,0,2.16)], a, .024)
    radial([(.34,0,1.39),(.445,.01,1.48),(.46,0,1.55)], a, [.04,.026,.005])
    xx, yy = .55*cos(a), .55*sin(a)
    lathe([(1.76,.009),(1.92,.038),(1.96,.022),(2.08,.008)], LACQUER, 0, 6, xx, yy)
    band(1.94,.034,.009,n=6,x=xx,y=yy)
for z in (1.44,1.52,1.89,1.95):
    band(z, .35+(z-1.4)*.046, .01, n=6)
lathe([(2.28,.11),(2.32,.12),(2.36,.065),(2.41,.09),(2.47,.062),(2.57,.005)], GOLD, 1, 12)
end('JadeLantern')

# 熏炉与丹炉同源，三足、双耳、莲瓣、透雕盖、八卦纹。
lathe([(0,.75),(.08,.75),(.12,.71),(.15,.64),(.19,.63)], STONE, 0, 12)
lathe([(.38,.17),(.46,.42),(.54,.55),(.71,.65),(.94,.65),(1.04,.56),(1.1,.55),
       (1.14,.66),(1.2,.66),(1.22,.52),(1.27,.48),(1.29,.46),(1.35,.47),
       (1.4,.4),(1.48,.29),(1.55,.16),(1.66,.1)], 0x39645c, 1, 32)
for z,r in [(.49,.48),(.7,.65),(.95,.65),(1.11,.62),(1.19,.68),(1.27,.5),(1.39,.42),(1.54,.23)]:
    band(z,r,.021)
for i in range(3):
    a = tau*i/3
    radial([(.48,0,.16),(.46,0,.24),(.38,0,.28),(.33,0,.46),(.48,0,.56)], a, [.072,.062,.04,.09,.12], BRONZE, 1, 9)
for i in range(2):
    a = pi*i
    radial([(.55,0,.87),(.78,0,.96),(.79,0,1.3),(.92,0,1.51),(.82,0,1.59),(.72,0,1.52),(.74,0,1.45)], a, .043)
for i in range(24):
    a = tau*i/24
    radial([(.45,0,.47),(.57,0,.55),(.646,0,.683)], a, [.027,.072,.003], BRONZE)
    radial([(.465,0,1.35),(.38,0,1.46),(.19,0,1.55)], a, [.011,.035,.015])
for i in range(8):
    a = tau*i/8
    for j in range(3):
        for k in ([-1,1] if (i>>j)&1 else [0]):
            beam((.65*cos(a)-k*.072*sin(a),.65*sin(a)+k*.072*cos(a),.76+j*.066),(.023,.108 if k else .25,.037),GOLD,1,a)
lathe([(1.58,.17),(1.65,.145),(1.69,.06),(1.79,.13),(1.85,.11),(1.98,.005)],GOLD,1)
end('CloudCenser')

# 紫檀供桌、包铜脚、透雕牙板、金口玉壶。
for z,w,d,h,c,t in [(.83,3,1.2,.12,0x672e20,3),(.80,3.01,1.21,.016,GOLD,1),(.91,2.92,1.14,.042,0x5b2c1b,3),(.93,2.8,1.06,.014,0xab3420,0)]:
    beam((0,0,z),(w,d,h),c,t)
for s in [-1,1]:
    for j in [-1,1]:
        beam((1.28*s,.45*j,.42),(.135,.12,.84),0x4b231b,3)
        for z in (.08,.16,.65):
            beam((1.28*s,.45*j,z),(.155,.145,.047),GOLD,1)
        fillet([(1.28*s,.45*j,.39),(1.13*s,.45*j,.51),(1.10*s,.45*j,.6),(.88*s,.45*j,.66),(.75*s,.45*j,.76)],.042,0x763424,3)
    beam((1.28*s,0,.3),(.08,.9,.07),0x722c20,3)
    beam((0,.45*s,.716),(2.52,.072,.1),0x672e20,3)
    for i in range(-5,6):
        a = i*.21
        fillet([(a+.08*cos(j*pi/2),s*.49,.716+.038*sin(j*pi/2)) for j in range(5)],.009,n=4)
end('WritingDesk')
# 供案沿用同一套榫卯和铜饰。
desk = bpy.data.objects['WritingDesk'].data
V.extend([tuple(v.co) for v in desk.vertices])
for datum in desk.color_attributes['Tint'].data:
    C.extend(datum.color)
for poly in desk.polygons:
    face(poly.vertices, MATS.index(desk.materials[poly.material_index]), poly.use_smooth)
for s in [-1,1]:
    kw = dict(x=s*.87,y=.18)
    lathe([(.933,.105),(.974,.12),(1.0,.105),(1.06,.14),(1.19,.18),(1.25,.165),
           (1.3,.12),(1.35,.055),(1.44,.052),(1.51,.074),(1.55,.073)],0x71c2a4,3,**kw)
    for z,r in [(.97,.12),(1.19,.18),(1.31,.105),(1.51,.079),(1.54,.08)]:
        band(z,r,.009,**kw)
    lathe([(1.55,.054),(1.59,.06),(1.65,.005)],GOLD,1,16,**kw)
end('TributeTable')


# 粉青釉酒瓮，肩饰行云，朱红扎巾。
lathe([(0,.185),(.05,.205),(.08,.19),(.21,.28),(.42,.368),(.55,.38),(.65,.353),(.72,.283),
       (.77,.166),(.83,.15),(.85,.19),(.9,.19)],0x44726b,3,32)
for z,r in [(.05,.203),(.148,.24),(.426,.37),(.65,.353),(.76,.194)]:
    band(z,r,.008,n=32)
for j in range(16):
    a=j*tau/16
    radial([(.38,-.049,.492),(.389,0,.607),(.38,.049,.492)],a,[.004,.014,.004],0xf0d4a6,1,5)
    radial([(.19,0,.09),(.29,0,.227),(.364,0,.411)],a,[.007,.025,.004],0x67988a,3,5)
lathe([(.814,.219),(.862,.205),(.925,.192),(.969,.122),(1,.025)],0xad2117,0,16)
band(.844,.216,.009,n=16)
for s in [-1,1]:
    fillet([(0,-.21,.85),(.14*s,-.24,.739),(.12*s,-.364,.65),(.195*s,-.374,.526)],.028,LACQUER,0)
end('WineJar')

# 甬道团花。实体青玉、嵌金缠枝纹，距地 3 厘米内。
lathe([(0,3.85),(.01,3.85)], 0x285055,3,96)
for r in [.46,.6,1.48,1.59,2.68,2.79,3.49,3.67,3.81]:
    band(.012,r,.012,n=96)
for count,lo,hi,width,shift in [(10,.52,1.46,.22,0),(20,1.63,2.65,.25,.5),(40,2.84,3.45,.17,0)]:
    for i in range(count):
        a = tau*(i+shift)/count
        pts = []
        for j in range(17):
            t = tau*j/16
            pts.append((lo+(hi-lo)*(.5-.5*cos(t)),width*sin(t)*(.88+.28*cos(t)),.022))
        radial(pts,a,.018,0xecc789,1,4)
        radial([(lo,0,.024),((lo+hi)*.5,0,.024),(hi,0,.024)],a,[.012,.085,.006],0x61978c,3,4)
end('LotusInlay')

# 九层华表、云翅、盘螭。
lathe([(0,1.16),(.23,1.16),(.28,.98),(.4,.92),(.56,.78),(.8,.98),(.94,.94),(1,.65),
       (1.3,.57),(1.41,.46),(7.52,.4),(7.67,.59),(7.89,.73),(8.04,.81),(8.14,.8),
       (8.23,.48),(8.42,.33)],STONE,0,24)
for h,r in [(.25,1.1),(.68,.92),(1.06,.67),(1.34,.58),(7.58,.55),(8.08,.82)]:
    band(h,r,.034)
for j in range(2):
    curve=[]
    for k in range(100):
        a = k*.135+j*pi
        curve.append((.462*cos(a),.462*sin(a),1.4+k*.062))
    fillet(curve,.07,0xd6be8b,0,7)
    for k in range(3):
        radial([(.25,0,6.9-k*.17),(1,0,6.82-k*.17),(1.6-k*.32,0,6.95-k*.17),
                (1.84-k*.32,0,7.18-k*.17),(1.65-k*.32,0,7.3-k*.17)],j*pi,[.18,.13,.13,.1,.03],STONE,0,7)
lathe([(8.33,.42),(8.55,.4),(8.67,.26),(8.77,.34),(9.02,.32),(9.3,.015)],GOLD,1,16)
end('MarbleTotem')

# 悬山岛座，以不同相位的侵蚀沟壑与岩柱打散均匀圆边。归一半径 1 m。
for variant in range(2):
    n=112
    phase=rng.random()*tau
    channels=[rng.uniform(-.048,.048) for _ in range(n)]
    base=len(V)
    for layer,(z,r) in enumerate([(-.78,.03),(-.59,.23),(-.48,.42),(-.35,.69),(-.30,.72),(-.16,.92),(-.095,.95),(-.038,1.02),(-.008,.988)]):
        for i in range(n):
            a=tau*i/n
            scale=min(1,-z*8)
            k=r+scale*(.074*cos(a*7+phase)+.055*sin(a*17)+channels[i]+rng.uniform(-.012,.012))
            h=z+scale*(.056*sin(a*5+phase)+.05*cos(a*14)+channels[i]) + rng.uniform(-.012,0)
            add((k*cos(a),k*sin(a),h),[0x48525e,0x526473,0x424f5a,0x4f6363,0x62747b,0x717f85,0x58696b,0x77877b,0x526558][layer],rng.uniform(.63,1.14))
        if layer:
            bridge(len(V)-2*n,n,0,False)
    face(reversed(range(base,base+n)),0)
    for i in range(60):
        a=tau*(i+rng.random())/60
        r=rng.uniform(.62,.918)
        w=rng.uniform(.036,.145)
        z=-(1-r)*.84
        lathe([(z-rng.uniform(.22,.48),w*.2),(z-.21,w*.72),(z-.124,w*.9),(z,w),(min(-.035,z+.115),w*.71)],rng.choice([0x51606a,0x53646c,0x5c7172,0x455662]),0,6,r*cos(a),r*sin(a),.81,a)
    end('Crag'+str(variant))

# 远殿石座。二十棱的剪影，可整组实例化。
n = 20
for layer, (z, r) in enumerate([(-.93,.036),(-.43,.54),(-.31,.65),(-.115,.872),(-.007,1)]):
    for j in range(n):
        a = tau*j/n
        u = r*(1+rng.uniform(-.09,.08))
        add((u*cos(a),u*sin(a),z*(1+rng.uniform(-.19,.22))),0x607078,.65+.085*layer)
    if layer:
        bridge(len(V)-2*n,n,0,False)
face(reversed(range(n)),0)
face(range(len(V)-n,len(V)),0)
end('CragFar')

# 天河水营。六幅布篷、垂帘、绑带、脊饰。
lathe([(0,2.61),(1.8,2.54),(1.93,2.82),(2.47,1.58),(3.17,.72),(4,.185)],0x425875,0,12)
for z,r in [(.16,2.62),(1.78,2.62),(1.92,2.85),(3.9,.31)]:
    band(z,r,.04,n=12)
for i in range(12):
    radial([(2.63,0,0),(2.61,0,1.81),(2.84,0,1.95),(1.6,0,2.49),(.75,0,3.19),(.185,0,4.01)],tau*i/12,.035,0xdfb373,0,4)
lathe([(4,.19),(4.29,.17),(4.7,.015)],GOLD,1,8)
beam((0,-2.55,1),(.87,.16,1.95),INK)
end('CloudTent')

# 御座。须弥座、朱漆板、镂金背屏和双螭扶手。
for z,w,d,h,c,mat in [(.125,5,2.4,.25,INK,1),(.33,4.75,2.21,.16,GOLD,1),
                      (.6,4.49,2,.4,LACQUER,3),(.82,4.88,2.36,.08,GOLD,1),
                      (.94,4.7,2.26,.18,0x7d231c,3)]:
    beam((0,0,z),(w,d,h),c,mat)
for s in [-1,0,1]:
    h = 3.16 if s else 3.84
    x = s*1.56
    beam((x,.92,h*.5+1),(1.51,.21,h),0x68241d,3)
    for j in [-1,1]:
        beam((x+j*.724,.79,h*.5+1),(.068,.08,h),GOLD,1)
    for j in range(10):
        beam((x-.637+j*.14,.796,h*.5+1),(.035,.064,h-.073),0x934b23,1)
    for z in [h+.87,h+1]:
        beam((x,.82,z),(1.54,.31,.09),GOLD,1)
    for side in [-1,1]:
        fillet([(x+side*.69,.83,h+1),(x+side*.59,.83,h+1.19),
                (x+side*.34,.83,h+1.19),(x,.83,h+1.56)],.072)
    if s:
        fillet([(x*1.31,.9,2.36),(x*1.31,-.5,1.86),(x*1.31,-1,2.1),
                (x*1.31,-1.14,1.98),(x*1.31,-1,1.68),(x*1.31,-1,1.03)],.117,n=10)
        lathe([(1,.168),(1.66,.125),(1.88,.25),(2,.26),(2.16,.09),(2.22,.035)],
              GOLD,1,12,x*1.31,-1)
    for r in [.55,.6]:
        fillet([(x+cos(a*tau/48)*r,.72,1+h*.58+sin(a*tau/48)*r) for a in range(49)],.029)
    for j in range(10):
        theta = tau*j/10
        fillet([(x+.51*cos(theta),.72,1+h*.58+.51*sin(theta)),
                (x+.28*cos(theta+.47),.645,1+h*.58+.28*sin(theta+.47)),
                (x+.12*cos(theta+.87),.72,1+h*.58+.12*sin(theta+.87))],[.015,.104,.021],n=9)
    for j in range(5):
        fillet([(x+.29*cos(a*pi/8)+j*.19-.38,.71,1.52+.29*sin(a*pi/8)) for a in range(17)],.015)
end('PhoenixThrone')

# 灵霄殿。以悬线、翠珠和如意坠形成可透视的帘面，中央上卷成拱，留出入朝的净空。
for side in (-1, 1):
    x = 6.37 * side
    lathe([(0,.32),(.18,.32),(.32,.22),(.39,.15),(5.82,.145),
           (5.97,.24),(6.28,.24),(6.31,.09),(6.48,.15),(6.62,.02)],LACQUER,3,12,x)
    for h in (.38,.48,5.79,5.9,6.22):
        band(h,.17,.022,x=x,n=12)
beam((0,0,6.07),(13.6,.27,.28),JADE,3)
for h in (5.91,6.2):
    beam((0,0,h),(13.72,.29,.046),GOLD,1)
end('PearlCurtain')

# 72 厘米一节，网页按高度实例化，同色串珠共享网格。
fillet([(0,0,0),(0,0,.72)],.009,n=4)
for j,tint in enumerate([GOLD,0xffedc9,0x7fc6ab,0xf2fff0]):
    z=(j+.5)*.18
    lathe([(z-.066,.008),(z-.022,.046),(z+.022,.046),(z+.066,.008)],tint,3,12,caps=False)
end('PearlCord')
lathe([(-.19,.001),(-.072,.067),(-.01,.047),(0,.008)],JADE,3,12)
lathe([(-.014,.056),(.025,.056),(.049,.01)],GOLD,1,12)
lathe([(-.41,.043),(-.25,.02),(-.2,.031),(-.145,.01)],LACQUER,3,12)
end('PearlPendant')

# 珊瑚树及玛瑙瓶，枝杈前后错落。
lathe([(0,.38),(.06,.42),(.22,.32),(.43,.53),(.81,.56),(1.04,.41),(1.19,.25),
       (1.47,.22),(1.67,.32),(1.73,.37)],0x386b79,3,32)
for z,r in [(.12,.38),(.7,.56),(1.08,.375),(1.67,.325),(1.73,.381)]:
    band(z,r)
def coral(start, a, length, depth):
    x,y,z=start
    mid = (x+sin(a)*length*.55,y+rng.uniform(-.12,.12),z+cos(a)*length*.55)
    tip = (mid[0]+length*.45*sin(a*.77),mid[1]+rng.uniform(-.12,.12),mid[2]+length*.45*cos(a*.77))
    fillet([start, mid, tip],[length*.145,length*.1,length*(.079 if depth else .024)],0xe05239,3)
    if depth > 0:
        coral(mid, a+rng.choice([-1,1])*rng.uniform(.7,1.4), length*.67, depth-1)
        coral(tip, a*rng.uniform(.47,.77),length*.79,depth-1)
for i in range(-2,3):
    coral((i*.067,0,1.68),i*.67,rng.uniform(.57,.86),5)
end('CoralVase')

# 琉璃盘与丹丸。
lathe([(0,.62),(.13,.67),(.48,.36),(1.19,.34),(1.26,.48),(1.4,.54)],JADE,3)
lathe([(1.38,.52),(1.51,.78),(1.59,1.32),(1.8,1.48),(1.74,1.34),(1.6,.8)],0x8ecaca,3,36)
for r,z in [(.64,.17),(.36,1.08),(.47,1.28),(1.47,1.79)]:
    band(z,r,n=36)
for i in range(42):
    a,r = i*2.4, sqrt(i)*.145
    z = 1.84-.16*r
    lathe([(z-.09,.042),(z-.067,.073),(z,.1),(z+.08,.069),(z+.1,.014)],GOLD,1,10,r*cos(a),r*sin(a))
end('ElixirPlate')

# 桂树下玉臼。
lathe([(0,.31),(.07,.32),(.13,.26),(.24,.42),(.47,.46),(.52,.438),(.53,.375),
       (.46,.334),(.28,.22),(.23,.123)],0xb7d3bd,3,32)
band(.12,.3,.014,n=32)
band(.46,.461,.006,n=32)
end('MoonMortar')

# 紫霓墩和描金盆。
lathe([(0,.524),(.072,.537),(.138,.463),(.34,.402),(.54,.47),(.621,.518),
       (.7,.488)],0x822f3a,3,24)
for z,r in [(.074,.527),(.137,.462),(.519,.465),(.611,.517)]:
    band(z,r,.014)
for j in range(12):
    a = tau*j/12
    radial([(.47,0,.111),(.418,0,.34),(.474,0,.556)],a,[.013,.047,.013],GOLD,1,6)
end('SilkStool')

lathe([(0,.277),(.07,.277),(.09,.38),(.32,.49),(.37,.49),(.37,.45),
       (.32,.43),(.14,.34),(.14,.09)],0x54957c,3,32)
for z,r in [(.069,.31),(.316,.494),(.362,.49)]:
    band(z,r,.008,n=32)
for j in range(20):
    a=tau*j/20
    radial([(.374,0,.08),(.43,0,.166),(.49,0,.315)],a,[.015,.034,.002],0xbde3c6,3)
end('JadeBasin')

# 斩妖台。八角叠涩石台，灰黑玄武岩嵌圈、剥落的残柱与刻痕。
lathe([(0,18),(.48,18),(.62,17.61),(.84,17.73),(1,17.12),(2.29,16.82),
       (2.36,17.11),(2.48,17.14),(2.72,16.5),(2.88,16.48),(3,16.33)],0x595768,0,8,angle=pi/8)
for r in [2.56,2.79,5.3,11.98,12.14,14.8,14.96]:
    lathe([(2.96,r-.065),(3.016,r-.065),(3.016,r+.065),(2.97,r+.065)],0x8a7c65,1,8,angle=pi/8,caps=False)
for k in range(8):
    a = k*pi/4
    for j in range(3):
        for side in ([-1,1] if (k>>j)&1 else [0]):
            beam(((7.1+j*.88)*cos(a)-side*.95*sin(a),(7.1+j*.88)*sin(a)+side*.95*cos(a),3),
                 (.38,1.48 if side else 3.4,.04),0x827764,1,a)
end('DuskDais')

for broken in [False, True]:
    n = 20
    lathe([(0,1.82),(.31,1.82),(.44,1.46),(.73,1.36),(.81,1.51),(.97,1.48),(1.08,1.02)],0x534f56,0,10)
    bottom=len(V)
    for i in range(12):
        for k in range(n):
            a=tau*k/n
            r=.91-.008*i+rng.uniform(-.012,.012)
            if i in (2,4,7,9) and k%6<4:
                r-=.115
            z=1+i*(.207 if broken else .676)+.122*sin(2*a+i)
            if broken and i==11:
                z += rng.uniform(-.24,.26)+.55*cos(a)
            add((r*cos(a),r*sin(a),z),0x514f57,rng.uniform(.54,.7) if r <.81 else rng.uniform(.8,1.12))
        if i:
            bridge(len(V)-n*2,n,0,False)
    face(range(len(V)-n,len(V)),0)
    if not broken:
        lathe([(8.22,1),(8.37,1),(8.41,.89),(8.62,1.14),(8.85,1.16),(9,.92)],0x47474e,0,10)
        for z in [1.61,7.92,8.55]:
            band(z,.934,.076,col=0x877960,n=10)
    end('BrokenPillar' if broken else 'DuskPillar')

sys.path.insert(0, str(ROOT/'blender'))
from regalia import add_regalia
add_regalia()

bpy.context.preferences.filepaths.save_version = 0

bpy.ops.export_scene.gltf(filepath=str(OUT/'court.glb'), export_format='GLB', export_yup=True,
                          export_vertex_color='ACTIVE', export_meshopt_compression_enable=True, export_normals=True, export_cameras=False, export_lights=False)


for i, obj in enumerate(bpy.context.collection.objects):
    obj.location = ((i % 4)*10, -(i // 4)*10, 0)
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'blender'/'court.blend'), compress=True)
