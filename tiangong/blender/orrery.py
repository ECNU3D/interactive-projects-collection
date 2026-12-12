"""七曜金轮。独立重建藏品、云环及通关背饰。Blender 坐标 Z 向上，-Y 朝玩家。"""
import bpy
from math import sin, cos, pi, tau
from mathutils import Vector
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version = 0


def lacquer(name, gold, rough):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    shader = mat.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Metallic'].default_value = gold
    shader.inputs['Roughness'].default_value = rough
    col = mat.node_tree.nodes.new('ShaderNodeVertexColor')
    col.layer_name = 'Tint'
    mat.node_tree.links.new(col.outputs[0],shader.inputs['Base Color'])
    return mat


metal = lacquer('StellarGold', .78, .29)
gem = lacquer('StarGlass', .32, .18)
vertices, faces, pigment = [], [], []
gold, pale, teal, heart = 0xf6b64b, 0xffedb2, 0x25787e, 0xffffff


def at(angle,r,d=0):
    return Vector((sin(angle)*r,d,cos(angle)*r))


def vertex(p,col):
    vertices.append(p)
    pigment.append([((col >> bit & 255)/255)**2.2 for bit in (16,8,0)]+[1])


def wire(pts, r, col, sides=6):
    for i, pt in enumerate(pts):
        t = (pts[min(i+1,len(pts)-1)]-pts[max(0,i-1)]).normalized()
        normal = Vector((0,1,0))
        u = t.cross(normal).normalized()
        v = t.cross(u)
        start = len(vertices)
        for j in range(sides):
            a = tau*j/sides
            radius = r if type(r) != list else r[i]
            vertex(pt+(u*cos(a)+v*sin(a))*radius,col)
        if i:
            for j in range(sides):
                a,b = start+j,start+(j+1)%sides
                faces.append((a-sides,b-sides,b,a))


def arc(r,width,col,d=0,start=0,span=tau,n=96):
    wire([at(start+span*j/n,r,d) for j in range(n+1)],width,col)


def jewel(p,r,col,height=1):
    base = len(vertices)
    for row,(dy,ring) in enumerate([(-.86,.46),(-.45,.88),(0,1),(.45,.88),(.86,.46)]):
        for j in range(8):
            v = at((j+row*.5)*pi/4,ring*r,r*dy)
            v.z *= height
            vertex(p+v,col)
            if row:
                a = base+row*8+j
                b = base+row*8+(j+1)%8
                faces.extend([(a-8,a,b-8),(b-8,a,b)])
    faces.append(tuple(range(base,base+8)))
    faces.append(tuple(reversed(range(base+32,base+40))))


def finish(name,mat):
    data = bpy.data.meshes.new(name)
    data.from_pydata(vertices,[],faces)
    data.materials.append(mat)
    attr = data.color_attributes.new(name='Tint',type='BYTE_COLOR',domain='POINT')
    attr.data.foreach_set('color',[v for col in pigment for v in col])
    obj = bpy.data.objects.new(name,data)
    bpy.context.collection.objects.link(obj)
    data.update()
    vertices.clear()
    faces.clear()
    pigment.clear()


# 正反面刻线与十二节气纹
for r,width,col in [(.43,.012,pale),(.394,.016,gold),(.288,.006,pale),(.133,.015,gold)]:
    arc(r,width,col)
for i in range(12):
    a=i*tau/12
    jewel(at(a,.412,-.018),.027,teal if i%3 else pale)
    tip=.56 if i%3==0 else .38
    for sign in [-1,1]:
        wire([at(a,.116),at(a+sign*.17,.22,-.036),at(a+sign*.109,.293),at(a,tip)],
             [.009,.022,.012,.003],pale if sign==1 else gold)
        base=a+sign*.08
        wire([at(base,.398),at(base,.44 if i%3 else .476)],[.011,.002],gold)
    arc(.347,.005,gold,-.013,a+.138,.245,8)
for i in range(48):
    if i%4:
        wire([at(i*tau/48,.379),at(i*tau/48,.367 if i%2 else .353)],.005,pale,4)
finish('StarWheel',metal)

jewel(Vector((0,0,0)),.116,heart,1.08)
for i in range(4):
    jewel(at(i*pi/2,.414,-.041),.033,heart)
finish('StarJade',gem)

# 通关背光和南天门云环用同一件镂空金饰。
arc(1,.014,gold)
arc(.915,.008,pale)
for j in range(7):
    a = tau*j/7
    jewel(at(a,.962),.049,pale)
    for s in [-1,1]:
        wire([at(a,1.182),at(a+.042*s,1.085),at(a+.12*s,1.008),at(a+.28*s,1.036),at(a+.34*s,1.081)],
             [.003,.021,.011,.009,.001],gold)
        arc(.958,.007,teal,0,a+s*.076,s*.3,10)
finish('StarHalo',metal)

out=ROOT/'public/models/orrery.glb'
out.parent.mkdir(parents=True,exist_ok=True)
bpy.ops.export_scene.gltf(filepath=str(out),export_format='GLB',export_yup=True,
    export_meshopt_compression_enable=True,export_vertex_color='ACTIVE',export_normals=True)
bpy.data.objects['StarHalo'].location.x=1.95
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            view=area.spaces.active
            view.shading.color_type='VERTEX'
            view.overlay.show_overlays=False
            view.region_3d.view_distance=4.9
            view.region_3d.view_location=(1.18,0,0)
            view.region_3d.view_rotation=(.7071,.7071,0,0)
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'blender/orrery.blend'),compress=True)

