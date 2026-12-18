"""Run from Blender 5.2 in background, with optional flags after --.
--draft makes quick alignment renders, --export also writes GLBs during drafts.
--angles front,quarter,back    --mode normal (or super)    --no-render
"""
import sys, math, base64, json, argparse
from pathlib import Path
import bpy
from mathutils import Vector, Matrix

here=Path(__file__).resolve().parent
sys.path.insert(0,str(here))
b02='--b02' in sys.argv
b08='--b08' in sys.argv
b04='--b04' in sys.argv
b05='--b05' in sys.argv
if b05:
    from b05 import shell05 as shell, arms05 as arms, legs05 as legs
elif b04:
    from b04 import shell04 as shell, arms04 as arms, legs04 as legs
elif b08:
    from b08 import shell08 as shell, arms08 as arms, legs08 as legs
elif b02:
    from b02 import shell02 as shell, arms02 as arms, legs02 as legs
else:
    import shell, legs, arms
folder='b05' if b05 else 'b04' if b04 else 'b08' if b08 else 'b02' if b02 else ''
web=here.parent/'review'/folder
work=here/'work'/folder
project=here/folder
model='spydon' if b05 else 'ganiran' if b04 else 'cobrander' if b08 else 'kuwagiro' if b02 else 'kabutack'
label='蜘蛛侦探' if b05 else '蝎子莱莱' if b04 else '蟑螂恶霸' if b08 else '金龟次郎' if b02 else '卡布达'
for path in [work,web/'models',web/'stills']:path.mkdir(exist_ok=True,parents=True)
ap=argparse.ArgumentParser()
ap.add_argument('--b02',action='store_true')
ap.add_argument('--b05',action='store_true')
ap.add_argument('--b04',action='store_true')
ap.add_argument('--b08',action='store_true')
ap.add_argument('--stage',action='store_true')
ap.add_argument('--rig',action='store_true')
ap.add_argument('--draft',action='store_true')
ap.add_argument('--export',action='store_true')
ap.add_argument('--no-render',action='store_true')
ap.add_argument('--mode',default='both')
ap.add_argument('--angles',default='front,quarter,back')
args=ap.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
scene=bpy.context.scene
scene.unit_settings.system='METRIC'
scene.render.engine='CYCLES'
scene.cycles.samples=6 if args.draft else 48
scene.cycles.max_bounces=6
scene.cycles.use_denoising=True
scene.cycles.sample_clamp_indirect=5
scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG'
scene.render.image_settings.color_mode='RGB'
scene.render.resolution_x,scene.render.resolution_y=(700,980) if args.draft else (1500,2000)
scene.view_settings.view_transform='Khronos PBR Neutral'
scene.view_settings.exposure=-.92
scene.world=bpy.data.worlds.new('Neutral fill')
scene.world.color=(.19,.212,.245)
try:
    prefs=bpy.context.preferences.addons['cycles'].preferences
    prefs.compute_device_type='OPTIX';prefs.refresh_devices()
    if any(d.type=='OPTIX' for d in prefs.devices):
        for d in prefs.devices:d.use=d.type=='OPTIX'
        scene.cycles.device='GPU'
except Exception as e:print(e)

def mat(name,color,metal=0,rough=.3,coat=.08):
    m=bpy.data.materials.new(name)
    if m.node_tree is None:m.use_nodes=True
    m.diffuse_color=(*color,1);m.metallic=metal;m.roughness=rough
    bs=m.node_tree.nodes.get('Principled BSDF')
    for k,v in [('Base Color',(*color,1)),('Metallic',metal),('Roughness',rough),('Coat Weight',coat),('Coat Roughness',.17)]:
        bs.inputs[k].default_value=v
    return m

