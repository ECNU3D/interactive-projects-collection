"""Bagh-Chal board: chalk lines on a slate, and the two kinds of stones.

blender -b --factory-startup --python blender/board.py
Writes .cache/board/{board,goat0..2,tiger}.png
"""
import bpy,math,random
from pathlib import Path
from mathutils import noise,Vector as V
R=Path(__file__).resolve().parents[1];O=R/'.cache/board';O.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene;S.render.engine='CYCLES';S.cycles.samples=64;S.cycles.use_denoising=True
try:
    p=bpy.context.preferences.addons['cycles'].preferences;p.compute_device_type='OPTIX';p.get_devices();[setattr(d,'use',True) for d in p.devices];S.cycles.device='GPU'
except Exception as e:print(e)
S.view_settings.view_transform='AgX';w=bpy.data.worlds.new('w');S.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.75,.82,.95,1);w.node_tree.nodes['Background'].inputs[1].default_value=.55
def tex(m,file,scale,sock,cs='sRGB'):
    t=m.node_tree;i=t.nodes.new('ShaderNodeTexImage');i.image=bpy.data.images.load(str(R/'assets'/file));i.image.colorspace_settings.name=cs;c=t.nodes.new('ShaderNodeTexCoord');k=t.nodes.new('ShaderNodeMapping');k.inputs['Scale'].default_value=(scale,)*3;t.links.new(c.outputs['Object'],k.inputs[0]);t.links.new(k.outputs[0],i.inputs[0]);i.projection='BOX';i.projection_blend=.3;return i
def mat(name,color,rough,file=None,scale=1,mix=.5,normal=None):
    m=bpy.data.materials.new(name);m.use_nodes=True;t=m.node_tree;b=t.nodes['Principled BSDF'];b.inputs['Roughness'].default_value=rough;b.inputs['Base Color'].default_value=(*color,1)
    if file:
        i=tex(m,file,scale,None);x=t.nodes.new('ShaderNodeMix');x.data_type='RGBA';x.blend_type='MULTIPLY';x.inputs[0].default_value=mix;x.inputs[6].default_value=(*color,1);t.links.new(i.outputs[0],x.inputs[7]);t.links.new(x.outputs[2],b.inputs['Base Color']);u=t.nodes.new('ShaderNodeBump');u.inputs['Strength'].default_value=.45;u.inputs['Distance'].default_value=.02;t.links.new(i.outputs[0],u.inputs['Height']);t.links.new(u.outputs[0],b.inputs['Normal'])
    return m
slate=mat('slate',(.10,.115,.13),.55,'rock_06-Diffuse.jpg',.45,.75);ground=mat('ground',(.8,.75,.7),.95,'rocky_trail-Diffuse.jpg',.35,1.)
def mesh(n,v,f,m):
    d=bpy.data.meshes.new(n);d.from_pydata(v,[],f);o=bpy.data.objects.new(n,d);S.collection.objects.link(o);d.materials.append(m);[setattr(p,'use_smooth',True) for p in d.polygons];return o
def sheet(n,size,k,h,m,drop=0):
    v=[];f=[]
    for j in range(k+1):
        for i in range(k+1):
            x,y=(i/k-.5)*size,(j/k-.5)*size;e=min(size/2-abs(x),size/2-abs(y));z=h(x,y)
            if drop:
                z-=drop*max(0,1-e/.07)**2.2;q=.05*noise.noise(V((x*2.2,y*2.2,7)))*max(0,1-e/.5);x+=q*(1 if x>0 else -1);y+=q*(1 if y>0 else -1)
            v.append((x,y,z))
    for j in range(k):
        for i in range(k):a=j*(k+1)+i;f.append((a,a+1,a+k+2,a+k+1))
    return mesh(n,v,f,m)
