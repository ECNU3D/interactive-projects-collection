"""Court costume library. Run blender -b -t 4 -P blender/figures.py
Each named part is a GLB node in local coordinates. A garment can be dyed
independently of its embroidery. Rotation pivots are set in Avatar.ts.
Pass -- --blend to save the editable workshop as well as the runtime GLB.
"""
import bpy
import numpy as np
import random
import sys
from math import sin, cos, asin, pi, tau, exp
from mathutils import Vector as V
from pathlib import Path

root = Path(__file__).resolve().parent.parent
sys.path.insert(0,str(root/'blender'))
import simian

dest = root / 'public/models/figures.glb'
dest.parent.mkdir(exist_ok=True, parents=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
rng = random.Random(6803)

gold, bright, bronze, jade = 0xeab451, 0xffdf88, 0xa75e24, 0x158e84
umber, brass, electrum = 0x63341c, 0xb6823e, 0xfad792
vermilion, silk, ink, wine = 0xd32820, 0xfff1d5, 0x211a22, 0x811727
skin, cheek, hair, snow = 0xe8b08c, 0xc77960, 0x231b1a, 0xeee2cf
fur, honey, dark, mail = 0x784027, 0xad642e, 0x3e2622, 0x373948
# 大圣衣甲：亮金包边、鱼鳞甲片、皮革、暗纹红绸的底色、裤色和猴手毛色。
polished, scale_gold, leather = 0xffe4a0, 0xd59a43, 0x2c1b16
crimson, trouser, monkey = 0xf7e6da, 0x4b1220, 0x7a4226
# 紫金冠的冠体：带紫色的暗金属。
plum = 0x351a3a
DYE = 0xffffff
sides = (-1, 1)
materials = {}


def material(name, metal, rough):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    mat.use_backface_culling = True
    bsdf = mat.node_tree.nodes.get('Principled BSDF')
    bsdf.inputs['Metallic'].default_value = metal
    bsdf.inputs['Roughness'].default_value = rough
    attr = mat.node_tree.nodes.new('ShaderNodeVertexColor')
    attr.layer_name = 'Pigment'
    mat.node_tree.links.new(attr.outputs[0], bsdf.inputs['Base Color'])
    materials[name] = mat


material('Garment', 0, .68)
material('Brocade', .07, .58)
material('ChasedGold', .74, .34)
material('PolishedGold', .9, .2)
material('ScaleGold', .8, .3)
material('SimianSkin', 0, .54)
material('WukongSkin', 0, .56)
material('GuardDetail', .28, .44)
material('HorseCoat', .02, .68)
material('AuburnFur', 0, .87)
material('AmberIris', 0, .27)
material('CrimsonDamask', .03, .65)
vertices, colors, faces, ids, seams = [], [], [], [], {}


def micro_relief(label, engraved):
    """Tiled chased metal with interlocking cloud scales or irregular fine pores."""
    n = 256
    y,x = (np.mgrid[0:n,0:n]+.5)/n
    random_field = np.random.default_rng(101)
    def octave(freq):
        field = random_field.standard_normal((freq,freq))
        u, v = (x*freq).astype(int), (y*freq).astype(int)
        dx, dy = x*freq-u, y*freq-v
        return sum(field[(v+b)%freq,(u+a)%freq]*(dx if a else 1-dx)*(dy if b else 1-dy)
                   for a in (0,1) for b in (0,1))
    grain = octave(180)
    height = grain*.023 + octave(73)*.031 + octave(27)*.028
    if engraved:
        # Little scalloped arch stamp, alternately offset half a repeat.
        v = y*5
        u = x*5 + .5*(np.floor(v)%2)
        r = np.hypot(u%1-.5,(v%1)*.63)
        arch = np.exp(-((r-.50)/.034)**2) + .7*np.exp(-((r-.423)/.025)**2)
        height += .11*arch + .009*np.sin(tau*(y*77+x*9))
        height += .056*octave(8)
    else:
        height -= np.maximum(0, -grain-.87)*.043
    du,dv = [np.roll(height,1,axis=a)-np.roll(height,-1,axis=a) for a in (1,0)]
    scale = .5 / np.sqrt(1 + du**2 + dv**2)
    rgba = np.stack([.5+du*scale,.5+dv*scale,.5+scale,np.ones_like(x)],axis=2)
    image = bpy.data.images.new(label + 'Normal', width=n, height=n, alpha=False, is_data=True)
    image.pixels.foreach_set(rgba.astype(np.float32).ravel())
    image.pack()
    tree = materials[label].node_tree
    texture = tree.nodes.new('ShaderNodeTexImage')
    texture.image = image
    bump = tree.nodes.new('ShaderNodeNormalMap')
    tree.links.new(texture.outputs['Color'], bump.inputs['Color'])
    tree.links.new(bump.outputs['Normal'], tree.nodes['Principled BSDF'].inputs['Normal'])


micro_relief('ChasedGold', True)
micro_relief('SimianSkin', False)


def scale_relief():
    """鱼鳞甲: domed scales in offset rows, each row overlapping the one below."""
    n = 256
    y, x = (np.mgrid[0:n, 0:n]+.5)/n
    cols, rows = 5, 8
    cv = y*rows
    height = np.zeros_like(x)
    for back in (0, 1):
        row = np.floor(cv)-back
        dv = cv-row
        cu = x*cols-.5*(row % 2)
        du = cu-np.floor(cu)-.5
        e = (du/.62)**2+(dv/1.06)**2
        dome = np.sqrt(np.clip(1-e, 0, 1))*.55+.35*dv
        height = np.where(e < 1, dome, height)
    height = height*5+np.random.default_rng(7).standard_normal(x.shape)*.04
    du, dv = [np.roll(height, 1, axis=a)-np.roll(height, -1, axis=a) for a in (1, 0)]
    scale = .5/np.sqrt(1+du**2+dv**2)
    rgba = np.stack([.5+du*scale, .5+dv*scale, .5+scale, np.ones_like(x)], axis=2)
    image = bpy.data.images.new('ScaleGoldNormal', width=n, height=n, alpha=False, is_data=True)
    image.pixels.foreach_set(rgba.astype(np.float32).ravel())
    image.pack()
    tree = materials['ScaleGold'].node_tree
    texture = tree.nodes.new('ShaderNodeTexImage')
    texture.image = image
    bump = tree.nodes.new('ShaderNodeNormalMap')
    tree.links.new(texture.outputs['Color'], bump.inputs['Color'])
    tree.links.new(bump.outputs['Normal'], tree.nodes['Principled BSDF'].inputs['Normal'])


scale_relief()


def face_material():
    # Blender retains the full resolution and embeds the JPEG in the GLB.
    # Decoding the plate at build time keeps the browser free of face processing.
    tex = bpy.data.images.load(str(root/'blender/wukong-albedo.png'))
    (root/'.cache').mkdir(exist_ok=True)
    assert tex.size[0] > 0 and tex.has_data
    tex.filepath_raw = str(root/'.cache/wukong-albedo.jpg')
    tex.file_format = 'JPEG'
    tex.save(quality=88)
    tex.pack()
    tree = materials['WukongSkin'].node_tree
    photo = tree.nodes.new('ShaderNodeTexImage')
    photo.image = tex
    photo.extension = 'EXTEND'
    bsdf = tree.nodes['Principled BSDF']
    tree.links.new(photo.outputs['Color'],bsdf.inputs['Base Color'])
    relief = tree.nodes.new('ShaderNodeTexImage')
    relief.image = bpy.data.images['SimianSkinNormal']
    bump = tree.nodes.new('ShaderNodeNormalMap')
    bump.inputs['Strength'].default_value = .42
    tree.links.new(relief.outputs['Color'],bump.inputs['Color'])
    tree.links.new(bump.outputs['Normal'],bsdf.inputs['Normal'])


face_material()



def brocade():
    """A seamless damask repeat. Both warp and weft are baked into a single swatch."""
    n = 256
    y, x = (np.mgrid[0:n, 0:n] + .5) / n - .5
    d = np.hypot(x, y)
    a = np.arctan2(y, x)

    def edge(z, width=.008):
        return np.exp(-(z/width)**2)

    # Eight petal lotus and interlocked borders at the corners.
    petals = .17 + .052*np.cos(8*a)
    fabric = (.734 + .078*np.cos(tau*86*x) * np.cos(tau*69*y)
              + .042*np.sin(tau*55*(x-y)) + .038*np.cos(tau*4*(x+y)))
    motif = (.16*edge(d-petals) + .12*edge(d-petals*.72)
             + .17*edge(d-.061) + .18*edge(d-.253)
             + .13*edge(d-.282) * (np.sin(36*a) > 0))
    for offset in (0, .045):
        motif += .14*edge(abs(x)+abs(y)-.565+offset+.056*np.cos(4*pi*x)*np.cos(4*pi*y))
    motif += .21*edge(np.hypot(.5-abs(x), .5-abs(y))-.107)
    shade = np.clip(fabric + motif, 0, 1)
    color = np.stack([shade, shade-.014, shade-.03, np.ones_like(shade)], axis=2)
    image = bpy.data.images.new('莲华暗纹', width=n, height=n, alpha=False)
    image.pixels.foreach_set(color.astype(np.float32).ravel())
    image.pack()
    nodes = materials['Garment'].node_tree
    node = nodes.nodes.new('ShaderNodeTexImage')
    node.image = image
    nodes.links.new(node.outputs['Color'], nodes.nodes['Principled BSDF'].inputs['Base Color'])


brocade()


def swatch(label, pixels, alpha=False):
    """Pack the procedural swatches with the mesh for both glTF and the workshop."""
    h, w = pixels.shape[:2]
    image = bpy.data.images.new(label + 'Color',width=w,height=h,alpha=alpha)
    image.pixels.foreach_set(np.clip(pixels,0,1).astype(np.float32).ravel())
    image.pack()
    mat = materials[label]
    tree = mat.node_tree
    tex = tree.nodes.new('ShaderNodeTexImage')
    tex.image = image
    shader = tree.nodes['Principled BSDF']
    tree.links.new(tex.outputs['Color'],shader.inputs['Base Color'])
    if alpha:
        # Smooth coverage is important for the soft ends of the guard hairs.
        mat.use_backface_culling = False
        mat.surface_render_method = 'BLENDED'
        tree.links.new(tex.outputs['Alpha'],shader.inputs['Alpha'])


def fur_texture():
    """Two different combs of tapered filaments, from dense roots to loose tips."""
    panels = []
    rand = random.Random(402)
    y,x = (np.mgrid[0:384,0:192]+.5)/np.array([384,192])[:,None,None]
    for layer in range(2):
        cover = np.zeros_like(y)
        tint = .49 + y*.35
        for i in range((86,44)[layer]):
            a = rand.uniform(-.405,.405)
            length = rand.uniform(.57,.995) - abs(a)*.22
            phase = rand.uniform(0,tau)
            offset = rand.uniform(-.052,.052)*y + .022*np.sin(6*y+phase)+.007*np.sin(17*y+phase)
            dx = x-.5 - a*(1-y*.18) - offset
            width = rand.uniform(.0028,.0092)*(1-y*.63)
            strand = np.exp(-(dx/width)**2)
            strand *= np.clip((length-y)*12,0,1) * np.clip((y-rand.uniform(0,.2))*10,0,1)
            strength = rand.uniform(.63,1.28)
            tint += strand*(strength*(.48+.4*y+.11*np.cos(y*6+i))-tint)
            cover += strand*(1-cover)
        panels.append(np.stack([tint,tint*.965,tint*.913,cover],axis=2))
    swatch('AuburnFur',np.concatenate(panels,axis=1),True)
    # A sparse inner layer writes to depth so the camera can focus on hair
    # outside the silhouette of the skull. The topcoat keeps smooth coverage.
    roots = materials['AuburnFur'].copy()
    roots.name = 'AuburnRoots'
    materials[roots.name] = roots
    tree = roots.node_tree
    clip = tree.nodes.new('ShaderNodeMath')
    clip.operation = 'GREATER_THAN'
    clip.inputs[1].default_value = .28
    tex = next(node for node in tree.nodes if node.type=='TEX_IMAGE')
    tree.links.new(tex.outputs['Alpha'],clip.inputs[0])
    tree.links.new(clip.outputs[0],tree.nodes['Principled BSDF'].inputs['Alpha'])


def cornea():
    """Amber iris with radial crypts, dark limbal ring and a moist catchlight."""
    n = 192
    y,x = ((np.mgrid[0:n,0:n]+.5)/n-.5)*4.13
    r, a = np.hypot(x,y), np.arctan2(y,x)
    fibers = .14*np.sin(63*a+.9*np.cos(r*9))+.08*np.cos(114*a+r*5)+.14*np.cos(a*24-r*2.6)
    value = (.685-.204*y+fibers)*np.clip((1-r)*6,.21,1)
    sclera = np.clip(.728-.363*(r-1)-.274*y,.11,.73)
    iris = np.stack([value,value*.613,value*.227],axis=2)
    def mix(c, amount):
        iris[:] += (np.array(c)-iris)*np.clip(amount[:,:,None],0,1)
    mix([.064,.031,.028],(.568-r)*49)
    mix([.172,.078,.044],(r-.891)*18)
    mix(sclera[:,:,None]*[1.,.768,.558],(r-1)*7)
    mix([.361,.459,.542],.6*np.exp(-((x+.03)/.62)**2-((y-.365)/.212)**2))
    mix([1.,.988,.882],np.clip((.164-np.hypot(x+.323,y-.352))*18,0,1))
    mix([1.,.894,.613],np.exp(-((x-.439)/.085)**2-((y+.234)/.074)**2))
    swatch('AmberIris',np.dstack([iris,np.ones_like(x)]))
    iris_mat = materials['AmberIris'].copy()
    iris_mat.name = 'CourtIris'
    iris_mat.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = .52
    materials[iris_mat.name] = iris_mat
    # A darker limbal ring and a golden lower iris for the larger hero globe.
    mix([.117,.046,.018],np.clip((r-.79)*8,0,1)*np.clip((1.08-r)*14,0,1)*.73)
    mix([.02,.012,.014],(.51-r)*32)
    gold = np.stack([value*1.3,value*.71,value*.14],axis=2)
    mix(gold,np.clip((r-.50)*16,0,1)*np.clip((.88-r)*14,0,1)*.84)
    mix([1.,.982,.86],np.clip((.142-np.hypot(x+.301,y-.22))*23,0,1))
    mix([.99,.945,.82],np.clip((.067-np.hypot(x+.098,y-.262))*31,0,1))
    tree = materials['AmberIris'].node_tree
    tree.nodes.remove(next(n for n in tree.nodes if n.type=='TEX_IMAGE'))
    swatch('AmberIris',np.dstack([iris,np.ones_like(x)]))
    tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = .34


def crimson_damask():
    """Ruby silk, with couched gold curls at the edges and a tonal lotus repeat."""
    n = 256
    y,x = (np.mgrid[0:n,0:n]+.5)/n
    border = np.minimum(y,1-y)
    a,r = np.arctan2(y-.5,x-.5),np.hypot(y-.5,x-.5)
    def line(z,w=.006):
        return np.exp(-(z/w)**2)
    petal = .204+.078*np.cos(a*8)
    woven = (.811+.071*np.sin(tau*(x*95+y*13))+.066*np.cos(tau*86*y)
             +.058*np.cos(tau*(x*45-y*77)))
    motif = line(r-petal,.011)+line(r-.66*petal)+line(r-.054)+line(r-.317)
    motif += line(np.hypot(.5-abs(x-.5),y-.5)-.143-.034*np.cos(a*54))
    ruby = np.array([.795,.106,.134])*woven[:,:,None]+motif[:,:,None]*[.196,.099,.025]
    filigree = line(border-.025)+line(border-.048,.01)+line(border-.146,.005)
    filigree += line(border-.097-.027*np.sin(tau*x*4),.008)
    filigree += line(np.hypot(x*8%1-.5,(border-.094)*22)-.232,.061)
    silk = ruby + np.clip(filigree[:,:,None],0,1)*([1.,.791,.385]*woven[:,:,None]-ruby)
    swatch('CrimsonDamask',np.dstack([silk,np.ones_like(x)]))


fur_texture()
cornea()
crimson_damask()


def paint(c, factor):
    return tuple(min(1., ((c >> i & 255) / 255.) ** 2.2 * factor) for i in (16, 8, 0)) + (1.,)


def finish(name, single=False):
    """Batch by surface, preserving a single indexed mesh for instanced extras."""
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    palette = (['HorseCoat'] if 'Horse' in name else ['GuardDetail']) if single else sorted(set(ids))
    for label in palette:
        mesh.materials.append(materials[label])
    if len(palette) > 1:
        mesh.polygons.foreach_set('material_index', [palette.index(i) for i in ids])
    mesh.polygons.foreach_set('use_smooth', [True] * len(faces))
    attr = mesh.color_attributes.new('Pigment', 'BYTE_COLOR', 'POINT')
    attr.data.foreach_set('color', [v for color in colors for v in color])
    if seams or {'ChasedGold', 'ScaleGold', 'SimianSkin'} & set(palette):
        uv = mesh.uv_layers.new(name='Woven')
        for loop in mesh.loops:
            x,y,z = vertices[loop.vertex_index]
            uv.data[loop.index].uv = ((x+y*.37)*6.5,(z+y*.28)*6.5)
        for index, values in seams.items():
            for k, coord in zip(mesh.polygons[index].loop_indices, values):
                uv.data[k].uv = coord
        seams.clear()
    mesh.update()
    for items in vertices, colors, faces, ids:
        items.clear()
    return obj


def stitch(rings, c, caps=True):
    n = len(rings[0])
    label = ('Garment' if c == DYE else 'PolishedGold' if c == polished else
             'ScaleGold' if c == scale_gold else 'ChasedGold' if c in
             (gold, bright, bronze, jade, mail, umber, brass, electrum, plum) else 'Brocade')
    last = None
    start = len(vertices)
    if c == DYE:
        mid = rings[len(rings)//2]
        length = sum((V(p[0])-V(q[0])).length for p,q in zip(mid,mid[1:]+mid[:1]))
        repeats = max(1, round(length/.173))
    for i, ring in enumerate(rings):
        k = len(vertices)
        for j, (point, shade) in enumerate(ring):
            x, y, z = point
            vertices.append((x, -z, y))
            if label == 'ChasedGold':
                shade *= .8 + .11*sin(1123*x + 64*y + 51*z) + .08*cos(432*y+31*z)
            colors.append(paint(c, shade))
            if i:
                w = (j + 1) % n
                if c == DYE:
                    u, v = j*repeats/n, (j+1)*repeats/n
                    seams[len(faces)] = [(u,vertices[last+j][2]*6), (v,vertices[last+w][2]*6),
                                         (v,ring[w][0][1]*6), (u,y*6)]
                faces.append((last + j, last + w, k + w, k + j))
                ids.append(label)
        last = k
    if caps:
        faces.extend([tuple(range(start, start+n))[::-1], tuple(range(last, last+n))])
        ids.extend([label, label])


def dress(c, rows, n=16, folds=0, wave=0, x=0, z=0):
    """Loft elliptical sections. Phase drift keeps the pleats off-grid."""
    rings = []
    for i, row in enumerate(rows):
        y, rx, rz, *rest = row
        dx, dz, light = (rest + [0, 0, 1][len(rest):])
        ring = []
        for j in range(n):
            a = tau * j / n
            f = sin(folds*a + y*1.5) + .32 * cos(5*a-y) if folds else 0
            r = 1 + wave*f
            p = x+dx+rx*sin(a)*r, y, z+dz+rz*cos(a)*r
            ring.append((p, light * (1 + f*.20)))
        rings.append(ring)
    stitch(rings, c)


def orb(c, p, r, n=10, k=6):
    if isinstance(r, tuple):
        x, y, z = r
    else:
        x = y = z = r
    profile = []
    for i in range(k+1):
        a = (i/k-.5)*3.05
        profile.append((p[1]+y*sin(a), x*cos(a), z*cos(a), 0, 0, .85+.15*sin(a)))
    dress(c, profile, n, x=p[0], z=p[2])


def stroke(c, path, width, n=7, flat=1, closed=False):
    path = [V(p) for p in path]
    rings = []
    normal = V((1, 0, 0))
    for i, p in enumerate(path):
        d = path[min(i+1, len(path)-1)] - path[max(i-1, 0)]
        d.normalize()
        if abs(normal.dot(d)) > .99:
            normal = V((0, 1, 0)) if abs(d.y) < .95 else V((0, 0, 1))
        b = d.cross(normal).normalized()
        normal = b.cross(d)
        w = width[i] if isinstance(width, list) else width
        ring = []
        for j in range(n):
            a = j*tau/n
            ring.append((p + w*(normal*cos(a) + b*sin(a)*flat), .79+.21*cos(2*a)))
        rings.append(ring)
    if closed:
        rings.append(rings[0])
    stitch(rings, c, not closed)


def loop(c, p, w, h, r, n=18, horizontal=False):
    points = []
    for j in range(n):
        a = j*tau/n
        points.append((p[0]+w*sin(a), p[1] if horizontal else p[1]+h*cos(a),
                       p[2]+h*cos(a) if horizontal else p[2]))
    stroke(c, points, r, 5, closed=True)


def band(c, y, rx, rz, h, x=0, z=0, n=16):
    dress(c, [(y-h/2, rx*.98, rz*.98), (y-h*.32, rx, rz),
              (y+h*.32, rx, rz), (y+h/2, rx*.98, rz*.98)], n, x=x, z=z)


def flower(p, r, color=gold, n=8):
    x, y, z = p
    for i in range(n):
        a = i*tau/n
        stroke(color, [p, (x+r*.6*sin(a), y+r*.6*cos(a), z+.004),
                       (x+r*sin(a), y+r*cos(a), z-.002)], [.002, r*.21, .001], 5)
    orb(jade if color == gold else bright, (x, y, z+.008), .28*r, 8, 4)


def lock(c, p, ctrl, q, width, steps=4):
    """A quadratic hair lock. Three vertices per section, a dark root and a fine tip."""
    path = []
    widths = []
    for i in range(steps+1):
        t = i/steps
        path.append(V(p)*(1-t)**2 + V(ctrl)*(2*t*(1-t)) + V(q)*t*t)
        widths.append(width*(.018+(.76+.35*sin(pi*t))*(1-t**2.3)))
    stroke(c,path,widths,3)


def fur_card(c, p, control, tip, width, across, panel=0, rooted=False, groom=False):
    """Cambered hair card. The strands cover the rolled edges of each neighbour."""
    if rooted:
        control = p.lerp(control,.87)
        tip = p.lerp(tip,.77)
        width *= .91
    axis = V(across).normalized()
    normal = (tip-p).cross(axis).normalized()
    if normal.dot(p-V((0,0,-.027))) < 0:
        normal = -normal
    for i in range(6):
        t = i/5
        mid = p*(1-t)**2 + control*(2*t*(1-t)) + tip*t*t
        half = width*((.41+.53*sin(pi*t)-.38*t*t) if groom else (.63+.4*sin(pi*t)-.23*t))
        for j in range(3):
            pt = mid + axis*((j-1)*half)
            if j==1:
                pt += normal*width*.095
            vertices.append((pt.x,-pt.z,pt.y))
            color = paint(c,(.55+.61*t)*(.88 if j!=1 else 1))
            if groom and not rooted:
                # Fade both edges into adjacent tufts, including when mipmapping
                # collapses many individual strands to a single texel.
                coverage = (1. if j==1 else .08)*sin(pi*t)**.68
                color = color[:3]+(coverage,)
            colors.append(color)
            if i and j:
                k = len(vertices)-1
                v = (i-1)/5
                u = panel*.5+(j-1)*.25
                seams[len(faces)] = [(u,v),(u,t),(u+.25,t),(u+.25,v)]
                faces.append((k-4,k-1,k,k-3))
                ids.append('AuburnRoots' if rooted else 'AuburnFur')


def expression(eyes,tree):
    """Moving globes and two lids per socket. Both lids follow the cornea
    throughout the blink, so the pupil never breaks through the skin.
    """
    for s,origin in eyes:
        resolution = 36
        for i in range(13):
            angle = .003+i*1.524/12
            for j in range(resolution):
                a = j*tau/resolution
                offset = V((sin(angle)*sin(a),sin(angle)*cos(a),cos(angle)))
                x,y,z = origin + .0225*offset
                vertices.append((x,-z,y))
                # Shade the sclera at the canthi and below the upper lid.
                shadow = .94-.65*simian.smooth(-.02,.39,offset.y)
                shadow *= 1-.63*simian.smooth(.32,.82,abs(offset.x))
                colors.append(paint(0xfff2dd,shadow))
            if i:
                for j in range(resolution):
                    k = i*resolution+j
                    next_k = k+1 if j+1<resolution else k+1-resolution
                    face = (next_k-resolution,next_k,k,k-resolution)
                    def eye_uv(q):
                        dx = vertices[q][0]-origin.x
                        dy = vertices[q][2]-origin.y
                        scale = max(.0387,2.04*(dx*dx+dy*dy)**.5)
                        return (.5+dx/scale,.5+dy/scale)
                    seams[len(faces)] = [eye_uv(q) for q in face]
                    faces.append(face)
                    ids.append('AmberIris')
        finish('HeroEye'+('L' if s<0 else 'R'))

    closed = simian.lids((vertices,colors,faces,ids,seams),tree)
    lids = finish('HeroLids')
    lids.shape_key_add(name='Basis')
    blink = lids.shape_key_add(name='Blink')
    for vert,target in zip(blink.data,closed):
        vert.co = target
    blink.value = 0


def portrait():
    """Rebuild the facial surface around a pair of mobile eyelids.
    The ears and nasal relief derive from zhaofengalagong's 悟空高模, CC BY 4.0.
    """
    from mathutils.bvhtree import BVHTree

    bpy.ops.wm.ply_import(filepath=str(root/'blender/wukong-head.ply'), forward_axis='Y', up_axis='Z')
    obj = bpy.context.object
    mesh = obj.data
    tree = BVHTree.FromPolygons([v.co for v in mesh.vertices],
                              [p.vertices[:] for p in mesh.polygons], all_triangles=True)
    simian.skin((vertices,colors,faces,ids,seams),tree)

    # Retain the auricle in the side view. The transition into the temporal
    # bone hides beneath the swept hair and is tinted to the root colour.
    ear = {}
    for poly in mesh.polygons:
        if any(abs(mesh.vertices[i].co.x)<.68 for i in poly.vertices):
            continue
        parts = []
        for i in poly.vertices:
            if i not in ear:
                x,d,h = mesh.vertices[i].co
                ear[i] = len(vertices)
                vertices.append((x*.122,(d-.069)*.116,(h-.126)*.108))
                colors.append(paint(0xd48053,.36+.56*simian.smooth(.70,.94,abs(x))))
            parts.append(ear[i])
        faces.append(tuple(parts))
        ids.append('SimianSkin')

    def anchor(s,u,v):
        x,y,z = simian.face_point(u,v,tree)
        return V((s*x*.001,y*.001,z*.001))

    # Different depths of the mane are drawn from the dark nape toward the
    # illuminated guard hairs. The ears remain visible in profile.
    eyes, cards = [], []
    mane = random.Random(314)
    for layer in range(3):
        count = (43,33,28)[layer]
        for i in range(count):
            a = 1.32+(i+mane.random()*.67)*(tau-2.64)/count
            dx,dz = sin(a),cos(a)
            for row in range(3):
                y = .073-.055*row+mane.uniform(-.028,.018)
                if -.035 < y < .052 and (a<1.88 or a>tau-1.88):
                    continue
                r = .094+.006*layer
                p = V((r*dx,y,(r-.016)*dz-.023))
                w = mane.uniform(.014,.026)
                twist = mane.uniform(-.018,.017)
                bend = V(((.121+.007*layer)*dx+twist, y-.037, (.137+.005*layer)*dz-.024))
                radius = mane.uniform(.119,.153)+layer*.006
                q = V((radius*dx-.42*twist, y-mane.uniform(.089,.121),radius*dz-.068))
                color = mane.choice((0x995027,0x94502b,0xba672c,0xb16330,0xd28244))
                cards.append((color,p,bend,q,w,(dz,.11,-dx),int(layer==2),layer==0))
    orb(0x6c3924,(0,.002,-.038),(.10,.107,.082),30,14)
    orb(0x4b2718,(0,-.056,-.044),(.094,.077,.068),20,10)
    orb(0x572e1d,(0,-.092,.013),(.073,.046,.062),20,10)
    for s in sides:
        # Fill the contour behind the ear before the crescent of hair.
        orb(0x78391d,(s*.083,.001,-.014),(.022,.064,.042),22,14)
        orb(0x873d25,(.089*s,-.009,.001),(.014,.032,.023),20,13)
        orb(0x5d271a,(.101*s,-.01,.003),(.003,.008,.007),12,7)
        stroke(0xcb7147,[(.101*s,.011,.012),(.103*s,.012,-.001),(.104*s,.006,-.006),
               (.105*s,-.003,-.009),(.104*s,-.011,-.007),(.102*s,-.019,.002)],
               [.001,.0024,.003,.003,.002,.0011],8)
        for i in range(46):
            t = (i+mane.random())/46
            p = V((s*(.086+.014*sin(pi*t)),.069-.129*t,-.031-.038*mane.random()))
            ctrl = p+V((.036*s,-.038,-.031))
            q = p+V((s*mane.uniform(.024,.05),-.091,-.085))
            cards.append((mane.choice((0xbc622b,0x934420,0xd17438)),p,ctrl,q,.018,
                          (.09,-.7,.71),int(i%3==0),i%3==1))
        eyes.append((s,V((s*simian.EYE_X,simian.EYE_Y,simian.EYE_Z))*.001))
        # Fine temple hair sweeps toward the ears, then tapers along the jaw.
        for k in range(3):
            for i in range(29):
                t = (i+mane.random()*.88)/29
                u = simian.curve(t,[(0,415),(.32,456),(.60,380),(.8,333),(1,232)])
                p = anchor(s,min(618,u+46*(2-k)+mane.uniform(-26,24)),96+985*t)
                p.z -= .0025-.0016*k
                length = 1-.27*exp(-((t-.48)/.20)**2)
                direction = V((s*(.025-.006*t),.024-.057*t+mane.uniform(-.009,.008),-.052+.006*k))
                direction *= length*mane.uniform(.78,1.23)
                control = p+direction*.48+V((s*.005,.005*cos(i*3.86),.014*length))
                tint = mane.choice((0xcd8036,0xbc7031,0xf6ae53,0xb66732,0xde9643))
                axis = (s*(-.38+1.09*t),.91,-.16)
                cards.append((tint,p,control,p+direction,.011,axis,int(k>0),False))
                if k==2:
                    p = p + V((-s*.002,mane.uniform(-.005,.004),.001))
                    cards.append((0xffcc83,p,p+V((s*.012,.003-.012*t,.005)),
                                  p+direction*.82,.006,axis,1))
        # Curved strands framing the front of the ear and the angle of the jaw.
        for i in range(51):
            t = (i+mane.random())/51
            a = sin(pi*t)
            p = anchor(s,459+75*a+29*cos(i*1.3),125+t*896)
            r = mane.uniform(.72,1.18)
            bend = V((s*.021,(.028-.055*t)*r,-.019))
            end = V((s*.021,(.046-.096*t)*r,-.063))*r
            cards.append((mane.choice((0xb9632c,0x9c5223,0xd77e37,0xe99d55)),p,p+bend,p+end,
                          .014,(s*(t-.45),.9,-.22),int(i%2==1),False))
        fringe = random.Random(348+s)
        for i in range(42):
            t = (i+fringe.random())/42
            u = pi*t
            p = V((s*.095,.003+.052*cos(u),-.008-.031*sin(u)))
            c = p + V((s*.017,.009*cos(u)-.007,-.019))
            q = p + V((s*fringe.uniform(.007,.029),-.021-.033*t,-.053))
            cards.append((fringe.choice((0x803519,0x9d522a,0xc57731)),p,c,q,.013,(s*.47,.71,-.4),i%2))
        for i in range(37):
            t = (i+mane.random())/37
            p = V((s*(.047+.041*t),-.079+.046*t,.068-.062*t))
            ctrl = p+V((.021*s,-.027,.002))
            q = p+V((s*(.014+.004*t),-.046,-.057))
            cards.append((mane.choice((0xba6a30,0x91441f,0xd38a48)),p,ctrl,q,.014,
                          (s*.71,.7,-.46),int(i%3==0),False))
    for k in range(2):
        for i in range(29):
            t = (i+mane.random()*.8)/14.5-1
            p = anchor(-1 if t<0 else 1,260*abs(t),1125-60*k-41*abs(t)+mane.uniform(-12,15))
            direction = V((.014*t+.003*sin(i),-.028+abs(t)*.007,-.029+.008*k))
            q = p+direction*mane.uniform(.84,1.23)
            control = p+direction*.48+V((.004*t,.002,.013))
            color = mane.choice((0xda8c46,0xc77737,0xe39b54,0xc18144,0xfec887))
            cards.append((color,p,control,q,.011,(1,.52*t,-.27*t),1,False))
    bpy.data.objects.remove(obj,do_unlink=True)
    bpy.data.meshes.remove(mesh)
    band(plum,.092,.119,.125,.057)
    phoenix_crown()
    for s in sides:
        for i in range(4):
            stroke(gold, [(s*.067,.085,.032),(s*.121,.108+i*.017,.018),
                   (s*(.235-i*.023),.138+i*.029,-.028)],[.017,.016,.0008],6)
    diadem()
    finish('FaceSimian')
    for args in cards:
        fur_card(*args,groom=True)
    # Keep the normals of neighbouring hair cards close to the envelope of
    # the cranium to prevent alternating bright and black ribbons in rim light.
    coat = finish('SimianFur').data
    # Tuck the roots into the circlet, including their edge vertices.
    for vert in coat.vertices:
        x,y,h = vert.co
        radius = ((x/.112)**2 + (y/.116)**2)**.5
        if h>.038 and radius>1:
            shrink = 1-(1-1/radius)*simian.smooth(.038,.060,h)
            vert.co = x*shrink,y*shrink,h
    coat.update()
    normals = []
    for vert in coat.vertices:
        n = (vert.co - V((0,.021,.0))).normalized()
        if n.dot(vert.normal)<0:
            n.negate()
        normals.append(vert.normal.lerp(n,.75).normalized()[:])
    coat.normals_split_custom_set_from_vertices(normals)
    expression(eyes,tree)


def diadem():
    for y in (.067, .116):
        band(bright, y, .125, .132, .013)
    for s in sides:
        flower((0, .082, s*.133), .048)
        orb(jade, (0, .082, s*.149), .018)



def phoenix_crown():
    band(plum,.122,.109,.110,.061,n=28)
    band(gold,.144,.104,.105,.019,n=28)
    orb(plum,(0,.15,0),(.089,.037,.088),20,8)
    orb(jade,(0,.187,0),(.023,.035,.023))
    for i in range(20):
        a = tau*i/20
        x,z = sin(a),cos(a)
        orb(gold if i%2 else bright,(x*.122,.093,z*.128),(.009,.009,.009),7,4)
        lock(gold,(x*.079,.109,z*.082),(x*.143,.164,z*.132),
             (x*.106,.187+.035*(i%2),z*.105),.017)
    for s in sides:
        loop(bright, (0,.091,.140*s),.042,.044,.004,24)
        # Cloud scrolls around the central jewel.
        for k in sides:
            points = []
            for i in range(17):
                a = tau*i/11
                r = .031*(1-i/21)
                x = .075 + r*sin(a)
                points.append((k*x,.091+r*cos(a),s*(.133-.63*x*x/.125)))
            stroke(bright,points,.0035,5)
            for i in range(4):
                lock(bright,(k*.075,.093,s*.035),(k*.145,.113+i*.023,s*.06),
                     (k*(.235-i*.023),.138+i*.029,-.027),.004)
        stroke(gold,[(s*.106,.069,.046),(s*.121,.019,.055),(s*.104,-.058,.059)],
               [.009,.006,.004])
        orb(jade,(s*.104,-.057,.059),(.009,.017,.009))
        for i in range(4):
            lock(wine,(s*.104,-.071,.059),(s*.111,-.096,.071),
                 (s*(.121+i*.006),-.147+.009*i,.063),.004)


def court_face(kind):
    """A continuous cheek, nose, socket and jaw surface. The same height field
    anchors the eye rims, mouth and overlying silks, even in a profile view.
    """
    sage = kind=='Sage'
    locks = random.Random(455 if sage else 888)
    sections = [(-.116,.014,.072,.044),(-.106,.042,.081,.03),
                (-.087,.063,.084,.017),(-.056,.079,.087,.006),
                (-.03,.091,.09,0),(.006,.09,.089,0),(.04,.093,.094,0),
                (.068,.091,.095,0),(.101,.071,.073,0),(.12,.02,.048,0)]
    def profile(y):
        # Hermite interpolation preserves the round cheek-to-jaw transition.
        for i,((h,r,f,c),(h2,r2,f2,c2)) in enumerate(zip(sections,sections[1:])):
            if y<=h2:
                t = (y-h)/(h2-h)
                prev = sections[max(0,i-1)]
                nxt = sections[min(len(sections)-1,i+2)]
                def blend(a,b,index):
                    start = (b-prev[index])/(h2-prev[0])
                    end = (nxt[index]-a)/(nxt[0]-h)
                    return a+(b-a)*t*t*(3-2*t)+(h2-h)*t*(1-t)*((1-t)*start-t*end)
                return (blend(r,r2,1)*(1.03 if sage else .961),blend(f,f2,2),blend(c,c2,3))
        return sections[-1][1:]

    def relief(x,y):
        u = abs(x)
        def patch(a,b,w,h):
            return exp(-((u-a)/w)**2-((y-b)/h)**2)
        socket = patch(.034,0,.022,.014)
        bag = patch(.034,-.012,.023,.007)
        brow = patch(.033,.017,.03,.009)
        cheek = patch(.052,-.027,.026,.024)
        ala = patch(.012,-.041,.007,.005)
        nose = patch(0,-.036,.012,.01)
        lip = patch(0,-.064,.026,.011)
        smile = patch(.019-.40*(y+.042),-.055,.003,.017)
        crease = patch(.032,-.017+.20*(u-.033),.022,.002)
        d = .011*patch(0,-.016,.011,.039)+.012*nose+.008*ala
        d -= .005*socket+.002*bag
        d += .002*cheek + .003*brow+.004*lip
        d += .0018*patch(.004,-.053,.002,.008)-.001*patch(0,-.078,.013,.003)
        if sage:
            d += .005*nose+.003*bag-.0027*smile-.0016*crease
        warm = .39*cheek+.23*nose+.32*ala
        shade = .98-.61*socket-.13*bag-.17*ala-.28*patch(0,-.046,.014,.004)
        shade -= .11*lip+.28*patch(.041,.065,.047,.011)
        if sage:
            shade -= .32*smile+.31*crease+.21*bag+.17*patch(.056,.003,.013,.02)
            shade -= .114*patch(.02,.042,.047,.012)*(.5+.5*cos(814*y+2*sin(61*x)))
            shade -= .47*patch(.057,-.074,.032,.036)
        else:
            shade -= .22*patch(.049,.008,.019,.008)
        return d,shade,warm

    def surface(x,y):
        r,f,c = profile(y)
        return c+(f-c)*max(0.,1-(x/r)**2)**.5+relief(x,y)[0]

    def point(x,y,z=0):
        return V((x,y,surface(x,y)+z))

    ys = [-.116,-.111,-.105,-.098,-.091,-.086,-.08]
    ys += [i*.0025 for i in range(-31,10)]
    ys += [.029,.035,.039,.042,.045,.049,.053,.058,.065,.074,.085,.102,.12]
    n = 50
    for i,y in enumerate(ys):
        r,f,c = profile(y)
        for j in range(n):
            a = tau*j/n
            a -= .615*sin(a)
            x = r*sin(a)
            d,shade,warm = relief(x,y)
            z = c+(f-c)*cos(a)+d if cos(a)>0 else c+f*cos(a)
            shade *= .81+.19*cos(a)
            if y<-.08:
                shade *= max(.44,1+(y+.08)*16)
            tint = paint(0xe3ad89 if sage else 0xf7c9b0,shade)
            vertices.append((x,-z,y))
            colors.append((tint[0],tint[1]*(1-warm*.64),tint[2]*(1-warm*.43),1))
            if i:
                k = i*n+j
                q = i*n+(j+1)%n
                faces.append((k-n,q-n,q,k))
                ids.append('SimianSkin')

    def canthus(t):
        return -.002+t*(.0012 if sage else .0025)
    def eye(t,side):
        return canthus(t)+side*(1-t*t)**.81*((.0053 if sage else .0069) if side==1 else .0042)

    base = 0xb5a993 if sage else 0x22191d
    orb(base, (0,.03,-.046),(.103,.116,.084),20,11)
    orb(base, (0,.091,-.018),(.101,.056,.094),24,10)
    for s in sides:
        orb(0xe1a684,(s*.089,-.016,.001),(.017,.032,.015))
        orb(0xc77b5f,(s*.095,-.014,.01),(.007,.019,.004),9,5)
        stroke(0xe0a27c,[(s*.092,-.021,.015),(s*.098,-.013,.016),
               (s*.096,0,.014),(s*.09,.004,.01)],[.002,.003,.003,.001],6)
        if not sage:
            orb(jade,(s*.096,-.044,.011),.006)
            stroke(gold,[(s*.096,-.046,.011),(s*.101,-.092,.02)],.001,5)
            orb(bright,(s*.101,-.093,.02),(.005,.009,.005))
            orb(jade,(s*.101,-.106,.02),(.005,.012,.005))
        x = s*.0097
        orb(0x7d3527,point(x,-.044,.0004),(.0033,.00125,.0011),9,4)
        for j in range(3 if sage else 1):
            brow = []
            for i in range(12):
                t = i/11
                y = (.017 if sage else .015)+.008*sin(2.64*t)-.003*t+j*.0025
                brow.append(point(s*(.013+.053*t),y,.0015+.0003*j))
            stroke((0xcfbda2,0xf7efdc,0xede1c8)[j] if sage else 0x47221d,brow,
                   [.0003+(.0021 if sage else .0018)*sin(pi*i/11)**.55 for i in range(12)],5,.67)
        # Stationary dark irises clipped to an almond contour.
        for row in range(6):
            for j in range(19):
                t = j/9-1
                x = s*(.034+.020*t)
                y = eye(t,-1)+(eye(t,1)-eye(t,-1))*row/5
                pt = point(x,y,.00053+.00127*(1-t*t))
                vertices.append((x,-pt.z,y))
                colors.append(paint(0xd8c2ae if sage else 0xeee0cc,1-.19*row/5))
                if row and j:
                    k = len(vertices)-1
                    f = (k-20,k-19,k,k-1)
                    if s<0:
                        f = f[::-1]
                    seams[len(faces)] = [(.5+(vertices[q][0]-.0335*s)/.029,
                                         .5+(vertices[q][2]+.002)/.029) for q in f]
                    faces.append(f)
                    ids.append('CourtIris')

        for i in range(35):
            t = i/34
            x = s*(.002+.075*t)
            y = .069-.03*t+.008*sin(t*4)
            p = point(x,y,-.005)
            ctrl = V((s*(.056+.059*t),.118-.068*t,.122-.044*t))
            q = V((s*(.083+.018*t),.109-.154*t,.001+.018*t))
            tint = locks.choice((0xe7edfc,0xffffff,0xc6d1db)) if sage else locks.choice((0x261e25,0x463335,0x342628))
            fur_card(tint,p,ctrl,q,.012,(s,.77,0),i%2)
        for i in range(27):
            t = (i+locks.random())/27
            p = V((s*.081*t,.056-.019*t,.088-.017*t))
            ctrl = V((s*(.041+.087*t),.165-.069*t,.158-.067*t))
            q = V((s*(.04+.052*t),.157-.177*t,-.069))
            fur_card(0xf7faff if sage else 0x493937,p,ctrl,q,.025,(s,-.62,0),i%2)
        for i in range(18):
            t = i/17
            p = V((s*.081,.092,.041-.066*t))
            ctrl = V((s*.116,.016,.02-.071*t))
            q = V((s*.081,-.068,-.006-.066*t))
            fur_card(0xedf6ff if sage else 0x38232a,p,ctrl,q,.017,(.12,0,1),0)

    if sage:
        # The taper is gathered below the chin before falling onto the chest.
        rings = []
        for i in range(15):
            t = i/14
            w = .068*(1-t**1.87)+.002
            ring = []
            for j in range(28):
                a = j*tau/28
                x = w*sin(a)+.014*sin(5*t)*t
                z = .049+.16*t+.037*cos(a)*(1-t*t)+.003*sin(9*a+3*t)-.026*(1-t)**4
                y = -.085-.348*t+.037*t*sin(a)**2
                ring.append(((x,y,z),.65+.158*cos(a)+.09*cos(9*a+3*t)))
            rings.append(ring)
        stitch(rings[::-1],0xd5d1c7)
        for i in range(63):
            t = (i+locks.random())/32-1
            p = point(.064*t,-.078+.046*t*t,-.002)
            ctrl = V((.098*t+.011*sin(i),-.233,.189-.055*t*t))
            q = V((t*.039+.019*sin(5*t),-.46+.118*t*t+locks.uniform(-.018,.034),.221+.012*sin(i)))
            fur_card(locks.choice((0xf3faff,0xe6ecff,0xffffff)),p,ctrl,q,.024,(1,.12*t,-.31*t),i%2)
        for i in range(18):
            t = i/8.5-1
            p = point(.037*t,-.073+.004*sin(i),-.002)
            ctrl = V((.045*t,-.109,.117))
            q = V((t*.052+.009*sin(i),-.233+.023*t*t,.158))
            fur_card(0xeaf4ff,p,ctrl,q,.012,(1,.16*t,-.12*t),i%2)
        for s in sides:
            for i in range(15):
                t = i/14
                p = point(s*(.001+.023*t),-.049-.003*t,-.001)
                ctrl = V((s*(.043+.023*t),-.062,.117))
                q = V((s*(.035+.032*t),-.159-.071*t,.143))
                fur_card(0xfaffff,p,ctrl,q,.012,(s*.56,.85,0),i%2)
            for i in range(10):
                p = point(s*(.01+i*.004),.018+.003*sin(i*.34),.001)
                fur_card(0xf4fbff,p,p+V((s*.016,.01,.004)),p+V((s*.031,.006,-.009)),
                         .008,(0,1,0),i%2)

    return point,eye,canthus


def expression_mesh(kind,point,eye,canthus):
    """Only the rims of the eyes and the lips require per-frame deformation."""
    closed = []
    speaking = []
    sage = kind=='Sage'
    def row(s,width,first):
        if first:
            return
        for j in range(1,width):
            k = len(vertices)-width+j
            f = (k-width-1,k-width,k,k-1)
            faces.append(f if s>0 else f[::-1])
            ids.append('Brocade')

    for s in sides:
        for side in sides:
            colorset = [0x23151a if side>0 else 0x8b5143,
                        0x422120 if side>0 else 0xb47563,
                        0xaa664f if sage else 0xdd9983,0xc18561 if sage else 0xeba586]
            for i,amount in enumerate((0,.0008,.002,.0045)):
                for j in range(19):
                    t = j/9-1
                    x = s*(.034+.020*t)
                    height = eye(t,side)
                    yy = height+amount*side
                    yb = canthus(t)-.001*(1-t*t)
                    yb += (height-canthus(t)+.001*(1-t*t))*i/3+amount*side
                    def rim(y):
                        pt = point(x,y,.00081+.00158*(1-t*t)-.0032*(i/3)**3)
                        return pt.x,-pt.z,y
                    vertices.append(rim(yy))
                    closed.append(rim(yb))
                    speaking.append(rim(yy))
                    colors.append(paint(colorset[i],1-.22*t*t))
                row(s*side,19,i==0)

    for i,(dy,travel,color) in enumerate([
            (-.007,-.004,0xba6556 if not sage else 0x915546),(-.004,-.006,0xe68176 if not sage else 0xb46d5e),
            (-.0004,-.008,0x61231d),(.0004,0,0x56211d),
            (.0032,.0007,0xb93341 if not sage else 0x884537),(.005,0,0xc04c52 if not sage else 0x9d5841)]):
        for j in range(19):
            t = j/9-1
            h = 1-t*t
            y = -.065+dy*h+.0012*sin(abs(t)*5)*h+.0033*t*t
            p = point(.024*t,y,.0006+.0034*h)
            pos = (p.x,-p.z,p.y)
            vertices.append(pos)
            closed.append(pos)
            speaking.append((p.x,-p.z,p.y+travel*h))
            colors.append(paint(color,.81+.13*h))
        row(1,19,i==0)
    obj = finish('Expression'+kind)
    obj.shape_key_add(name='Basis')
    for name,poses in [('Blink',closed),('Speak',speaking)]:
        key = obj.shape_key_add(name=name,from_mix=False)
        for v,co in zip(key.data,poses):
            v.co = co
        key.value = 0


def face(kind):
    """Head origin at eye level, +Z faces the player in a conversation."""
    child = kind in ('Bun', 'Rabbit')
    lady = kind in ('Lady', 'Rabbit', 'Queen')
    if kind == 'Simian':
        portrait()
        return
    old = kind in ('Sage', 'Elder')
    beard = snow if old else hair
    flesh = 0xf0c3ae if lady else skin
    refined = kind in ('Sage','Lady')
    if refined:
        rig = court_face(kind)
    else:
        dress(flesh, [(-.116, .021, .024, 0, .047, .63), (-.105, .044, .049, 0, .031, .82),
                      (-.083, .064 if lady else .072, .069, 0, .013), (-.057, .080, .079, 0, .008),
                      (-.029, .092, .089), (-.007, .090, .087, 0, 0, .80), (.014, .089, .087, 0, 0, .82),
                      (.032, .095, .097), (.064, .092, .095, 0, 0, .88), (.105, .065, .068, 0, 0, .58),
                      (.120, .018, .026)], 32)
        orb(beard, (0, .032, -.045), (.106, .115, .085), 14, 8)
        orb(beard, (0, .092, -.006), (.102, .061, .104), 16, 7)
        for s in sides:
            orb(flesh, (s*.091, -.016, 0), (.018, .032, .018))
            orb(cheek, (s*.096, -.013, .013), (.011, .021, .008), 8, 4)
            if lady:
                orb(jade, (s*.098, -.052, .004), .008)
                stroke(gold, [(s*.098, -.052, .004), (s*.104, -.105, .01)], .0017, 4)
                orb(bright, (s*.104, -.108, .01), (.004, .012, .004), 6, 4)
            # Almond-shaped eye, iris, lash taper, catchlight and swept brow.
            stroke(0xeee1d5, [(s*.017,-.004,.086),(s*.033,-.003,.082),
                               (s*.044,-.002,.078),(s*.056,.001,.069)],
                   [.002,.0076,.006,.002], 8)
            orb(ink, (s*.036, -.003, .087), (.0068, .0069, .0037), 9, 5)
            orb(silk, (s*.033, 0, .090), .0019, 5, 3)
            stroke(ink, [(s*.015, -.004, .086), (s*.027, .003, .088), (s*.037, .0045, .085),
                         (s*.047, .004, .08), (s*.065, .007, .068)], [.001, .0019, .002, .0026, .0005], 5)
            stroke(cheek, [(s*.015,-.005,.086),(s*.032,-.011,.084),(s*.044,-.009,.078),
                           (s*.059,.001,.068)], [.0004,.0013,.0013,.0004], 5)
            brow = .026 if old else .02 if lady or child else .012
            stroke(beard, [(s*.014, brow, .092), (s*.03, .024, .092), (s*.048, .027, .082),
                           (s*.074, .021, .063)], [.002, .004 if lady else .006, .004, .0004], 6)
            stroke(beard, [(s*.045, .105, .045), (s*.078, .065, .045), (s*.087, .037, .032),
                           (s*.085, -.033, .033)], [.046, .023, .014, .003], 8)
            for i in range(6):
                d = i*.006
                stroke((0xbfae91 if old else 0x3d2c27) if i%2 else beard,
                       [(s*.003, .084+d, .082-d*.6), (s*.029, .072+d, .094-d*.49),
                        (s*.066,.063+d,.071-d*.42), (s*.091, .031+d, .034-d*.31),
                        (s*.088,-.054+d,.014-d*.39)], [.002, .007, .008, .005, .0006], 5)
        dress(flesh, [(-.05,.004,.004,0,.09,.61),(-.044,.016,.018,0,.087,.82),
              (-.037,.014,.021,0,.09),(-.024,.009,.015,0,.087),(.008,.011,.012,0,.08),
              (.028,.019,.008,0,.079,.79)], 12)
        for s in sides:
            orb(flesh, (s*.011, -.041, .095), (.008, .0068, .007), 8, 4)
            orb(0x8c4233, (s*.010, -.045, .100), (.0048, .002, .002), 6, 3)
        lip = .089
        for dy, width, color in [(-.004,.0045,0xcb665b if lady else 0xb05b4a),
                                 (.001,.0035,0xa5312a if lady else 0x933b32)]:
            stroke(color, [(-.027,-.063,lip-.006),(-.011,-.063+dy,lip), (0,-.065+dy,lip),
                   (.011,-.063+dy,lip),(.027,-.063,lip-.006)], [.0004,width,width*.88,width,.0004])
        if kind in ('Sage', 'Elder', 'Emperor', 'Guard', 'Star', 'Official'):
            length = .36 if old else .23 if kind in ('Guard', 'Emperor') else .13
            for i in range(-6, 7):
                t = i / 6
                stroke(beard, [(.060*t, -.092, .066-.025*t*t), (.077*t, -.130, .090-.044*t*t),
                              (.052*t, -.093-length*.64, .149-.026*t*t),
                              (.048*t+.025*sin(3*t), -.102-length*(1-.33*t*t), .188)],
                       [.009, .021, .015, .001], 6)
            if old:
                for j in range(27):
                    t = 2*j/26-1
                    lock((0xbcaa8b,0xfff6db,0xd4c9b4)[j%3],(.06*t,-.084,.078-.027*t*t),
                         (.11*t,-.179,.171-.035*t*t),
                         (.056*t+.036*sin(4*t),-.448+.106*t*t+.018*sin(j),.198+.012*sin(j)),.0038,6)
            for s in sides:
                stroke(beard, [(0, -.052, .091), (s*.028, -.057, .093), (s*.048, -.086, .092),
                               (s*.064, -.19, .117)], [.003, .010, .012, .001])
    if lady:
        orb(0xc32924, (0, .047, .094), (.003, .008, .003))
        if refined:
            for side in sides:
                lock(0xa52228,(0,.041,.095),(side*.007,.046,.096),
                     (side*.009,.053,.095),.0025)
                orb(bright,(side*.006,.055,.095),.0013,5,4)
        for s in sides:
            stroke(hair, [(s*.060, .098, -.070), (s*.104, .021, -.085),
                          (s*.095, -.163, -.119), (s*.121, -.45, -.16),
                          (s*.100, -.69, -.205)], [.055, .044, .037, .021, .0006], 9)
            for r in (.053, .038):
                loop(hair, (s*.071, .145, -.052), r, .080, .016)
            flower((s*.09, .111, .042), .034)
            stroke(gold, [(s*.042, .112, .024), (s*.168, .186, -.012)], .0035)
            orb(jade, (s*.168, .186, -.012), .009)
        if kind == 'Queen':
            for i in range(-4, 5):
                stroke(gold, [(i*.019, .079, .068), (i*.026, .168, .044),
                              (i*.044, .247-abs(i)*.018, .021)], [.013, .023, .001])
            flower((0, .162, .079), .048)
    if child:
        for s in sides:
            if kind == 'Rabbit':
                orb(snow, (s*.058, .186, 0), (.036, .12, .029))
                orb(0xf0aeae, (s*.058, .191, .020), (.021, .092, .014))
            else:
                orb(hair, (s*.081, .117, .004), .052)
                band(vermilion, .107, .055, .055, .017, x=s*.081, n=10)
    if kind == 'Emperor':
        band(ink, .151, .091, .112, .117)
        # 十二旒，前后各十二串珠
        for h, c in [(.200, gold), (.211, ink)]:
            dress(c, [(h, .185, .255), (h+.012, .185, .255)], 4)
        for s in sides:
            for i in range(12):
                x = .018*(i-5.5)
                z = s*(.246-abs(x)*1.38)
                stroke(gold, [(x, .20, z), (x, .018, z)], .0017, 4)
                for j in range(5):
                    orb(jade if j%2 else bright, (x, .018+j*.036, z), .0055, 4, 3)
    if kind in ('Sage', 'Star', 'Official', 'Labourer'):
        orb(beard, (0, .144, -.032), (.060, .053, .065))
        band(gold if kind!='Labourer' else wine, .12, .066, .071, .028, z=-.032)
        if kind != 'Labourer':
            for j in range(9):
                a = tau*j/9
                stroke(gold, [(.066*sin(a), .110, .068*cos(a)-.025),
                       (.060*sin(a), .165, .054*cos(a)-.025), (.046*sin(a), .205, .048*cos(a)-.025)],
                       [.015, .021, .001], 6)
            orb(jade, (0, .203, -.025), .032)
            if refined:
                stroke(brass,[(-.107,.153,.022),(.111,.153,.02)],.0034)
                for side in sides:
                    orb(jade,(.107*side,.153,.021),.009,9,5)
                    stroke(brass,[(.066*side,.117,.044),(.049*side,.123,.079),
                           (0,.118,.091)],.003,6)
                flower((0,.119,.093),.021,gold,7)
            if kind == 'Star':
                flower((0, .17, .063), .061, bright, 5)
    if kind == 'Guard':
        dress(mail, [(.033, .117, .136), (.09, .126, .128), (.155, .093, .09),
                     (.185, .034, .030), (.217, .017, .016)])
        band(gold, .042, .128, .142, .021)
        stroke(vermilion, [(0, .17, 0), (0, .252, -.031), (0, .26, -.131), (0, .19, -.24),
                            (0, .087, -.249)], [.013, .033, .036, .023, .002])
        for s in sides:
            stroke(gold, [(s*.082, .052, .042), (s*.129, .096, .012), (s*.187, .207, -.032)],
                   [.032, .029, .001])
        diadem()
    finish('Face'+kind)
    if refined:
        expression_mesh(kind,*rig)


def hand(s, p, open_hand, skin=skin):
    x, y, z = p
    orb(skin, p, (.037, .055, .044))
    for i in range(4):
        a = i*.016-.024
        if open_hand:
            stroke(skin, [(x+a, y, z+.012), (x+a, y-.008, z+.062),
                          (x+a*.85, y+.006, z+.103-abs(a)*.8)], [.011, .010, .005], 5)
        else:
            stroke(skin, [(x+.02*s, y+a, z), (x+.035*s, y+a, z+.038),
                          (x+.022*s, y+a, z+.061), (x-.016*s, y+a, z+.051)],
                   [.012, .011, .009, .006], 6)
    stroke(skin, [(x-s*.017, y+.018, z), (x-s*.036, y+.021, z+.025),
                 (x-s*.023, y+.027, z+.039)], [.016, .014, .008])


def collar():
    dress(skin, [(1.301, .092, .082, 0, 0, .46), (1.405, .057, .058, 0, 0, .63),
                 (1.495, .064, .059, 0, 0, .79)])
    for s in sides:
        stroke(silk, [(s*.094, 1.401, -.044), (s*.105, 1.38, .053),
                      (s*.068, 1.301, .112), (-s*.032, 1.14, .117)],
               [.041, .033, .026, .021], flat=.45)


def robe(lady=False, short=False):
    collar()
    hem = .010 if not short else .39
    radius = .310 if lady else .258 if short else .353
    if short:
        for s in sides:
            dress(ink, [(.01, .066, .135, .146*s, .044), (.093, .061, .086, .145*s, .023),
                         (.24, .051, .073, .141*s), (.36, .086, .092, .135*s),
                         (.64, .108, .104, .112*s)], 14, 5, .04)
    # Train, pleats, silk piping and two embroidered facings over the skirt.
    waist = .139 if lady else .166
    y0 = 1.066 if lady else .923
    dress(DYE, [(hem, radius, radius*.95, 0, -.027, .67),
                (hem+.058, radius*.97, radius*.928, 0, -.023),
                (hem+.163, radius*.881, radius*.82, 0, -.018),
                ((hem+y0)*.5, radius*.72, radius*.694, 0, -.012),
                (y0-.119, waist*1.16, waist*.93), (y0, waist, waist*.79, 0, 0, .48)],
          48, 14, .073)
    for dy, c, h in ((.011, silk, .015), (.044, gold, .007), (.074, gold, .004)):
        rr = radius*(1.019-dy*.49)
        dress(c, [(hem+dy, rr, rr*.95, 0, -.026),
                  (hem+dy+h, rr*.994, rr*.945, 0, -.026)], 48, 14, .073)
    for s in sides:
        stroke(ink if not lady else silk, [(s*.026, y0, waist*.82),
               (s*.054, (hem+y0)*.5, radius*.70), (s*.073, hem+.08, radius*.91)],
               [.028, .044, .055], 8, .23)
        stroke(gold, [(s*.032, y0, waist*.88), (s*.058, (hem+y0)*.5, radius*.75),
                       (s*.085, hem+.08, radius*.96)], [.004, .006, .005], 5)
        if not short:
            for i in range(3):
                flower((s*(.076-.004*i), hem+.166+i*.135, radius*(.88-i*.053)), .026, gold, 5)
            # Dangling cords end in jade pendants suspended from the belt.
            stroke(gold, [(s*.116,y0,.12),(s*.162,y0-.179,.133),
                          (s*.176,y0-.337,.166)], [.006,.005,.005], 5)
            loop(jade, (s*.176, y0-.345, .166), .023,.026,.008,12)
            stroke(wine, [(s*.176,y0-.364,.166),(s*.177,y0-.401,.172),
                         (s*.196,y0-.485,.191)],[.004,.011,.018])
    dress(DYE, [(y0-.024, waist*1.01, waist*.81), (y0+.04, waist, waist*.78, 0, 0, .52),
                (1.175, .168 if lady else .192, .119), (1.264, .193, .134),
                (1.336, .207, .108), (1.368, .139, .085), (1.396, .084, .069)], 24, 7, .048)
    for s in sides:
        stroke(silk if not lady else jade, [(s*.078, 1.397, -.033), (s*.113, 1.354, .079),
                      (s*.086, 1.291, .124), (s*.028, 1.207, .131), (-s*.067, 1.048, .13)],
               [.031, .032, .028, .027, .014], 8, .45)
        stroke(gold, [(s*.128, 1.354, .092), (s*.106, 1.292, .13),
               (s*.042, 1.21, .138), (-s*.056, 1.043, .129)], .005)
        # Long hanging sleeve, bordered in ivory and gilt-thread, with gathered shoulder.
        hang = .796 if short else .573 if lady else .664
        dress(DYE, [(hang, .08, .118, s*.30, .093, .54),
                    (hang+.092, .094, .123, s*.309, .083), (.93, .107, .156, s*.299, .093),
                    (1.007, .092, .132, s*.286, .071), (1.115, .086, .095, s*.268, .034),
                    (1.258, .086, .083, s*.224), (1.34, .078, .077, s*.198),
                    (1.376, .026, .046, s*.176)], 20, 6, .052)
        dress(silk, [(hang+.023, .089, .125, s*.303, .092),
                     (hang+.066, .096, .129, s*.307, .086)], 20, 6, .052)
        for i in range(2):
            y = hang+.023+i*.043
            band(gold, y, .094+i*.004, .133, .011, .306*s, .088)
        # Raised left sleeve tucks across the waist.
        if s < 0:
            stroke(DYE, [(-.279, .962, .075),(-.26,1.048,.166),(-.197,1.075,.187),(-.137,1.097,.201)],
                   [.11,.116,.107,.089],12)
            stroke(silk,[(-.167,1.087,.197),(-.095,1.112,.209)], [.086,.064],10)
            stroke(gold,[(-.158,1.09,.199),(-.146,1.095,.201)], [.092,.092],10)
            # Curl the fingers across the front of the sash or gathered beard.
            stroke(skin,[(-.117,1.116,.208),(-.078,1.119,.235),(-.051,1.119,.25)],
                   [.032,.035,.031],10,.76)
            orb(skin,(-.055,1.119,.244),(.042,.034,.023),12,7)
            for j in range(4):
                y = 1.095+j*.016
                x = (.011,.023,.032,.026)[j]
                stroke(0xe8ad87,[(-.061,y,.252),(-.032,y,.259),
                       (-.013,y+.005,.258),(x-.012,y+.008,.247),(x,y+.012,.236)],
                       [.011,.0096,.0084,.0078,.0056],7)
                orb(0xf3c6ae,(x-.007,y+.012,.247),(.0055,.004,.002),6,4)
            stroke(skin,[(-.081,1.128,.23),(-.054,1.148,.232),
                   (-.031,1.162,.223),(-.012,1.165,.216)],[.015,.013,.011,.007],8)
            stroke(gold,[(-.124,1.102,.205),(-.116,1.104,.206)],[.077,.075],14)
        else:
            stroke(silk, [(s*.304, .95, .060), (s*.298, .99, .195), (s*.29, .995, .242)],
                   [.097, .074, .054], 10)
            loop(gold, (s*.289, .994, .241), .051, .054, .006, 12)
            hand(s, (s*.29, .994, .267), True)
        flower((s*.227,1.27,.09),.039,bright,6)
        stroke(gold,[(s*.147,1.321,.082),(s*.21,1.231,.109),
                      (s*.259,1.195,.107),(s*.286,1.138,.113)], [.003,.005,.004,.003],5)
        if not short:
            for j in range(2):
                stroke(gold,[(s*(.231+.018*j),.96,.219),
                         (s*(.248+.024*j),.80,.215),(s*(.258+.021*j),hang+.106,.223)],
                       [.002,.004,.002],5)
    if lady or short:
        flower((0,1.319,.134),.052,gold,10)
        loop(bright,(0,1.319,.135),.058,.058,.004)
    band(wine if lady else ink, y0, waist*1.11, waist*.93, .102)
    for dy in (-.047, .047):
        band(gold, y0+dy, waist*1.118, waist*.94, .011)
    for i in range(12):
        a = tau*i/12
        orb(jade, (waist*1.114*sin(a), y0, waist*.93*cos(a)), (.015, .021, .014), 8, 4)
    flower((0, y0, waist*.975), .052)
    if lady:
        for s in sides:
            stroke(silk, [(s*.113, 1.346, -.054), (s*.33, 1.176, -.088),
                          (s*.396, .968, -.015), (s*.456, .818, .141),
                          (s*.448, .74, .349), (s*.388, .824, .401),
                          (s*.316, 1, .181)], [.052, .046, .045, .051, .036, .035, .041], 8, .38)
    finish('Costume' + ('Maid' if lady else 'Page' if short else 'Immortal'))


def armor_leg(s, hero):
    # Quilted breeches, layered greaves, decorated boot uppers, upturned toes.
    x = s*.165
    dress(ink, [(.304, .077, .083, x), (.451, .086, .095, x, .026),
                (.49, .106, .114, x, .03), (.61, .112, .116, x*.86),
                (.718, .118, .118, x*.66), (.851, .096, .102, x*.52)], 16, 5, .061)
    dress(mail, [(.119, .072, .074, x), (.207, .064, .074, x),
                 (.316, .082, .087, x), (.393, .089, .095, x, .012)], 12)
    for i in range(4):
        y = .168+.067*i
        band(bronze if i%2 else gold, y, .074+.007*i, .079+.008*i, .026, x, .004)
    for k in sides:
        stroke(gold, [(x+k*.031, .12, .061), (x+k*.039, .27, .076),
                       (x+k*.048, .36, .09)], [.006, .009, .011])
    orb(gold, (x, .414, .089), (.101, .092, .045), 10, 6)
    if hero:
        flower((x, .408, .128), .066, bronze, 6)
        for j in range(4):
            y = .171+.067*j
            loop(bright,(x,y+.013,.004),.075+.007*j,.081+.008*j,.004,12,True)
        for k in sides:
            lock(brass,(x+k*.05,.112,-.046),(x+k*.023,.164,-.18),(x+k*.036,.23,-.166),.016)
            lock(gold,(x+k*.041,.237,-.064),(x+k*.067,.317,-.131),(x+k*.02,.385,-.116),.011)
        orb(umber,(x,.383,-.082),(.059,.083,.019),8,4)
        loop(gold,(x,.38,-.096),.046,.063,.009,12)
        flower((x,.384,-.107),.039,gold,6)
    dress(dark, [(0, .074, .149, x, .055), (.019, .078, .151, x, .055),
                 (.035, .077, .147, x, .055), (.096, .069, .122, x, .036),
                 (.13, .069, .080, x, .004), (.166, .061, .073, x, .003)], 14)
    band(silk, .026, .083, .153, .021, x, .055)
    stroke(gold, [(x, .062, .14), (x, .074, .179), (x, .118, .198),
                 (x, .148, .178)], [.048, .038, .019, .003], 8, .73)
    if hero:
        finish('HeroLeg' + ('R' if s > 0 else 'L'))


def beast(x, y, back, depth=.152):
    """Embossed lion mask with turquoise pupils and hooked fangs."""
    def p(u, v, w):
        return x+u,y+v,back*(depth+w)
    orb(umber,p(0,0,0),(.093,.093,.031),12,6)
    orb(brass,p(0,.005,.017),(.076,.069,.024),10,5)
    loop(bright,p(0,0,.017),.084,.083,.006,24)
    for i in range(20):
        a = tau*i/20
        orb(electrum,p(.073*sin(a),.073*cos(a),.026),.0049,5,3)
    for s in sides:
        for i in range(4):
            a = i*.47+.45
            lock(gold,p(s*.07*sin(a),.06*cos(a),.014),
                 p(s*.119*sin(a),.118*cos(a),.001),
                 p(s*.13*sin(a-.24),.125*cos(a-.24),-.022),.017,4)
        orb(umber,p(s*.033,.009,.042),(.025,.019,.009),8,4)
        orb(jade,p(s*.035,.009,.049),(.015,.015,.011),10,6)
        loop(gold,p(s*.035,.009,.053),.016,.015,.0028,12)
        orb(0x104943,p(s*.033,.010,.058),(.006,.008,.005),8,4)
        orb(electrum,p(s*.03,.013,.062),.0026,5,3)
        lock(bright,p(s*.002,.011,.055),p(s*.023,.051,.060),p(s*.081,.044,.021),.013)
        for j in range(3):
            lock(brass if j%2 else gold,p(s*(.019+j*.016),.028,.052-j*.006),
                 p(s*(.02+j*.019),.062+j*.003,.046-j*.003),
                 p(s*(.056+j*.018),.081,.023),.006)
        path = []
        for j in range(14):
            a = tau*j/10
            radius = .018*(1-j/17)
            path.append(p(s*(.061+.009*j/14+radius*cos(a)), -.016+radius*sin(a),.033))
        stroke(bright,path,.0029,5)
        lock(gold,p(s*.014,-.018,.058),p(s*.059,-.001,.044),p(s*.074,-.047,.018),.014)
        lock(electrum,p(s*.036,-.031,.043),p(s*.047,-.052,.055),p(s*.028,-.081,.058),.009)
        lock(bronze,p(s*.02,-.063,.041),p(s*.023,-.106,.047),p(s*.007,-.115,.014),.008)
        orb(umber,p(s*.011,-.017,.069),.006,6,3)
    orb(gold,p(0,-.009,.052),(.021,.019,.016),8,4)
    orb(umber,p(0,-.042,.036),(.039,.017,.012),8,4)
    lock(bright,p(0,.035,.048),p(0,.072,.048),p(0,.091,.014),.013)
    orb(gold,p(0,-.059,.034),(.031,.01,.011),8,4)


def armor_arm(s, hero):
    x = s*.314
    stroke(ink, [(s*.16, 1.29, 0), (s*.258, 1.235, -.013), (x, 1.036, -.037),
                 (s*.328, .961, .016), (s*.336, .848, .081)],
           [.094, .104, .079, .082, .055], 12)
    for i in range(3):
        y = 1.14+i*.072
        xx = s*(.304-i*.018)
        dress(brass if not i else gold, [(y, .124, .132, xx, 0, .41),
              (y+.01, .128, .142, xx), (y+.052, .109, .116, xx-s*.018, 0, .59),
              (y+.109, .068, .083, xx-s*.036, 0, .35)], 14, 5, .058)
        loop(bright, (xx, y+.015, 0), .127, .145, .009, 14, True)
    for face_sign in sides:
        z = face_sign*.124
        if hero:
            beast(s*.282,1.298,face_sign)
        else:
            orb(gold, (s*.282, 1.295, z), (.091, .093, .035))
            orb(jade, (s*.282, 1.296, z+face_sign*.034), (.032, .032, .016), 8, 4)
    for i in range(3):
        lock([bronze,gold,bright][i],(s*.193,1.299,-.012),(s*.368,1.299+i*.021,-.046),
             (s*(.487-i*.042),1.413+i*.045,-.119),.054,7)
    for i in range(3):
        y = .863+i*.055
        z = .078-i*.035
        band(brass if i!=1 else wine, y, .078+i*.008, .095+i*.008, .07, .334*s, z, n=12)
        if hero:
            loop(bright,(s*.334,y-.023,z),.083+i*.008,.098+i*.008,.006,12,True)
            loop(gold,(s*.314,1.029+i*.035,-.027),.084,.094,.009,12,True)
            for side in sides:
                xx = s*.325
                y0 = 1.091+.059*i
                stroke(bronze,[(xx-s*.112,y0+.062,.048*side),(xx,y0,.15*side),
                               (xx+s*.11,y0+.066,.073*side)],[.012,.026,.011],7)
                stroke(gold,[(xx-s*.09,y0+.041,.083*side),(xx,y0-.009,.174*side),
                               (xx+s*.105,y0+.044,.091*side)],.007,5)
    if hero:
        for k in sides:
            for i in range(3):
                lock(bright,(s*.334,.842,.078+k*.099),
                     (s*(.28+.047*i),.936,.061+k*.134),
                     (s*(.274+.058*i),1.061-.034*abs(i-1),-.024+k*.127),.013)
    hand(s, (.34*s, .787, .112), False)
    if hero:
        # Fur at the wrists with raised knuckles emerging from the vambraces.
        for i in range(14):
            a = tau*i/14
            lock([fur,honey,dark][i%3],(.337*s+.043*cos(a),.85,.095+.053*sin(a)),
                 (.337*s+.057*cos(a),.8,.103+.056*sin(a)),
                 (.337*s+.054*cos(a),.764+.022*cos(i),.121+.058*sin(a)),.0068)
        for i in range(4):
            orb(brass,(s*.368,.768+.016*i,.143),(.009,.011,.014),6,3)
        for side in sides:
            for i in range(3):
                lock(brass,(s*.276,1.054+i*.021,side*.014),
                     (s*.38,1.046+i*.027,side*.081),
                     (s*.462,1.183+i*.05,side*.037),.015)
            # Solid backing behind the layered chevrons.
            orb(umber,(s*.326,1.142,.094*side),(.094,.101,.059),14,8)
            for i in range(3):
                for j in range(5):
                    a = (j-2)/2
                    orb(bright,(s*(.326+.065*a),1.096+i*.059+.027*abs(a),
                                side*(.176-.038*abs(a))),.0062,5,3)
            stroke(brass,[(s*.257,1.086,side*.115),(s*.328,1.038,side*.148),
                         (s*.407,1.09,side*.095)],.01,6)
        finish('HeroArm' + ('R' if s > 0 else 'L'))


def neck_wrap():
    """Continuous draped scarf, with a low crossed fold above the breastplate."""
    rings = []
    profile = [(-.012,-.028,.38),(-.005,-.009,.72),(0,0,.88),(.009,.004,1),
               (.018,.003,.91),(.026,-.004,.74),(.034,-.012,.51),(.038,-.016,.36),
               (.039,-.006,.69),(.045,.003,.95),(.051,.005,1),(.063,0,.83),
               (.071,-.008,.64),(.073,-.013,.41),(.074,-.007,.59),(.08,.004,.93),
               (.091,.006,1),(.102,.003,.91),(.11,-.005,.71),(.112,-.013,.4),
               (.111,-.021,.27),(.09,-.043,.29)]
    n = 84
    for i,(height,pleat,shade) in enumerate(profile):
        ring = []
        t = height/.11
        for j in range(n):
            a = tau*j/n
            dip = .012*sin(2*a+.65-2.5*t)+.004*sin(a*4-.23-3.5*t)
            tuck = .004*sin(9*a-4*t)+.003*cos(5*a+8*t)
            f = .188-.061*t+pleat+tuck
            y = 1.364+height+dip+.01*sin(a-.58)-.01*cos(a)
            point = (f*sin(a),y,(f-.009)*cos(a)-.009-.012*(1-t))
            ring.append((point,shade*(.93+.127*sin(7*a+4*t))))
        rings.append(ring)
    first = len(faces)
    stitch(rings,0xf9eee7,False)
    for i in range(len(profile)-1):
        for j in range(n):
            k = first+i*n+j
            ids[k] = 'CrimsonDamask'
            u,v = j*7/n,(j+1)*7/n
            seams[k] = [(u,i/21),(v,i/21),(v,(i+1)/21),(u,(i+1)/21)]
    # Gather both loose ends at a brooch on the nape.
    for s in sides:
        for i in range(3):
            dy = (i-1)*.016
            path = [(0,1.407+dy*.57,-.167),(.054*s,1.407+dy,-.172),
                    (.089*s,1.412+dy,-.148),(.105*s,1.411+dy,-.118)]
            stroke(0xa01b22 if i!=1 else 0x70101b,path,[.027,.021,.023,.02],8)
        stroke(brass,[(0,1.419,-.182),(.061*s,1.442,-.177),
               (.094*s,1.434,-.154),(.106*s,1.428,-.135)],.0025,5)
    loop(brass,(0,1.411,-.195),.043,.044,.007,24)
    loop(bright,(0,1.411,-.199),.022,.023,.005)
    orb(jade,(0,1.411,-.201),(.02,.02,.013),12,7)
    for i in range(10):
        a = i*tau/10
        orb(gold,(.033*sin(a),1.411+.033*cos(a),-.196),.007,7,4)


def smooth(a, b, x):
    t = min(1., max(0., (x-a)/(b-a)))
    return t*t*(3-2*t)


def table(x, rows):
    """Catmull-Rom through (x, value) pairs, held flat beyond both ends."""
    xs = [r[0] for r in rows]
    vs = [r[1] for r in rows]
    if x <= xs[0]:
        return vs[0]
    if x >= xs[-1]:
        return vs[-1]
    i = max(k for k in range(len(xs)-1) if xs[k] <= x)
    t = (x-xs[i])/(xs[i+1]-xs[i])
    p0, p1, p2, p3 = vs[max(i-1, 0)], vs[i], vs[i+1], vs[min(i+2, len(vs)-1)]
    return .5*(2*p1+(p2-p0)*t+(2*p0-5*p1+4*p2-p3)*t*t+(3*p1-p0-3*p2+p3)*t**3)


def orient(first, probe, outward):
    """Reverse every face made since `first` if the probe face points into the body."""
    pts = [V(vertices[i]) for i in faces[probe]]
    n = V((0, 0, 0))
    for a, b in zip(pts, pts[1:]+pts[:1]):
        n += a.cross(b)
    if n.dot(V((outward[0], -outward[2], outward[1]))) < 0:
        for f in range(first, len(faces)):
            faces[f] = tuple(reversed(faces[f]))
            if f in seams:
                seams[f] = seams[f][::-1]


def placed(build, origin, right, up, forward, k=1.):
    """Build a part around the origin facing +Z, then move it into a right-handed frame."""
    start = len(vertices)
    build()
    O, R, U, F = V(origin), V(right), V(up), V(forward)
    for i in range(start, len(vertices)):
        x, nz, y = vertices[i]
        p = O + (R*x + U*y - F*nz)*k
        vertices[i] = (p.x, -p.z, p.y)


def facing(forward, up=(0, 1, 0)):
    F = V(forward).normalized()
    R = V(up).cross(F).normalized()
    return R, F.cross(R), F


def damask(first, count, uv):
    """Map faces onto the CrimsonDamask swatch. uv(face) gives the four corners."""
    for k in range(first, first+count):
        ids[k] = 'CrimsonDamask'
        seams[k] = uv(k-first)


def loft(c, ys, shape, n=40, uv=None):
    """Closed loft around the body axis. shape(y, a) puts a=0 in front."""
    rings = [[(shape(y, tau*j/n), 1.) for j in range(n)] for y in ys]
    first = len(faces)
    stitch(rings, c)
    if uv:
        damask(first, (len(ys)-1)*n, lambda k: [uv(k//n, k % n), uv(k//n, k % n+1),
                                               uv(k//n+1, k % n+1), uv(k//n+1, k % n)])
        damask(len(faces)-2, 2, lambda k: [uv(0, 0)]*n)


def sheet(c, grid, thick, outward, uv=None, shade=None):
    """A thin solid from the outer face grid[row][column]. Rows run down the panel."""
    grid = [[V(p) for p in row] for row in grid]
    rows, cols = len(grid), len(grid[0])
    rings = []
    for i in range(rows):
        outer, inner = [], []
        for j in range(cols):
            p = grid[i][j]
            du = grid[min(i+1, rows-1)][j]-grid[max(i-1, 0)][j]
            dv = grid[i][min(j+1, cols-1)]-grid[i][max(j-1, 0)]
            o = V(outward(p))
            n = du.cross(dv)
            n = n.normalized() if n.length > 1e-9 else o.normalized()
            if n.dot(o) < 0:
                n = -n
            tone = shade(i, j) if shade else 1.
            outer.append((p, tone))
            inner.append((p-n*thick, .6*tone))
        rings.append(outer+inner[::-1])
    first = len(faces)
    stitch(rings, c)
    m = 2*cols
    if uv:
        def column(j):
            j %= m
            return j if j < cols else m-1-j
        damask(first, (rows-1)*m, lambda k: [uv(k//m, column(k)), uv(k//m, column(k+1)),
                                            uv(k//m+1, column(k+1)), uv(k//m+1, column(k))])
        damask(len(faces)-2, 2, lambda k: [uv(rows-1, cols//2)]*m)
    middle = rows//2
    orient(first, first+(middle-1)*m+cols//2, outward(grid[middle][cols//2]))
    return grid


def sleeve(path, width, n=14, repeats=2):
    """A damask stroke, such as a sleeve. The swatch wraps the tube along its length."""
    first = len(faces)
    stroke(crimson, path, width, n)
    count = (len(path)-1)*n
    damask(first, count, lambda k: [(k % n*repeats/n, k//n/(len(path)-1)),
                                    ((k % n+1)*repeats/n, k//n/(len(path)-1)),
                                    ((k % n+1)*repeats/n, (k//n+1)/(len(path)-1)),
                                    (k % n*repeats/n, (k//n+1)/(len(path)-1))])
    damask(first+count, 2, lambda k: [(.5, .5)]*n)


def rim(c, points, outward, lift, width, closed=False):
    """Gilt piping laid just proud of a panel edge."""
    path = [V(p)+V(outward(p)).normalized()*lift for p in points]
    stroke(c, path, width, 6, closed=closed)


def radial(p):
    return (p[0], 0, p[2])


def torso(y, a):
    """明光铠 breastplate. Narrow waist, two pectoral plates, shoulder blades behind."""
    W = table(y, [(.86, .158), (.93, .151), (1.0, .155), (1.08, .171), (1.16, .197),
                  (1.24, .215), (1.31, .211), (1.36, .186), (1.41, .118)])
    D = table(y, [(.86, .122), (.93, .117), (1.0, .119), (1.08, .124), (1.16, .133),
                  (1.24, .139), (1.31, .130), (1.36, .111), (1.41, .08)])
    x, z = W*sin(a), D*cos(a)
    side = abs(x)
    if cos(a) > 0:
        f = cos(a)**1.5
        z += f*(.024*exp(-((side-.088)/.06)**2)*exp(-((y-1.215)/.09)**2)
                - .005*exp(-(x/.02)**2)*smooth(1.02, 1.16, y)*(1-smooth(1.3, 1.38, y)))
    else:
        z -= (-cos(a))**1.5*.013*exp(-((side-.085)/.06)**2)*exp(-((y-1.25)/.09)**2)
    return V((x, y, z))


def on_torso(x, y, front=1, lift=0.):
    """Point on the breastplate at a given width, with its outward normal."""
    a = asin(max(-.999, min(.999, x/torso(y, pi/2).x)))
    if front < 0:
        a = pi-a
    e = .004
    n = (torso(y, a+e)-torso(y, a-e)).cross(torso(y+e, a)-torso(y-e, a)).normalized()
    p = torso(y, a)
    if n.dot(V(radial(p))) < 0:
        n = -n
    return p+n*lift, n


def mirror(r):
    """护心镜: polished face, gilt rim, rivets and a jade boss."""
    orb(umber, (0, 0, 0), (r*1.1, r*1.1, .011), 24, 6)
    orb(polished, (0, 0, .004), (r*.93, r*.93, .011), 28, 7)
    loop(polished, (0, 0, .008), r, r, .0058, 32)
    loop(gold, (0, 0, .012), r*.62, r*.62, .0032, 24)
    for i in range(12):
        a = tau*i/12
        orb(bright, (r*.8*sin(a), r*.8*cos(a), .013), .0042, 6, 3)
    flower((0, 0, .014), r*.4, gold, 8)


def pauldron(s):
    """Three scalloped lames over the shoulder, with a small lion mask on the top plate."""
    pole = V((s*.62, .785, 0)).normalized()
    forward = V((0, 0, s))
    right = pole.cross(forward).normalized()
    base = (.124, .1, .138)

    def point(k, th, ph, g=1.):
        g *= 1+.06*k
        return V((base[0]*g*sin(th)*cos(ph), base[1]*g*cos(th)-.024*k, base[2]*g*sin(th)*sin(ph)))

    def build():
        n = 44
        for k in range(3):
            lo, hi, drop = ((0, .82, .2), (.62, 1.18, .27), (.98, 1.52, .31))[k]

            def bounds(ph):
                c = cos(ph)
                return (lo+(drop-.08)*c if k else 0), hi+drop*c+.05*cos(4*ph)
            outer, inner = [], []
            for i in range(10):
                t = i/9
                ro, ri = [], []
                for j in range(n):
                    ph = tau*j/n
                    a, b = bounds(ph)
                    th = a+(b-a)*t
                    flare = 1+.07*smooth(.55, 1, t)-(.035*(1-smooth(0, .35, t)) if k else 0)
                    ro.append((point(k, th, ph, flare), .9+.14*t))
                    ri.append((point(k, th, ph, flare-.07), .5))
                outer.append(ro)
                inner.append(ri)
            first = len(faces)
            stitch(outer+inner[::-1]+[outer[0]], scale_gold, False)
            probe = outer[5][0][0]
            orient(first, first+4*n, (probe.x, probe.y+.024*k, probe.z))
            edge = []
            for j in range(n):
                ph = tau*j/n
                edge.append(point(k, bounds(ph)[1], ph, 1.075))
            stroke(polished, edge, .0056, 6, closed=True)
            for j in range(0, n, 4):
                ph = tau*j/n
                a, b = bounds(ph)
                orb(bright, point(k, b-.1, ph, 1.07), .0048, 6, 3)
        # Lion mask turned toward the front of the shoulder.
        ph = .62
        p = point(0, .5, ph, 1.06)
        normal = V((p.x/base[0]**2, p.y/base[1]**2, p.z/base[2]**2)).normalized()
        placed(lambda: beast(0, 0, 1, 0), p, *facing(normal), .5)
    placed(build, (s*.243, 1.322, -.004), right, pole, forward)


def hero_arm(s):
    shoulder, elbow, wrist = V((s*.175, 1.3, -.005)), V((s*.312, 1.0, .006)), V((s*.336, .845, .086))
    # Silk sleeve beneath the lames, gathered above a gilt scale bracer.
    sleeve([shoulder, V((s*.255, 1.2, -.016)), V((s*.298, 1.09, -.012)), elbow],
         [.072, .084, .079, .064], 16)

    def seg(t):
        return elbow.lerp(wrist, t)
    sleeve([seg(-.07), seg(-.02), seg(.03)], [.064, .074, .066], 16)
    stroke(scale_gold, [seg(.03), seg(.2), seg(.6), seg(.97)], [.06, .064, .059, .051], 18)
    for t, w in ((.045, .067), (.95, .057)):
        stroke(polished, [seg(t-.022), seg(t+.022)], w, 18)
    stroke(leather, [seg(.46), seg(.54)], .066, 16)
    for t in (.44, .56):
        stroke(polished, [seg(t-.006), seg(t+.006)], .068, 16)
    # A gilt cloud scroll on the outer face of the bracer.
    out = V((s, 0, -.25)).normalized()
    scroll = []
    for i in range(20):
        a = tau*i/13
        r = .021*(1-i/24)
        scroll.append(seg(.3+.016*i)+out*.06+V((0, r*cos(a), r*sin(a))))
    stroke(polished, scroll, .0033, 5)
    pauldron(s)
    # Fur at the wrist and a furred monkey fist.
    for i in range(14):
        a = tau*i/14
        lock([fur, honey, dark][i % 3], (.337*s+.043*cos(a), .85, .095+.053*sin(a)),
             (.337*s+.057*cos(a), .8, .103+.056*sin(a)),
             (.337*s+.054*cos(a), .764+.022*cos(i), .121+.058*sin(a)), .0068)
    hand(s, (.34*s, .787, .112), False, monkey)
    finish('HeroArm' + ('R' if s > 0 else 'L'))


def kneecap():
    orb(scale_gold, (0, 0, 0), (.058, .064, .02), 20, 6)
    loop(polished, (0, 0, .008), .056, .062, .0055, 28)
    flower((0, 0, .018), .034, gold, 8)


def hero_leg(s):
    x = s*.146
    # Loose trousers, gathered into the greave below the knee.
    dress(trouser, [(.335, .064, .07, x, .008), (.37, .082, .088, x, .01), (.44, .093, .099, x, .012),
                    (.56, .099, .104, x*.94, .008), (.70, .1, .106, x*.8), (.82, .096, .1, x*.68),
                    (.89, .09, .094, x*.62)], 18, 6, .045)

    def shin(y, a, grow=0.):
        r = table(y, [(.105, .052), (.16, .055), (.24, .066), (.3, .071), (.35, .074), (.385, .084)])+grow
        front = min(a % tau, tau-a % tau)
        ridge = 1+.16*exp(-(front/.38)**2)
        calf = 1+.12*exp(-((front-pi)/.9)**2)*exp(-((y-.27)/.08)**2)
        return V((x+r*sin(a)*.93, y, .012+r*cos(a)*ridge*calf))
    loft(gold, [.105+.28*i/14 for i in range(15)], shin, 36)
    for y, w in ((.112, .0062), (.378, .0068)):
        stroke(polished, [shin(y, tau*j/36, .006) for j in range(36)], w, 6, closed=True)
    loft(leather, [.232, .26], lambda y, a: shin(y, a, .004), 36)
    stroke(polished, [shin(y, 0, .003) for y in (.12, .2, .3, .37)], .0045, 6)
    # Cloud scroll on each side of the shin.
    for k in sides:
        scroll = []
        for i in range(18):
            a = tau*i/12
            r = .018*(1-i/22)
            scroll.append(shin(.165+r*cos(a)*.9, k*(.62+r*sin(a)*14), .004))
        stroke(polished, scroll, .003, 5)
    placed(kneecap, (x, .43, .112), *facing((0, .22, 1)))
    # Dark boot with a raised cloud toe and a gilt scroll.
    dress(leather, [(0, .067, .136, x, .05), (.016, .07, .14, x, .05)], 20)
    dress(0x2a1a17, [(.012, .065, .132, x, .05), (.03, .068, .137, x, .05), (.055, .066, .127, x, .044),
                     (.085, .061, .1, x, .028), (.115, .057, .074, x, .012), (.15, .059, .07, x, .01)], 20)
    band(polished, .146, .061, .072, .008, x, .01, 24)
    band(polished, .02, .071, .141, .006, x, .05, 24)
    stroke(gold, [(x, .028, .158), (x, .055, .186), (x, .083, .192), (x, .096, .177), (x, .086, .16)],
           [.019, .019, .015, .009, .003], 8, .55)
    finish('HeroLeg' + ('R' if s > 0 else 'L'))


def hero_body():
    for s in sides:
        hero_leg(s)
        hero_arm(s)
    dress(0x64321b, [(1.34, .101, .089), (1.4, .071, .072), (1.506, .08, .076)], 24)
    loft(scale_gold, [.88+.53*i/26 for i in range(27)], torso, 48)

    # Red silk war skirt, split front and back so the legs can stride.
    def skirt(y, a):
        r = table(y, [(.40, .272), (.52, .251), (.66, .223), (.80, .193), (.93, .166)])
        return V((r*sin(a), y, r*.72*cos(a)))
    for s in sides:
        grid = []
        for i in range(16):
            t = i/15
            row = []
            for j in range(26):
                a = s*(.27+2.6*j/25)
                y = .93-(.93-(.43-.03*sin(a)**2))*t
                p = skirt(y, a)
                fold = 1+.04*t*sin(15*abs(a)+1.7*t)
                row.append((p.x*fold, y, p.z*fold))
            grid.append(row)
        sheet(crimson, grid, .006, radial, lambda i, j: (j*3/25, 1-i/15))

    # Five scale tassets with rounded hems over the skirt.
    def tasset(y, a, grow=0.):
        r = table(y, [(.5, .272), (.62, .25), (.76, .222), (.9, .186), (.925, .174)])+grow
        return V((r*sin(a), y, r*.74*cos(a)))
    for a0, a1, hem, grow in ((.19, 1.47, .53, 0), (-.19, -1.47, .53, 0), (1.4, 2.62, .55, -.006),
                              (-1.4, -2.62, .55, -.006), (2.55, 3.73, .75, -.012)):
        grid, steps = [], [0]
        for lame in range(6):
            steps += [lame+f for f in (.06, .5, .94, 1.)]
        for step in steps:
            t, f = step/6, step % 1 if step < 6 else 1.
            row = []
            for j in range(18):
                u = j/17
                a = a0+(a1-a0)*u
                y = .925-(.925-(hem-.028*sin(pi*u)))*t
                row.append(tasset(y, a, grow+.012*t*t+.0075*f))
            grid.append(row)
        tones = [.62+.5*(s % 1 if s < 6 else 1.) for s in steps]
        grid = sheet(scale_gold, grid, .007, radial, shade=lambda i, j: tones[i])
        rim(polished, grid[-1], radial, .004, .0062)
        for j in (0, 17):
            rim(polished, [row[j] for row in grid[3:]], radial, .004, .0052)
        rim(leather, [row.lerp(grid[-1][j], .9) for j, row in enumerate(grid[-3])], radial, .003, .0045)

    # Front apron with a pointed tip between the two front tassets.
    grid = []
    for i in range(13):
        t = i/12
        row = []
        for j in range(7):
            u = j/3-1
            half = .054*(1-.22*t)*(1-.85*smooth(.72, 1, t))
            y = .9-.4*t-.035*smooth(.72, 1, t)*(1-u*u)
            row.append((half*u, y, tasset(y, 0).z+.013+.004*(1-u*u)))
        grid.append(row)
    grid = sheet(crimson, grid, .005, lambda p: (0, 0, 1), lambda i, j: (.3+.4*j/6, 1-i/12))
    rim(polished, [row[0] for row in grid]+[grid[-1][3]]+[row[6] for row in grid][::-1],
        lambda p: (0, 0, 1), .003, .0045)

    # Belly wrap in damask, then the leather belt with plaques and a lion buckle.
    def wrap(y, a):
        r = table(y, [(.96, .176), (1.0, .184), (1.04, .186), (1.075, .18)])
        return V((r*sin(a), y, r*.82*cos(a)))
    loft(crimson, [.96+.115*i/6 for i in range(7)], wrap, 48,
         lambda i, j: (j*4/48, i/6))
    band(leather, .93, .186, .155, .085, n=48)
    for y in (.889, .971):
        loop(polished, (0, y, 0), .188, .157, .0055, 48, True)
    for i in range(1, 12):
        a = tau*i/12
        normal = V((sin(a)/.186, 0, cos(a)/.155))
        p = V((.19*sin(a), .93, .159*cos(a)))

        def plaque():
            orb(gold, (0, 0, 0), (.019, .03, .007), 10, 5)
            orb(jade, (0, 0, .006), (.008, .011, .005), 8, 4)
        placed(plaque, p, *facing(normal))
    placed(lambda: beast(0, 0, 1, 0), (0, .94, .156), (1, 0, 0), (0, 1, 0), (0, 0, 1), .62)

    # Red cord harness: a knot between the mirrors, a belt below them.
    for s in sides:
        p, n = on_torso(s*.088, 1.215, 1, .004)
        placed(lambda: mirror(.062), p, *facing(n))
        stroke(vermilion, [on_torso(s*x, y, 1, .009)[0] for x, y in
                           ((.155, 1.405), (.1, 1.345), (.052, 1.29), (.024, 1.215), (.012, 1.15))],
               .0072, 6)
        stroke(vermilion, [on_torso(s*x, y, -1, .009)[0] for x, y in
                           ((.15, 1.405), (.14, 1.3), (.128, 1.2), (.124, 1.12))], .0072, 6)
        knot = on_torso(0, 1.13, 1, .014)[0]
        loop(vermilion, knot+V((s*.022, .004, -.002)), .019, .012, .0055, 14)
        end = V((s*.03, 1.06, .162))
        stroke(vermilion, [knot+V((s*.006, -.01, 0)), knot+V((s*.022, -.045, .01)), end], .0062, 6)
        for i in range(5):
            lock(vermilion if i % 2 else wine, end, end+V((s*.004*i, -.012, .006)),
                 end+V((s*(.006*i-.008), -.03-.004*cos(i), .01)), .006)
    orb(vermilion, on_torso(0, 1.13, 1, .014)[0], (.014, .012, .01), 10, 5)
    belt_cord = []
    for j in range(64):
        a = tau*j/64
        p = torso(1.115, a)
        belt_cord.append(p+V(radial(p)).normalized()*.009)
    stroke(vermilion, belt_cord, .0075, 6, closed=True)
    p, n = on_torso(0, 1.235, -1, .004)
    placed(lambda: mirror(.078), p, *facing(n))

    # Jade rings and red tassels at the hips.
    for s in sides:
        a = s*.86
        stroke(gold, [tasset(.9, a, .022), tasset(.875, a, .024)], .004, 5)
        ring = tasset(.85, a, .026)
        loop(jade, ring, .02, .025, .007, 14)
        for i in range(6):
            b = a+s*(.012*i-.03)
            lock(vermilion if i % 2 else wine, tasset(.822, a, .026),
                 tasset(.76, b, .03), tasset(.67+.015*cos(i), b, .036), .008)

    neck_wrap()
    # Curving furred tail and the iron-and-gilt staff across the back.
    path = [V(p) for p in [(0, .721, -.169), (.103, .615, -.277), (.23, .55, -.303), (.348, .567, -.291),
                           (.455, .645, -.27), (.488, .765, -.249), (.45, .842, -.281), (.384, .832, -.325),
                           (.37, .771, -.338)]]
    widths = [.031, .031, .029, .028, .025, .024, .02, .016, .002]
    for _ in range(2):
        path = [path[0]] + [a.lerp(b, t) for a, b in zip(path, path[1:]) for t in (.25, .75)] + [path[-1]]
        widths = [widths[0]] + [a*(1-t)+b*t for a, b in zip(widths, widths[1:]) for t in (.25, .75)] + [widths[-1]]
    stroke(fur, path, widths, 8)

    def staff(t):
        return (.655*t-.045, 1.028+.724*t, -.279)
    stroke(ink, [staff(-1), staff(1)], .033, 14)
    for s in sides:
        stroke(gold, [staff(.72*s), staff(s)], .041, 12)
        for f in (.719, .76, .84, .93, .98, 1):
            stroke(bright if f in (.719, .98, 1) else bronze, [staff((f-.012)*s), staff(f*s)], .048, 12)
        for i in range(2):
            points = []
            for j in range(60):
                a = tau*j/11+i*pi
                xx, yy, zz = staff((.716+j*.0047)*s)
                points.append((xx+.031*cos(a), yy-.029*cos(a), zz+.042*sin(a)))
            stroke(brass if i else bright, points, .0038, 4)
        for i in range(7):
            f = .695-i*.018
            stroke(brass if i % 2 else bronze, [staff(f*s), staff((f+.006)*s)], .034, 10)
    finish('HeroCuirass')


def cuirass(hero):
    if hero:
        hero_body()
        return
    for s in sides:
        armor_leg(s, False)
        armor_arm(s, False)
    collar()
    dress(mail, [(.79, .184, .132), (1.032, .166, .126), (1.213, .23, .156),
                 (1.316, .25, .14), (1.383, .139, .111)], 20)
    dress(DYE, [(.476, .322, .242), (.62, .308, .234),
          (.813, .218, .176), (.95, .171, .134)], 32, 8, .06)
    for y in (.493,.521):
        dress(gold, [(y,.333,.249),(y+.011,.332,.248)],32,8,.06)
    # Overlapping lamellae on the cuirass and the four hanging tassets.
    for row in range(6):
        tasset = row < 4
        y = (.546 if tasset else .733)+row*.067
        rx = .322-.028*row if tasset else .196+.013*(row-4)
        for j in range(16):
            a = j*tau/16
            if tasset and abs(sin(a*2)) < .21:
                continue
            xx, zz = rx*sin(a), rx*.777*cos(a)
            al = .952 if tasset else 1.06
            stroke(bronze, [(xx, y-.018, zz), (xx, y+.018, zz), (xx*al, y+.089, zz*al)],
                   [.012, .039 if tasset else .031, .027], 6)
    band(wine, .926, .211, .162, .132)
    for y in (.866, .982):
        band(bright, y, .222, .174, .018)
    for j in range(14):
        a = tau*j/14
        orb(gold, (.208*sin(a), .921, .163*cos(a)), (.027, .044, .026), 8, 4)
    for s in sides:
        for k in sides:
            stroke(gold, [(s*.21, 1.313, .084*k), (s*.124, 1.226, .168*k),
                          (s*.026, 1.1, .169*k)], [.063, .054, .027], 9, .65)
        orb(umber, (0, 1.232, .161*s), (.128, .132, .043))
        loop(bright, (0, 1.232, .196*s), .109, .108, .012)
        flower((0, 1.232, .214*s), .095, gold, 10)
        orb(jade, (0, .925, .18*s), (.046, .043, .021))
    finish('CostumeGeneral')


def trail(s, plume):
    # Tapering, twisted silk with a gilded selvedge. Two trailing pheasant plumes.
    rings = []
    edges = [[], []]
    spine = []
    count = 68 if plume else 36
    sections = 8 if plume else 14
    for i in range(count+1):
        t = i/count
        if plume:
            mid = V((s*(.081+.56*t+.104*sin(3.7*t)*t), .101+2.5*t-2.7*t*t,
                     -.022-1.008*t*t+.117*sin(6*t)))
            width = (.003+.05*sin(pi*t)**.72)*(.92+.082*cos(i*tau/4))
            angle = 1.17*sin(pi*t)
            shade = .19+1.3*(.5+.5*cos(i*tau/4))**2
            spine.append(mid)
        else:
            mid = V((s*(.077+.471*t+.118*sin(6*t)), 1.41-(.79+.12*s)*t+.105*sin(7*t+s*.41),
                     -.104-(1.042 if s == 1 else .86)*t))
            width = .077*(.49+.56*sin(pi*t))
            angle = .7+sin(t*5+s)
            shade = .66+.22*cos(t*8)+.12*cos(t*29)
        u = V((cos(angle), sin(angle), 0)) if not plume else V((cos(angle), -s*sin(angle), .38))
        v = V((0, 0, 1)) if plume else V((-sin(angle), cos(angle), 0))
        ring = []
        for j in range(sections):
            a = j*tau/sections
            thickness = .19*sin(a) if plume else .071*sin(a)+.062*sin(3*a+5*t)*sin(a)**2
            ring.append((mid+width*(cos(a)*u+thickness*v), shade*(1-.28*sin(2*a))))
        for j in range(2):
            edges[j].append(mid+width*u*(2*j-1))
        rings.append(ring)
    first = len(faces)
    stitch(rings, 0xc98c45 if plume else 0xf8e8d5, caps=plume)
    if not plume:
        for i in range(count):
            for j in range(sections):
                k = first+i*sections+j
                ids[k] = 'CrimsonDamask'
                u,v = i*8/count,(i+1)*8/count
                h,g = (1+cos(j*tau/sections))*.5,(1+cos((j+1)*tau/sections))*.5
                seams[k] = [(u,h),(u,g),(v,g),(v,h)]
    for edge in edges:
        stroke(brass if plume else gold, edge, .0019 if plume else .003, 4)
    if plume:
        stroke(bright,spine,[.006*(1-i/count)+.001 for i in range(count+1)],5)
        for j in range(2):
            for i in range(3,count-2,2):
                end = edges[j][i+1]
                end = end + (end-spine[i+1])*(.26+.13*cos(i))
                lock((gold if i%4==1 else ink),spine[i],
                     edges[j][i]+V((0,.001,.003)),end,.0042,3)
    obj = finish(('HeroPlume' if plume else 'HeroScarf')+('L' if s<0 else 'R'))
    if not plume:
        # Quadrature shape keys let the client move a travelling wave through
        # both the cloth and its gold selvedge, fixed at the knot.
        basis = obj.shape_key_add(name='Basis')
        for name,phase in (('Sway',0), ('Ripple',pi*.5)):
            shape = obj.shape_key_add(name=name,from_mix=False)
            shape.slider_min = -1
            for vert, source in zip(shape.data,basis.data):
                x,y,z = source.co
                t = max(0,(y-.104)/(1.042 if s==1 else .86))
                offset = t*sin(phase-t*8.3)
                vert.co = (x+s*.037*offset, y+.022*offset,
                           z+.065*offset+.018*t*cos(phase-t*8.3))
            shape.value = 0


def properties():
    # Local origin on the right palm for any of the three sleeve lengths.
    for name, height, color in [('spear', 1.37, wine), ('staff', 1.02, bronze),
                                ('sword', .86, mail), ('pestle', .21, snow)]:
        if name == 'pestle':
            stroke(silk, [(0,-.35,0), (0,-.292,0), (0,-.08,0), (0,.195,0)],
                   [.043,.065,.026,.023], 12)
            band(jade, .168, .029,.029,.031)
        elif name == 'sword':
            dress(mail, [(-.71,.001,.001), (-.573,.042,.017), (-.087,.044,.016)], 6)
            stroke(gold, [(-.104,-.102,0), (0,-.08,0), (.104,-.102,0)], [.013,.034,.013])
            stroke(bronze, [(0,-.092,0), (0,.134,0)], .017)
            orb(jade, (0,.141,0), .031)
        else:
            stroke(color, [(0,-.757,0), (0,height-.19,0)], .018, 9)
            for y in (-.726, .097, height-.295, height-.238):
                band(gold, y, .022, .022, .043, n=8)
            if name == 'spear':
                dress(gold, [(height-.207, .015, .015), (height-.168, .046, .032),
                            (height,.001,.001)], 6)
                for i in range(8):
                    a = tau*i/8
                    stroke(vermilion, [(0,height-.203,0), (.043*sin(a),height-.253,.043*cos(a)),
                           (.068*sin(a), height-.331,.068*cos(a))], [.007,.016,.001], 5)
            else:
                loop(gold, (0,height-.11,0), .076, .105, .015)
                orb(jade, (0,height-.124,0), (.039,.067,.038))
        finish('Token'+name)
    # Seven-storey gilt pagoda.
    for i in range(7):
        y = .059+i*.057
        r = .130-i*.011
        band(wine, y+.021, r*.51, r*.51, .052, n=8)
        dress(gold, [(y, r, r), (y+.017, r*.62,r*.62), (y+.031,r*.47,r*.47)], 8)
    stroke(gold, [(0,.442,0), (0,.547,0)], [.021,.003])
    orb(bright, (0,.499,0), .019)
    finish('Tokenpagoda')
    stroke(silk, [(-.097,.018,-.051), (.104,.018,.056)], .052, 20)
    stroke(gold, [(-.119,.018,-.061), (.119,.018,.061)], .018)
    stroke(wine, [(-.014,.018,-.007), (.014,.018,.007)], .054, 20)
    for s in sides:
        for i in (.014,.079,.087):
            stroke(gold,[(s*i,.018,s*i*.531),(s*(i+.005),.018,s*(i+.005)*.531)],.0545,20)
        stroke(brass,[(.101*s,.018,.054*s),(.114*s,.018,.06*s)],.025,12)
    loop(gold,(-.024,.019,.05),.015,.015,.003,12)
    orb(jade,(-.024,.019,.05),.012)
    stroke(wine,[(-.024,.011,.05),(-.021,-.032,.061),(-.019,-.066,.067)],[.004,.003,.009],6)
    finish('Tokenscroll')
    dress(0xc7924b, [(-.294, .082,.086), (-.216,.141,.148), (-.173,.151,.152)], 16, 7, .051)
    for y in (-.203, -.171):
        band(bronze, y, .153, .155, .011)
    loop(bronze, (0,-.153,0), .141, .165, .008)
    for j in range(22):
        a = j*tau/22
        stroke(0xa25c30,[(.084*sin(a),-.291,.088*cos(a)),
               (.145*sin(a),-.219,.157*cos(a)),(.15*sin(a),-.179,.151*cos(a))],.0036,4)
    for i in range(19):
        a = tau*i/19
        r = .119 if i%2 else .08
        p = (r*sin(a), -.167+rng.uniform(0,.032), r*cos(a))
        orb(rng.choice((0xe5858e, 0xfbc09f, 0xffaea1)), p, .042, 7, 4)
        orb(0x418053, (p[0]+.021,p[1]+.042,p[2]), (.027,.013,.012), 6, 3)
    finish('Tokenbasket')
    for s in sides:
        path = [(s*.081, 0, -.046), (s*.258,-.171,-.23), (s*.44,-.36,-.26),
                (s*.502,-.701,-.155), (s*.57,-.82,-.038), (s*.682,-.76,-.143)]
        stroke(silk, path, [.048,.054,.072,.064,.042,.008], 8, .33)
    finish('Gossamer')
    for s in sides:
        loop(vermilion, (s*.127, .087, .01), .156,.087,.021, 18)
        loop(gold, (s*.127, .087, .01), .126,.071,.013, 16)
        stroke(vermilion, [(s*.027, 1.35, .111), (s*.27,1.37,.052), (s*.49,1.67,-.093),
               (s*.627,1.36,-.133), (s*.512,.772,-.09), (s*.597,.571,.156),
               (s*.48,.46,.321)], [.027,.072,.059,.049,.04,.072,.014], 8, .39)
    finish('LotusSilk')


def extra(soldier):
    if soldier:
        for s in sides:
            dress(ink, [(0,.078,.133,s*.152,.034), (.09,.076,.12,s*.152,.03),
                       (.36,.072,.079,s*.139), (.566,.113,.115,s*.116)], 8)
            band(gold,.342,.082,.106,.068,s*.139,n=8)
            orb(gold,(s*.26,1.285,0),(.124,.119,.144),8,4)
            stroke(gold, [(s*.211,1.24,0),(s*.325,1.031,0),(s*.333,.831,.146)],
                   [.116,.093,.055], 8)
            orb(ink,(s*.333,.826,.149),.062,6,4)
            stroke(bronze,[(s*.206,1.249,0),(s*.303,1.349,0),(s*.412,1.455,-.035)],
                   [.108,.059,.004],6)
        dress(mail, [(.448,.278,.199),(.693,.256,.191),(.929,.165,.14),
                    (1.188,.238,.172),(1.299,.251,.132),(1.391,.099,.081)], 12,5,.077)
        for y, rx in ((.482,.291),(.644,.268),(.875,.221),(.945,.208),(1.21,.255)):
            band(gold,y,rx,rx*.79,.043,n=10)
        orb(gold,(0,1.197,.151),(.114,.128,.044),9,4)
        orb(jade,(0,1.197,.197),.052,6,4)
        stroke(ink,[(.333,0,.166),(.333,2.014,.166)],.016,5)
        stroke(gold,[(.333,1.941,.166),(.333,2.023,.166),(.333,2.165,.166)],
               [.019,.051,.001],5)
        band(gold,1.588,.124,.119,.089,n=8)
        stroke(vermilion, [(0,1.628,0),(0,1.758,-.042),(0,1.622,-.228)],
               [.037,.063,.003],6)
    else:
        dress(0xedd9c2,[(.013,.309,.279),(.87,.149,.124),(1.29,.231,.133),
              (1.392,.092,.079)], 12, 5, .1)
        band(gold,.882,.181,.164,.081,n=10)
        for s in sides:
            stroke(0xecd4cd,[(s*.281,.62,.111),(s*.299,.94,.075),(s*.17,1.336,0)],
                   [.073,.117,.081],8)
            stroke(gold,[(s*.089,1.36,.098),(-s*.056,1.077,.138)],.024,5)
        orb(ink,(0,1.625,0),(.096,.079,.095),8,4)
        band(gold,1.639,.105,.102,.035,n=8)
    orb(skin,(0,1.481,0),(.097,.135,.102),9,6)
    orb(hair,(0,1.513,-.052),(.104,.133,.087),8,4)
    for s in sides:
        stroke(ink,[(s*.012,1.511,.098),(s*.071,1.518,.069)], [.008,.004],5)
    finish('CourtGuard' if soldier else 'CourtRetainer', True)


def horse(detail):
    """A grey horse at rest, with a bowed neck and swept-back ears."""
    coat, shade, mane = 0xf3ead7, 0xaa9380, 0x645758
    n = 10 if detail else 6
    # Paired shoulders and hindquarters carry the load above the thinner cannon bones.
    stroke(coat, [(-1.01,1.16,0),(-.87,1.18,0),(-.614,1.193,0),(-.32,1.091,0),
                  (.134,1.106,0),(.451,1.129,0),(.704,1.195,0),(.81,1.224,0)],
           [.092,.302,.389,.372,.406,.410,.327,.136], n, .90)
    stroke(coat, [(.331,1.284,0),(.625,1.459,0),(.814,1.586,0),(1.047,1.568,0),(1.196,1.433,0)],
           [.26,.286,.218,.157,.138], n, .76)
    stroke(coat, [(1.071,1.552,0),(1.229,1.445,0),(1.295,1.289,0),
                  (1.329,1.131,0),(1.352,1.019,0)], [.108,.186,.137,.093,.106], n, .88)
    orb(shade,(1.343,1.005,0),(.101,.086,.103), n, 4 if detail else 3)
    for s in sides:
        stroke(coat, [(1.164,1.536,s*.077),(1.081,1.641,s*.095),(.998,1.679,s*.121)],
               [.043,.037,.002], 6 if detail else 4)
        if detail:
            orb(ink,(1.281,1.403,s*.155),(.029,.024,.015),7,4)
            orb(ink,(1.393,1.027,s*.078),(.018,.027,.022),6,3)
            stroke(wine, [(1.395,1.089,s*.073), (1.154,1.38,s*.134), (1.153,1.556,s*.083)],
                   .016, 5)
            orb(gold,(1.187,1.356,s*.142), .032,6,4)
            stroke(wine, [(1.411,1.093,0),(1.395,1.089,s*.073),(1.297,1.089,s*.109),
                          (1.251,1.089,0)], .016,5)
        for front in sides:
            x = .58*front+s*.073
            z = .185*s
            k = x-.17 if front < 0 else x-.031
            shoe = x+.02 if front > 0 else x-.088
            rows = [(.073,.063,.065,shoe,z,.63), (.149,.056,.059,shoe-.038,z),
                    (.208,.062,.065,shoe-.036,z),(.263,.038,.04,shoe-.021,z),
                    (.45,.044,.045,k,z),(.54,.066,.065,k,z),(.635,.059,.063,k+.022,z),
                    (.816,.105,.085,x+.06,z),(.977,.159,.132,x,z),
                    (1.188,.213,.153,x,z*.87), (1.356,.134,.097,x,z*.70)]
            dress(coat, rows if detail else rows[::2], 7 if detail else 4)
            dress(0x493f3b, [(0,.092,.071,shoe+.025,z),(.058,.077,.066,shoe+.012,z),
                             (.113,.06,.061,shoe,z)], 7 if detail else 4)
    if detail:
        for i in range(10):
            t = i/9
            x = .343+.81*t
            y = 1.502+.256*sin(2.87*t)
            stroke(mane, [(x+.065,y-.078,0),(x,y+.043,.022),(x-.092,y-.049,.128),
                          (x-.111,y-.229,.181)], [.048,.059,.06,.003],5)
        for i in range(5):
            stroke(mane, [(-.804,1.292,.011*i),(-1.031,1.18,.019*i),
                    (-1.09,.748,.025*i),(-1.238,.32,.019*i),(-1.309+.017*i,.226,.038*i)],
                   [.022,.061,.042,.034,.002],5)
        # Saddle blanket follows the spine, with a contrasting woven border.
        for s in sides:
            stroke(wine, [(-.048,1.501,0),(-.048,1.417,.257*s),(-.048,1.165,.37*s),
                   (-.048,.967,.355*s)], [.321,.326,.305,.293],8,.103)
            stroke(gold,[(-.297,.996,.379*s),(.201,.996,.379*s)], .016,5)
    else:
        stroke(mane, [(-.804,1.292,0),(-1.031,1.18,0),(-1.09,.748,0),(-1.279,.229,0)],
               [.035,.091,.073,.007],4)
    finish('HeavenlyHorse' if detail else 'HorseDistant', True)


for head in ('Sage','Elder','Official','Labourer','Bun','Star','Lady','Rabbit','Queen','Guard','Emperor','Simian'):
    face(head)
for sign in sides:
    for plume in (True, False):
        trail(sign, plume)
for flag in (True, False):
    cuirass(flag)
    extra(flag)
    horse(flag)
    robe(lady=flag)
robe(short=True)
properties()

def bake_armor():
    """Short-range contact darkening for the interlocking scales and raised metalwork."""
    from mathutils.bvhtree import BVHTree

    objects = [o for o in bpy.context.scene.objects if o.name.startswith(
        ('HeroLeg','HeroCuirass','HeroArm'))]
    positions, triangles = [], []
    for obj in objects:
        start = len(positions)
        positions.extend(v.co for v in obj.data.vertices)
        obj.data.calc_loop_triangles()
        triangles.extend(tuple(start+i for i in tri.vertices) for tri in obj.data.loop_triangles)
    tree = BVHTree.FromPolygons(positions,triangles,all_triangles=True)
    rays = []
    for i in range(20):
        h = i*.1-.95
        rays.append(V((sin(i*2.4)*(1-h*h)**.5,cos(i*2.4)*(1-h*h)**.5,h)))
    for obj in objects:
        attr = obj.data.color_attributes['Pigment'].data
        for v in obj.data.vertices:
            normal = v.normal
            start = v.co + normal*.0007
            blocked = 0
            for ray in rays:
                w = ray.dot(normal)
                if w <= 0:
                    continue
                dist = tree.ray_cast(start, ray, .061)[3]
                if dist is not None:
                    blocked += w*(1-dist/.061)
            shade = max(.16,1-blocked*.215)
            rgb = attr[v.index].color
            attr[v.index].color = tuple(value*shade for value in rgb[:3])+(1.,)


bake_armor()

for name, ratio in [('FaceSimian', .21), ('HeroCuirass', .32)]:
    source = bpy.data.objects[name]
    copy = source.copy()
    copy.data = source.data.copy()
    copy.name = copy.data.name = name + 'LOD'
    bpy.context.scene.collection.objects.link(copy)
    mod = copy.modifiers.new(name='Mobile LOD', type='DECIMATE')
    mod.ratio = ratio
    mod.use_collapse_triangulate = True
    bpy.context.view_layer.objects.active = copy
    bpy.ops.object.modifier_apply(modifier=mod.name)

# The simplified walking mesh stays static and independent of the face rig.
simian.expression_key(bpy.data.objects['FaceSimian'])

bpy.ops.export_scene.gltf(filepath=str(dest), export_format='GLB',
                          export_vertex_color='ACTIVE', export_animations=False,
                          export_meshopt_compression_enable=True, export_texcoords=True, export_yup=True)
if '--blend' in sys.argv:
    # Put the playable hero together at the origin. The individual wardrobe
    # pieces and low-resolution variants occupy separate rows behind him.
    workshop = bpy.context.scene.collection
    groups = {}
    for group_name in ('齐天大圣','头面','衣甲','佩饰','马匹与侍从','移动端'):
        collection = bpy.data.collections.new(group_name)
        workshop.children.link(collection)
        groups[group_name] = collection
    for obj in list(bpy.context.scene.objects):
        if obj.name.endswith('LOD'):
            category = '移动端'
        elif obj.name.startswith('Hero') or obj.name in ('FaceSimian','SimianFur'):
            category = '齐天大圣'
        elif obj.name.startswith(('Face','Expression')):
            category = '头面'
        elif obj.name.startswith('Costume'):
            category = '衣甲'
        elif obj.name.startswith(('Court','Heavenly','Horse')):
            category = '马匹与侍从'
        else:
            category = '佩饰'
        collection = groups[category]
        for old in list(obj.users_collection):
            old.objects.unlink(obj)
        i = len(collection.objects)
        collection.objects.link(obj)
        if category == '齐天大圣':
            obj.scale = (.915, 1, 1.025)
            if obj.name.startswith(('HeroPlume','HeroEye','HeroLids','FaceSimian','SimianFur')):
                obj.location = (0,-.023,1.574*1.025)
                obj.scale.x *= 1.09
        else:
            gap = 3.1 if category == '马匹与侍从' else 1.7 if category == '衣甲' else 1.
            obj.location = ((i-2)*gap, list(groups).index(category)*2.5,
                            1.51 if category == '头面' else .84 if category == '佩饰' else 0)
    for role in ('Sage','Lady'):
        bpy.data.objects['Expression'+role].location = bpy.data.objects['Face'+role].location
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type != 'VIEW_3D':
                continue
            view = area.spaces.active
            view.shading.color_type = 'VERTEX'
            view.shading.show_cavity = True
            view.overlay.show_overlays = False
            view.region_3d.view_location = (0,0,1.1)
            view.region_3d.view_distance = 3.3
            view.region_3d.view_rotation = (.699,.691,.132,.129)
    bpy.ops.object.select_all(action='DESELECT')
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(root/'blender/figures.blend'), compress=True)

