"""Run with Blender --background --python-exit-code 1 --python blender/build.py."""
from pathlib import Path
import sys, json, math, subprocess, shutil, os
from collections import defaultdict
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/"blender"))
from meshwork import *
from architecture import member,roof,guardian
from joinery import DETAILS
from botany import plant
from figures import anatomy_sources,figure
from landscape import ground,trail,scholar_rock
from daylight import animate
from scene_file import save_scene

CACHE=ROOT/"build/garden"; OUT=ROOT/"assets/garden"; TEX=OUT/"textures"
PLAN=json.loads((CACHE/"plan.json").read_text(encoding="utf8"))
OUT.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.render.engine='CYCLES'
scene.cycles.samples=32
scene.render.resolution_x=1600; scene.render.resolution_y=900; scene.render.resolution_percentage=100
bpy.context.preferences.filepaths.save_version=0
def collection(name):
    c=bpy.data.collections.new(name)
    scene.collection.children.link(c)
    return c
PACKER=str(ROOT/"blender/pack.mjs")
node=shutil.which('node') or 'node'
def export(name,objects):
    for ob in bpy.context.selected_objects: ob.select_set(False)
    for ob in objects: ob.select_set(True)
    raw=str(CACHE/(name+".glb"))
    bpy.ops.export_scene.gltf(filepath=raw,export_format="GLB",use_selection=True,
        export_animations=False,export_cameras=False,export_lights=False,
        export_vertex_color="ACTIVE",export_all_vertex_colors=False,export_yup=True)
    args=[node,PACKER,"-i",raw,"-o",str(OUT/(name+".glb")),"-cc","-ce","ext","-kn","-km","-kv","-vtf","-vp","16"]
    subprocess.run(args,check=True,stdout=subprocess.DEVNULL)
    if name.startswith("court-"):
        far=list(args); far[far.index("-o")+1]=str(OUT/(name+"-far.glb"))
        subprocess.run(far+["-si","0.16","-sp","-se","0.035"],check=True,stdout=subprocess.DEVNULL)
    Path(raw).unlink()
    print("PACKED",name,flush=True)
def bounds(objects):
    boxes=[ob.matrix_world@V(p) for ob in objects for p in ob.bound_box]
    return [round(min(p.x for p in boxes),2),round(max(p.x for p in boxes),2),
            round(min(-p.y for p in boxes),2),round(max(-p.y for p in boxes),2)]
def activate(c): scene.collection.children.link(c)
def detach(c): scene.collection.children.unlink(c)
def material_images():
    aliases={"ridge":"rock","bamboo":"wood","tile":"ceramic","liuli":"ceramic","lantern-silk":"silk",
             "lantern-ivory":"paper","window-paper":"paper","window-dim":"paper"}
    for name,m in MATERIALS.items():
        key=aliases.get(name,name)
        f=next((TEX/(key+ext) for ext in (".jpg",".png") if (TEX/(key+ext)).exists()),None)
        if not f: continue
        nt=m.node_tree; bs=nt.nodes.get('Principled BSDF')
        pic=nt.nodes.new("ShaderNodeTexImage"); pic.image=bpy.data.images.load(str(f),check_existing=True)
        mix=nt.nodes.new("ShaderNodeMixRGB"); mix.blend_type="MULTIPLY"; mix.inputs[0].default_value=1
        nt.links.new(nt.nodes.get("Color Attribute").outputs[0],mix.inputs[1])
        if name.startswith("hair-") or name in ("fern_02","shrub_03","grass_medium_01","woodland_leaves"):
            nt.links.new(pic.outputs["Alpha"],bs.inputs["Alpha"])
        nt.links.new(pic.outputs[0],mix.inputs[2]); nt.links.new(mix.outputs[0],bs.inputs["Base Color"])
        finish=TEX/(key+"-surface.jpg")
        if finish.exists():
            detail=nt.nodes.new("ShaderNodeTexImage");detail.image=bpy.data.images.load(str(finish),check_existing=True)
            detail.image.colorspace_settings.name="Non-Color"
            channels=nt.nodes.new("ShaderNodeSeparateColor");nt.links.new(detail.outputs[0],channels.inputs[0])
            amount=nt.nodes.new("ShaderNodeMath");amount.operation="MULTIPLY"
            amount.inputs[1].default_value=bs.inputs["Roughness"].default_value
            nt.links.new(channels.outputs["Green"],amount.inputs[0]);nt.links.new(amount.outputs[0],bs.inputs["Roughness"])
        nfile=TEX/(key+"-n.jpg")
        if nfile.exists():
            image=nt.nodes.new("ShaderNodeTexImage"); image.image=bpy.data.images.load(str(nfile),check_existing=True)
            image.image.colorspace_settings.name="Non-Color"
            nm=nt.nodes.new("ShaderNodeNormalMap"); nm.inputs["Strength"].default_value=.52
            nt.links.new(image.outputs[0],nm.inputs["Color"]);nt.links.new(nm.outputs[0],bs.inputs["Normal"])

manifest={key:PLAN[key] for key in ("colliders","platforms","regions","interiors")}
manifest.update(blocks=[],specimens=[],libraries={},lamps=[])
allcols=[]; chunks=defaultdict(list); meshcount=0
for zone,data in PLAN["zones"].items():
    if not (data["parts"] or data["roofs"] or data["details"]): continue
    col=collection(zone); allcols.append(col)
    m=Mesh()
    for record in data["parts"]: member(m,record)
    for kind,detail in data["details"]: DETAILS[kind](m,detail)
    for spec in data["roofs"]: roof(m,spec)
    manifest["lamps"].extend(m.lamps)
    ob=m.finish(zone,col)
    if ob is None: continue
    bpy.context.view_layer.update()
    a,b,c,d=bounds([ob])
    chunk="walls-bridges" if max(b-a,d-c)>200 else "court-%d-%d"%(math.floor(((a+b)/2+195)/95),math.floor((-(c+d)/2+39)/80))
    if zone.startswith("in-"): chunk="rooms-"+str(math.floor((-(c+d)/2+35)/170))
    chunks[chunk].append(ob); meshcount+=1
