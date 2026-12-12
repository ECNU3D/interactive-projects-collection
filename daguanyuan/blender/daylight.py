"""Key the master scene's sun, moon, atmosphere and shared lantern lamps through one garden day."""
import math
import bpy
from mathutils import Vector

def smooth(x,lo,hi):
    t=max(0,min(1,(x-lo)/(hi-lo)))
    return t*t*(3-2*t)

def animate(scene, collection, sun, anchors, materials):
    world=scene.world.node_tree
    atmosphere=world.nodes.new("ShaderNodeTexSky")
    atmosphere.sky_type="MULTIPLE_SCATTERING"
    atmosphere.sun_disc=False
    backdrop=world.nodes.new("ShaderNodeMixRGB")
    backdrop.inputs[1].default_value=(.025,.045,.095,1)
    world.links.new(atmosphere.outputs[0],backdrop.inputs[2])
    background=world.nodes.get("Background")
    world.links.new(backdrop.outputs[0],background.inputs[0])
    moon_data=bpy.data.lights.new("月光","SUN");moon_data.angle=.035;moon_data.color=(.51,.67,1.)
    moon=bpy.data.objects.new("月光",moon_data);collection.objects.link(moon)
    lights={}
    for x,y,z,power in anchors:
        if power not in lights:
            light=bpy.data.lights.new(f"灯火 {power}","POINT")
            light.color=(1.,.53,.23);light.shadow_soft_size=.24
            lights[power]=light
        lamp=bpy.data.objects.new("灯芯",lights[power])
        collection.objects.link(lamp);lamp.location=(x,-z,y-.08)
    emission=[]
    for name,color,power in [("window-paper",(1.,.42,.16,1),.28),("window-dim",(1.,.40,.13,1),.068),
                             ("lantern-ivory",(1.,.58,.23,1),1.5),("lantern-silk",(1.,.26,.055,1),1.9)]:
        if name not in materials: continue
        nodes=materials[name].node_tree.nodes
        bs=nodes.get("Principled BSDF");bs.inputs["Emission Color"].default_value=color
        emission.append((bs.inputs["Emission Strength"],power))
    scene.frame_start=1;scene.frame_end=577
    for half in range(49):
        hour=half/2;frame=1+half*12
        angle=math.radians((hour-12)*15);dec=math.radians(9);lat=math.radians(32)
        east=-math.cos(dec)*math.sin(angle)
        up=math.sin(lat)*math.sin(dec)+math.cos(lat)*math.cos(dec)*math.cos(angle)
        south=math.sin(lat)*math.cos(dec)*math.cos(angle)-math.cos(lat)*math.sin(dec)
        daylight=smooth(up,-.08,.27);gold=1-smooth(up,.06,.50)
        night=1-smooth(up,-.11,.14)
        direction=Vector((east,-south,up))
        for obj,vec in [(sun,-direction),(moon,direction)]:
            obj.rotation_mode="QUATERNION"
            q=vec.to_track_quat("-Z","Y")
            q.make_compatible(obj.rotation_quaternion)
            obj.rotation_quaternion=q;obj.keyframe_insert("rotation_quaternion",frame=frame)
        sun.data.energy=daylight*(2.55+.8*daylight)
        sun.data.color=(1.,.98-.43*gold,.90-.62*gold)
        sun.data.keyframe_insert("energy",frame=frame);sun.data.keyframe_insert("color",frame=frame)
        moon.data.energy=.35*(1-smooth(up,-.24,-.06));moon.data.keyframe_insert("energy",frame=frame)
        atmosphere.sun_elevation=max(-.12,math.asin(up));atmosphere.keyframe_insert("sun_elevation",frame=frame)
        atmosphere.sun_rotation=math.atan2(-south,east)%(2*math.pi);atmosphere.keyframe_insert("sun_rotation",frame=frame)
        backdrop.inputs[0].default_value=smooth(up,-.19,.1);backdrop.inputs[0].keyframe_insert("default_value",frame=frame)
        background.inputs[1].default_value=.28+.13*night;background.inputs[1].keyframe_insert("default_value",frame=frame)
        for power,light in lights.items():
            light.energy=power*1.7*night;light.keyframe_insert("energy",frame=frame)
        for socket,power in emission:
            socket.default_value=night*power;socket.keyframe_insert("default_value",frame=frame)
    for label,hour in [("清晨",6.4),("正午",12),("黄昏",18.2),("月夜",21.5)]:
        scene.timeline_markers.new(label,frame=round(1+24*hour))
    scene.frame_set(round(1+24*16.3))
