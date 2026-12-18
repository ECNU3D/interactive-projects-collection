"""Build the self-contained metering studio with Blender 5.2.

blender --background --factory-startup --python build_studio.py
Use -- --draft for a quick render only (no .blend file).
"""
from pathlib import Path
import math
import sys

import bpy
from mathutils import Vector


ROOT = Path(__file__).resolve().parent
DRAFT = '--draft' in sys.argv
bpy.ops.wm.read_factory_settings(use_empty=True)
s = bpy.context.scene
s.name = 'Finish study · two stations'
s.unit_settings.system = 'METRIC'
s.render.engine = 'CYCLES'
s.cycles.samples = 8 if DRAFT else 48
s.cycles.use_denoising = True
s.cycles.max_bounces = 10
s.cycles.transmission_bounces = 8
s.cycles.sample_clamp_indirect = 8
s.render.resolution_x = 1920
s.render.resolution_y = 1080
s.render.resolution_percentage = 50 if DRAFT else 100
s.render.image_settings.file_format = 'PNG'
s.render.image_settings.color_mode = 'RGB'
s.render.filepath = '//renders/studio-'
s.view_settings.view_transform = 'AgX'
s.view_settings.look = 'AgX - Medium High Contrast'
s.view_settings.exposure = -.48
s.world = bpy.data.worlds.new('Neutral fill')
s.world.color = (0.16, 0.17, 0.19)


def group(name, parent=None):
    g = bpy.data.collections.new(name)
    (parent or s.collection).children.link(g)
    return g


normal = group('01  NORMAL · 普通形态')
super_mode = group('02  SUPER · 超级形态')
tests = group('03  Samples · 校准样块')
studio = group('04  Seamless · 无缝背景')
lights = group('05  Softboxes · 棚灯')
cameras = group('06  Cameras · 机位')


def material(name, rgb, metal=0, rough=.35, coat=0, micro=0, glass=0, ior=1.48):
    m = bpy.data.materials.new(name)
    if m.node_tree is None:
        m.use_nodes = True
    m.diffuse_color = (*rgb, 1)
    m.roughness = rough
    m.metallic = metal
    nt = m.node_tree
    shader = nt.nodes.get('Principled BSDF')
    for key, value in [('Base Color', (*rgb, 1)), ('Metallic', metal),
                       ('Roughness', rough), ('Coat Weight', coat),
                       ('Coat Roughness', .095), ('IOR', ior),
                       ('Transmission Weight', glass)]:
        shader.inputs[key].default_value = value
    if micro:
        # Object space keeps grain approximately constant in metric units.
        coord = nt.nodes.new('ShaderNodeTexCoord')
        coord.location = (-980, -100)
        noise = nt.nodes.new('ShaderNodeTexNoise')
        noise.location = (-770, -100)
        noise.inputs['Scale'].default_value = 235
        noise.inputs['Detail'].default_value = 2.5
        bump = nt.nodes.new('ShaderNodeBump')
        bump.location = (-490, -90)
        bump.inputs['Strength'].default_value = micro
        bump.inputs['Distance'].default_value = .0018
        nt.links.new(coord.outputs['Object'], noise.inputs['Vector'])
        nt.links.new(noise.outputs['Fac'], bump.inputs['Height'])
        nt.links.new(bump.outputs['Normal'], shader.inputs['Normal'])
    m.use_fake_user = True
    return m


red = material('01  Lacquer / Vermilion', (.57, .017, .008), .27, .245, .85, .11)
blue = material('02  Metallic / Cobalt', (.012, .098, .42), .65, .28, .78, .16)
alloy = material('03  Satin aluminium', (.61, .66, .72), .96, .285, .04, .14)
rubber = material('04  Elastomer / Graphite', (.012, .014, .017), 0, .63, 0, .6)
amber = material('05  Optical resin / Honey', (.98, .46, .077), 0, .083, .12, 0, .96)
chrome = material('06  Polished steel', (.75, .8, .82), 1, .105)
white = material('07  Ceramic / Porcelain', (.8, .82, .84), .06, .28, .36)
cyan = material('08  Optical resin / Ice', (.065, .72, .91), 0, .092, .15, 0, .96)
black = material('Stand / Ink anodized', (.032, .04, .05), .61, .4, .075, .12)
rim = material('Stand / Edge', (.125, .154, .19), .8, .25)
back = material('Cove / Grey', (.185, .207, .243), 0, .71)
type_ink = material('Stand / Lettering', (.68, .73, .775), .12, .42)


