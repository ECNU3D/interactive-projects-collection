"""Build the architectural kit with Blender 5.2.
blender -b -t 4 -P blender/palaces.py [-- --blend]
One GLB, cut into instantiable bays, roof forms, castings and distant shells.
Use the optional .blend to inspect the pieces in rows in the source collection.
"""
import bpy
from math import cos, sin, pi, sqrt, tau
from mathutils import Vector
from pathlib import Path
import sys
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'public/models/palaces.glb'
OUT.parent.mkdir(exist_ok=True, parents=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.edit.use_global_undo = False
assets = []


def pbr(name, metal, rough, glow=None):
    m = bpy.data.materials.new('Tg' + name)
    m.use_nodes = True
    m.use_backface_culling = True
    node = m.node_tree.nodes.get("Principled BSDF")
    node.inputs['Metallic'].default_value = metal
    node.inputs['Roughness'].default_value = rough
    if glow:
        node.inputs['Emission Color'].default_value = (*glow, 1.)
        node.inputs['Emission Strength'].default_value = 1.55
    return m


paint = pbr('Polychrome', .12, .53)
metal = pbr('FireGilt', .67, .29)
glass = pbr('Lantern', .02, .62, (1., .27, .034))
tile = pbr('Celadon', .13, .28)
tile.use_backface_culling = False


def kiln():
    """Eight rows of fired pan and cover tiles. A matching tangent normal
    map keeps highlights moving on distant roofs without long thin triangles."""
    tree = tile.node_tree
    bsdf = tree.nodes.get("Principled BSDF")
    y, x = (np.indices((256, 256), dtype=float) + .5) / 32
    u = x % 1 - .5
    cap = np.sqrt(np.maximum(.0, 1 - (u/.228)**2))
    v = (y + .5 * (cap > 0)) % 1.
    seam = np.maximum(0, 1 - v * 12)
    fine = np.random.default_rng(4).normal(0, .012, u.shape)
    h = cap * .19 + (np.abs(u) - .5)**2 * .36 - .04*v + .018*seam + fine*.027
    du = (np.roll(h, 1, axis=1) - np.roll(h, -1, axis=1)) * 14
    dv = (np.roll(h, 1, axis=0) - np.roll(h, -1, axis=0)) * 13
    normal = np.stack([du,dv,np.ones_like(u)],axis=-1)
    normal = .5 + .5 * normal / np.linalg.norm(normal,axis=-1)[...,None]
    value = .73 + .21*cap - .32*np.exp(-np.abs(abs(u)-.22)*25) + .11*seam
    value *= 1 - .29 * np.exp(-32*(1-v))
    value += .044*np.sin(2.8*np.floor(x)+52*np.floor(y)) + fine
    for key, rgb in [('Base Color', value[...,None] * [1.,.973,.896]), ('Normal', normal)]:
        im = bpy.data.images.new('Casing ' + key, width=256,height=256,alpha=False)
        im.colorspace_settings.name = 'Non-Color' if key == 'Normal' else 'sRGB'
        im.pixels.foreach_set(np.dstack((rgb,np.ones_like(u))).clip(0,1).astype(np.float32).ravel())
        im.pack()
        tex = tree.nodes.new('ShaderNodeTexImage')
        tex.image = im
        output = tex.outputs[0]
        if key == 'Normal':
            nn = tree.nodes.new('ShaderNodeNormalMap')
            tree.links.new(output, nn.inputs['Color'])
            output = nn.outputs['Normal']
        tree.links.new(output, bsdf.inputs[key])


kiln()
# Palette in sRGB. AO and panel relief are stored with the paint, not baked sunlight.
GOLD, BRASS, AMBER = 0xffce68, 0xba7628, 0xe39938
RED, RED2, WOOD, INK = 0xac2f1c, 0x762119, 0x4b2018, 0x152532
BLUE, TURQ, JADE = 0x184564, 0x29817b, 0x64b5aa
IVORY, ASH, GREY = 0xe1dcce, 0xb1a99e, 0x81796f
WHITE = 0xffffff


def shade(rgb,factor=1.):
    return tuple(min(1, ((i/255+.055)/1.055)**2.4*factor) for i in (rgb>>16,rgb>>8 & 255,rgb & 255)) + (1.,)


class Part:
    def __init__(self,name,mat=paint):
        self.name,self.mat = name,mat
        self.v,self.f,self.color,self.uv,self.smooth = [],[],[],[],[]

    def point(self,p,c,k=1.,uv=(0,0)):
        x,y,z = p
        self.v.append((x,-z,y))  # work in world axes, then Blender Z-up
        self.color.append(shade(c,k))
        self.uv.append(uv)
        return len(self.v)-1

    def face(self,*ids,smooth=False):
        self.f.append(ids)
        self.smooth.append(smooth)

    def emit(self):
        m = bpy.data.meshes.new(self.name)
        m.from_pydata(self.v,[],self.f)
        m.materials.append(self.mat)
        m.polygons.foreach_set('use_smooth', self.smooth)
        color = m.color_attributes.new(name='Color',type='BYTE_COLOR',domain='POINT')
        color.data.foreach_set('color',np.asarray(self.color,np.float32).ravel())
        if self.mat == tile:
            uv = m.uv_layers.new(name='Glaze')
            uv.data.foreach_set('uv', np.asarray([self.uv[i] for face in self.f for i in face],np.float32).ravel())
        elif self.name in ('TGScreen','TGColumn','TGPortal','TGLintel','TGGallery','TGInside','TGGateColumn','TGWall','TGSteps','TGRail'):
            # Metric grain in the local facade coordinate system. Project the
            # marble treads in plan and the risers in elevation.
            uv = m.uv_layers.new(name='Grain')
            coords=[]
            for x,negz,y in self.v:
                if self.name in ('TGSteps','TGRail'):
                    coords.append((x*.4, (y-negz)*.4))
                else:
                    coords.append((x*.47-negz*.33,y*.28))
            uv.data.foreach_set('uv',np.asarray([coords[i] for face in self.f for i in face],np.float32).ravel())
        m.update()
        obj = bpy.data.objects.new(self.name,m)
        bpy.context.collection.objects.link(obj)
        assets.append(obj)
        print(self.name,len(m.vertices),sum(len(f)-2 for f in self.f))

    def box(self,c,x,y,z,w,h,d,turn=0,ao=.84,yaw=0):
        i = len(self.v)
        for s in (-1,1):
            for a,b in [(-1,-1),(1,-1),(1,1),(-1,1)]:
                X = a*w/2*cos(turn)-b*h/2*sin(turn)
                Y = b*h/2*cos(turn)+a*w/2*sin(turn)
                self.point((x+X*cos(yaw)+s*d/2*sin(yaw), y+Y, z-X*sin(yaw)+s*d/2*cos(yaw)),c,
                           ao if b==-1 else 1.)
        for f in [(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]:
            self.face(*(i+j for j in f))

    def lathe(self,c,x,y,z,profile,n=12):
        for k,(r,H,*rest) in enumerate(profile):
            i=len(self.v)
            for j in range(n):
                a=j*tau/n
                self.point((x+r*cos(a),y+H,z+r*sin(a)),rest[0] if rest else c,.72 if k==0 else 1.)
            if k:
                for j in range(n):
                    a,b=i+j,i+(j+1)%n
                    self.face(a-n,a,b,b-n,smooth=True)
            else:
                self.face(*range(i,i+n))
        self.face(*reversed(range(i,i+n)))

    def tube(self,c,path,r,n=6):
        axis=None
        points=list(map(Vector,path))
        for k,p in enumerate(points):
            tangent=(points[min(len(points)-1,k+1)] - points[max(0,k-1)]).normalized()
            if axis is None:
                axis=Vector((1,0,0)) if abs(tangent.y)>.95 else Vector((0,1,0))
            side=tangent.cross(axis).normalized()
            axis=side.cross(tangent)
            i=len(self.v)
            rad=r[k] if isinstance(r,list) else r
            for j in range(n):
                a=j*tau/n
                self.point(p+(axis*cos(a)+side*sin(a))*rad,c)
            if k:
                for j in range(n):
                    a,b=i+j,i+(j+1)%n
                    self.face(a-n,b-n,b,a,smooth=True)
            else:
                self.face(*reversed(range(i,i+n)))
        self.face(*range(i,i+n))

    def ring(self,c,x,y,z,r,t,n=14):
        self.tube(c,[(x+r*cos(j*tau/n),y+r*sin(j*tau/n),z) for j in range(n+1)],t,5)


def facade():
    # 5 m bay, post height 7 m. Bracket stack reaches 8.6 m.
    a=Part('TGColumn')
    a.lathe(IVORY,0,0,0,[(.65,0),(.65,.10),(.61,.15),(.53,.17),(.48,.3),
                         (.54,.42),(.54,.5),(.46,.55),(.44,.58,BRASS),(.44,.68,GOLD),
                         (.40,.7,RED2),(.39,1.06,RED),(.366,5.5,RED),(.35,6.75,RED2),
                         (.414,6.76,GOLD),(.41,6.92,BRASS),(.38,7,WOOD)],20)
    for y in [.83,5.64,5.77]:
        a.lathe(GOLD,0,y,0,[(.407,0),(.422,.032),(.41,.07)],16)
    a.emit()
    a=Part('TGScreen')
    a.box(WOOD,0,3.5,-.4,5,7,.22)
    for h,r,col in [(.17,.31,ASH),(.52,.35,IVORY),(1,.55,RED2),(1.34,.16,GOLD),(1.51,.24,RED),
                    (5.35,.17,RED),(5.52,.12,GOLD),(6.28,1.34,RED2)]:
        a.box(col,0,h,-.22,5,r,.3)
    for i in range(4):
        x=(i-1.5)*1.05
        a.box(RED,x,3.47,-.23,1.01,3.78,.23)
        a.box(BRASS,x,3.47,-.095,.89,3.60,.06)
        a.box(0x544338,x,3.47,-.06,.825,3.49,.04)
        for y in [2.06,4.88]:
            a.box(RED2,x,y,-.018,.76,.56,.045)
            a.box(GOLD,x,y,.011,.32,.32,.039,pi/4)
            a.box(TURQ,x,y,.037,.243,.243,.023,pi/4)
        for j in [-1,0,1]:
            a.box(RED,x+j*.26,3.47,-.019,.049,2.32,.08)
        for j in range(9):
            a.box(0xb76537,x,2.36+.278*j,.004,.81,.045,.08)
        for j in range(3):
            for s in [-1,1]:
                a.box(BRASS,x,2.72+.75*j,.041,.912,.05,.035,s*pi/4)
        a.box(BRASS,x,.99,-.057,.88,.43,.057)
        a.box(RED2,x,.99,-.02,.793,.345,.045)
    for i in range(13):
        a.box(WOOD,(i-6)*.33,6.21,-.065,.225,.94,.055)
        a.box(BRASS,(i-6)*.33,6.21,-.019,.135,.135,.05,pi/4)
    a.emit()
    a=Part('TGPortal')
    a.box(RED2,0,6.36,-.3,5,1.28,.45)
    a.box(GOLD,0,5.79,-.035,5,.073,.12)
    a.box(RED,0,5.62,.04,5,.232,.174)
    for s in [-1,1]:
        a.box(RED2,s*1.987,2.78,-.50,.72,5.56,.29)
        a.box(RED,s*1.925,2.78,-.324,.59,5.44,.15)
        a.box(GOLD,s*1.653,2.78,-.197,.053,5.44,.12)
        a.box(RED2,s*1.607,2.78,-1.21,.18,5.44,1.68)
        for i in range(9):
            a.tube(GOLD,[(s*1.925,.39+i*.58,-.25),(s*1.925,.39+i*.58,-.12)],[.102,.052],7)
        a.ring(GOLD,s*1.925,2.45,.0,.161,.045)
        a.box(BRASS,s*1.925,2.64,-.101,.21,.21,.19,pi/4)
    a.emit()
    a=Part('TGLintel')
    # Horizontal painted beams interlock with two courses of corbels.
    for y,h,d,c in [(6.87,.23,.49,RED2),(7.03,.065,.75,GOLD),(7.28,.47,.68,BLUE),
                    (7.54,.053,.79,GOLD),(7.67,.18,.85,TURQ),(8.35,.25,1.75,WOOD),(8.52,.22,2.08,RED2)]:
        a.box(c,0,y,0,5,h,d)
    for i in range(5):
        x=(i-2)
        a.box(TURQ,x,7.3,.363,.885,.292,.08)
        for s in [-1,1]:
            a.box(GOLD,x+.237*s,7.3,.419,.274,.046,.07,.38*s)
        a.box(GOLD,x,7.3,.432,.211,.211,.056,pi/4)
        a.box(BLUE,x,7.3,.465,.13,.13,.033,pi/4)
        a.box(RED2,x,7.86,.22,.365,.24,.9)
        a.box(TURQ,x,8.,.57,.76,.145,.52)
        a.box(GOLD,x,8.,.852,.76,.03,.041)
        for s in [-1,1]:
            a.box(BLUE,x+s*.29,8.135,.715,.185,.21,.41)
            a.box(AMBER,x+s*.29,8.215,1.,.21,.055,.34)
        a.box(JADE,x,8.295,.94,.27,.22,.945)
        a.box(GOLD,x,8.29,1.426,.224,.16,.04)
    a.emit()
    a=Part('TGLantern')
    a.lathe(BRASS,0,0,0,[(.033,-2.37,RED),(.085,-2.33,RED),(.033,-1.9),(.124,-1.78),
                (.07,-1.66),(.29,-1.59),(.31,-1.475,GOLD),(.032,-1.47),(.035,-.432),
                (.29,-.423),(.31,-.334,GOLD),(.16,-.29),(.029,-.2),(.027,.18)])
    for i in range(8):
        a.tube(RED2,[(r*cos(i*pi/4),y,r*sin(i*pi/4)) for r,y in [(.28,-1.51),(.425,-1.31),(.425,-.62),(.28,-.4)]],.019,4)
    a.emit()
    a=Part('TGSilk',glass)
    a.lathe(0xffb460,0,0,0,[(.27,-1.49),(.413,-1.31),(.413,-.62),(.27,-.4)],16)
    a.emit()


facade()


def roof(style):
    # Four ruled surface patches, with curved purlin profile, swept corners
    # and independently oriented rows of cylindrical tiles on each slope.
    surface=Part('TGTiles'+style,tile)
    beam=Part('TGFrame'+style)
    crest=Part('TGCrest'+style,metal)
    ridge={'Hip':7.45,'Gable':10.4,'Pyramid':0.,'Open':14.,'Apron':10.5}[style]
    stop=.51 if style=='Gable' else 1.
    height=.5 if style=='Apron' else 1.

    def point(side,s,u,t):
        # local u follows the eave, t is distance from gutter to ridge
        x=14-(14-ridge)*min(1,t/stop)
        z=7*(1-t)
        if side:
            z *= u
        else:
            x *= u
        # Same lift at the corner of both slopes, fading into the roof.
        corner = max(0., (abs(u)-.64)/.36)**2 * max(0,1-t/stop)**2
        if style=='Open':
            corner *= .19
        Y=4.8*(.53*t+.47*t*t) + 1.12*corner
        if side:
            return (s*(x+.44*corner),Y,-s*(z+.33*corner*u))
        return (s*(x+.44*corner*u),Y,s*(z+.33*corner))

    def offset(p,dy): return (p[0],p[1]+dy,p[2])

    for side in [False,True]:
        for s in [-1,1]:
            if side and style=='Open':
                continue
            n=10 if side else 18
            last=None
            rows=4 if height<1 else 8
            top=min(height, stop if side else 1.)
            for k in range(rows+1):
                t=k/rows*top
                current=[]
                for j in range(n+1):
                    u=2*j/n-1
                    p=point(side,s,u,t)
                    # One UV unit = eight 0.3 m cover tiles.
                    uv=((p[2] if side else p[0])/2.36,t*2.34)
                    idx=surface.point(p,WHITE,.88+.12*sin(pi*t),uv)
                    current.append(idx)
                    if last and j:
                        if k==rows and top==1 and (side or ridge==0):
                            surface.face(last[j-1],last[j],idx,smooth=True)
                        else:
                            surface.face(last[j-1],last[j],idx,current[j-1],smooth=True)
                last=current
            path=[point(side,s,j/n*2-1,0) for j in range(n+1)]
            for col,r,dy in [(RED2,.245,-.235),(TURQ,.105,-.386),(GOLD,.066,-.285),(AMBER,.085,.03)]:
                beam.tube(col,[offset(p,dy) for p in path],r,6)
            for j in range(n*2):
                u=(j+.5)/n-1
                p=point(side,s,u,0)
                q=point(side,s,u,.22)
                beam.tube(AMBER,[offset(p,-.393),offset(q,-1.03)],[.068,.076],4)
            # A deep, coffered underside reads as a solid eave even from below.
            for j in range(n):
                points=[offset(p,-.23) for p in path[j:j+2]]
                points.extend([(p[0]*.68,.33,p[2]*.68) for p in reversed(points)])
                beam.face(*(beam.point(p,WOOD) for p in reversed(points)))
            if side and style=='Gable':
                # Open gable with a triangular panel and vertical mullions.
                q=point(True,s,1,stop)
                h=4.8-q[1]
                verts=[(s*ridge,q[1],q[2]),(s*ridge,q[1],-q[2]),(s*ridge,4.8,0)]
                ids=[beam.point(p,RED2) for p in verts]
                beam.face(*ids)
                beam.face(*reversed(ids))
                for j in range(-5,6):
                    l=max(.13,h*(1-abs(j)/5.8))
                    beam.box(AMBER,s*ridge,q[1]+l/2,j*.54,.14,l,.09)
                beam.tube(GOLD,verts[:2],.11)
            if not side:
                for edge in [-1,1]:
                    path=[point(False,s,edge,k/10*height) for k in range(11)]
                    beam.tube(TURQ,[offset(p,.12) for p in path],.202,7)
                    crest.tube(GOLD,[offset(p,.277) for p in path],.092,6)
                    p=path[0]
                    crest.tube(GOLD,[offset(p,.19), (p[0]*1.03,p[1]+.36,p[2]*1.054),
                                 (p[0]*1.037,p[1]+.8,p[2]*1.073)],[.209,.13,.018],7)
    if style=='Open':
        for s in [-1,1]:
            for i in [-1,1]:
                path=[point(False,i,s*i,k/8) for k in range(9)]
                for j in range(8):
                    p,q=path[j:j+2]
                    for chain in [[p,q,(s*14,-.37,q[2]),(s*14,-.37,p[2])]]:
                        ids=[beam.point(v,RED2) for v in chain]
                        beam.face(*ids)
                        beam.face(*reversed(ids))
    if ridge and height==1:
        beam.box(TURQ,0,4.98,0,ridge*2,.49,.52)
        crest.box(GOLD,0,5.085,0,ridge*2,.112,.6)
        crest.tube(AMBER,[(-ridge,5.315,0),(ridge,5.315,0)],.172,10)
        # Chiwen, the swept gilded ornaments guarding the ends of the ridge.
        for s in [-1,1]:
            def curve(values):
                return [(s*(ridge+x),4.8+y,0) for x,y in values]
            crest.tube(GOLD,curve([(-.61,.46),(-.05,.49),(.32,.81),(.43,1.38),(.195,1.76),(-.14,1.95)]),
                       [.238,.47,.406,.275,.129,.015],10)
            for j in range(4):
                x=.21+j*.16
                crest.tube(BRASS,curve([(x-.49,.25),(x-.05,.55),(x+.14,1.32-j*.19)]),[.139,.112,.018],5)
            crest.tube(GOLD,curve([(-.03,.57),(-.31,.84),(-.699,.755),(-.908,.916)]),
                       [.254,.24,.161,.049],8)
    surface.emit()
    beam.emit()
    crest.emit()


for form in ['Hip','Gable','Open','Pyramid','Apron']:
    roof(form)


def detail():
    # Between two roof tiers: perforated screen, brackets and a gilt frieze.
    a=Part('TGGallery')
    a.box(WOOD,0,.495,-.096,5,1.01,.238)
    for y,h,d,c in [(.26,.094,.29,RED),(.385,.034,.32,GOLD),(.683,.076,.32,RED2),
                    (.74,.031,.36,GOLD),(.817,.129,.42,BLUE),(.912,.05,.49,TURQ),(.972,.058,.57,BRASS)]:
        a.box(c,0,y,0,5,h,d)
    for i in range(11):
        x=(i-5)*.413
        a.box(RED,x,.544,.118,.113,.266,.117)
        a.box(AMBER,x,.557,.191,.127,.069,.045)
    for j in range(4):
        x=(j-1.5)*1.25
        a.box(TURQ,x,.817,.237,1.07,.091,.081)
        a.box(AMBER,x,.817,.286,.42,.055,.033)
        a.box(JADE,x,.923,.306,.317,.081,.513)
        a.box(GOLD,x,.924,.573,.25,.055,.058)
        a.box(RED2,x,.951,.465,.748,.045,.381)
    a.box(RED,-2.31,.586,.198,.299,.499,.264)
    a.emit()
    # Ridge guardian in profile. +Z faces the eave. The browser spaces the
    # procession by architectural rank along the curved hip, using instances.
    a=Part('TGBeast',metal)
    a.tube(AMBER,[(0,.12,-.12),(0,.205,-.066),(0,.194,.064),(0,.313,.104),(0,.334,.18)],
           [.065,.116,.12,.105,.065],6)
    a.tube(GOLD,[(0,.168,-.107),(0,.262,-.183),(0,.371,-.166),(0,.399,-.118)],[.063,.04,.028,.002],5)
    for side in [-1,1]:
        a.tube(GOLD,[(.057*side,.324,.09),(.07*side,.408,.057),(.073*side,.47,-.009)],[.046,.032,.002],4)
        for z in [-.092,.092]:
            a.tube(BRASS,[(.054*side,.151,z),(.053*side,.046,z),(.058*side,.035,z+.045)],[.046,.037,.024],4)
    a.emit()
    a=Part('TGRail')
    a.box(ASH,0,.082,0,2.5,.164,.35)
    a.box(IVORY,0,.244,0,2.5,.16,.24)
    a.box(ASH,0,.962,0,2.5,.1,.197)
    a.box(IVORY,0,1.065,0,2.5,.129,.268)
    for k in range(5):
        x=(k-2)*.44
        a.box(IVORY,x,.63,0,.113,.69,.156)
        a.box(ASH,x,.736,0,.24,.1,.184)
    a.box(IVORY,-1.25,.73,0,.309,1.46,.309)
    a.lathe(IVORY,-1.25,1.25,0,[(.265,0),(.256,.093),(.132,.155),(.201,.24),(.19,.326),(.036,.463)],8)
    a.emit()
    a=Part('TGSteps')
    for i in range(10):
        h=(10-i)*.16
        a.box(IVORY,0,h/2,.165+i*.33,6,h,.3295)
        a.box(ASH,0,h-.036,.334+i*.33,6,.073,.043)
    for s in [-1,1]:
        x=s*3.1
        for i in range(3):
            z=i*1.65
            h=2.86-i*.8
            a.box(IVORY,x,h/2,z,.365,h,.37)
            a.lathe(IVORY,x,h, z,[(.229,0),(.166,.171),(.055,.259)],8)
        for y in [1.96,2.61]:
            a.tube(IVORY,[(x,y,0),(x,y-1.6,3.3)],.172,6)
    a.emit()
    a=Part('TGMoon',metal)
    a.lathe(GOLD,0,0,0,[(.38,0),(.31,.27),(.56,.33),(.53,.49),(.26,.55),(.283,.72),(.53,.93),(.6,1.19),
                       (.54,1.47),(.372,1.62),(.21,1.7),(.07,2.19)],16)
    a.emit()
    a=Part('TGHulu',metal)
    a.lathe(GOLD,0,0,0,[(.65,0),(.52,.51),(.81,.57),(.83,.772),(.413,.918),
                       (.723,1.17),(.823,1.44),(.778,1.77),(.572,2.001),(.246,2.27),
                       (.31,2.42),(.513,2.68),(.576,2.93),(.468,3.23),(.162,3.53),(.084,3.83),
                       (.166,3.99),(.021,4.33)],20)
    a.emit()
    # A ceiling frieze for the inner bays.
    a=Part('TGInside')
    a.box(WOOD,0,3.5,-.526,5,7,.2)
    a.box(RED2,0,3.24,-.71,4.53,5.52,.21)
    for y in [.66,5.82]:
        a.box(BRASS,0,y,-.835,4.38,.087,.086)
    for j in range(9):
        x=(j-4)*.46
        a.box(WOOD,x,3.26,-.818,.183,4.89,.082)
        a.box(AMBER,x,5.195,-.865,.102,.482,.041)
    a.emit()
    # Gate columns follow the collision capsule at each of the four axes.
    a=Part('TGGateColumn')
    a.lathe(IVORY,0,0,0,[(2.24,0),(2.23,.57),(1.798,.701),(1.88,.986),(1.902,1.27),
                        (1.531,1.42),(1.401,1.6,BRASS),(1.4,1.95,GOLD),(1.281,1.98,RED2),
                        (1.231,4.189,RED),(1.142,22.7,RED2),(1.106,25.7,WOOD),
                        (1.37,25.762,GOLD),(1.445,26.13)],24)
    for h in [2.12,2.41,22.74,23.07]:
        a.lathe(GOLD,0,h,0,[(1.29,0),(1.34,.101),(1.287,.178)],24)
    a.emit()
    a=Part('TGCoil',metal)
    def coil(t,q=0,r=.0):
        angle=t*2.36*tau+.56+q
        radius=1.334+r+sin(9*t)*.08
        return radius*cos(angle),3.064+18.991*t,radius*sin(angle)
    a.tube(GOLD,[coil(i/90) for i in range(91)],[.038+.298*sqrt(i/90) for i in range(91)],10)
    for k in range(46):
        t=.11+.87*k/46
        a.tube(BRASS,[coil(t,-.11,.021),coil(t,-.13,.31),coil(t,-.24,.563)],[.221,.119,.024],6)
    a.tube(GOLD,[coil(1),coil(1,.34,.289),coil(1,.669,.429),coil(1,.91,.637)],
           [.37,.604,.432,.23],12)
    for s in [-1,1]:
        a.tube(GOLD,[coil(1,.39,s*.311),coil(1.032,.26,s*.398),coil(1.047,-.038,s*.526)],[.164,.121,.02],7)
    a.emit()
    a=Part('TGWall')
    a.box(0xd0b89a,0,1.485,0,5,2.97,.76)
    for h,H,d,c in [(.28,.56,.81,GREY),(.63,.112,.865,ASH),(2.72,.17,.81,RED2),
                    (2.94,.25,.994,TURQ),(3.089,.087,1.19,GOLD),(3.183,.16,1.31,BLUE),
                    (3.314,.16,.82,BLUE),(3.437,.117,.331,TURQ)]:
        a.box(c,0,h,0,5,H,d)
    a.box(RED,-2.34,1.602,0,.32,2.104,.813)
    for i in range(20):
        x=-2.375+i*.25
        a.tube(TURQ,[(x,3.243,.69),(x,3.463,0),(x,3.243,-.69)],.065,5)
    a.emit()


detail()


def distant(style,glaze):
    """One draw per distant shell. Match silhouette, offsets and dark soffit."""
    a=Part('TGFar'+style)
    layers=3 if style in ('Imperial','Alchemy') else (2 if style in ('Double','Pavilion','Moon','Gate','GreenGate') else 1)
    gate=style in ('Gate','GreenGate')
    if gate:
        a.box(IVORY,0,1.5,0,56,3,31)
        for x in [-23,-7.66,7.66,23]:
            a.lathe(RED,x,3,0,[(1.73,0),(1.29,1.55),(1.13,26)],8)
            a.lathe(GOLD,x,26,0,[(1.27,0),(1.27,.446)],8)
        a.box(TURQ,0,29,0,49,3.5,9)
        a.box(BRASS,0,27.47,0,48,.37,9.25)
        a.box(INK,0,25.78,0,11.9,4.46,.21)
    else:
        a.box(ASH,0,1.2,0,30,2.4,17)
        a.box(IVORY,0,2.28,0,30.32,.232,17.32)
        if style not in ('Pavilion','Tower'):
            a.box(RED2,0,7.162,0,24,9.52,11)
            a.box(WOOD,0,6.34,0,23,5.77,11.09)
        for j in range(6):
            for s in [-1,1]:
                a.box(RED,-12+j*4.8,6.422,s*5.48,.559,8.01,.67)
        a.box(TURQ,0,11,0,25,.92,12)
        a.box(GOLD,0,10.414,0,25.3,.19,12.2)
    for k in range(layers):
        y=(30.65+5.93*k) if gate else 11.921+3.29*k
        w=(30-2.35*k) if gate else 14.5-1.41*k
        d=(11-2.1*k) if gate else 7.76-.9*k
        pointed=style in ('Tower','Pavilion','Alchemy') and k==layers-1
        if k:
            a.box(RED2,0,y-1.21,0,w*1.72,2.42,d*1.56)
            a.box(TURQ,0,y-.42,0,w*1.774,.52,d*1.64)
            if gate:
                a.box(WOOD,0,y-2.89,0,w*1.708,4.95,d*.91)
        for s in [-1,1]:
            path=[]
            for side in [0,1]:
                old=[]
                for j in range(3):
                    t=j/2
                    row=[]
                    for u in [-1,-.721,0,.721,1]:
                        corner=(abs(u)==1)*(1-t)**2
                        X=w-(w if pointed else (11.75 if gate else 7.47))*t
                        Z=d*(1-t)
                        xp,zp = (s*X,-s*Z*u) if side else (s*X*u,s*Z)
                        p=(xp,y+t*(2.451+t*2.351)+corner,zp)
                        row.append(a.point(p,glaze,.85+.15*t))
                        if j==0:
                            path.append(p)
                    if old:
                        for m in range(4):
                            if j==2 and (side or pointed):
                                a.face(old[m],old[m+1],row[m])
                            else:
                                a.face(old[m],old[m+1],row[m+1],row[m])
                    old=row
            a.tube(BRASS,path[:5],.162,4)
            a.tube(BRASS,path[5:],.162,4)
        if pointed:
            a.lathe(GOLD,0,y+4.43,0,[(.62,0),(.84,.7),(.133,2.06)],7)
        else:
            span=w-(11.7 if gate else 7.382)
            a.box(AMBER,0,y+4.913,0,span*2,.371,.52)
            for s in [-1,1]:
                a.tube(GOLD,[(span*s,y+4.86,0),((span+.23)*s,y+5.52,0),((span-.19)*s,y+5.98,0)],[.386,.28,.059],4)
    if style=='Imperial':
        a.lathe(GOLD,0,y+5,0,[(.6,0),(.86,.55),(.25,1.36),(.49,1.8),(.09,2.85)],8)
    a.emit()


for arg in [('Gold',0xd48d2d),('Double',0xd48d2d),('Jade',0x338774),('Moon',0x43729c),
            ('Tower',0xd48d2d),('Pavilion',0xd48d2d),('Alchemy',0x338774),('Imperial',0xd48d2d),
            ('Gate',0x4e95b5),('GreenGate',0x469573),('Slate',0x35363a)]:
    distant(*arg)

bpy.ops.export_scene.gltf(filepath=str(OUT), export_format='GLB', export_yup=True,
                          export_materials='EXPORT', export_vertex_color='ACTIVE', export_meshopt_compression_enable=True,
                          export_animations=False, export_cameras=False, export_lights=False)
if '--blend' in sys.argv:
    bpy.context.preferences.filepaths.save_version = 0
    # The GLB exporter reads the active color directly. Wire the same paint
    # into the material preview in the optional editable library.
    for m in [paint,metal,glass]:
        g=m.node_tree
        col=g.nodes.new('ShaderNodeVertexColor')
        col.layer_name='Color'
        col.location=(-420,320)
        g.links.new(col.outputs['Color'],g.nodes.get('Principled BSDF').inputs['Base Color'])
    for i,obj in enumerate(assets):
        obj.location=((i%5)*65, -(i//5)*36,0)
    bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'blender/palaces.blend'),compress=True)
