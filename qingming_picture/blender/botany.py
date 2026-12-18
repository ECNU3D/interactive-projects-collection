"""Blender 5.2  •  汴河春木

blender -b --factory-startup --python-exit-code 1 -P blender/botany.py

All specimens use metres, local origin at ground level. The low meshes share
the exact limb positions of the close ones. Leaves use a shared, locally
baked cutout atlas, so branch density doesn't multiply the number of draws.
"""
import math
from pathlib import Path
from random import Random
import sys
from tempfile import TemporaryDirectory

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'blender'))
from botany_atlas import bake

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
bpy.context.preferences.filepaths.save_version = 0

# Bake once, using the same atlas for the editable source and the web meshes.
with TemporaryDirectory() as tmp:
    path = Path(tmp) / 'leaf_atlas.png'
    bake(path)
    image = bpy.data.images.load(str(path))
    settings = scene.render.image_settings
    settings.file_format = 'WEBP'
    settings.color_mode = 'RGBA'
    settings.quality = 92
    scene.view_settings.view_transform = 'Standard'
    atlas = ROOT / 'assets/botany.webp'
    image.save_render(str(atlas), scene=scene)
    bpy.data.images.remove(image)
    image = bpy.data.images.load(str(atlas))
    image.pack()

material = bpy.data.materials.new("Spring / bark + foliage")
material.use_nodes = True
nodes = material.node_tree.nodes
tex = nodes.new('ShaderNodeTexImage')
tex.image = image
tex.location = (-750, -160)
color = nodes.new('ShaderNodeVertexColor')
color.layer_name = 'Shade'
color.location = (-750, 160)
mix = nodes.new('ShaderNodeMixRGB')
mix.location = (-420, 160)
mix.blend_type = 'MULTIPLY'
mix.inputs[0].default_value = 1.
bsdf = nodes.get("Principled BSDF")
bsdf.inputs['Roughness'].default_value = .87
link = material.node_tree.links.new
link(tex.outputs['Color'], mix.inputs[1])
link(color.outputs['Color'], mix.inputs[2])
link(mix.outputs[0], bsdf.inputs['Base Color'])
link(tex.outputs['Alpha'], bsdf.inputs['Alpha'])

UP = Vector((0,0,1))


def azimuth(angle):
    return Vector((math.cos(angle), math.sin(angle), 0))


