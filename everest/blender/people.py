"""blender -b --factory-startup -P blender/people.py -- NAME... Rigs, simplifies,
shades and exports the people measured by people_form.py. `look` renders them."""
import bpy,sys,numpy as np,math
from pathlib import Path
from mathutils import Vector as V,Matrix,Quaternion
R=Path(__file__).resolve().parents[1];S=R/'.cache/people/out';args=sys.argv[sys.argv.index('--')+1:]
look='look' in args;names=[a for a in args if a not in('look','lighten')];TRI=16000
bpy.ops.wm.read_factory_settings(use_empty=True)
def lighten(name):
    d=np.load(S/f'{name}-dense.npz');v=d['v'];me=bpy.data.meshes.new(name);me.from_pydata(v.tolist(),[],d['f'].tolist());ob=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(ob);bpy.context.view_layer.objects.active=ob
    # Faces and hands keep more triangles than trousers.
    g=ob.vertex_groups.new(name='keep');h=float(d['tall']);top=v[:,1]>h*.845;g.add(np.where(~top)[0].tolist(),1,'REPLACE');g.add(np.where(top)[0].tolist(),.3,'REPLACE')
    m=ob.modifiers.new('d','DECIMATE');m.ratio=(4200 if name=='pack' else TRI)/len(me.polygons);m.vertex_group='keep';m.vertex_group_factor=.6;bpy.ops.object.modifier_apply(modifier='d');me=ob.data;me.calc_loop_triangles()
    co=np.empty(len(me.vertices)*3,np.float32);me.vertices.foreach_get('co',co);f=np.empty(len(me.loop_triangles)*3,np.int32);me.loop_triangles.foreach_get('vertices',f);np.savez(S/f'{name}-low.npz',v=co.reshape(-1,3),f=f.reshape(-1,3));print(name,'low',len(co)//3)
def person(name):
    d=np.load(S/f'{name}.npz');v=d['v'];co=np.stack([v[:,0],-v[:,2],v[:,1]],1);me=bpy.data.meshes.new(name);me.from_pydata(co.tolist(),[],d['f'].tolist())
    uv=me.uv_layers.new(name='UVMap');li=np.empty(len(me.loops),int);me.loops.foreach_get('vertex_index',li);uv.data.foreach_set('uv',d['uv'][li].ravel().astype(np.float32))
    ob=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(ob);bones=[str(b) for b in d['bones']]
    for i,b in enumerate(bones):
        g=ob.vertex_groups.new(name=b);w=d['w'][:,i]
        for q in range(1,33):
            idx=np.where(np.round(w*32)==q)[0]
            if len(idx):g.add(idx.tolist(),q/32,'REPLACE')
    bpy.context.view_layer.objects.active=ob;ob.select_set(True)
    # Weld the chart seams, keep the texture coordinates per corner.
    bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.remove_doubles(threshold=1e-5);bpy.ops.object.mode_set(mode='OBJECT')
    bpy.ops.object.shade_smooth()
    mat=bpy.data.materials.new(name);mat.use_nodes=True;n=mat.node_tree.nodes;l=mat.node_tree.links;t=n.new('ShaderNodeTexImage');t.image=bpy.data.images.load(str(S/f'{name}.png'));p=n['Principled BSDF'];l.new(t.outputs[0],p.inputs['Base Color']);p.inputs['Roughness'].default_value=.86
    if look:
        bw=n.new('ShaderNodeBump');bw.inputs['Strength'].default_value=.25;bw.inputs['Distance'].default_value=.004;l.new(t.outputs[0],bw.inputs['Height']);l.new(bw.outputs[0],p.inputs['Normal'])
    ob.data.materials.append(mat)
    arm=bpy.data.armatures.new(name+'Rig');rig=bpy.data.objects.new(name+'Rig',arm);bpy.context.collection.objects.link(rig);bpy.context.view_layer.objects.active=rig;bpy.ops.object.mode_set(mode='EDIT');J={b:V((j[0],-j[2],j[1])) for b,j in zip(bones,d['joints'])}
    par=dict(Spine='Hips',Chest='Spine',Head='Chest')
    for s in 'LR':par.update({'Upper'+s:'Chest','Fore'+s:'Upper'+s,'Hand'+s:'Fore'+s,'Thigh'+s:'Hips','Shin'+s:'Thigh'+s,'Foot'+s:'Shin'+s})
    for b in bones:e=arm.edit_bones.new(b);e.head=J[b];e.tail=J[b]+V((0,0,.08));e.roll=0
    for b,q in (par.items() if len(bones)>1 else ()):arm.edit_bones[b].parent=arm.edit_bones[q]
    bpy.ops.object.mode_set(mode='OBJECT');ob.parent=rig;m=ob.modifiers.new('Armature','ARMATURE');m.object=rig
    print(name,len(me.vertices),len(me.polygons));return rig,ob
def pose(rig,b,axis,deg):
    p=rig.pose.bones[b];p.rotation_mode='QUATERNION';q=Quaternion(V(axis),math.radians(deg));m=p.bone.matrix_local.to_quaternion();p.rotation_quaternion=(m.inverted()@q@m)@p.rotation_quaternion
if 'lighten' in args:
    for n in names:lighten(n)
    sys.exit()
people=[person(n) for n in names]
if look:
    sc=bpy.context.scene;sc.render.engine='CYCLES';sc.cycles.samples=40;sc.cycles.use_denoising=True
    try:
        pr=bpy.context.preferences.addons['cycles'].preferences
    except KeyError:
        import addon_utils;addon_utils.enable('cycles');pr=bpy.context.preferences.addons['cycles'].preferences
    pr.compute_device_type='OPTIX';pr.get_devices();[setattr(d,'use',True) for d in pr.devices];sc.cycles.device='GPU'
    w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.45,.58,.8,1);w.node_tree.nodes['Background'].inputs[1].default_value=.7
    sun=bpy.data.objects.new('s',bpy.data.lights.new('s','SUN'));sc.collection.objects.link(sun);sun.data.energy=3.2;sun.data.angle=.01;sun.rotation_euler=(.9,0,-.7);sc.view_settings.view_transform='AgX'
    bpy.ops.mesh.primitive_plane_add(size=60);fl=bpy.context.object;fm=bpy.data.materials.new('f');fm.use_nodes=True;fm.node_tree.nodes['Principled BSDF'].inputs[0].default_value=(.45,.43,.42,1);fl.data.materials.append(fm)
    cam=bpy.data.objects.new('c',bpy.data.cameras.new('c'));sc.collection.objects.link(cam);sc.camera=cam
    pose_on='pose' in names
    for rig,ob in people:
        for q,_ in people:
            for o in(q,*q.children):o.hide_render=o.name.replace('Rig','')!=ob.name
        i=people.index((rig,ob));base=S/ob.name
        def shot(tag,ang,h,dist,lens,res):
            cam.data.lens=lens;a=math.radians(ang);cam.location=(math.sin(a)*dist,-math.cos(a)*dist,h);cam.rotation_euler=(math.pi/2,0,a);sc.render.resolution_x,sc.render.resolution_y=res;sc.render.filepath=f'{base}-{tag}.png';bpy.ops.render.render(write_still=True)
        for k,a in enumerate((0,40,90,180)):shot(f'b{k}',a,.92,6,95,(460,520))
        for k,a in enumerate((0,35,80)):shot(f'h{k}',a,float(np.load(S/f'{ob.name}.npz')['tall'])*.91,2.2,110,(420,420))
