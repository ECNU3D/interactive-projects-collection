"""Render the entry cover from the saved estate. Run with the master .blend open."""
from pathlib import Path
import sys
import bpy
from mathutils import Vector
sys.path.insert(0,str(Path(__file__).resolve().parent))
from scene_file import save_scene

scene=bpy.context.scene
scene.frame_set(421)
scene.camera.location=(-48,284,2.45)
scene.camera.rotation_euler=(Vector((-21,293.5,2.7))-scene.camera.location).to_track_quat('-Z','Y').to_euler()
scene.camera.data.lens=34
scene.view_settings.exposure=-.45
scene.render.resolution_x=1824;scene.render.resolution_y=1026
scene.render.resolution_percentage=100
scene.cycles.samples=48;scene.cycles.use_denoising=True
water=bpy.data.materials.get("water")
if water and not water.node_tree.nodes.get("Stream ripples"):
    nt=water.node_tree;bs=nt.nodes.get("Principled BSDF")
    bs.inputs["Roughness"].default_value=.095
    bs.inputs["Metallic"].default_value=.26
    bs.inputs["IOR"].default_value=1.333
    bs.inputs["Transmission Weight"].default_value=.3
    tex=nt.nodes.new("ShaderNodeTexNoise");tex.name="Stream ripples";tex.inputs["Scale"].default_value=10
    coord=nt.nodes.new("ShaderNodeTexCoord");nt.links.new(coord.outputs["Object"],tex.inputs[0])
    bump=nt.nodes.new("ShaderNodeBump");bump.inputs["Strength"].default_value=.26;bump.inputs["Distance"].default_value=.023
    nt.links.new(tex.outputs["Fac"],bump.inputs["Height"]);nt.links.new(bump.outputs[0],bs.inputs["Normal"])
scene.render.filepath="//../assets/garden/cover.jpg"
scene.render.image_settings.file_format="JPEG";scene.render.image_settings.quality=92
bpy.context.preferences.filepaths.save_version=0
save_scene(bpy.data.filepath)
prefs=bpy.context.preferences.addons["cycles"].preferences
for backend in ("OPTIX","HIP","METAL","CUDA"):
    try:
        prefs.compute_device_type=backend;prefs.get_devices()
        if any(d.type==backend for d in prefs.devices):
            for d in prefs.devices:d.use=d.type==backend
            scene.cycles.device="GPU";break
    except (TypeError,RuntimeError):continue
bpy.ops.render.render(write_still=True)