class Plant:
    def __init__(self, name, seed, far=False):
        self.name = name + ('Far' if far else '')
        self.rng = Random(seed)
        self.far = far
        self.faces, self.vertices, self.uv, self.color = [], [], [], []

    def point(self, p, tile, u, v, value):
        self.vertices.append(tuple(p))
        # Blender V starts at the bottom, glTF V starts at the top.
        self.uv.append(((tile%4 + .017 + .966*u)/4, 1-(tile//4+.017+.966*v)/2))
        self.color.append((value,value,value,1))

    def limb(self, points, radii, steps):
        # Transport the frame as each limb curves; avoid twisting its bark.
        normal = Vector((1,0,0)) if abs((points[-1]-points[0]).normalized().x) < .85 else Vector((0,1,0))
        segments = len(points)-1
        for j, (center,radius) in enumerate(zip(points,radii)):
            tangent = (points[min(j+1,segments)] - points[max(0,j-1)]).normalized()
            side = tangent.cross(normal).normalized()
            normal = side.cross(tangent)
            base = len(self.vertices)
            t = j/segments
            for k in range(steps+1):
                f = k/steps
                a = math.tau*f
                ridge = math.cos(a*4 + .55*j)
                bulge = 1 + .095*ridge + .041*math.sin(a*3+j)
                pos = center + (normal*math.cos(a)+side*math.sin(a))*bulge*radius
                ambient = min(1,max(.36,.46 + pos.z*.76))
                self.point(pos, 0, f, 1-t, (.88 + ridge*.11)*ambient)
                if k and j:
                    i = base+k
                    self.faces.append((i-steps-2, i-steps-1, i, i-1))

    def spray(self, start, rise, across, tile, bend, tint, flat=False):
        # Attach the actual crotch of the shoots to the supporting branch.
        start -= rise*.022
        count = 1 if flat or self.far else 2
        for j in range(count + 1):
            t = j/count
            center = start + t*rise + t*(1-t)*4*bend
            shade = (.64+.36*t) if tile < 5 else (.38+.62*t)
            v = t if tile == 1 else 1-t
            for k in [-1,1]:
                self.point(center + k*across*.5, tile, (k+1)*.5, v, min(1,tint*shade))
            if j:
                n = len(self.vertices)
                self.faces.append((n-4,n-3,n-1,n-2))

    def bole(self, height, radius, lean):
        pos = [Vector((0,0,-.19)), Vector((0,0,.26)),
               lean*.34 + UP*height*.38, lean*.26+UP*height*.65,
               lean*.65 + UP*height*.85, lean + UP*height]
        widths = [radius*k for k in [1.54,1.12,.90,.78,.76,.68]]
        if self.far:
            self.limb(pos[::2]+[pos[-1]],widths[::2]+[widths[-1]],5)
        else:
            self.limb(pos,widths,19)
            for i in range(7):
                v = azimuth(i*2.39996)
                self.limb([UP*radius*1.49, v*radius*1.13+UP*.12, v*radius*2.46-UP*.06, v*radius*3.45 - UP*.15],
                          [radius*.68,radius*.4,radius*.18,.03],5)
        return pos[-1]

    def crown(self, kind):
        r = self.rng.uniform
        willow = kind == 1
        peach = kind == 3
        height = 2.78 if willow else 1.65 if peach else 3.0
        radius = .48 if willow else .20 if peach else .37
        top = self.bole(height,radius,Vector((r(-.28,.72),r(-.34,.36),0)))
        # Rounded pollard, then successive spring shoots.
        if willow:
            self.limb([top-UP*.45,top,top+UP*.23,top+UP*.31],[.34,.53,.42,.01],6 if self.far else 11)
        length = 2.59 if peach else 3.7
        for j in range(8 if not peach else 7):
            a = j*2.39996+r(-.3,.3)
            d = azimuth(a)
            factor = .43 if j%3 == 1 else 1.
            reach = length * factor * r(.49,.83)
            up = length * r(.49, .91) * (1.12 if factor < 1 else .94)
            start = top - UP*r(0, .18 if willow else .72)
            elbow = start + UP*up*.44 + d*reach*.32
            wrist = start + UP*up*.84 + azimuth(a+r(-.21,.21))*reach*.69
            tip = start + UP*up + d*reach
            arm = r(.32,.54)*radius
            if self.far:
                self.limb([start, elbow, tip],[arm,arm*.78,.038],3)
            else:
                self.limb([start,elbow,wrist,tip],[arm,arm*.76,arm*.48,.026],6)
            for k in range(4):
                root = [elbow,wrist,wrist,tip][k]
                b = a + (-1)**k * r(.43,1.79)
                spread = azimuth(b)
                extension = (spread*r(.16,.4) + UP*r(.05,.37))*length
                stop = root + extension
                if not self.far:
                    self.limb([root, root + extension*.5+UP*.23, stop],[arm*.29,.032,.009],3)
                brightness = r(.68,.97)
                swing = azimuth(b + math.pi/2)
                size = r(.87,1.16) * (.77 if peach else 1)
                if self.far:
                    size *= 1.17
                for layer in range(3):
                    direction = azimuth(b + layer*1.02)
                    side = azimuth(b + layer*1.02 + 1.571)
                    if willow:
                        high = layer == 2
                        drop = r(.95,1.75) if high else r(1.94,3.91)
                        axis = (direction*r(.32,.88) - UP*drop)*size
                        width = side*size*r(1.08,1.75)
                        bend = direction*.31 + UP*.28
                    else:
                        axis = (direction*r(.32,1.02)+UP*r(.18,1.38))*size
                        width = (side + UP*r(-.29,.29))*size*r(1.21,1.72)
                        bend = UP*.16 + swing*.09
                    if self.far and layer == 2:
                        continue
                    self.spray(stop if layer != 2 else root+extension*.5+UP*.23,
                               axis, width, kind, bend, brightness + layer*.05)
                if self.far:
                    self.limb([root,stop],[.062,.013],3)

    def pollard(self):
        # Cut-back old riverside willow. New shoots fan out from a low head.
        r = self.rng.uniform
        top = self.bole(2.63, .54, Vector((.51,-.44,0)))
        self.limb([top-UP*.51,top,top+UP*.19,top+UP*.27],[.34,.59,.49,.01],6 if self.far else 13)
        for j in range(10):
            a = j*2.39996
            d = azimuth(a)
            root = top+d*.24
            side = azimuth(a+1.57)
            height = r(1.84,3.61)
            reach = r(.69,2.25)
            elbow = root+d*reach*.4 + UP*height*.36
            end = root+d*reach + UP*height
            wrist = elbow.lerp(end,.61)+side*r(-.19,.19)
            self.limb([root-UP*.2, elbow,wrist,end], [.106,.073,.031,.006], 3 if self.far else 5)
            for k in range(3):
                start = [elbow,wrist,wrist.lerp(end,.55)][k]
                v = side*(-1)**k * r(.29,.71) + d*.39 + UP*r(.25,.87)
                stop = start+v
                self.limb([start,stop],[.032,.009],3)
                axis = d*r(.21,.65)-UP*r(.67,1.54)
                width = azimuth(a+r(.15,1.42))*r(.57,.92)
                self.spray(stop,axis,width,1,d*.16+UP*.21,r(.71,.95))
                if not self.far:
                    self.spray(stop,UP*.49+side*.32,d*.42,2,UP*.08,.95)

    def pine(self):
        r = self.rng.uniform
        main = self.bole(3.8,.33,Vector((.14,-.1,0)))
        self.limb([main,main + UP*2.8,main + UP*4.9],[.25,.105,.02],4 if self.far else 8)
        for i in range(26):
            t = i/26
            a = i*2.39996
            root = main + UP*(5.48*t-.68)
            tip = root + azimuth(a)*(2.89 - t*2.59) + UP*r(.25,.92)
            self.limb([root,tip],[.098,.012],3 if self.far else 5)
            for n in range(4):
                b = a + (-1)**n * r(.36,1.21)
                size = r(.91,1.67) * (1.16 if self.far else 1.)
                if self.far and n==3:
                    continue
                self.spray(root.lerp(tip,.39+n*.17), (azimuth(b) + UP*r(-.21,.69))*size,
                           (azimuth(b+1.571)+UP*r(-.4,.4))*size*1.41,4,UP*.18,.84+t*.16)

    def clumps(self, kind):
        # A one-metre patch. Keep the far foliage upright, irregularly spaced and
        # narrower than a single shoot. The close meshes grow from the same roots.
        r = self.rng.uniform
        for k in range(9 if kind==7 else 7):
            a = k*2.39996 + r(-.26,.26)
            center = azimuth(a)*math.sqrt(k/8)*r(.25,.66)
            tilt = azimuth(a+r(-.94,.94))*r(.016,.079)
            h = r(.87,1.12) if kind==7 else r(.48,1.1)
            size = r(.36,.62)
            cross = azimuth(a+r(-1.57,1.57))*size
            yield center, tilt, h, cross, r(.82,1)

    def undergrowth(self, kind):
        r = self.rng.uniform
        if kind == 2:
            for k in range(14):
                a = k*2.39996
                size = r(.19,.89)
                root = azimuth(a)*size*.39-UP*.13
                shoot = UP*(r(.72,1.27)-size*.39)+azimuth(a)*size*.68
                self.spray(root,shoot,azimuth(a+1.57)*r(.54,1.08),kind,UP*.12,r(.66,1))
            return
        for center,tilt,h,cross,tone in self.clumps(kind):
            self.spray(center-UP*.1,UP*h+tilt,cross,kind,tilt*-.26,tone,flat=True)

    def blade_point(self,p,col,tone,tip):
        self.vertices.append(tuple(p))
        self.uv.append((1 if self.name=='Rushes' else 0,tip))
        self.color.append(tuple(min(1,c*tone) for c in col)+(1,))

    def ribbon(self,base,middle,tip,w,col):
        # A smooth arch with a more pronounced bend near the taper.
        for t in (0,.42,.75):
            p=base*(1-t)**2+middle*(2*t*(1-t))+tip*t*t
            for side in (-1,1):
                self.blade_point(p+w*(1-.78*t)*side,col,.33+.94*t,t)
        self.blade_point(tip,col,1.3,1)
        i=len(self.vertices)-7
        self.faces.extend([(i,i+1,i+3,i+2),(i+2,i+3,i+5,i+4),(i+4,i+5,i+6)])

    def inflorescence(self,stem,drift,height,wheat):
        r=self.rng.uniform
        end=stem+UP*height+drift
        shaft=azimuth(r(0,math.tau))*.005
        for p,t in [(stem,0),(end,1)]:
            for side in (-1,1):
                self.blade_point(p+shaft*side,(.23,.29,.076),.58+.4*t,t)
        i=len(self.vertices)-4
        self.faces.append((i,i+1,i+3,i+2))
        if wheat:
            for k in range(7):
                d=azimuth(k*2.4)*.012
                p=end+UP*(k*.012)
                self.blade_point(p-d,(.39,.37,.07),.86,1)
                self.blade_point(p+d,(.43,.45,.11),.85,1)
                self.blade_point(p+d*1.41+UP*.048,(.54,.58,.21),1,1)
                i=len(self.vertices)-3
                self.faces.append((i,i+1,i+2))
        else:
            # The stems are green, the petals are bone-white or buttercup yellow.
            hue=self.rng.choice([(.98,.83,.53),(.99,.63,.071),(1,.94,.78)])
            b=r(0,math.tau)
            for k in range(5):
                a=b+k*math.tau/5
                ray=azimuth(a)*r(.014,.023)
                rim=azimuth(a+1.571)*.008
                p=end+ray+UP*r(.004,.026)
                for v,t in [(end,.52),(p-rim,.95),(p+ray*.19,1),(p+rim,.99)]:
                    self.blade_point(v,hue,t,1)
                i=len(self.vertices)-4
                self.faces.append((i,i+1,i+2,i+3))
            for k in range(5):
                self.blade_point(end+azimuth(k*math.tau/5)*.007+UP*.009,(.88,.32,.035),1,1)
            self.faces.append(tuple(range(len(self.vertices)-5,len(self.vertices))))

    def near_meadow(self,kind):
        # Curved tapering blades are independent triangles with a shaded base.
        # UV.v stores the flex weight so flowers turn with the top of the stem.
        anchors=list(self.clumps(kind))
        r=self.rng.uniform
        for i,(center,tilt,h,cross,tone) in enumerate(anchors):
            for k in range(8 if kind!=7 else 5):
                d=azimuth(k*2.39996+r(-.23,.23))
                root=center + cross*r(-.39,.39)+d*r(.009,.071) - UP*.075
                lean=r(.031,.156)
                growth=h*r(.51,1.1)
                half_width=azimuth(k*2.39996+r(.79,2.24))*r(.004,.0105)
                rgb=self.rng.choice([(.192,.236,.047),(.11,.173,.049),(.249,.284,.075),
                                     (.232,.265,.085),(.307,.314,.127),(.24,.313,.098)])
                mid=root+UP*growth*r(.71,1.06)+d*lean*.08+tilt*.31
                tip=root+UP*growth*r(.76,1.04)+d*lean+tilt
                self.ribbon(root,mid,tip,half_width,rgb)
            if kind==6 and i!=0:
                for _ in range(2):
                    self.inflorescence(center+cross*r(-.24,.24)-UP*.06,tilt+r(-.09,.09)*cross,h*r(.96,1.36),False)
            if kind==7:
                for _ in range(2):
                    self.inflorescence(center+cross*r(-.33,.33)-UP*.06,tilt,h*r(.81,.97),True)

    def rushes(self):
        # Fine reed tufts on the silty banks. Submerged roots bridge small
        # differences between the tilted local tangent and adjacent triangles.
        r=self.rng.uniform
        for i in range(4):
            center=azimuth(i*2.39996)*r(.035,.23)
            height=r(.69,.94)
            for k in range(7):
                theta=k*2.39996+r(-.5,.5)
                d=azimuth(theta)
                root=center+d*r(0,.036)-UP*.21
                spread=r(.064,.33)
                mid=root+d*spread*.08+UP*(height+.2)
                tip=root+d*spread+UP*(height+.2)*r(.54,1.1)
                w=azimuth(theta+1.57)*r(.009,.022)
                hue=self.rng.choice([(.17,.241,.052),(.10,.169,.078),(.29,.29,.074),(.33,.274,.102)])
                self.ribbon(root,mid,tip,w,hue)
            if i!=1:
                side=azimuth(i*2.39996)
                top=center+UP*height+side*.056
                for a in range(2):
                    w=azimuth(a*1.57)*.007
                    for p,t in [(center-UP*.23,0),(top,1)]:
                        for s in (-1,1):
                            self.blade_point(p+s*w,(.278,.235,.076),.42+.58*t,t)
                    j=len(self.vertices)-4
                    self.faces.append((j,j+1,j+3,j+2))
                for n in range(7):
                    d=azimuth(n*2.39996)*.013
                    p=top+UP*n*.012
                    self.blade_point(p-d,(.35,.228,.108),.92,1)
                    self.blade_point(p+d,(.48,.366,.122),.97,1)
                    self.blade_point(p+d*2.1+UP*.083,(.74,.58,.229),1,1)
                    j=len(self.vertices)-3
                    self.faces.append((j,j+1,j+2))

    def finish(self):
        mesh = bpy.data.meshes.new(self.name)
        mesh.from_pydata(self.vertices,[],self.faces)
        assert not mesh.validate(), self.name
        mesh.polygons.foreach_set('use_smooth',[True]*len(self.faces))
        uv = mesh.uv_layers.new(name="Shoots")
        for loop in mesh.loops:
            uv.data[loop.index].uv = self.uv[loop.vertex_index]
        color = mesh.color_attributes.new(name="Shade",type='BYTE_COLOR',domain='POINT')
        for i, value in enumerate(self.color):
            color.data[i].color = value
        mesh.materials.append(meadow if self.name.endswith('Close') or self.name=='Rushes' else material)
        obj = bpy.data.objects.new(self.name,mesh)
        scene.collection.objects.link(obj)
        return obj


meadow = bpy.data.materials.new("Spring / individual grass blades")
meadow.use_nodes=True
tint=meadow.node_tree.nodes.new('ShaderNodeVertexColor')
tint.layer_name='Shade'
tint.location=(-310,180)
meadow.node_tree.links.new(tint.outputs['Color'],meadow.node_tree.nodes['Principled BSDF'].inputs['Base Color'])

specimens = []
for i, name in enumerate(['Willow','Elm','Peach','Pine','Pollard'], 1):
    for low in (False,True):
        plant = Plant(name,1001+i,low)
        if i == 5:
            plant.pollard()
        elif i == 4:
            plant.pine()
        else:
            plant.crown(i)
        specimens.append((plant.finish(),(i*12,12 if low else 0,0)))
for i,(name,kind) in enumerate([('Shrub',2),('Grass',5),('Flowers',6),('Wheat',7)]):
    plant = Plant(name,899+i)
    plant.undergrowth(kind)
    specimens.append((plant.finish(),((i+1)*12,-8,0)))
    if kind!=2:
        close = Plant(name+'Close',899+i)
        close.near_meadow(kind)
        specimens.append((close.finish(),((i+1)*12,-10,0)))
reeds=Plant('Rushes',935)
reeds.rushes()
specimens.append((reeds.finish(),(60,-8,0)))

bpy.ops.export_scene.gltf(filepath=str(ROOT/'assets/botany.glb'), export_format='GLB',
                          export_materials='NONE', export_vertex_color='ACTIVE',
                          export_active_vertex_color_when_no_material=True, export_animations=False,
                          export_texcoords=True, export_yup=True, export_normals=True)

# Separate the models for editing after exporting them at a shared origin.
for obj,pos in specimens:
    obj.location = pos
    print(obj.name,len(obj.data.vertices),"vertices,",sum(len(p.vertices)-2 for p in obj.data.polygons),"triangles")
for area in bpy.context.screen.areas:
    if area.type == 'VIEW_3D':
        viewport = area.spaces.active
        viewport.shading.color_type = 'TEXTURE'
        viewport.region_3d.view_location = (36,2,3)
        viewport.region_3d.view_distance = 45
source = ROOT/'blender/source'
source.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=str(source/'botany.blend'),compress=True)