else:
    # Compact files for the browser: 16-bit positions and coordinates, 8-bit normals and weights.
    import json,struct
    out=R/'assets/people';out.mkdir(exist_ok=True)
    for rig,ob in people:
        d=np.load(S/f'{ob.name}.npz');me=ob.data;me.calc_loop_triangles();uv=me.uv_layers[0].data;nv={};P=[];N_=[];T=[];src=[];idx=[]
        for t in me.loop_triangles:
            for l,vi in zip(t.loops,t.vertices):
                q=uv[l].uv;k=(vi,round(q.x*65535),round(q.y*65535))
                if k not in nv:nv[k]=len(P);c=me.vertices[vi].co;n=me.vertices[vi].normal;P.append((c.x,c.z,-c.y));N_.append((n.x,n.z,-n.y));T.append((max(0,min(65535,k[1])),max(0,min(65535,k[2]))));src.append(vi)
                idx.append(nv[k])
        P=np.array(P);lo,hi=P.min(0),P.max(0);G={g.index:g.name for g in ob.vertex_groups};bones=[str(b) for b in d['bones']];J=np.zeros((len(P),4),np.uint8);W=np.zeros((len(P),4))
        for i,vi in enumerate(src):
            for j,g in enumerate(sorted(me.vertices[vi].groups,key=lambda g:-g.weight)[:4]):J[i,j]=bones.index(G[g.group]);W[i,j]=g.weight
        W/=np.maximum(W.sum(1)[:,None],1e-6);W=np.round(W*255);W[:,0]+=255-W.sum(1)
        head=dict(n=len(P),t=len(idx)//3,lo=lo.round(5).tolist(),hi=hi.round(5).tolist(),bones=bones,joints=np.round(d['joints'],4).tolist(),tall=float(d['tall']));h=json.dumps(head,separators=(',',':')).encode();h+=b' '*((-len(h))%4)
        pos=np.zeros((len(P),4),np.uint16);pos[:,:3]=np.round((P-lo)/(hi-lo)*65535);nr=np.zeros((len(P),4),np.int8);nr[:,:3]=np.round(np.array(N_)*127)
        (out/f'{ob.name}.bin').write_bytes(struct.pack('<I',len(h))+h+pos.tobytes()+np.array(T,np.uint16).tobytes()+nr.tobytes()+J.tobytes()+W.astype(np.uint8).tobytes()+np.array(idx,np.uint16).tobytes())
        print(ob.name,len(P),(out/f'{ob.name}.bin').stat().st_size)
    x=0
    for rig,ob in people:rig.location.x=x;x+=2.2
    if len(people)>8:bpy.ops.file.pack_all();bpy.ops.wm.save_as_mainfile(filepath=str(R/'blender/people.blend'),compress=True)