def mesh(name, verts, faces, g, mat):
    data = bpy.data.meshes.new(name)
    data.from_pydata(verts, [], faces)
    data.update()
    obj = bpy.data.objects.new(name, data)
    g.objects.link(obj)
    data.materials.append(mat)
    for poly in data.polygons:
        poly.use_smooth = True
    return obj


def finish(name, g, mat, bevel=0):
    obj = bpy.context.object
    obj.name = name
    for old in tuple(obj.users_collection):
        old.objects.unlink(obj)
    g.objects.link(obj)
    obj.data.materials.append(mat)
    bpy.ops.object.shade_smooth()
    if bevel:
        b = obj.modifiers.new('Radiused edge', 'BEVEL')
        b.segments = 7
        b.width = bevel
        b.harden_normals = True
        n = obj.modifiers.new('Face normals', 'WEIGHTED_NORMAL')
        n.keep_sharp = True
    return obj


def block(g, name, pos, dims, mat, r):
    bpy.ops.mesh.primitive_cube_add(size=1, location=pos)
    bpy.context.object.dimensions = dims
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return finish(name, g, mat, r)


def disc(g, name, pos, radius, depth, mat, b):
    bpy.ops.mesh.primitive_cylinder_add(vertices=160, radius=radius, depth=depth, location=pos)
    return finish(name, g, mat, b)


def lettering(g, txt, pos, size):
    data = bpy.data.curves.new(txt, 'FONT')
    data.body = txt
    data.align_x = 'CENTER'
    data.align_y = 'CENTER'
    data.space_character = 1.28
    data.size = size
    data.resolution_u = 8
    obj = bpy.data.objects.new(txt, data)
    obj.location = pos
    obj.rotation_euler.x = math.pi / 2
    g.objects.link(obj)
    data.materials.append(type_ink)


def station(x, name, coat, materials):
    g = group(name, tests)
    y = .21
    disc(g, 'Foot', (x, y, .061), 1.22, .12, rubber, .029)
    disc(g, 'Satin ring', (x, y, .124), 1.239, .038, alloy, .009)
    disc(g, 'Platform', (x, y, .216), 1.251, .157, black, .03)
    disc(g, 'Lip', (x, y, .304), 1.19, .025, rim, .008)
    disc(g, 'Deck', (x, y, .319), 1.16, .022, black, .007)
    disc(g, 'Seat', (x, y, .354), .44, .053, rim, .019)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=160, ring_count=96,
                                         radius=1.097, location=(x, y, 1.438))
    finish(name + ' · surface sample', g, coat)
    tray = -1.485
    block(g, 'Tray · backing', (x, tray, .076), (2.405, .79, .15), rubber, .042)
    block(g, 'Tray · lip', (x, tray, .161), (2.424, .804, .045), rim, .014)
    block(g, 'Tray · upper', (x, tray, .19), (2.393, .779, .031), black, .012)
    lettering(g, name, (x, tray - .396, .079), .086)
    for i, mat in enumerate(materials):
        a = x + (i - 1) * .754
        block(g, 'Swatch ' + mat.name, (a, tray, .349), (.671, .641, .286), mat, .105)
        if mat == rubber:
            for j in range(-5, 6):
                block(g, 'Grip texture', (a + j*.043, tray, .492), (.022, .435, .013), mat, .006)


station(-1.418, '01   /   NORMAL', red, [alloy, rubber, amber])
station(1.418, '02   /   SUPER', blue, [cyan, white, chrome])

# A single continuous floor and quarter-sweep. The orthographic cameras
# sit inside the curve, even when checking from the rear.
profile = [(-16, 0)] + [(5+3*math.sin(i*math.pi/96), 3-3*math.cos(i*math.pi/96))
                        for i in range(49)] + [(8, 12)]
mesh('Cyclorama', [(x, y, z) for y, z in profile for x in (-15, 15)],
     [(i, i+1, i+3, i+2) for i in range(0, 2*len(profile)-2, 2)], studio, back)


def point(obj, pos, target):
    obj.location = pos
    obj.rotation_euler = (Vector(target) - Vector(pos)).to_track_quat('-Z', 'Y').to_euler()


