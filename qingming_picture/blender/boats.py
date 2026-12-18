"""汴河舟楫 · Blender -b --factory-startup --python-exit-code 1 -P blender/boats.py
The web scene places the crew, mast and scull separately to animate them.
All dimensions below are in metres and Y is the vertical coordinate.
"""
import bpy
from math import pi, sin, cos, tau
from mathutils import Vector
from pathlib import Path
from random import Random

root = Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version = 0
material = bpy.data.materials.new('汴河 · 桐油木胎')
material.use_nodes = True
nodes = material.node_tree.nodes
shaded = nodes.get('Principled BSDF')
dye = nodes.new('ShaderNodeVertexColor')
dye.layer_name = 'Dye'
dye.location = (-310,190)
material.node_tree.links.new(dye.outputs['Color'],shaded.inputs['Base Color'])
shaded.inputs['Roughness'].default_value=.71

oak,black,russet,gilt,hemp,reed = '925c3c','432b23','a64029','cf9644','c7975b','ac8350'
rng = Random(471)
sides = (-1,1)
boats = []


class Boat:
    def __init__(self, far=False):
        self.far = far
        self.verts, self.faces, self.colors, self.uvs, self.smooth = [],[],[],[],[]

    def part(self, points, faces, color, uv=None, mode=0, smooth=False):
        # UV Y encodes the finish in its integer offset: timber, reed, or plain.
        base = len(self.verts)
        shade = rng.uniform(.9,1.09)
        rgb = tuple(((int(color[i:i+2],16)/255+.055)/1.055)**2.4 for i in (0,2,4))
        du,dv = rng.random(), mode*64 + 32 + rng.random()
        for i,(x,y,z) in enumerate(points):
            self.verts.append((x,-z,y))
            u,v = uv[i] if uv else (x*.45+y*.31, z*.48-y*.35)
            self.uvs.append((du+u,1-dv-v))
            ao = shade*min(1,max(.32,.55+y*.61))
            self.colors.extend([min(1,c*ao) for c in rgb]+[1])
        for face in faces:
            self.faces.append(tuple(base+i for i in face))
            self.smooth.append(smooth)

    def write(self, name):
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(self.verts,[],self.faces)
        mesh.polygons.foreach_set('use_smooth',self.smooth)
        mesh.color_attributes.new(name='Dye',domain='POINT',type='BYTE_COLOR').data.foreach_set('color',self.colors)
        uv = mesh.uv_layers.new(name='Planking')
        uv.data.foreach_set('uv',[n for f in self.faces for i in f for n in self.uvs[i]])
        mesh.materials.append(material)
        mesh.update()
        assert not mesh.validate(), name
        obj = bpy.data.objects.new(name,mesh)
        bpy.context.collection.objects.link(obj)
        boats.append(obj)
        print(name,sum(len(f)-2 for f in self.faces),'triangles')

    def plank(self,a,b,w,h,color,mode=0):
        axis = Vector(b)-Vector(a)
        d = axis.normalized()
        u = d.cross(Vector((0,1,0)) if abs(d.y)<.99 else Vector((0,0,1))).normalized()
        v = d.cross(u)
        points,uv = [],[]
        for t,point in enumerate([Vector(a),Vector(b)]):
            for m,n in ((-1,-1),(1,-1),(1,1),(-1,1)):
                points.append(point + u*w*m*.5 + v*h*n*.5)
                uv.append(((m*w+n*h)*.27,t*axis.length*.44+m*w*.05))
        faces=[(0,3,2,1),(4,5,6,7)]+[(i,(i+1)%4,4+(i+1)%4,4+i) for i in range(4)]
        self.part(points,faces,color,uv,mode)

    def box(self,x,y,z,w,h,l,color,mode=0):
        v=Vector((0,0,0))
        k=max(range(3),key=(w,h,l).__getitem__)
        v[k]=(w,h,l)[k]/2
        p=Vector((x,y,z))
        width,depth=[(l,h),(w,l),(w,h)][k]
        self.plank(p-v,p+v,width,depth,color,mode)

    def tube(self,path,r,col,n=5,mode=2):
        if self.far:
            return
        pts,faces=[],[]
        path=[Vector(q) for q in path]
        tangent=(path[1]-path[0]).normalized()
        up=Vector((0,1,0)) if abs(tangent.y)<.9 else Vector((1,0,0))
        for j,point in enumerate(path):
            tangent=(path[min(j+1,len(path)-1)]-path[max(0,j-1)]).normalized()
            across=tangent.cross(up).normalized()
            up=across.cross(tangent)
            for i in range(n):
                a=i*tau/n
                pts.append(point+(up*cos(a)+across*sin(a))*r)
                p=j*n+i
                q=j*n+(i+1)%n
                if j:
                    faces.append((p-n,q-n,q,p))
        self.part(pts,faces,col,mode=mode,smooth=True)

    def turned(self,x,y,z,rings,col,n=8,long=1,mode=2):
        if self.far:
            return
        points,faces=[],[]
        for j,(dy,r) in enumerate(rings):
            for i in range(n):
                a=tau*i/n
                points.append((x+r*cos(a),y+dy,z+r*sin(a)*long))
                p=j*n+i
                q=j*n+(i+1)%n
                if j:
                    faces.append((p-n,p,q,q-n))
        self.part(points,faces,col,mode=mode,smooth=True)
        self.part(points,[tuple(range(n)),tuple(range(len(points)-1,len(points)-n-1,-1))],col,mode=mode)

    def hull(self,small):
        # Waterline at -0.15. Leave a broad working deck aft for the polers.
        length,half = (6,1) if small else (14,2)
        def rise(t):
            return (.31 if t<0 else .63)*max(0,(abs(t)-.8)*5)**2
        def width(t):
            return half*(1-(.24 if t<0 else .76)*abs(t)**(8 if t<0 else 4))
        def at(t,side,radius,y,forward=0):
            return (side*width(t)*radius,y+rise(t),length*t/2 + t*forward)
        stations=[-1,-.95,-.9,-.8,-.69,-.55,-.38,-.18,0,.18,.38,.55,.68,.78,.85,.9,.945,.98,1]
        if small or self.far:
            stations=stations[::2]
        def belt(fn1,fn2,color):
            pts,faces,uv=[],[],[]
            for j,t in enumerate(stations):
                a,b=fn1(t),fn2(t)
                for p in (a,b):
                    pts.append(p)
                    uv.append((p[0]*.51+p[1]*.78, t*length*.22))
                if j:
                    i=j*2
                    faces.append((i-2,i-1,i+1,i))
            self.part(pts,faces,color,uv,smooth=True)

        lines = [(.46,-.63,-.66),(.72,-.35,-.45),(.91,.03,-.24),
                 (.96,.29,-.13),(.987,.54,-.05),(1,.74,0),(1,.91,.03),
                 (.93,.91,.03),(.93,.62,0)]
        tones = ['4a3023','543528','74412d','815136','986345','6b402d','bb8856','553129']
        for s in sides:
            for (a,b),tone in zip(zip(lines,lines[1:]),tones):
                belt(lambda t:at(t,s,*a),lambda t:at(t,s,*b),tone)
            for x,y,forward,thick,col in [(1,.92,.03,.057,black),(.966,.29,-.13,.042,black),
                                           (.993,.55,-.05,.026,hemp)]:
                self.tube([at(t,s,x,y,forward) for t in stations],thick,col,5,0)
            # Hardwood bollards with a suspended hemp hand-line and bronze collars.
            pins = [-.88,-.51,-.16,.2,.51,.79] if not small else [-.82,-.16,.51]
            for t in pins:
                x,y,z = at(t,s,.968,1.09)
                self.box(x,y-.13,z,.106,.64,.109,'64422c')
                self.box(x,y+.142,z,.123,.055,.125,gilt)
            for a,b in zip(pins,pins[1:]):
                self.tube([at(a+(b-a)*i/5,s,.972,1.15-.155*sin(i*pi/5)) for i in range(6)],.023,hemp)
            # Cut planks filling each transom.
            for a,b in zip(lines[:6],lines[1:7]):
                self.part([at(s,k,*q) for q in (a,b) for k in sides],[(0,1,3,2)],'68412a')
            a,b = [at(s,k,1,.92,.03) for k in sides]
            self.plank(a,b,.18,.115,black)
            self.plank(at(s,0,1,.02,-.24),at(s,0,1,1.10,.085),.145,.12,russet)
        belt(lambda t:at(t,-1,*lines[0]),lambda t:at(t,1,*lines[0]),black)
        belt(lambda t:at(t,-1,.94,.608),lambda t:at(t,1,.94,.608),black)
        boards=1 if self.far else 7 if small else 13
        for j in range(boards):
            a,b=((j+k)/boards*1.87-.935 for k in (.015,.985))
            belt(lambda t:at(t,a,1,.64),lambda t:at(t,b,1,.64),rng.choice(['bc8955','ba8b62','ad7954']))
        # Sculling rudder and curled bow fenders.
        self.plank((0,-.18,-length*.5-.69),(0,1.29,-length*.5-.16),.115,.6,black)
        self.plank((0,.96,-length*.5-.16),(0,1.39,-length*.5+.89),.083,.101,oak)
        for s in sides:
            self.tube([at(.73+i*.027,s,.963,1.17+.10*sin(i*pi/10)) for i in range(11)],.04,'75452d')
            self.plank(at(.73,s,.96,.94),at(.73,s,.96,1.17),.1,.115,oak)
            self.plank(at(1,s,.96,.91),at(1,s,.96,1.17),.1,.115,oak)
            if not small and not self.far:
                # Rope fenders along the outer wale.
                for t in (-.56,.45):
                    x,y,z=at(t,s,1.052,.15)
                    self.turned(x,y,z,[(.05,.08),(.14,.18),(.51,.16),(.58,.09)],hemp,8,1,1)
                    for dy in (.17,.43):
                        self.turned(x,y+dy,z,[(0,.18),(.039,.18)],black,8)
                    self.tube([(x,y+.58,z),at(t,s,1,.93)],.029,hemp)
        for j in range(3):
            r=(.105+.045*j) * (.76 if small else 1)
            self.tube([(r*cos(i*tau/14),.676+j*.014,length*.372+1.21*r*sin(i*tau/14)) for i in range(15)],
                      .026,hemp,4)

    def canopy(self):
        # Rush-mat awning over bent bamboo frames. Lower corners anchored to the gunwale.
        def shell(a,z,offset=0):
            return (cos(a)*(1.84+offset),.76+sin(a)*(1.62+offset),z)
        for k in range(6):
            z=-3.54+k*1.18
            points,uv,faces=[],[],[]
            count=6 if self.far else 14
            for i in range(count+1):
                a=i*pi/count
                for j in (0,1):
                    points.append(shell(a,z+j*1.18))
                    uv.append((z+j*1.18,a))
                if i:
                    faces.append((2*i-2,2*i,2*i+1,2*i-1))
            self.part(points,faces,['b68e57','b69868','a78150'][k%3],uv,1,True)
        if self.far:
            return
        for i in range(7):
            z=-3.54+i*1.18
            self.tube([shell(j*pi/14,z,.022) for j in range(15)],.054,black if i%3==0 else '654831',6)
            self.tube([shell(j*pi/14,z-.07,.031) for j in range(15)],.018,'dcc18a',4)
        for j in [1,4,7,10,13]:
            self.plank(shell(j*pi/14,-3.68,.058),shell(j*pi/14,3.68,.058),.045,.047,oak)
        # Rolled woven screens and an open central passageway.
        for s in sides:
            self.plank((-1.31,1.87,s*3.6),(1.31,1.87,s*3.6),.135,.19,'655137',1)
            self.box(0,.72,s*3.52,3.61,.17,.12,black)
            for k in sides:
                self.box(k*1.21,1.18,s*3.49,.58,.93,.044,'997547',1)
                self.box(k*.93,1.31,s*3.52,.067,1.17,.072,oak)
                self.box(k*.93,1.87,s*3.57,.08,.24,.213,hemp)
        for z in [-2.3,-1.1,.1,1.3,2.64]:
            self.box(0,.79,z,3.44,.17,.43,'593024')

    def cabin(self):
        # A lightly arched centre roof keeps the existing tilting mast seated at 2.22 m.
        self.box(0,1.26,0,3.05,1.22,6.23,'362922')
        if self.far:
            self.box(0,2.08,0,3.75,.21,6.99,'525047',1)
            for s in sides:
                self.box(1.56*s,1.43,0,.079,.68,6.12,'af9360',2)
                for i in range(-2,3):
                    self.box(1.63*s,1.38,i*1.29,.144,1.35,.14,black)
            return
        for s in sides:
            x=s*1.59
            for j in range(5):
                z=(j-2)*1.24
                self.box(x,1.42,z,.071,.74,1.16,'d9c79c',2)
                for i in range(-3,4):
                    self.box(x+s*.062,1.42,z+i*.154,.063,.78,.034,black)
                for height in (1.09,1.71):
                    self.box(x+s*.09,height,z,.061,.045,1.18,russet)
            for j in range(6):
                self.box(x,1.31,-3.1+j*1.24,.175,1.34,.11,'804331')
            for height,depth,c in [(.84,.36,oak),(1.02,.063,black),(1.8,.087,russet),
                                   (1.86,.05,gilt),(1.91,.08,black)]:
                self.box(x,height,0,.19,depth,6.35,c)
            z=s*3.15
            self.box(0,1.36,z,3.18,1.43,.08,oak)
            self.box(0,1.33,z+s*.06,1.17,1.35,.082,'291e1b')
            for k in sides:
                self.box(k*1.05,1.39,z+s*.06,.68,.61,.08,'e4c88b',2)
                for j in range(4):
                    self.box(k*(.84+j*.14),1.41,z+s*.11,.047,.69,.055,black)
                self.box(k*.63,1.35,z+s*.10,.09,1.44,.1,russet)
                # Ribbed lanterns at the forward corners.
                if s>0:
                    lx=k*1.36
                    self.turned(lx,1.34,3.47,[(0,.08),(.11,.167),(.25,.18),(.39,.14),(.43,.075)],'cb4f30',12)
                    for y in (1.34,1.76):
                        self.turned(lx,y,3.47,[(0,.092),(.049,.092)],gilt)
                    self.box(lx,1.22,3.47,.044,.26,.044,russet)
                    self.box(lx,1.92,3.47,.019,.25,.019,black)
            self.box(0,1.984,z+s*.05,3.48,.18,.151,black)
            self.box(0,1.839,z+s*.07,1.31,.24,.11,'466364',1)
        def roof_y(x):
            return 2.168-.19*(x/1.88)**2
        for i in range(-7,8):
            x = .251*i
            self.box(x,roof_y(x),0,.254,.105,6.98,'525047',1)
        for s in sides:
            self.box(s*1.85,1.97,0,.13,.14,7.05,black)
            self.box(s*1.87,2.044,0,.117,.027,7.08,gilt)
            arch=[(i*.231,roof_y(i*.231),s*3.51) for i in range(-8,9)]
            self.tube(arch,.085,black,6)
            self.tube([(x,y+.078,z) for x,y,z in arch],.018,gilt,4)

    def stores(self):
        # Visible loads are forward so no character stands on the cargo.
        for x,z in [(-.99,4.17),(.97,4.34),(-.76,5.08)]:
            self.turned(x,.64,z,[(0,.26),(.12,.382),(.41,.351),(.53,.155),
                                  (.58,.062),(.68,.125)],'cbab74',10,1.12,1)
            self.turned(x,1.19,z,[(0,.093),(.049,.087)],black)
        for x in (-.1,.42):
            self.turned(x,.64,4.12,[(0,.126),(.32,.249),(.46,.219),(.55,.12),(.62,.13)],'574638',10)
            self.turned(x,1.23,4.12,[(0,.153),(.15,.157)],'c38749',8,1,1)
        self.box(.63,.955,5.04,.89,.629,.81,'98653b')
        for s in sides:
            self.box(.63+.25*s,.958,5.04,.055,.68,.842,'493124')
            self.box(.63,1.24,5.04+s*.41,.974,.076,.06,'c09160')


for far in (False, True):
    for name in ('Sampan','ReedBarge','CabinBoat'):
        boat=Boat(far)
        boat.hull(name=='Sampan')
        if name=='ReedBarge':
            boat.canopy()
        if name=='CabinBoat':
            boat.cabin()
        boat.write(name+('Far' if far else ''))
    if not far:
        load=Boat()
        load.stores()
        load.write('Freight')

bpy.ops.export_scene.gltf(filepath=str(root/'assets/boats.glb'), export_format='GLB',
                          export_materials='NONE',export_vertex_color='ACTIVE',
                          export_active_vertex_color_when_no_material=True,
                          export_animations=False,export_texcoords=True,export_yup=True)
for i,obj in enumerate(boats):
    obj.location=((-7,-2,4,9)[i%4],18*(i//4),0)
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        area.spaces.active.shading.color_type='VERTEX'
        area.spaces.active.region_3d.view_distance=17
source=root/'blender/source'
source.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=str(source/'boats.blend'),compress=True)