land=collection("Ground and water"); allcols.append(land)
terrain=ground(PLAN,land); paths=trail(PLAN,land)
if paths: terrain.append(paths)
chunks["landscape"]=terrain
for name,objects in chunks.items():
    bpy.context.view_layer.update()
    manifest["blocks"].append({"name":name,"bounds":bounds(objects),"zones":[o.name for o in objects]})
    export(name,objects)
for col in allcols: detach(col)
library=collection("Specimen masters")
kinds=sorted({p[0] for z in PLAN["zones"].values() for p in z["specimens"]})
masters={}
for kind in kinds:
    for lod in ("far","near"):
        objects=[]
        for i in range(2):
            if kind=="lion": m=guardian()
            elif kind=="taihu": m=scholar_rock(i,library)
            else: m=plant(kind,i,lod=="far")
            ob=m.finish(f"{kind}_{i}",library); objects.append(ob)
        export(f"{kind}-{lod}",objects)
        if lod=="far":
            for ob in objects:
                mesh=ob.data; bpy.data.objects.remove(ob,do_unlink=True); bpy.data.meshes.remove(mesh)
        else:
            for i,ob in enumerate(objects): masters[(kind,i)]=ob;library.objects.unlink(ob)
    manifest["libraries"][kind]=[f"{kind}-far",f"{kind}-near"]
source=anatomy_sources(CACHE)
cast=[]
for k in PLAN["figures"]+PLAN["groups"]:
    key=k.get("id",k.get("key")); ob=figure(k,source).finish("fig_"+key,library);cast.append(ob)
export("figures",cast)
for ob in cast: library.objects.unlink(ob)
for col in allcols: activate(col)
for zone,data in PLAN["zones"].items():
    col=bpy.data.collections.get(zone) or collection(zone)
    for kind,i,x,y,z,s,angle in data["specimens"]:
        ob=masters[kind,i].copy();col.objects.link(ob)
        ob.location=(x,-z,y);ob.rotation_euler.z=angle;ob.scale=(s,s,s)
        manifest["specimens"].append([kind,i,x,y,z,s,angle])
people=collection("府中人物")
for f,master in zip(PLAN["figures"],cast):
    ob=master.copy();people.objects.link(ob);ob.name=f["name"]
    ob.location=(f["x"],-f["z"],f["y"]);ob.rotation_euler.z=f["yaw"]
# Ambient agents are placed from their deterministic navigation spawns.
for item in PLAN.get("crowd",[]):
    key,x,y,z,angle,s=item
    master=next(o for o in cast if o.name=="fig_"+key)
    ob=master.copy();people.objects.link(ob); ob.location=(x,-z,y);ob.rotation_euler.z=angle;ob.scale=(s,s,s)
material_images()
world=bpy.data.worlds.new("江南天光");scene.world=world;world.use_nodes=True
nt=world.node_tree;env=nt.nodes.new("ShaderNodeTexEnvironment")
env.image=bpy.data.images.load(str(TEX/"sky.jpg"),check_existing=True)
nt.links.new(env.outputs[0],nt.nodes["Background"].inputs[0]);nt.nodes["Background"].inputs[1].default_value=.55
lights=collection("光照与机位")
sun=bpy.data.lights.new("午后斜阳","SUN");sun.energy=3.1;sun.angle=math.radians(2)
ob=bpy.data.objects.new(sun.name,sun);lights.objects.link(ob)
ob.rotation_euler=V((-.65,.50,-.78)).to_track_quat("-Z","Y").to_euler()
animate(scene,lights,ob,manifest["lamps"],MATERIALS)
cam=bpy.data.cameras.new("园中视角");ob=bpy.data.objects.new(cam.name,cam);lights.objects.link(ob)
ob.location=(-126,303,2.25);ob.rotation_euler=(V((-118,329,3.8))-ob.location).to_track_quat("-Z","Y").to_euler()
cam.lens=27;cam.clip_end=1600;scene.camera=ob
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=="VIEW_3D":
            area.spaces.active.region_3d.view_perspective="CAMERA"
            area.spaces.active.clip_end=1600
            area.spaces.active.shading.color_type="VERTEX"
bpy.ops.file.pack_all()
# Link botanical meshes, the cast and the Ning residence so both source files stay portable.
master_meshes={ob.data for ob in [*masters.values(),*cast]}
master_meshes.update(ob.data for ob in scene.objects if ob.type=="MESH" and ob.name.startswith("ning-"))
library_file=ROOT/"blender/Garden-library.blend"
bpy.data.libraries.write(str(library_file),master_meshes,compress=True,fake_user=True)
with bpy.data.libraries.load(str(library_file),link=True) as (source,dest):
    dest.meshes=sorted(mesh.name for mesh in master_meshes)
linked={mesh.name:mesh for mesh in dest.meshes}
for mesh in master_meshes: mesh.user_remap(linked[mesh.name])
next(iter(linked.values())).library.filepath="//Garden-library.blend"
save_scene(ROOT/"blender/大观园.blend")
(OUT/"world.json").write_text(json.dumps(manifest,ensure_ascii=False,separators=(",",":")),encoding="utf8")
print(f"Garden built: {meshcount} architectural and interior units, {len(manifest['specimens'])} planted and sculpted instances.",flush=True)