g=sheet('g',14,320,lambda x,y:-.42+.10*noise.noise(V((x*1.3,y*1.3,0)))+.035*noise.noise(V((x*5,y*5,2))),ground)
b=sheet('b',5.1,300,lambda x,y:.012*noise.noise(V((x*1.7,y*1.7,0)))+.018*round(1.6*noise.noise(V((x*.55,y*.55,4)))),slate,.40)
# chalk: broken, uneven strokes just above the stone
c=bpy.data.materials.new('chalk');c.use_nodes=True;t=c.node_tree;c.surface_render_method='DITHERED' if hasattr(c,'surface_render_method') else None;p=t.nodes['Principled BSDF'];p.inputs['Base Color'].default_value=(.86,.85,.80,1);p.inputs['Roughness'].default_value=1
n=t.nodes.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=26;n.inputs['Detail'].default_value=6;q=t.nodes.new('ShaderNodeTexCoord');r=t.nodes.new('ShaderNodeValToRGB');r.color_ramp.elements[0].position=.36;r.color_ramp.elements[1].position=.56;t.links.new(q.outputs['Object'],n.inputs['Vector']);t.links.new(n.outputs[0],r.inputs[0]);t.links.new(r.outputs[0],p.inputs['Alpha'])
rng=random.Random(3)
def stroke(a,b_):
    a,b_=V(a),V(b_);d=(b_-a).normalized();s=V((-d.y,d.x));v=[];f=[];k=60;h=rng.random()*9
    for i in range(k+1):
        q=a.lerp(b_,-.012+1.024*i/k)+s*.012*noise.noise(V((i*.12,h,0)));w=.021*(1+.35*noise.noise(V((i*.3,h,3))))
        for e in(-1,1):x=q+s*w*e;v.append((x.x,x.y,.036))
    f=[(2*i,2*i+1,2*i+3,2*i+2) for i in range(k)];mesh('c',v,f,c)
P=lambda i,j:(i-2,j-2)
for i in range(5):stroke(P(i,0),P(i,4));stroke(P(0,i),P(4,i))
for a,b_ in[((0,0),(4,4)),((4,0),(0,4)),((0,2),(2,4)),((2,4),(4,2)),((4,2),(2,0)),((2,0),(0,2))]:stroke(P(*a),P(*b_))
cam=bpy.data.cameras.new('c');cam.type='ORTHO';cam.ortho_scale=13;co=bpy.data.objects.new('c',cam);co.location=(0,0,9);S.collection.objects.link(co);S.camera=co
sun=bpy.data.lights.new('s','SUN');sun.energy=3.1;sun.angle=.12;sun.color=(1,.93,.83);so=bpy.data.objects.new('s',sun);so.rotation_euler=(.72,-.45,0);S.collection.objects.link(so)
def shot(name,size,alpha):S.render.resolution_x=S.render.resolution_y=size;S.render.film_transparent=alpha;S.render.image_settings.file_format='PNG';S.render.image_settings.color_mode='RGBA' if alpha else 'RGB';S.render.filepath=str(O/(name+'.png'));bpy.ops.render.render(write_still=True)
shot('board',2400,False)
for o in list(S.collection.objects):
    if o.type=='MESH':bpy.data.objects.remove(o)
def stone(seed,size,flat,m):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=6,radius=1);o=bpy.context.object;r=random.Random(seed);a,b_=1+.14*r.random(),1-.14*r.random();
    for v in o.data.vertices:p=v.co.copy();k=1+.13*noise.noise(p*1.1+V((seed,0,0)))+.022*noise.noise(p*4+V((seed,3,0)));v.co=V((p.x*a*k,p.y*b_*k,p.z*flat*k))*size
    for f in o.data.polygons:f.use_smooth=True
    o.data.materials.append(m);return o
white=mat('white',(.93,.91,.86),.5,'rock_06-Diffuse.jpg',1.1,.28);red=mat('red',(.60,.20,.09),.38,'rock_06-Diffuse.jpg',1.0,.55)
cam.ortho_scale=2.6
for i in range(3):o=stone(i*7+1,.92,.62,white);shot(f'goat{i}',160,True);bpy.data.objects.remove(o)
o=stone(23,1.06,.72,red);shot('tiger',200,True)
