"""High camp tent interior, path traced from the player's fixed seat.

blender -b --factory-startup --python blender/tent.py -- [model|preview|render]
Z up, door towards +Y. Cloth and bags are simulated, light is rendered in four
additive layers (sky, sun, lantern, stove) with the open door left transparent.
"""
import bpy,bmesh,math,random,sys
from math import sin,cos,pi,sqrt,atan2
from mathutils import Vector as V,Matrix,noise,Euler
from pathlib import Path
ROOT=Path(globals().get('ROOT_DIR') or Path(__file__).resolve().parents[1])
rng=random.Random(8848);R=rng.uniform
RX,RY,H=1.10,1.22,1.16
FINE=True   # camp.py lowers this for real-time meshes
EYE=V((-.03,-.42,.80))
def reset():
    for o in list(bpy.data.objects):bpy.data.objects.remove(o,do_unlink=True)
    for group in (bpy.data.meshes,bpy.data.curves,bpy.data.materials,bpy.data.lights,bpy.data.cameras,bpy.data.worlds,bpy.data.images):
        for d in list(group):group.remove(d)
def link(o):
    bpy.context.scene.collection.objects.link(o);return o
def mesh(name,v,f,mat=None,smooth=True,uv=None):
    m=bpy.data.meshes.new(name);m.from_pydata([tuple(p) for p in v],[],f);m.update()
    if smooth:m.shade_smooth()
    if uv:
        l=m.uv_layers.new(name='UV')
        for loop in m.loops:l.data[loop.index].uv=uv[loop.vertex_index]
    o=link(bpy.data.objects.new(name,m))
    if mat:m.materials.append(mat)
    return o
def bake(o):
    """Freeze modifiers into the mesh."""
    dg=bpy.context.evaluated_depsgraph_get();m=bpy.data.meshes.new_from_object(o.evaluated_get(dg),depsgraph=dg)
    old=o.data;o.modifiers.clear();o.data=m;bpy.data.meshes.remove(old);m.shade_smooth();return o
def simulate(objs,frames):
    s=bpy.context.scene;s.frame_start=1;s.frame_end=frames
    for f in range(1,frames+1):s.frame_set(f)
    for o in objs:bake(o)
    s.frame_set(1)
def cloth(o,group,mass=.12,tension=18,bend=.08,shrink=-.02,pressure=None,gravity=1,damp=8,self_hit=False,quality=9):
    m=o.modifiers.new('Cloth','CLOTH');c=m.settings
    c.quality=quality;c.mass=mass;c.tension_stiffness=c.compression_stiffness=tension;c.shear_stiffness=tension*.4;c.bending_stiffness=bend
    c.tension_damping=c.compression_damping=c.shear_damping=damp;c.bending_damping=.5;c.air_damping=2
    if group:c.vertex_group_mass=group
    c.shrink_min=shrink;c.effector_weights.gravity=gravity
    if pressure is not None:c.use_pressure=True;c.uniform_pressure_force=pressure
    m.collision_settings.use_self_collision=self_hit;m.collision_settings.distance_min=.004
    m.point_cache.frame_end=400
    return m
def collide(o,thick=.006,friction=12):
    m=o.modifiers.new('Collision','COLLISION');o.collision.thickness_outer=thick;o.collision.cloth_friction=friction;return o
# ---- materials -------------------------------------------------------------
class N:
    """Small helper for shader graphs."""
    def __init__(s,name):
        s.m=bpy.data.materials.new(name);s.m.use_nodes=True;s.t=s.m.node_tree;s.t.nodes.clear()
        s.out=s.t.nodes.new('ShaderNodeOutputMaterial')
    def a(s,kind,_in={},**props):
        n=s.t.nodes.new('ShaderNode'+kind)
        for k,v in props.items():setattr(n,k,v)
        for k,v in _in.items():
            sock=n.inputs[k]
            if isinstance(v,bpy.types.NodeSocket):s.t.links.new(v,sock)
            elif isinstance(v,bpy.types.Node):s.t.links.new(v.outputs[0],sock)
            else:sock.default_value=v
        return n
    def math(s,op,a,b=0.,c=0.):return s.a('Math',{0:a,1:b,2:c},operation=op).outputs[0]
    def ramp(s,f,stops):
        n=s.a('ValToRGB',{0:f});e=n.color_ramp.elements
        while len(e)>1:e.remove(e[-1])
        e[0].position,e[0].color=stops[0][0],(*stops[0][1],1)
        for p,c in stops[1:]:
            k=e.new(p);k.color=(*c,1)
        return n.outputs[0]
    def mix(s,f,a,b,mode='MIX'):
        n=s.a('Mix',data_type='RGBA',blend_type=mode)
        for i,v in ((0,f),(6,a),(7,b)):
            if isinstance(v,bpy.types.NodeSocket):s.t.links.new(v,n.inputs[i])
            else:n.inputs[i].default_value=v if i==0 or len(v)==4 else (*v,1)
        return n.outputs[2]
    def coord(s,kind='Object'):return s.a('TexCoord').outputs[kind]
    def noise(s,vec,scale,detail=4,rough=.55,dist=0):return s.a('TexNoise',{'Vector':vec,'Scale':scale,'Detail':detail,'Roughness':rough,'Distortion':dist}).outputs[0]
    def bump(s,h,strength,dist,normal=None):
        d={'Height':h,'Strength':strength,'Distance':dist}
        if normal is not None:d['Normal']=normal
        return s.a('Bump',d).outputs[0]
    def end(s,shader):
        s.t.links.new(shader if isinstance(shader,bpy.types.NodeSocket) else shader.outputs[0],s.out.inputs[0]);return s.m
def lin(h):
    c=[int(h[i:i+2],16)/255 for i in (0,2,4)];return tuple(x/12.92 if x<.04045 else ((x+.055)/1.055)**2.4 for x in c)
def weave(n,uv,pitch):
    """Ripstop: a faint thread, a thicker one every pitch metres."""
    sep=n.a('SeparateXYZ',{0:uv});out=None
    for ax in (0,1):
        f=n.math('FRACT',n.math('DIVIDE',sep.outputs[ax],pitch));d=n.math('ABSOLUTE',n.math('SUBTRACT',f,.5))
        line=n.a('MapRange',{'Value':d,1:.0,2:.075,3:1.,4:0.},interpolation_type='SMOOTHSTEP').outputs[0]
        out=line if out is None else n.math('MAXIMUM',out,line)
    return out
def nylon(name,color,thin=.55,rough=.42,pitch=.006,dirt=.25,sheen=.2):
    n=N(name);uv=n.coord('UV');ob=n.coord('Object')
    rip=weave(n,uv,pitch);stain=n.noise(ob,2.7,5,.62);fine=n.noise(uv,130,3);crease=n.noise(ob,19,6,.6,.6)
    base=n.mix(n.math('MULTIPLY',rip,.13),lin(color),tuple(c*.42 for c in lin(color)))
    base=n.mix(n.a('MapRange',{'Value':stain,1:.42,2:.8,3:0.,4:dirt}).outputs[0],base,(.16,.13,.10))
    b=n.bump(n.math('ADD',n.math('MULTIPLY',rip,.35),n.math('MULTIPLY',fine,.15)),.5,.0012)
    b=n.bump(crease,.32,.012,b)
    p=n.a('BsdfPrincipled',{'Base Color':base,'Roughness':n.a('MapRange',{'Value':crease,1:.3,2:.7,3:rough-.08,4:rough+.14}).outputs[0],'Specular IOR Level':.42,'Normal':b,'Sheen Weight':sheen})
    if not thin:return n.end(p)
    # Coated cloth: warm transmitted light, darker where threads double up.
    tr=n.a('BsdfTranslucent',{'Color':n.mix(n.math('MULTIPLY',rip,.28),base,(.02,.012,.005)),'Normal':b})
    return n.end(n.a('MixShader',{0:thin,1:p,2:tr}))
