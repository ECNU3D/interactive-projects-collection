"""blender -b --python blender/scan.py. Import Poly Haven scan and retain UVs."""
import bpy
from pathlib import Path
from mathutils import Vector
root=Path(__file__).resolve().parents[1]
src=root/'.cache'/'survey'
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(src/'boulder_01.gltf'))
o=next(o for o in bpy.context.scene.objects if o.type=='MESH')
o.name='Boulder'
bpy.context.view_layer.objects.active=o
import bmesh
bm=bmesh.new();bm.from_mesh(o.data)
bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=.00002)
bm.to_mesh(o.data);bm.free();o.data.update()
mod=o.modifiers.new('GameLOD','DECIMATE')
mod.ratio=min(1,4400/len(o.data.polygons))
bpy.ops.object.modifier_apply(modifier=mod.name)
bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
lo,hi=Vector(o.bound_box[0]),Vector(o.bound_box[6])
for v in o.data.vertices:
    for i in range(3):v.co[i]=(v.co[i]-lo[i])*2/(hi[i]-lo[i])-1
o.data.update()
print('rock triangles',len(o.data.polygons))
bpy.context.preferences.filepaths.save_version=0
bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=str(root/'blender'/'boulder.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(root/'assets'/'boulder.glb'),export_materials='NONE',export_texcoords=True,export_normals=True)