def lamp(name, pos, target, w, h, energy, color=(1, 1, 1)):
    data = bpy.data.lights.new(name, 'AREA')
    data.shape = 'RECTANGLE'
    data.size = w
    data.size_y = h
    data.energy = energy
    data.color = color
    obj = bpy.data.objects.new(name, data)
    lights.objects.link(obj)
    point(obj, pos, target)


lamp('Key · silk', (-4, -4, 6.7), (0, 0, 1), 4, 2.6, 710, (1, .935, .85))
lamp('Fill · strip', (4.4, -2.7, 3.1), (0, 0, 1), .84, 4.1, 280, (.82, .91, 1))
lamp('Edge · left', (-4, 1.9, 3.2), (0, 0, 1), .67, 4, 475)
lamp('Edge · right', (4.6, 2.1, 4.3), (0, 0, 1), 1.3, 3.4, 535, (.84, .9, 1))
lamp('Ceiling · strip', (0, 1, 6.5), (0, 0, 0), 6.2, .7, 505)
lamp('Sweep · wash', (0, 3, 3), (0, 7, 1.35), 5, 2.5, 910, (.85, .925, 1))


def camera(name, pos, target, ortho=0):
    data = bpy.data.cameras.new(name)
    obj = bpy.data.objects.new(name, data)
    cameras.objects.link(obj)
    data.lens = 65
    data.display_size = .36
    if ortho:
        data.type = 'ORTHO'
        data.ortho_scale = ortho
    point(obj, pos, target)
    return obj


s.camera = camera('00  Studio · 棚拍', (0, -12.31, 5.085), (0, -.157, .971))
for n, pos, aim in [('01  Front · 正', (0, -4.7, 1.29), (0, 0, 1.29)),
                    ('02  Right · 右', (4.7, 0, 1.29), (0, 0, 1.29)),
                    ('03  Back · 背', (0, 4.7, 1.29), (0, 0, 1.29)),
                    ('04  Left · 左', (-4.7, 0, 1.29), (0, 0, 1.29)),
                    ('05  Top · 俯', (0, 0, 7), (0, 0, 0)),
                    ('06  Quarter · 斜前', (3.6, -3.6, 2.47), (0, 0, 1.29))]:
    camera(n, pos, aim, 5.32)
for n, x in [('07  Normal · 普通样块', -1.418), ('08  Super · 超级样块', 1.418)]:
    camera(n, (x, -5, 2.85), (x, -.16, 1.105), 5.8)

t = bpy.data.texts.new('START · 使用说明')
t.write("""场景使用米制单位，正面朝向 -Y，脚底放置在世界原点。
00 为双组样块棚拍，07、08 是两组样块各自的正交对照。
在大纲视图中选中相机，鼠标移到 3D 视图，按 Ctrl + 小键盘 0 切换。F12 渲染。
后续对照两组素材时，关闭 03 Samples 集合的视图及渲染可见性。
将两组素材分别放入 01 NORMAL 和 02 SUPER 集合，每次只显示其中一组。
01–06 机位使用同样的正交比例，画幅高度约 2.99 m。正视图适合比较高度在 2.5 m 以内的样品。
材质下拉菜单中 01–08 分别为朱红漆、钴蓝金属漆、缎面铝、橡胶、琥珀树脂、钢、白瓷和冰蓝树脂。
""")
bpy.ops.object.select_all(action='DESELECT')
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type == 'VIEW_3D':
            v = area.spaces.active
            v.region_3d.view_perspective = 'CAMERA'
            v.region_3d.view_camera_zoom = 12
            v.overlay.show_overlays = False
            v.shading.color_type = 'MATERIAL'
            v.shading.show_cavity = True

if not DRAFT:
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(ROOT / 'studio.blend'), compress=True)

# Accelerate this render only, without changing the user's saved preferences.
try:
    prefs = bpy.context.preferences.addons['cycles'].preferences
    prefs.compute_device_type = 'OPTIX'
    prefs.refresh_devices()
    if any(d.type == 'OPTIX' for d in prefs.devices):
        for device in prefs.devices:
            device.use = device.type == 'OPTIX'
        s.cycles.device = 'GPU'
except (TypeError, RuntimeError, AttributeError):
    pass
s.render.filepath = str(ROOT / 'preview.png')
bpy.ops.render.render(write_still=True)