def plain(name,color,rough=.5,metal=0,scale=14,wear=.25,bump=.15,spec=.5,dirt=(.09,.075,.06),coat=0,trans=0):
    n=N(name);ob=n.coord();a=n.noise(ob,scale,7,.62);b=n.noise(ob,scale*7.3,4,.6)
    c=n.mix(n.a('MapRange',{'Value':a,1:.5,2:.78,3:0.,4:wear}).outputs[0],lin(color),dirt)
    r=n.a('MapRange',{'Value':n.math('MULTIPLY',a,b),1:.12,2:.42,3:max(.03,rough-.13),4:min(1,rough+.16)}).outputs[0]
    return n.end(n.a('BsdfPrincipled',{'Base Color':c,'Roughness':r,'Metallic':metal,'Specular IOR Level':spec,'Coat Weight':coat,'Coat Roughness':.2,'Transmission Weight':trans,'Normal':n.bump(n.math('ADD',a,n.math('MULTIPLY',b,.35)),bump,.004)}))
def scuffed(name,paint,under,rough=.38,edge=.55):
    """Painted cylinder with chips on raised edges."""
    n=N(name);ob=n.coord();g=n.a('NewGeometry');pt=g.outputs['Pointiness'];a=n.noise(ob,34,8,.66);big=n.noise(ob,6,5,.6)
    streak=n.noise(n.a('Mapping',{0:ob,'Scale':(60,60,3)}).outputs[0],3,6,.7)
    m=n.math('ADD',n.math('MULTIPLY',n.math('SUBTRACT',pt,.5),9),n.math('ADD',n.math('MULTIPLY',a,.62),n.math('MULTIPLY',streak,.42)))
    chip=n.a('MapRange',{'Value':m,1:edge+.10,2:edge+.14,3:0.,4:1.}).outputs[0]
    c=n.mix(n.a('MapRange',{'Value':big,1:.4,2:.8,3:0.,4:.4}).outputs[0],lin(paint),tuple(x*.45 for x in lin(paint)))
    return n.end(n.a('BsdfPrincipled',{'Base Color':n.mix(chip,c,lin(under)),'Roughness':n.math('ADD',n.math('MULTIPLY',a,.25),rough-.1),'Metallic':n.math('MULTIPLY',chip,.6),'Coat Weight':.12,'Normal':n.bump(n.math('ADD',n.math('MULTIPLY',chip,-1.),n.math('MULTIPLY',a,.25)),.35,.0012)}))
def knit(name,color,pitch=.0055):
    n=N(name);uv=n.coord('UV');s=n.a('SeparateXYZ',{0:uv})
    u=n.math('DIVIDE',s.outputs[0],pitch);v=n.math('DIVIDE',s.outputs[1],pitch*.8)
    w=n.math('ABSOLUTE',n.math('SINE',n.math('MULTIPLY',u,pi)));k=n.math('ABSOLUTE',n.math('SINE',n.math('ADD',n.math('MULTIPLY',v,pi),n.math('MULTIPLY',w,1.1))))
    h=n.math('MULTIPLY',w,n.math('ADD',.35,n.math('MULTIPLY',k,.65)));fuzz=n.noise(uv,900,3,.7)
    c=n.mix(n.math('SUBTRACT',1.,h),lin(color),tuple(x*.25 for x in lin(color)))
    return n.end(n.a('BsdfPrincipled',{'Base Color':c,'Roughness':.95,'Specular IOR Level':.15,'Sheen Weight':.5,'Sheen Roughness':.5,'Normal':n.bump(n.math('ADD',h,n.math('MULTIPLY',fuzz,.4)),.8,.002)}))
def glow(name,color,power):
    n=N(name);return n.end(n.a('Emission',{'Color':(*color,1),'Strength':power}))
# ---- shapes ----------------------------------------------------------------
def lathe(name,prof,mat,seg=72,loc=(0,0,0),rot=(0,0,0),bevel=.0009):
    v=[];f=[]
    for r,z in prof:
        for i in range(seg):v.append((r*cos(2*pi*i/seg),r*sin(2*pi*i/seg),z))
    for j in range(len(prof)-1):
        for i in range(seg):
            k=j*seg+i;l=j*seg+(i+1)%seg;f.append((k,l,l+seg,k+seg))
    o=mesh(name,v,f,mat);o.location=loc;o.rotation_euler=rot
    if bevel:
        b=o.modifiers.new('B','BEVEL');b.width=bevel;b.segments=3 if FINE else 1;b.limit_method='ANGLE';b.angle_limit=.5;b.harden_normals=False
    return o
def tube(name,pts,r,mat,res=8,cyclic=False,flat=None,smooth=True):
    c=bpy.data.curves.new(name,'CURVE');c.dimensions='3D';c.bevel_depth=r;c.bevel_resolution=res//2;c.use_fill_caps=True
    s=c.splines.new('NURBS' if smooth else 'POLY');s.points.add(len(pts)-1)
    for p,q in zip(s.points,pts):p.co=(*q,1)
    if smooth:s.order_u=4;s.use_endpoint_u=True
    s.use_cyclic_u=cyclic;s.resolution_u=5 if FINE else 2
    o=link(bpy.data.objects.new(name,c));c.materials.append(mat);return o
def box(name,size,loc,mat,rot=(0,0,0),bevel=.004,sub=0):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc,rotation=rot);o=bpy.context.object;o.name=name;o.scale=size;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    o.data.materials.append(mat);b=o.modifiers.new('B','BEVEL');b.width=bevel;b.segments=4 if FINE else 2;o.data.shade_smooth();return o
def dome(az,e,grow=1):
    q=lambda x:math.copysign(abs(x)**.88,x);k=max(0,cos(e))**.70
    # Panels pull slightly flat between the poles.
    k*=1-.045*abs(sin(2*(az-pi/4)))*sin(2*e)
    return V((RX*q(cos(az))*k,RY*q(sin(az))*k,H*max(0,sin(e))**.94))*grow
def arch(x,z):return (abs(x)/.57)**2.35+(max(0,z-.115)/.86)**2.5
def arch_point(t,grow=1):
    """t from 0 to pi walks over the zip line. Returns a point on the front panel."""
    x=.57*math.copysign(abs(cos(t))**(2/2.35),cos(t))*grow;z=.115+.86*abs(sin(t))**(2/2.5)*grow
    return front(x,z)
def front(x,z):
    e=math.asin(min(.999,(z/H)**(1/.94)));lo,hi=.2,pi-.2
    for _ in range(40):
        m=(lo+hi)/2
        if dome(m,e).x>x:lo=m
        else:hi=m
    return dome((lo+hi)/2,e)
# ---- the tent ---------------------------------------------------------------
def canopy():
    A,E=360,96;v=[];uv=[];f=[]
    for j in range(E+1):
        e=j/E*pi/2
        for i in range(A):
            az=2*pi*i/A;v.append(dome(az,e));uv.append((az*1.15,e*1.25))
    keep=lambda p:not(p.y>.35 and p.z>.115 and arch(p.x,p.z)<1)
    for j in range(E):
        for i in range(A):
            q=(j*A+i,j*A+(i+1)%A,(j+1)*A+(i+1)%A,(j+1)*A+i)
            if all(keep(v[k]) for k in q):f.append(q)
    skin=mesh('Canopy',v,f,uv=uv)
    mats=[nylon('Nylon amber','D98A1C',.62),nylon('Nylon orange','C9541A',.60),nylon('Nylon tub','39434F',.12,.36)]
    for m in mats:skin.data.materials.append(m)
    for p in skin.data.polygons:
        c=sum((skin.data.vertices[i].co for i in p.vertices),V())/4;az=atan2(c.y/RY,c.x/RX)
        p.material_index=2 if c.z<.15 else (0 if abs(sin(az))>.7072 else 1)
    g=skin.vertex_groups.new(name='pin')
    for i,p in enumerate(v):
        az=atan2(p.y/RY,p.x/RX);d=min(abs((az-pi/4)%(pi/2)),abs(pi/2-(az-pi/4)%(pi/2)))*sqrt(p.x**2+p.y**2)
        w=max(0,1-d/.022) if p.z<H*.995 else 1
        if p.z<.16:w=1
        if p.y>.3 and p.z>.1:w=max(w,1-abs(arch(p.x,p.z)-1)/.10)
        if w>0:g.add([i],min(1,w),'REPLACE')
    # A little spare cloth and wind load give long diagonal tension folds.
    cloth(skin,'pin',mass=.0012,tension=30,bend=.012,shrink=-.030,gravity=1.2,damp=4)
    return skin