M={
 'red':mat('K01 | Scarlet enamel',(.534,.0054,.012),.28,.22,.49),
 'darkred':mat('K02 | Carmine joint',(.221,.0045,.009),.23,.32,.25),
 'black':mat('K03 | Black lacquer',(.014,.019,.028),.42,.245,.49),
 'rubber':mat('K04 | Joint rubber',(.012,.014,.019),.035,.52,0),
 'silver':mat('K05 | Satin nickel',(.67,.724,.81),.76,.28,.14),
 'chrome':mat('K06 | Chrome',(.78,.83,.91),.94,.16,.12),
 'white':mat('K07 | Porcelain',(.94,.953,.97),.03,.31,.27),
 'gold':mat('K08 | Marigold',(.98,.49,.019),.32,.24,.29),
 'teal':mat('K09 | Malachite',(.01,.32,.19),.58,.16,.75),
 'glass':mat('K10 | Smoke glass',(.006,.012,.024),.46,.16,.59),
 'blue':mat('K11 | Azure',(.035,.31,.81),.12,.23,.3),
 'line':mat('K12 | Panel reveal',(.006,.006,.008),.1,.38),
 'cream':mat('K13 | Eye reveal',(.49,.358,.226),.06,.36),
 'ivory':mat('K14 | Warm ivory',(.939,.817,.632),.01,.37,.14),
 'pupil':mat('K15 | Pupil',(.009,.016,.03),.08,.32,.13),
 'glint':mat('K16 | Spark',(.98,.99,1),0,.24,.14),
 'ice':mat('K17 | Blue nickel',(.34,.63,.86),.55,.24,.1),
 'yellow':mat('K18 | Signal yellow',(1,.68,.06),.12,.27,.25)
}
if b02:
    M.update({
      'green':mat('G01 | Emerald lacquer',(.011,.212,.087),.34,.247,.42),
      'deep':mat('G02 | Forest',(.007,.107,.054),.39,.27,.29),
      'dark':mat('G03 | Shadow enamel',(.006,.043,.027),.33,.31,.24),
      'gold':mat('G04 | Lemon gold',(.99,.695,.097),.45,.246,.25),
      'ruby':mat('G05 | Crimson optic',(.83,.009,.011),.29,.17,.54),
      'badge':mat('G06 | Vermilion',(.75,.016,.018),.28,.245,.32),
      'cyan':mat('G07 | Blue crystal',(.005,.32,.65),.59,.163,.47),
      'obsidian':mat('G08 | Black carapace',(.007,.012,.016),.38,.225,.375),
      'phosphor':mat('G09 | Warm light',(1,.754,.132),.18,.3,.16),
    })
    for key,power in [('ruby',.66),('phosphor',.34),('cyan',.29),('glint',.52)]:
        m=M[key]; b=m.node_tree.nodes.get('Principled BSDF')
        b.inputs['Emission Color'].default_value=m.diffuse_color
        b.inputs['Emission Strength'].default_value=power
if b08:
    M.update({
      'cobalt':mat('C01 | Cobalt lacquer',(.014,.060,.305),.32,.255,.42),
      'navy':mat('C02 | Deep ultramarine',(.007,.022,.117),.38,.255,.33),
      'sun':mat('C03 | Sunflower enamel',(1,.595,.017),.25,.265,.31),
      'amber':mat('C04 | Amber gold',(.835,.292,.009),.38,.274,.28),
      'indigo':mat('C05 | Azure blue',(.024,.115,.447),.31,.249,.4),
      'midnight':mat('C06 | Ink blue',(.004,.009,.04),.28,.30,.19),
      'ruby':mat('C07 | Ruby visor',(.67,.004,.012),.21,.185,.49),
      'opal':mat('C08 | Opal eyes',(.76,.91,.56),.09,.202,.41),
      'garnet':mat('C09 | Inner jaw',(.238,.002,.009),.14,.288,.23),
      'lemon':mat('C10 | Yellow gold',(1,.748,.059),.29,.24,.32)
    })
    for key,power in [('ruby',.41),('opal',.14),('glint',.32)]:
        bs=M[key].node_tree.nodes.get('Principled BSDF')
        bs.inputs['Emission Color'].default_value=M[key].diffuse_color
        bs.inputs['Emission Strength'].default_value=power
