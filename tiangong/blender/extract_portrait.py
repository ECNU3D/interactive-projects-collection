"""Optional regeneration of the reduced sculpt in wukong-head.ply.
Source: 悟空高模 by zhaofengalagong, CC BY 4.0
https://sketchfab.com/3d-models/ab626adf1af342f5a32eab4ed9b86ac9
https://creativecommons.org/licenses/by/4.0/
Run with blender -b --python blender/extract_portrait.py -- /path/to/original.glb
"""
from pathlib import Path
import sys

import bmesh
import bpy

path = Path(sys.argv[sys.argv.index('--') + 1]).resolve()
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(path))
bpy.ops.object.select_all(action='DESELECT')
parts = [o for o in bpy.data.objects if o.type == 'MESH' and o.data.materials[0].name == 'Material']
for obj in parts:
    obj.select_set(True)
bpy.context.view_layer.objects.active = parts[0]
bpy.ops.object.join()
obj = bpy.context.object
obj.data.transform(obj.matrix_world)
obj.parent = None
obj.matrix_world.identity()
mesh = bmesh.new()
mesh.from_mesh(obj.data)
# Cut under the chin. Hair will cover the back half of the cranium.
cut = [v for v in mesh.verts if v.co.z < -1.085 or v.co.y > .45]
bmesh.ops.delete(mesh, geom=cut, context='VERTS')
bmesh.ops.remove_doubles(mesh, verts=list(mesh.verts), dist=.00002)
mesh.to_mesh(obj.data)
mesh.free()
mod = obj.modifiers.new(name='Contour preserving simplification', type='DECIMATE')
mod.ratio = min(1., 16500 / len(obj.data.polygons))
mod.use_collapse_triangulate = True
bpy.ops.object.modifier_apply(modifier=mod.name)
print('Sculpt triangles', len(obj.data.polygons))
bpy.ops.wm.ply_export(filepath=str(Path(__file__).with_name('wukong-head.ply')),
                      export_selected_objects=True, export_uv=False, export_normals=False,
                      export_colors='NONE', forward_axis='Y', up_axis='Z')