def seams():
    tape=nylon('Seam tape','3A2A16',.10,.5,.004);thread=plain('Thread','D9CDB0',.8,wear=.1);metal=plain('Anodised','A87B2B',.24,.95,40,.12,.05);clip=plain('Clip','14161A',.45,wear=.15)
    st=[]
    for k in range(2):
        az=pi/4+k*pi/2;pts=[]
        for i in range(65):
            e=i/64*pi;p=dome(az,e) if e<=pi/2 else dome(az+pi,pi-e);pts.append(p*.975+V((0,0,.004)))
        tube('Pole',[p*(.985-.012*k) for p in pts],.0047,metal,12)
        for i in range(2,63,4):   # hook and loop tabs around the pole
            p=pts[i];d=(pts[i+1]-pts[i-1]).normalized();o=tube('Tab',[p*1.012-d*.009+V((0,0,0)),p*1.012+d*.009],.0085,clip,6,smooth=False)
        for s in (-1,1):
            line=[p*1.018 for p in pts];side=V((-sin(az),cos(az),0))
            st+=[(line[i].lerp(line[i+1],t/9)+side*.0085*s,(line[i+1]-line[i]).normalized()) for i in range(64) for t in range(9)]
        # Folded seam behind the pole.
        w=[];fs=[];side=V((-sin(az),cos(az),0))
        for i,p in enumerate(pts):
            for s in (-1,0,1):w.append(p*1.016+side*.013*s-p.normalized()*(.0016 if s==0 else 0))
            if i:
                for s in (0,1):a=3*i+s;fs.append((a-3,a-2,a+1,a))
        mesh('Seam',w,fs,tape,uv=[(q.x,q.z) for q in w])
    # Zip: tape, two coils and a slider, sewn round the opening.
    N_=520;line=[arch_point(pi*i/N_) for i in range(N_+1)]
    w=[];fs=[];uvs=[]
    for i,p in enumerate(line):
        out=(arch_point(pi*i/N_,1.05)-p);out.normalize()
        for k,d in enumerate((-.004,.012,.030)):w.append(p+out*d+V((0,-.004-.002*(k==1),0)));uvs.append((i*.005,d))
        if i:
            for k in (0,1):a=3*i+k;fs.append((a-3,a-2,a+1,a))
    mesh('ZipTape',w,fs,nylon('Zip tape','17181B',0,.7,.003),uv=uvs)
    v=[];fc=[]
    for i,p in enumerate(line[:-1]):
        d=(line[i+1]-p);step=d.length;d.normalize();out=(arch_point(pi*i/N_,1.05)-p).normalized();n=d.cross(out)
        for t in (0.25,.75):
            c=p+d*step*t+out*.0035-V((0,.0075,0));k=len(v)
            for a in (-1,1):
                for b in (-1,1):
                    for e in (-1,1):v.append(c+out*.0030*a+d*.0011*b+n*.0012*e)
            fc+=[tuple(k+x for x in q) for q in ((0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3))]
    mesh('ZipTeeth',v,fc,plain('Zip teeth','2B2D31',.35,.2),smooth=False)
    s=arch_point(.10*pi);sl=box('Slider',(.011,.006,.017),s+V((0,-.011,0)),plain('Zinc','8E9297',.3,.95),bevel=.0015);sl.rotation_euler=(0,.2,0)
    tube('Pull',[s+V((0,-.014,0)),s+V((.004,-.02,-.02)),s+V((.002,-.018,-.055)),s+V((.007,-.02,-.085))],.0016,plain('Cord red','B02A1B',.7))
    for i in range(0,N_,2):
        p=line[i];out=(arch_point(pi*i/N_,1.05)-p).normalized();d=(line[i+1]-p).normalized();st.append((p+out*.026+V((0,-.006,0)),d))
    # Every stitch is a short raised thread.
    v=[];fc=[]
    for p,d in st:
        a=d.orthogonal().normalized();b=d.cross(a);k=len(v)
        for t,r in ((-.0021,.0002),(-.0011,.00062),(.0011,.00062),(.0021,.0002)):
            for q in range(5):v.append(p+d*t+(a*cos(q*1.2566)+b*sin(q*1.2566))*r)
        for j in range(3):
            for q in range(5):fc.append((k+j*5+q,k+j*5+(q+1)%5,k+j*5+5+(q+1)%5,k+j*5+5+q))
    mesh('Stitches',v,fc,thread)
def flap():
    """Door panel rolled up and tied beside the opening."""
    v=[];f=[];uv=[];n,m=150,44
    for i in range(n+1):
        t=i/n;a=pi*(.985-.44*t);p=arch_point(a,1.03);q=arch_point(a-.03,1.03);d=(q-p).normalized();o=V((0,-1,0));s=d.cross(o).normalized()
        tie=1-.34*exp_(((t-.33)/.045))-.34*exp_(((t-.72)/.045));w=.050*(.62+.5*sin(pi*min(1,t*1.12+.04)))*tie
        c=p+o*(.045)+V((0,0,-.012*sin(3*t)))
        for j in range(m):
            b=2*pi*j/m;r=w*(1+.10*sin(3*b+7*t)+.085*sin(7*b-16*t+1)+.05*sin(13*b+37*t)+.05*noise.noise(V((t*14,cos(b)*1.6,sin(b)*1.6))))
            v.append(c+(o*sin(b)*.8+s*cos(b))*r);uv.append((t*.9,b*.05))
        if i:
            for j in range(m):k=(i-1)*m;f.append((k+j,k+(j+1)%m,k+m+(j+1)%m,k+m+j))
    o=mesh('Flap',v,f,nylon('Flap','CF8A22',.34,.45),uv=uv);s=o.modifiers.new('S','SUBSURF');s.levels=s.render_levels=1
    strap=nylon('Strap','15171A',0,.6,.002)
    for t in (.33,.72):
        a=pi*(.985-.44*t);p=arch_point(a,1.03)+V((0,-.045,0));d=(arch_point(a-.03,1.03)-arch_point(a,1.03)).normalized();s=d.cross(V((0,-1,0))).normalized()
        for z in (-.005,0,.005):tube('Strap',[p+d*z+(V((0,-1,0))*sin(b)*.8+s*cos(b))*.0385 for b in [k*pi/8 for k in range(16)]],.0028,strap,6,True)
def exp_(x):return math.exp(-x*x)
def floor():
    n=150;v=[];f=[];uv=[]
    for j in range(n+1):
        for i in range(n+1):
            x=(i/n*2-1)*RX*1.02;y=(j/n*2-1)*RY*1.02;p=V((x*7,y*7,0))
            z=.006*noise.noise(p*.6)+.009*max(0,noise.noise(V((x*3.1+y*9,y*2-x*2,1))))**1.5+.004*abs(noise.noise(p*1.7+V((9,0,0))))
            z+=.045*min(1,max(0,((abs(x)/RX)**2.27+(abs(y)/RY)**2.27-.86)/.14));v.append((x,y,z));uv.append((x,y))
            if i and j:k=j*(n+1)+i;f.append((k-n-2,k-n-1,k,k-1))
    s=mesh('Floor',v,f,nylon('Groundsheet','2F3842',0,.33,.0075,.5),uv=uv);s.modifiers.new('S','SUBSURF').render_levels=1;return s