if b04:
    M.update({
      'purple':mat('V01 | Violet carapace',(.261,.129,.423),.29,.267,.38),
      'plum':mat('V02 | Aubergine',(.104,.047,.169),.30,.304,.28),
      'lilac':mat('V03 | Lilac edge',(.369,.198,.545),.3,.25,.38),
      'ruby':mat('V04 | Ruby visor',(.685,.004,.009),.23,.166,.59),
      'gold':mat('V05 | Honey gold',(.99,.555,.036),.47,.239,.32),
      'alloy':mat('V06 | Champagne',(.875,.558,.246),.81,.296,.26),
      'shadow':mat('V07 | Violet lining',(.051,.024,.094),.24,.31,.23),
      'red':mat('V08 | Vermilion lacquer',(.608,.0046,.009),.28,.23,.54),
      'lid':mat('V09 | Amber shutter',(.995,.637,.046),.49,.225,.35)
    })
    for key,power in [('ruby',.36),('glint',.38),('gold',.06)]:
        bs=M[key].node_tree.nodes.get('Principled BSDF')
        bs.inputs['Emission Color'].default_value=M[key].diffuse_color
        bs.inputs['Emission Strength'].default_value=power
if b05:
    M.update({
      'sun':mat('S01 | Taxi yellow',(1,.555,.008),.23,.235,.4),
      'amber':mat('S02 | Amber trim',(.832,.254,.009),.29,.287,.27),
      'onyx':mat('S03 | Ink lacquer',(.006,.009,.014),.33,.21,.56),
      'nickel':mat('S04 | Spun aluminium',(.638,.693,.731),.72,.285,.25),
      'creamgold':mat('S05 | Golden highlight',(1,.753,.142),.38,.243,.31),
      'ruby':mat('S06 | Red lens',(.636,.002,.013),.34,.186,.46),
      'aqua':mat('S07 | Cyan glass',(.004,.332,.398),.39,.176,.61),
      'red':mat('S08 | Cherry enamel',(.614,.0026,.006),.24,.208,.59)
    })
    for key,power in [('ruby',.41),('aqua',.22),('glint',.36)]:
        bs=M[key].node_tree.nodes.get('Principled BSDF')
        bs.inputs['Emission Color'].default_value=M[key].diffuse_color
        bs.inputs['Emission Strength'].default_value=power
def col(name,parent=None):
    c=bpy.data.collections.new(name)
    (parent if parent else scene.collection).children.link(c)
    return c
studio=col('03 | Photo stage')
def aim(obj,p,t):
    obj.location=p
    obj.rotation_euler=(Vector(t)-Vector(p)).to_track_quat('-Z','Y').to_euler()
def lamp(name,p,width,height,power,rgb):
    light=bpy.data.lights.new(name,'AREA')
    light.energy=power;light.shape='RECTANGLE';light.size=width;light.size_y=height;light.color=rgb
    ob=bpy.data.objects.new(name,light)
    studio.objects.link(ob);aim(ob,p,(0,0,.93))
lamp('North window',(-2.55,-3.4,3.4),2.1,2.5,390,(1,.949,.89))
lamp('Cool bounce',(2.7,-2.1,1.6),1,3,210,(.85,.94,1))
lamp('Contour',(-1.7,1.5,2.8),.6,3.2,400,(.86,.93,1))
lamp('Top card',(.4,.1,4.5),3,.83,350,(1,1,1))
lamp('Edge strip',(2.65,1.7,2.7),.6,3.1,380,(1,.9,.78))
lamp('Lower fill',(-.2,-3.5,.36),3,.86,55,(1,1,1))
back=mat('Sweep',(.44,.485,.54),0,.81,0)
# A plane for infinite orthographic views, plus a gently curved cyclorama.
verts=[];faces=[]
curve=[(-55 if b04 or b05 else -20,0),(2,0)]+[(2+2*math.sin(math.pi*i/36),2-2*math.cos(math.pi*i/36)) for i in range(1,19)]+[(4,10)]
for j,(y,z) in enumerate(curve):
    verts.extend([(-10,y,z-.003),(10,y,z-.003)])
    if j:faces.append((j*2-2,j*2-1,j*2+1,j*2))
