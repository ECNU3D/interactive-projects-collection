"""blender -b --factory-startup --python blender/camp-far.py. Lighter copies of the camp kit, same UVs and maps."""
import bpy;from pathlib import Path
R=Path(__file__).resolve().parents[1];bpy.ops.wm.read_factory_settings(use_empty=True)
keep={'CampTent':.17,'DuffelA':.3,'DuffelB':.3,'CoilA':.35,'CoilB':.35,'Oxygen':.28,'Barrel':.35,'rock':.07}
for f in('camp','boulder'):bpy.ops.import_scene.gltf(filepath=str(R/f'assets/{f}.glb'))
for o in list(bpy.data.objects):
    k=next((k for k in keep if o.type=='MESH' and (o.data.name.startswith(k) or o.name.startswith(k))),None)
    if not k:bpy.data.objects.remove(o);continue
    bpy.context.view_layer.objects.active=o;o.select_set(True)
    # Split normals double the vertices along seams; weld first so that decimation keeps the surface closed.
    w=o.modifiers.new('w','WELD');w.merge_threshold=1e-5;m=o.modifiers.new('d','DECIMATE');m.ratio=keep[k];m.use_collapse_triangulate=True
    for x in('w','d'):bpy.ops.object.modifier_apply(modifier=x)
    o.data.materials.clear();o.name=o.data.name='Stone' if k=='rock' else k;print('FAR',o.name,len(o.data.polygons))
bpy.ops.export_scene.gltf(filepath=str(R/'assets/camp-far.glb'),export_format='GLB',export_materials='NONE',export_tangents=False)