def mats():
    n=N('Foam');ob=n.coord();a=n.noise(ob,60,5);foam=n.end(n.a('BsdfPrincipled',{'Base Color':n.mix(n.a('MapRange',{'Value':n.noise(ob,5,5),1:.4,2:.8,3:0.,4:.5}).outputs[0],lin('C79A2E'),(.13,.10,.06)),'Roughness':.85,'Specular IOR Level':.25,'Normal':n.bump(a,.25,.0015)}))
    for s in (-1,1):
        v=[];f=[];w,l=76,300
        for j in range(l+1):
            for i in range(w+1):
                x=(i/w-.5)*.52;y=(j/l-.5)*1.84
                fold=1-.85*exp_((((y+.92)/.2307+.5)%1-.5)/.05)
                z=.011+(.0085*sin(x*2*pi/.036)*sin(y*2*pi/.036)+.004)*fold;edge=min(i,w-i,3)/3*min(j,l-j,3)/3
                v.append((x,y,z*edge+.004))
                if i and j:k=j*(w+1)+i;f.append((k-w-2,k-w-1,k,k-1))
        o=mesh('Mat',v,f,foam);o.location=(.39*s,-.12,.006);o.rotation_euler=(0,0,.03*s)
def bag(name,color,lining,x,y,turn,seed):
    """Baffled down bag: seam rings are held, loose cloth between them is inflated."""
    A,L=128,330;length=1.78;pitch=.118;v=[];f=[];uv=[];hold=[]
    for j in range(L+1):
        t=j/L;yy=(t-.5)*length;d=abs((yy/pitch)%1-.5)*2        # 1 on a seam
        w=(.265+.05*sin(t*2.5+.3))*(min(1,sqrt(max(.001,(1-t)/.09)))) # foot end rounds off
        th=.105*(1-.18*t)*min(1,sqrt(max(.02,(1-t)/.07)))
        seam=max(0,(d-.86)/.14)
        for i in range(A):
            b=2*pi*i/A;c,s_=cos(b),sin(b);z=s_*th*(1.0 if s_>0 else .55)
            px=math.copysign(abs(c)**.8,c)*w*(1-.03*seam);pz=z*(1-.30*seam)+.075
            bend=.05*sin(t*3+seed)+.02*sin(t*9+seed*2)
            v.append((px+bend,yy,pz+.012*sin(t*7+seed)*max(0,s_)));uv.append((b*w,yy))
            hold.append(1 if d>.955 else 0)
        if j:
            for i in range(A):k=(j-1)*A;f.append((k+i,k+(i+1)%A,k+A+(i+1)%A,k+A+i))
    f.append(tuple(L*A+i for i in range(A)))
    o=mesh(name,v,f,uv=uv)
    o.data.materials.append(nylon(name+' shell',color,0,.40,.0045,.22,.35));o.data.materials.append(nylon(name+' lining',lining,0,.5,.004,.1,.4))
    for p in o.data.polygons:
        if p.center.y<-length/2+.10:p.material_index=1
    g=o.vertex_groups.new(name='pin');g.add([i for i,h in enumerate(hold) if h],1,'REPLACE')
    o.location=(x,y,.02);o.rotation_euler=(0,0,turn)
    cloth(o,'pin',mass=.0015,tension=26,bend=.006,shrink=-.13,pressure=.10,gravity=.3,damp=4,quality=8)
    return o
def socks():
    out=[];cord=[V((-RX*.61+2*RX*.61*k/24,-.02,.985-.045*(1-((k-12)/12)**2))) for k in range(25)]
    tube('Cord',cord,.0017,plain('Cord green','35603B',.7,scale=200))
    wood=plain('Peg','B98B52',.7,scale=60,wear=.4);steel=plain('Spring','A9ADB2',.3,.95)
    for n,(x,col,tw) in enumerate([(-.50,'6D6A66',.25),(-.415,'6D6A66',-.3),(.40,'26324A',.35),(.49,'26324A',-.1)]):
        ol=[(-.042,0),(.042,0),(.043,-.09),(.041,-.165),(.050,-.195),(.082,-.222),(.112,-.243),(.120,-.264),(.108,-.283),(.070,-.287),(.020,-.279),(-.020,-.262),(-.040,-.235),(-.045,-.19),(-.042,-.09)]
        ol=[(a*.78,b*.84) for a,b in ol]
        bm=bmesh.new();fr=[bm.verts.new((a,0,b)) for a,b in ol];bm.faces.new(fr)
        me=bpy.data.meshes.new('Sock');bm.to_mesh(me);bm.free();o=link(bpy.data.objects.new('Sock',me));bpy.context.view_layer.objects.active=o
        r=o.modifiers.new('R','REMESH');r.mode='SHARP';r.octree_depth=6;r.scale=.95;r.use_remove_disconnected=False
        so=o.modifiers.new('So','SOLIDIFY');so.thickness=.02;so.offset=0;o.modifiers.move(1,0);bake(o)
        s=o.modifiers.new('Sm','SMOOTH');s.iterations=4;s.factor=.5;bake(o)
        l=o.data.uv_layers.new(name='UV')
        for lp in o.data.loops:c=o.data.vertices[lp.vertex_index].co;l.data[lp.index].uv=(c.x+c.y,c.z)
        o.data.materials.clear();o.data.materials.append(knit('Wool %d'%n,col))
        z=.985-.045*(1-(x/(RX*.70))**2);o.location=(x,-.02,z+.004);o.rotation_euler=(0,0,tw)
        for vv in o.data.vertices:   # natural hang: soft folds, toe turning away
            c=vv.co;k=min(1,-c.z/.2);c.y+=.013*sin(c.z*31+n)*k+.02*k*k*sin(n*2+1)+.007*noise.noise(V((c.x*22,c.z*17,n)))
            c.x+=.006*sin(c.z*24+n*2)*k
        for s_ in (-1,1):
            p=V((x,-.02,z))+Matrix.Rotation(tw,3,'Z')@V((.022*s_,0,0));box('Peg',(.009,.010,.062),p+V((0,-.005,.002)),wood,(0,.05*s_,tw),.0018);box('Peg',(.009,.006,.062),p+V((0,.008,.002)),wood,(.1,.05*s_,tw),.0018)
            tube('Spring',[p+V((.006*cos(q),.001,.006*sin(q)+.006)) for q in [k*.6 for k in range(11)]],.0008,steel,4)
def text(name,body,size,loc,rot,mat,align='CENTER',depth=.0002):
    c=bpy.data.curves.new(name,'FONT');c.body=body;c.size=size;c.align_x=align;c.align_y='CENTER';c.extrude=depth if FINE else 0;c.resolution_u=12 if FINE else 2;o=link(bpy.data.objects.new(name,c));o.location=loc;o.rotation_euler=rot;c.materials.append(mat);return o
def group(name,objs,loc,rot=(0,0,0)):
    e=link(bpy.data.objects.new(name,None))
    for o in objs:o.parent=e
    e.location=loc;e.rotation_euler=rot;return e
def wrap_text(body,size,r,z,mat):
    """Letters bent round a cylinder."""
    o=text('Label',body,size,(0,0,0),(0,0,0),mat);bpy.context.view_layer.update();m=o.data;dg=bpy.context.evaluated_depsgraph_get();me=bpy.data.meshes.new_from_object(o.evaluated_get(dg));bpy.data.objects.remove(o)
    bm=bmesh.new();bm.from_mesh(me);bmesh.ops.subdivide_edges(bm,edges=bm.edges[:],cuts=2 if FINE else 1,use_grid_fill=True);bm.to_mesh(me);bm.free()
    for v in me.vertices:a=v.co.x/r-pi/2;v.co=((r+.0004)*cos(a),(r+.0004)*sin(a),v.co.y+z)
    o=link(bpy.data.objects.new('Label',me));return o