me=bpy.data.meshes.new("Studio cove");me.from_pydata(verts,[],faces);me.update()
sweep=bpy.data.objects.new('Seamless background',me);studio.objects.link(sweep);me.materials.append(back)
for f in me.polygons:f.use_smooth=True
if b04 or b08:
    import cove
    cove.extend(sweep)
cameras={}
camcol=col('04 | Lenses')
def camera(name,azimuth,tilt):
    cam=bpy.data.cameras.new(name)
    cam.type='ORTHO';cam.display_size=.28
    ob=bpy.data.objects.new(name,cam);camcol.objects.link(ob)
    cameras[name]=(ob,math.radians(azimuth),math.radians(tilt))
for spec in [('front',0,0),('quarter',34,7),('right',90,0),('back',180,0),('rear',-143,7),('left',-90,0),('hero',-18,4)]:camera(*spec)

def setcam(name,h):
    cam,a,t=cameras[name]
    t=t or math.radians(2.6)
    if b04 or b05:
        t=max(t,math.radians(6.2 if h==2.1 else 5.6 if h<1.8 else 3.9))
    if name=='hero' and h>2.:a=abs(a)
    cam.data.ortho_scale=h*1.15
    target=(0,0,h*.5)
    aim(cam,(14*math.sin(a)*math.cos(t),-14*math.cos(a)*math.cos(t),h*.5+14*math.sin(t)),target)
    if (b04 or b05) and h!=2.1:
        pieces=next(item[2] for item in sets if item[1]==h)
        axis=Vector((math.cos(a),math.sin(a),0))
        xs=[axis.dot(ob.matrix_world@Vector(v)) for ob in pieces for v in ob.bound_box]
        cam.location+=axis*((min(xs)+max(xs))*.5)
        cam.data.ortho_scale=max(cam.data.ortho_scale,(max(xs)-min(xs))*(1.51 if args.draft else 1.46))
    if b08 and h<1.8:
        # Keep the full tail in the orthographic side/rear photo plates.
        axis=Vector((math.cos(a),math.sin(a),0))
        xs=[axis.dot(ob.matrix_world@Vector(v)) for ob in sets[0][2] for v in ob.bound_box]
        cam.location+=axis*((min(xs)+max(xs))*.5)
        cam.data.ortho_scale=max(cam.data.ortho_scale,(max(xs)-min(xs))*1.49)
    scene.camera=cam
    sweep.rotation_euler[2]=a

def assemble(s):
    name=['normal','super'][s]
    h=(2.14 if s else 1.75) if b05 else (2.13 if s else 1.66) if b08 or b04 else (2.052 if s else 1.648) if b02 else (2.1 if s else 1.52)
    scale=.001 if folder else h/(1036 if not s else 834)
    container=col('02 | SUPER 超级形态' if s else '01 | NORMAL 普通形态')
    group=[]
    for module,desc in [(shell,'01 | Helmet & shell'),(arms,'02 | Arms & hands'),(legs,'03 | Legs & feet')]:
        part=col(desc+' / '+name,container)
        existing=set(scene.objects)
        if b04 or b05 or b08 or (b02 and module is shell):
            module.build(s,M,animated=args.rig)
        else:module.build(s,M)
        parts=[obj for obj in scene.objects if obj not in existing]
        for ob in parts:
            if folder:
                assert 'part' in ob,ob.name
                ob['form']=name
            for c in tuple(ob.users_collection): c.objects.unlink(ob)
            part.objects.link(ob)
            # Keep local bevel widths stable by uniformly transforming local axes
            ob.location*=scale;ob.scale*=scale
        group.extend(parts)
    bpy.context.view_layer.update()
    print('PARTS',name,len(group),flush=True)
    return name,h,group,container