def cylinders():
    paint=scuffed('O2 paint','CF4A12','8F8A84',.36,.80);white=scuffed('O2 band','DDD9CE','6E6A66',.5,.84);brass=plain('Brass','B98A3C',.28,1,60,.3);black=plain('Rubber','121315',.7,wear=.2);ink=plain('Ink','15161A',.6,wear=.05);steel=plain('Steel','A6AAAE',.25,1,50,.2)
    r=.053;L=.40
    spots=[(-.86,.60,.070,0),(-.735,.62,.070,2.1),(-.80,.60,.164,4),(-.95,.20,.075,1)]
    for n,(x,y,z,roll) in enumerate(spots[:3]):
        prof=[(0,0),(.03,.002),(.046,.012),(r,.032),(r,L),(.050,L+.018),(.038,L+.040),(.022,L+.052),(.019,L+.058),(.019,L+.074),(0,L+.074)]
        parts=[lathe('Bottle',prof,paint,96)]
        parts.append(lathe('Band',[(r+.0002,.245),(r+.0009,.246),(r+.0009,.318),(r+.0002,.319)],white,96))
        parts.append(lathe('Foot',[(.0,-.003),(.040,-.003),(r+.002,.006),(r+.002,.045),(r,.047)],black,96))
        parts.append(wrap_text('OXYGEN  4 L  300 BAR',.021,r+.0010,.282,ink));parts.append(wrap_text(['EV-07','EV-11','EV-23'][n],.034,r+.0002,.15,white))
        parts.append(lathe('Valve',[(0,L+.07),(.0165,L+.07),(.0165,L+.095),(.012,L+.098),(.012,L+.128),(0,L+.128)],brass,40))
        k=lathe('Outlet',[(0,0),(.0095,0),(.0095,.028),(.0115,.029),(.0115,.040),(0,.040)],brass,6 if n else 32,(0,0,L+.112),(0,pi/2,0));parts.append(k)
        knob=[]
        for q in range(48):
            for zz in (0,1):knob.append(((.019+.0016*(q%4<2))*cos(q*pi/24),(.019+.0016*(q%4<2))*sin(q*pi/24),L+.128+zz*.016))
        parts.append(mesh('Knob',knob,[(2*q,2*((q+1)%48),2*((q+1)%48)+1,2*q+1) for q in range(48)]+[tuple(2*q+1 for q in range(48))],black,False))
        group('O2',parts,(x,y,z),(pi/2,roll,R(-.05,.05)))
    # Mask with hose lying on the pile.
    rub=plain('Silicone','20242A',.42,scale=30,wear=.12);v=[];f=[]
    for j in range(25):
        t=j/24;w=.047*(1-t)**.42*(1.0);h=.062*(1-t)**.42
        for i in range(48):
            a=2*pi*i/48;nose=1+.35*max(0,sin(a))**4*(1-t);v.append((w*cos(a)*(1+.06*cos(2*a)),h*sin(a)*nose,.052*t**.75+.002*sin(9*t)))
        if j:
            for i in range(48):k=(j-1)*48;f.append((k+i,k+(i+1)%48,k+48+(i+1)%48,k+48+i))
    m=mesh('Mask',v,f,rub);m.modifiers.new('So','SOLIDIFY').thickness=.0035;s=m.modifiers.new('S','SUBSURF');s.render_levels=1
    port=lathe('Port',[(0,.05),(.017,.05),(.017,.066),(.020,.067),(.020,.080),(.014,.083),(0,.083)],plain('Port','C9CCD0',.35),48)
    group('MaskRig',[m,port],(-.62,.57,.085),(.75,-.35,.7))
    pts=[V((-.62,.57,.14)),V((-.56,.52,.15)),V((-.50,.50,.08)),V((-.47,.56,.032)),V((-.52,.64,.028)),V((-.60,.68,.06)),V((-.68,.62,.13)),V((-.77,.40,.20)),V((-.80,.20,.172))]
    tube('Hose',pts,.0075,rub,10)
    for a in (-.03,.03):tube('Elastic',[V((-.62+a,.57,.10)),V((-.58+a,.50,.05)),V((-.52+a,.46,.03)),V((-.47+a,.48,.026)),V((-.52,.55,.05))],.0035,plain('Elastic','2B2F36',.9),6)
def kitchen():
    red=scuffed('Gas paint','B9891A','A9ABAD',.3,.82);steel=plain('Pot steel','B5B8BB',.24,1,26,.35,.12);dark=plain('Burner','3A3632',.45,.9,40,.5);black=plain('Handle','141517',.55);ink=plain('Gas ink','7A1410',.5,wear=.05);white=plain('Gas white','ECE8DC',.45,wear=.2)
    C=(.20,.76,.012);p=[]
    p.append(lathe('Can',[(0,.006),(.045,.004),(.0535,.001),(.0545,.004),(.0545,.058),(.052,.068),(.040,.080),(.024,.086),(.0165,.087),(.0165,.094),(0,.094)],red,96))
    p.append(lathe('CanBand',[(.0546,.012),(.0552,.013),(.0552,.050),(.0546,.051)],white,96));p.append(wrap_text('MOUNTAIN GAS',.0125,.0554,.038,ink));p.append(wrap_text('450 g  BUTANE / PROPANE',.006,.0554,.022,ink))
    p.append(lathe('Valve',[(0,.09),(.012,.09),(.013,.112),(.009,.114),(.009,.136),(.018,.140),(.029,.148),(.030,.156),(.024,.158),(0,.158)],dark,60))
    p.append(tube('Tap',[(0,0,.118),(.03,0,.118),(.052,0,.118),(.060,.007,.118),(.074,.004,.118),(.074,-.004,.118),(.060,-.007,.118),(.052,0,.118)],.0014,steel,6))
    for k in range(4):
        a=k*pi/2+.4;d=V((cos(a),sin(a),0));p.append(tube('Arm',[d*.012+V((0,0,.138)),d*.040+V((0,0,.150)),d*.064+V((0,0,.171)),d*.078+V((0,0,.1735))],.0019,steel,6))
    pot=[(0,.0),(.070,.0),(.080,.004),(.083,.012),(.084,.10),(.0875,.103),(.0875,.105),(.0835,.105),(.0815,.10),(.0805,.014),(.074,.006),(0,.005)]
    q=lathe('Pot',pot,steel,120,(0,0,.176));p.append(q)
    for v in q.data.vertices:
        a=atan2(v.co.y,v.co.x);v.co*=1-.012*exp_((a-1.0)/.16)*exp_((v.co.z-.05)/.02)
    lid=lathe('Lid',[(.0885,.104),(.0885,.109),(.083,.111),(.060,.117),(.030,.120),(0,.1205)],steel,120,(0,0,.176));p.append(lid)
    p.append(lathe('LidKnob',[(0,.119),(.005,.120),(.005,.127),(.013,.131),(.014,.137),(.010,.141),(0,.142)],black,48,(0,0,.176)))
    for s in (-1,1):p.append(tube('PotHandle',[(.083,.012*s,.265),(.105,.013*s,.262),(.150,.011*s,.258),(.168,.004*s,.256)],.0022,steel,6))
    p.append(box('Grip',(.055,.030,.006),(.135,0,.259),black,(0,.09,0),.0025))
    group('Kitchen',p,C,(0,0,-.5))
    fl=glow('Flame',(.12,.38,1),30);v=[]
    for k in range(18):
        a=k*2*pi/18;o=lathe('Flame',[(.0015,.0),(.0034,.004),(.0028,.010),(.0008,.018),(0,.020)],fl,12,(C[0]+.0265*cos(a),C[1]+.0265*sin(a),C[2]+.156),bevel=0);o['layer']='fire'
    # Enamel mug with tea.
    en=scuffed('Enamel','27465F','1B1B1C',.16,.86);wh=plain('Enamel rim','E9E7E0',.2,wear=.1);tea=N('Tea');te=tea.end(tea.a('BsdfPrincipled',{'Base Color':(.10,.028,.005,1),'Roughness':.03,'Specular IOR Level':.6}))
    mug=[lathe('Mug',[(0,.002),(.036,.0),(.0405,.004),(.041,.078),(.0425,.080),(.0425,.082),(.0395,.082),(.0385,.078),(.038,.006),(0,.005)],en,96),lathe('Rim',[(.0428,.0785),(.0438,.0805),(.0428,.0835),(.040,.0830)],wh,96),lathe('Tea',[(0,.062),(.0386,.062)],te,96,bevel=0),
        tube('Ear',[(.040,0,.068),(.055,0,.071),(.071,0,.060),(.071,0,.034),(.056,0,.018),(.040,0,.018)],.0042,en,10)]
    group('MugRig',mug,(-.02,.50,.022),(0,0,.8));tube('String',[(-.02,.50,.106),(-.028,.458,.107),(-.032,.454,.07),(-.028,.452,.045)],.0006,plain('String','E9E4D8',.9),4);box('Tag',(.018,.0008,.022),(-.028,.4515,.038),plain('Tag','B7C24A',.8,wear=.1),(0,0,.1),.0003)
    # Vacuum flask, water bottle and packets.
    fk=scuffed('Flask','2C5A4A','AEB2B5',.34,.80);group('Flask',[lathe('FlaskB',[(0,0),(.036,0),(.0395,.004),(.0395,.20),(.036,.212),(.031,.217),(.031,.226),(0,.226)],fk,96),lathe('Cup',[(0,.268),(.028,.268),(.034,.262),(.0345,.226),(.0355,.222)],plain('Cup','C3C6C9',.22,1),96)],(.40,.70,.018),(0,0,0))
    foil=[('B3341B','E8C23A'),('1F5E8C','E9E9E4'),('4B7A2A','F0E3A0'),('B3341B','E8C23A'),('7C2A5E','EFD9A8')]
    for n,(c1,c2) in enumerate(foil):packet(.04+.062*n-.02*(n%2),.60+.03*sin(n*2.3),n*1.3+.4,c1,c2,n)
def packet(x,y,turn,c1,c2,n):
    n_=N('Foil %d'%n);ob=n_.coord('UV');sep=n_.a('SeparateXYZ',{0:ob});wr=n_.noise(ob,38,6,.6,1.2);st=n_.a('MapRange',{'Value':n_.math('ADD',sep.outputs[1],n_.math('MULTIPLY',n_.math('SINE',n_.math('MULTIPLY',sep.outputs[0],60)),.004)),1:.052,2:.054,3:0.,4:1.}).outputs[0]
    m=n_.end(n_.a('BsdfPrincipled',{'Base Color':n_.mix(st,lin(c1),lin(c2)),'Metallic':.35,'Roughness':.28,'Coat Weight':.4,'Normal':n_.bump(wr,.7,.004)}))
    w,l=20,44;v=[];f=[];uv=[]
    for side in (0,1):
        for j in range(l+1):
            for i in range(w+1):
                a,b=i/w,j/l;puff=(sin(pi*a)*sin(pi*min(1,max(0,(b-.08)/.84))))**.6 if 0<a<1 and .08<b<.92 else 0
                z=(1 if side==0 else -.35)*.009*puff*(1+.35*noise.noise(V((a*5,b*9,n))));v.append(((a-.5)*.052,(b-.5)*.105,z+.008+.0015*sin(a*pi*13)*(b<.08 or b>.92)));uv.append((a*.05,b*.1))
                if i and j:k=side*(w+1)*(l+1)+j*(w+1)+i;f.append((k-w-2,k-w-1,k,k-1) if side==0 else (k-1,k,k-w-1,k-w-2))
    o=mesh('Packet',v,f,m,uv=uv);o.location=(x,y,.030);o.scale=(1.25,1.25,1.3);o.rotation_euler=(R(-.05,.05),R(-.1,.1),turn)
def boot(x,y,turn,mirror):
    """Expedition overboot: lugged sole, rand, gaiter with zip and cuff."""
    fab=nylon('Gaiter','D0A21A',0,.5,.005,.45);fab2=nylon('Gaiter dark','1C1F24',0,.55,.005,.3);rub=plain('Rand','17181A',.62,scale=22,wear=.35,bump=.3);p=[]
    prof=[(-.135,.050),(-.120,.056),(-.06,.049),(0,.046),(.06,.055),(.11,.056),(.150,.046),(.170,.027),(.176,.005)]
    def half(yy):
        for (a,b),(c,d) in zip(prof,prof[1:]):
            if a<=yy<=c:u=(yy-a)/(c-a);u=u*u*(3-2*u);return b+(d-b)*u
        return .005
    ring=[]
    for k in range(80):
        a=2*pi*k/80;yy=.02+.156*sin(a);ring.append((half(max(-.134,min(.1755,yy)))*math.copysign(abs(cos(a))**.6,cos(a)),yy))
    def loft(name,levels,mat,wrinkle=0):
        v=[];f=[];uv=[]
        for j,(z,sx,sy,oy) in enumerate(levels):
            for k,(a,b) in enumerate(ring):
                w=wrinkle*(noise.noise(V((a*30,b*30,z*55)))+.6*sin(z*150+3*noise.noise(V((a*12,b*12,3)))));v.append((a*sx*(1+w),(b-.02)*sy*(1+w)+.02+oy,z+(.022*max(0,(b-.09)/.09)**2 if z<.05 else 0)));uv.append((k*.007,z))
            if j:
                for k in range(80):q=(j-1)*80;f.append((q+k,q+(k+1)%80,q+80+(k+1)%80,q+80+k))
        o=mesh(name,v,f,mat,uv=uv);return o
    p.append(loft('Sole',[(.006,.94,.96,0),(.010,1.03,1.02,0),(.026,1.05,1.03,0),(.032,1.05,1.03,0),(.062,1.03,1.015,0),(.066,.99,.99,0)],rub))
    lev=[]
    for j in range(60):
        t=j/59;z=.06+.27*t;toe=1-min(1,max(0,(t-.02)/.42));sy=.56+.43*toe**.75;lev.append((z,.97+.10*sin(t*3)-.12*exp_((t-.42)/.16),sy,-.062*(1-toe**.75)))
    up=loft('Upper',lev,fab,.028);up.modifiers.new('S','SUBSURF').render_levels=1;p.append(up)
    p.append(loft('Cuff',[(.325+.006*k,1.03+.03*sin(k*.8)-.02*(k>6),.57+.015*sin(k*.8),-.062) for k in range(9)]+[(.36,.86,.47,-.062),(.25,.80,.44,-.062)],fab2,.02))
    for k in range(9):
        for s in (-1,1):p.append(box('Lug',(.026,.018,.010),(s*(.030+.004*(k%2)),-.115+.032*k,.003),rub,(0,0,.3*s),.002))
    z=[V((.052+.004*sin(t*3),-.045+.02*t,.075+.24*t)) for t in [k/20 for k in range(21)]];p.append(tube('BootZip',z,.0036,fab2,6))
    p.append(tube('Instep',[(-.062,.05,.055),(-.050,.055,.10),(0,.062,.135),(.050,.055,.10),(.062,.05,.055)],.0065,fab2,6))
    e=group('Boot',p,(x,y,.012),(0,0,turn));e.scale=(mirror,1,1)