def export(name,objects):
    bpy.ops.object.select_all(action='DESELECT')
    for ob in objects:ob.select_set(True)
    bpy.context.view_layer.objects.active=objects[0]
    output=web/'models'/(name+'.glb')
    bpy.ops.export_scene.gltf(filepath=str(output),export_format='GLB',use_selection=True,
        export_apply=True,export_animations=False,export_yup=True,export_texcoords=False,
        export_cameras=False,export_lights=False,export_extras=False,export_normals=True)
    # A compressed JS mirror lets a double-clicked HTML page work without file fetch permissions.
    import gzip
    data=output.read_bytes()
    payload=base64.b64encode(gzip.compress(data,compresslevel=5,mtime=0)).decode()
    (web/'models'/(name+'.js')).write_text('window.KABU['+json.dumps(name)+']="'+payload+'";\n',encoding='ascii')
    print('GLB',name,len(data),len(payload),flush=True)

sets=[] if args.stage else [assemble(s) for s in (False,True) if args.mode in ('both',('super' if s else 'normal'))]
def display(entry):
    for item in sets:
        item[-1].hide_render=item!=entry
        item[-1].hide_viewport=item!=entry
    bpy.context.view_layer.update()
if args.export or not args.draft:
    for entry in sets:
        display(entry)
        export(entry[0],entry[2])
    display(sets[0])
    for k in cameras:setcam(k,sets[0][1])
    setcam('hero',sets[0][1])
    bpy.ops.object.select_all(action='DESELECT')
    bpy.context.view_layer.objects.active=None
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type=='VIEW_3D':
                sp=area.spaces.active;sp.shading.color_type='MATERIAL'
                sp.overlay.show_overlays=False
                sp.region_3d.view_perspective='CAMERA'
                sp.region_3d.view_camera_zoom=7
    if args.mode=='both':
        for name,h,objects,container in sets:
            container.hide_render=False
            container.hide_viewport=False
            root=bpy.data.objects.new(name.upper()+' | Origin',None)
            container.objects.link(root)
            root.empty_display_type='CIRCLE';root.empty_display_size=.24
            for ob in objects:ob.parent=root
            root.location.x=(-1 if name=='normal' else 1)*(.827 if b05 else .865 if b04 else .654 if b08 else .55)
            root.rotation_euler.z=math.radians(15 if name=='normal' else -14)
        for k in cameras:
            setcam(k,2.1)
            scene.camera.data.ortho_scale=3.59 if b05 else 3.67 if b04 else 3.19 if b08 else 3.06
        setcam('front',2.1)
        scene.camera.data.ortho_scale=3.59 if b05 else 3.67 if b04 else 3.19 if b08 else 3.06
        scene.render.resolution_x=1920;scene.render.resolution_y=1536
        scene.render.filepath='//renders/pair.png'
        note=bpy.data.texts.new('START · '+label)
        note.write('两套独立静态造型，未绑定。以指定皮套照为比例依据，单位为米。\\n组根节点负责移位与旋转，双机同框默认略向内。\\n正交机位在 04 集合中，切换机位时可一同旋转摄影棚背景。F12 渲染。')
        bpy.ops.wm.save_as_mainfile(filepath=str(project/(model+'_pair.blend')),compress=True)
        if not args.draft and not args.no_render:
            scene.render.filepath=str(web/'stills'/'pair.png')
            bpy.ops.render.render(write_still=True)
        for name,h,objects,container in sets:
            for ob in objects:ob.parent=None
        scene.render.resolution_x,scene.render.resolution_y=(700,980) if args.draft else (1500,2000)
if not args.no_render:
    for entry in sets:
        name,h,objects,container=entry
        display(entry)
        for a in args.angles.split(','):
            setcam(a,h)
            scene.render.filepath=str((work if args.draft else web/'stills')/(name+'-'+a+'.png'))
            bpy.ops.render.render(write_still=True)