def paper():
    pg=N('Paper');uv=pg.coord('UV');sp=pg.a('SeparateXYZ',{0:uv});ln=pg.math('LESS_THAN',pg.math('FRACT',pg.math('MULTIPLY',sp.outputs[1],22)),.06)
    scr=pg.noise(pg.a('Mapping',{0:uv,'Scale':(34,22,1)}).outputs[0],3.2,2,.5,1.4);row=pg.math('GREATER_THAN',pg.math('FRACT',pg.math('MULTIPLY',sp.outputs[1],22)),.32)
    ink=pg.math('MULTIPLY',pg.math('MULTIPLY',pg.a('MapRange',{'Value':scr,1:.50,2:.52,3:0.,4:1.}).outputs[0],row),pg.math('MULTIPLY',pg.math('GREATER_THAN',sp.outputs[1],.34),pg.math('LESS_THAN',sp.outputs[0],.86)))
    c=pg.mix(ln,(.79,.74,.62),(.45,.55,.66));page=pg.end(pg.a('BsdfPrincipled',{'Base Color':pg.mix(ink,c,(.03,.045,.13)),'Roughness':.9,'Specular IOR Level':.2}))
    cover=plain('Leatherette','4A1F14',.5,scale=70,wear=.35);v=[];f=[];uvs=[]
    for s in (-1,1):
        for j in range(13):
            for i in range(25):
                a=i/24;b=j/12;v.append((s*(.004+a*.112),(b-.5)*.168,.0105+.011*sin(pi*min(1,a*1.12))**.7*(1-.55*a)+.003*sin(b*3+s)*a));uvs.append((a if s>0 else 1-a,b))
                if i and j:k=(s>0)*325+j*25+i;f.append((k-26,k-25,k,k-1))
    b=mesh('Pages',v,f,page,uv=uvs);p=[b]
    for s in (-1,1):p.append(box('Cover',(.124,.178,.003),(s*.063,0,.003),cover,(0,0,0),.0012));p.append(box('Block',(.112,.166,.008),(s*.06,0,.008),plain('Edges','CFC4A8',.9),bevel=.0005))
    group('Notebook',p,(.02,.12,.024),(0,0,.36))
    pen=group('Pen',[lathe('PenB',[(0,0),(.0012,.004),(.0040,.017),(.0045,.02),(.0045,.128),(.0038,.134),(0,.135)],plain('Pen','17305F',.2,coat=.6),32),box('PenClip',(.0018,.0012,.034),(.0055,0,.115),plain('ClipS','B8BBC0',.2,1),bevel=.0004)],(.075,.145,.036),(pi/2,.1,-.85))
    # Radio.
    blk=plain('Radio','191B1E',.5,scale=50,wear=.2);rd=[box('Body',(.058,.034,.108),(0,0,.054),blk,bevel=.006),tube('Aerial',[(-.018,0,.108),(-.018,0,.12),(-.018,0,.21)],.0052,blk,10),lathe('Dial',[(0,0),(.0075,0),(.0075,.012),(0,.013)],plain('Dial','2C2F34',.5),30,(.014,0,.108)),box('Screen',(.036,.002,.018),(0,-.0172,.082),plain('LCD','7D8E5B',.2,wear=0),bevel=.0006)]
    for r in range(4):
        for c_ in range(3):rd.append(box('Key',(.0105,.003,.0066),(-.0145+.0145*c_,-.0178,.058-.0105*r),plain('Key','565B61',.6,wear=.1),bevel=.0012))
    for r in range(6):rd.append(box('Grille',(.034,.001,.0016),(0,-.0175,.008+.0028*r),plain('Hole','050506',.9),bevel=.0002))
    group('RadioRig',rd,(.175,.05,.046),(-pi/2+.02,0,-.55))
    # Folded map.
    n=60;v=[];f=[];uvs=[]
    for j in range(n+1):
        for i in range(n+1):
            x,y=(i/n-.5)*.40,(j/n-.5)*.30;t=lambda q,w:abs((q/w)%2-1);z=.010*t(x+.2,.10)+.007*t(y+.15,.10)+.004*noise.noise(V((x*11,y*11,0)));v.append((x,y,.022+z));uvs.append((i/n,j/n))
            if i and j:k=j*(n+1)+i;f.append((k-n-2,k-n-1,k,k-1))
    m=N('Map');uv=m.coord('UV');hgt=m.noise(uv,3.1,7,.55);ct=m.math('FRACT',m.math('MULTIPLY',hgt,26));line=m.a('MapRange',{'Value':m.math('ABSOLUTE',m.math('SUBTRACT',ct,.5)),1:.0,2:.10,3:1.,4:0.}).outputs[0]
    col=m.ramp(hgt,[(.30,lin('C7D9C2')),(.45,lin('E8DEC3')),(.56,lin('DCC7A0')),(.64,lin('F3F2EE')),(.75,lin('FFFFFF'))]);col=m.mix(m.math('MULTIPLY',line,.45),col,lin('7A5532'))
    gr=m.math('LESS_THAN',m.math('FRACT',m.math('MULTIPLY',m.a('SeparateXYZ',{0:uv}).outputs[0],8)),.012);col=m.mix(m.math('MULTIPLY',gr,.7),col,lin('4B6E98'))
    mp=mesh('Map',v,f,m.end(m.a('BsdfPrincipled',{'Base Color':col,'Roughness':.8,'Specular IOR Level':.25})),uv=uvs);mp.location=(-.03,-.16,.004);mp.rotation_euler=(0,0,-.32);mp.modifiers.new('S','SOLIDIFY').thickness=.0004
    tube('Route',[Matrix.Rotation(-.32,3,'Z')@V((a,b,0))+V((-.03,-.16,.039)) for a,b in ((-.1,-.09),(-.06,-.05),(-.01,-.045),(.03,-.01),(.05,.04),(.09,.075))],.0011,plain('Red pencil','C22A18',.8),4)
def torch():
    hous=plain('Lamp grey','3A4048',.4,wear=.2);org=plain('Lamp orange','D8581A',.4);n=N('Bulb');bulb=n.end(n.a('Emission',{'Color':(1,.70,.38,1),'Strength':1.}))
    fr=N('Frost');frm=fr.end(fr.a('BsdfPrincipled',{'Base Color':(.9,.89,.86,1),'Roughness':.45,'Transmission Weight':.55,'Subsurface Weight':.4,'Subsurface Radius':(.02,.02,.02)}))
    c=V((.10,.02,1.02));top=V((.10,.02,1.13))
    tube('Hang',[top,c+V((.012,0,.045)),c+V((0,0,.032)),c+V((-.012,0,.045)),top+V((-.002,0,0))],.0016,plain('Hook','A7ABB0',.3,1),6)
    b=lathe('Bulb',[(0,-.058),(.022,-.056),(.031,-.048),(.0325,-.010),(.030,-.004),(0,-.004)],bulb,64,c);b['layer']='lamp'
    g=lathe('Glass',[(.0345,-.060),(.0365,-.055),(.0365,-.006),(.0345,-.002)],frm,72,c);g.visible_shadow=g.visible_diffuse=g.visible_glossy=False;lathe('Cap',[(0,.022),(.018,.021),(.033,.012),(.038,.002),(.038,-.006),(.0345,-.007)],hous,72,c);lathe('Base',[(0,-.082),(.030,-.081),(.038,-.074),(.038,-.058),(.034,-.057)],hous,72,c);lathe('Ring',[(.0384,-.062),(.0392,-.063),(.0392,-.070),(.0384,-.071)],org,72,c)
def outside():
    """Unseen snow around the tent returns light through the door and the walls."""
    n=N('Snowfield');m=n.end(n.a('BsdfDiffuse',{'Color':(.86,.89,.93,1)}))
    bpy.ops.mesh.primitive_circle_add(vertices=64,radius=40,fill_type='NGON',location=(0,0,-.02));o=bpy.context.object;o.name='Snowfield';o.data.materials.append(m);o.visible_camera=False
def scatter():
    # Loose things near the seat: gloves' worth of texture for the eye.
    al=plain('Biner','8C939B',.22,1,60,.3);red=plain('Biner red','A8231A',.25,.9,60,.25)
    for x,y,t,mt in ((.30,-.10,.4,al),(.255,-.06,1.7,red)):
        pts=[V((.021*cos(a)*(1+.25*sin(a)),.044*sin(a),0)) for a in [k*pi/14 for k in range(28)]];o=tube('Carabiner',pts,.0042,mt,10,True);o.location=(x,y,.03);o.rotation_euler=(.05,.1,t)
        g=tube('Gate',[V((.0205,-.02,0)),V((.0215,.018,0))],.0032,al,8);g.location=o.location;g.rotation_euler=o.rotation_euler
    sil=plain('Cell','C98B2B',.25,.7);blk=plain('Cell black','121315',.35)
    for x,y,t in ((.215,-.20,.4),(.238,-.215,1.5),(.20,-.235,2.6)):
        group('Cell',[lathe('CellA',[(0,0),(.0068,0),(.007,.001),(.007,.032)],blk,32),lathe('CellB',[(.007,.032),(.007,.049),(.0062,.050),(.0028,.050),(.0028,.052),(0,.052)],sil,32)],(x,y,.032),(pi/2,0,t))
    # Snow that blew in and has not melted.
    sn=N('Spindrift');sm=sn.end(sn.a('BsdfPrincipled',{'Base Color':(.9,.93,.97,1),'Roughness':.6,'Subsurface Weight':.6,'Subsurface Radius':(.01,.015,.02),'Normal':sn.bump(sn.noise(sn.coord(),260,4),.6,.002)}))
    v=[];f=[];n=90
    for j in range(n+1):
        for i in range(n+1):
            x=(i/n-.5)*1.0;y=.80+.36*j/n;h=.030*max(0,noise.noise(V((x*4,y*7,2)))+.22-abs(x)*.9+(y-.98)*1.6)*(1+.4*noise.noise(V((x*40,y*40,0))));v.append((x,y,h-.0015))
            if i and j:k=j*(n+1)+i;f.append((k-n-2,k-n-1,k,k-1))
    mesh('Spindrift',v,f,sm)
def model(fresh=False):
    reset()
    floor();mats();outside()
    hold=ROOT/'.cache/tent/sim.blend'
    if fresh or not hold.exists():
        a=canopy();b=bag('BagA','A3261C','1C1D22',0,0,0,1.);c=bag('BagB','2A5AA8','2A2C31',0,0,0,4.);simulate([a,b,c],42)
        hold.parent.mkdir(parents=True,exist_ok=True);bpy.data.libraries.write(str(hold),{a,b,c},compress=True)
    else:
        with bpy.data.libraries.load(str(hold)) as (src,dst):dst.objects=['Canopy','BagA','BagB']
        a,b,c=[link(o) for o in dst.objects]
    skins={'Nylon amber':('D98A1C',.62,.42),'Nylon orange':('C9541A',.60,.42),'Nylon tub':('39434F',.12,.36)}
    for o in (a,b,c):
        for k,m in enumerate(list(o.data.materials)):
            n=m.name.split('.')[0]
            if n in skins:q=skins[n];o.data.materials[k]=nylon(n+' b',q[0],q[1],q[2])
            else:o.data.materials[k]=nylon(n+' b',{'BagA shell':'A3261C','BagB shell':'2C62B4'}.get(n,'22242A'),0,.42,.0045,.22,.35)
    b.location=(-.50,-.34,.02);b.rotation_euler=(0,0,.04);b.scale=(.90,1,1);c.location=(.56,-.30,.02);c.rotation_euler=(0,0,-.05);c.scale=(.90,1,1)
    for o in (b,c):
        s=o.modifiers.new('S','SUBSURF');s.levels=0;s.render_levels=1
    a.modifiers.new('S','SUBSURF').render_levels=1
    seams();flap();socks();cylinders();kitchen();boot(-.40,.66,2.55,1);boot(-.22,.74,2.9,-1);paper();torch();scatter();behind()
def behind():
    """The end of the tent behind the seat, seen when the player turns round."""
    hold=ROOT/'.cache/tent/camp.blend'
    with bpy.data.libraries.load(str(hold)) as (src,dst):dst.objects=['DuffelA','DuffelB','CoilA']
    a,b,c=[link(o) for o in dst.objects]
    for o,loc,turn,k in ((a,(-.36,-.90,.022),.10,.86),(b,(.36,-.93,.022),-.16,.80),(c,(.02,-.66,.03),.6,.78)):o.location=loc;o.rotation_euler=(0,0,turn);o.scale=(k,k,k)
def mask():
    """White where the loose canopy is, so the game can let it move in the wind."""
    a,b=N('Mask on'),N('Mask off');on=a.end(a.a('Emission',{'Color':(1,1,1,1)}));off=b.end(b.a('Emission',{'Color':(0,0,0,1)}))
    for o in bpy.data.objects:
        if o.type not in('MESH','CURVE','FONT'):continue
        for i in range(len(o.data.materials)):o.data.materials[i]=on if o.name=='Canopy' and i<2 or o.name=='Flap' else off
def setup(layer,w,h,samples,pano=True):
    s=bpy.context.scene;s.render.engine='CYCLES';p=bpy.context.preferences.addons['cycles'].preferences;p.compute_device_type='OPTIX';p.get_devices()
    for d in p.devices:d.use=d.type=='OPTIX'
    s.cycles.device='GPU';s.cycles.samples=samples;s.cycles.use_adaptive_sampling=True;s.cycles.adaptive_threshold=.008;s.cycles.use_denoising=True;s.cycles.denoiser='OPENIMAGEDENOISE';s.cycles.max_bounces=14;s.cycles.diffuse_bounces=8;s.cycles.transmission_bounces=10;s.cycles.transparent_max_bounces=12;s.cycles.sample_clamp_indirect=12;s.cycles.caustics_reflective=s.cycles.caustics_refractive=False
    s.render.film_transparent=True;s.render.resolution_x=w;s.render.resolution_y=h;s.render.resolution_percentage=100;s.view_settings.view_transform='Standard';s.view_settings.look='None';s.view_settings.exposure=0
    cam=bpy.data.objects.get('Seat') or link(bpy.data.objects.new('Seat',bpy.data.cameras.new('Seat')));cam.location=EYE;cam.rotation_euler=(pi/2,0,0);s.camera=cam;c=cam.data;c.clip_start=.02
    if pano:
        c.type='PANO';c.panorama_type='EQUIRECTANGULAR';c.longitude_min,c.longitude_max=-PANO[0],PANO[0];c.latitude_min,c.latitude_max=PANO[1],PANO[2]
    else:c.type='PERSP';c.sensor_fit='VERTICAL';c.angle=math.radians(72);cam.rotation_euler=(pi/2-.17,0,0)
    wd=s.world or bpy.data.worlds.new('Sky');s.world=wd;wd.use_nodes=True;s.view_settings.exposure=0 if pano else .9;t=wd.node_tree;t.nodes.clear();o=t.nodes.new('ShaderNodeOutputWorld');bg=t.nodes.new('ShaderNodeBackground');t.links.new(bg.outputs[0],o.inputs[0]);bg.inputs[0].default_value=(.62,.78,1,1)
    bg.inputs[1].default_value=1. if layer in('sky','day') else 0
    sun=bpy.data.objects.get('Sun') or link(bpy.data.objects.new('Sun',bpy.data.lights.new('Sun','SUN')));sun.data.energy=4.7 if layer in('sun','day') else 0;sun.data.angle=.012;sun.data.color=(1,.93,.83);sun.rotation_euler=(V((-.62,.30,.52))).to_track_quat('Z','Y').to_euler()
    for m in bpy.data.materials:
        if not m.use_nodes:continue
        for n in m.node_tree.nodes:
            if n.type=='EMISSION':n.inputs['Strength'].default_value={'Bulb':60. if layer=='lamp' else 0,'Flame':90. if layer=='fire' else 0}.get(m.name,0)
    for ob in bpy.data.objects:
        if ob.get('layer')=='fire':ob.hide_render=layer!='fire'
PANO=(math.pi,-math.pi/2,math.pi/2)   # the whole sphere: the player can turn all the way round
def render(layer,path,w,h,samples,pano=True,exr=True):
    setup(layer,w,h,samples,pano);s=bpy.context.scene;s.render.image_settings.file_format='OPEN_EXR' if exr else 'PNG';s.render.image_settings.color_mode='RGBA'
    if exr:s.render.image_settings.color_depth='16'
    s.render.filepath=str(path);bpy.ops.render.render(write_still=True)
if __name__=='__main__' and '--' in sys.argv:
    mode=sys.argv[sys.argv.index('--')+1];out=ROOT/'.cache/tent';out.mkdir(parents=True,exist_ok=True)
    if mode in('model','sim'):model(mode=='sim');bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'blender/tent.blend'),compress=True)
    else:
        bpy.ops.wm.open_mainfile(filepath=str(ROOT/'blender/tent.blend'))
        layer=sys.argv[sys.argv.index('--')+2]
        if mode=='mask':mask();render('none',out/'mask.png',1536,768,16,True,False)
        elif mode=='preview':render(layer,out/('preview_'+layer+'.png'),1280,720,160,False,False)
        else:render(layer,out/(layer+'.exr'),*((6144,3072,320) if layer in('sky','sun') else (4096,2048,320) if layer=='lamp' else (2048,1024,320)))
