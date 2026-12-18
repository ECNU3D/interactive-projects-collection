"""北宋汴京建筑构件。Blender 5.2 --background --factory-startup --python blender/architecture.py
Model units are metres. Build in the game's X,Y(up),Z(front) coordinates,
then convert to Blender's right-handed Z-up axes before writing the meshes.
"""
from pathlib import Path
from math import sin, cos, pi
from random import Random
from functools import lru_cache
import struct
import zlib
import bpy
import numpy as np
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / 'assets'
SOURCE = ROOT / 'blender' / 'source'
SOURCE.mkdir(parents=True, exist_ok=True)
rng = Random(904)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version = 0
WOOD, TILE, PLASTER, STRAW = range(4)
SIDES = (-1, 1)

# One periodic RGBA relief texture. R: wood, G: grey ceramic tiles,
# B: lime plaster, A: straw. Export losslessly, with no alpha premultiply.
def weather():
    n = 512
    np_rng = np.random.default_rng(2026)
    y, x = np.mgrid[0:n, 0:n] / n

    def noise(nx, ny):
        data = np_rng.standard_normal((ny, nx))
        u, v = x * nx, y * ny
        i, j = np.floor(u).astype(int), np.floor(v).astype(int)
        a, b = u-i, v-j
        a, b = a*a*(3-2*a), b*b*(3-2*b)
        return sum(data[(j+dy) % ny, (i+dx) % nx] * (a if dx else 1-a) * (b if dy else 1-b)
                   for dx in (0, 1) for dy in (0, 1))

    grit = noise(n, n)*.035
    chips = noise(100, 100)*.045
    blotches = noise(5, 5)*.035 + noise(15, 15)*.025 + noise(40, 40)*.03
    plaster = .785 + blotches + chips + grit - np.maximum(0, noise(140, 140)-1.3)*.12
    grain = x*44 + noise(5, 4)*.6 + noise(12, 5)*.26 + noise(30, 6)*.1
    knots = np.zeros_like(x)
    for u,v,s in [(.2,.4,1.),(.62,.75,.55),(.76,.22,.65)]:
        d = ((x-u)**2*1300 + (y-v)**2*450)/s
        knots += np.exp(-d)
        grain += (x-u)*34*np.exp(-d*.35)
    wood = (.81 + grit + chips*.52 + blotches*.65 + noise(360, 9)*.05 +
            noise(80, 3)*.06 - np.maximum(0, np.sin(grain*2*pi))**5*.085 -
            knots*.32 - np.maximum(0, noise(200, 15)-1.35)*.14)
    col = (x*8)%1
    row = (y*8 + np.where(abs(col-.5)<.23, .15, .55))%1
    tiles = (.69 + np.sqrt(np.maximum(.0, 1-(col-.5)**2*17)) * .21 +
             np.abs(col-.5)*.19 - np.exp(-row*25)*.23 +
             np.exp((row-1)*56)*.10 + blotches*.8 + chips*.6 + grit*.42)
    straw = .79 + noise(100, 5)*.08 + noise(420, 9)*.12 + grit + blotches*.7
    rgba = np.clip(np.stack([wood, tiles, plaster, straw], -1)*255, 0, 255).astype(np.uint8)

    def chunk(name, payload):
        return struct.pack('>I', len(payload)) + name + payload + struct.pack('>I', zlib.crc32(name+payload))
    pixels = b''.join(b'\0' + line.tobytes() for line in rgba)
    header = struct.pack('>IIBBBBB', n,n,8,6,0,0,0)
    (ASSETS/'architecture.png').write_bytes(
        b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', header) + chunk(b'IDAT', zlib.compress(pixels, 9)) + chunk(b'IEND', b''))


weather()
mat = bpy.data.materials.new('木作 · 顶点彩绘')
if not mat.node_tree:
    mat.use_nodes = True
vc = mat.node_tree.nodes.new('ShaderNodeVertexColor')
vc.layer_name = 'Color'
vc.location = (-400,220)
mat.node_tree.links.new(vc.outputs['Color'], mat.node_tree.nodes.get('Principled BSDF').inputs['Base Color'])
dark, oak, pine, red, vermilion, brass = '50342b','89563c','ac7851','873a29','bc4b30','d9a953'
wall, stone, slate, ink, paper, sea = 'd7c8a2','928a7b','5c6268','30383a','f6ddb0','4c706a'

@lru_cache(None)
def linear(hex_color):
    return tuple(((int(hex_color[i:i+2],16)/255+.055)/1.055)**2.4 for i in (0,2,4))


class Kit:
    def __init__(self):
        self.objs = []
        self.reset()

    def reset(self):
        self.v, self.f, self.c, self.uv, self.smooth = [], [], [], [], []

    def surface(self, points, faces, color, grain=WOOD, uv=None, shade=1, smooth=False):
        start = len(self.v)
        self.v.extend((x,-z,y) for x,y,z in points)
        self.f.extend(tuple(start+i for i in face) for face in faces)
        self.smooth.extend([smooth]*len(faces))
        rgb = linear(color)
        brightness = rng.uniform(.91,1.06)*shade
        du, dv = rng.random(), 32 + grain*64 + rng.random()
        for i,(x,y,z) in enumerate(points):
            # Slightly cooler footings and soft occlusion around baseboards.
            ao = brightness * (.68+.32*min(1,abs(y)*2))
            self.c.extend([min(1,c*ao) for c in rgb] + [1.])
            u,v = uv[i] if uv is not None else (x*.48+y*.08, z*.48-y*.42)
            self.uv.append((u+du,1-(dv+v)))

    def end(self,name):
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(self.v, [], self.f)
        mesh.polygons.foreach_set('use_smooth', self.smooth)
        colors = mesh.color_attributes.new(name='Color', type='BYTE_COLOR', domain='POINT')
        colors.data.foreach_set('color', self.c)
        uv = mesh.uv_layers.new(name='Grain')
        uv.data.foreach_set('uv', [a for face in self.f for i in face for a in self.uv[i]])
        mesh.materials.append(mat)
        mesh.update()
        assert not mesh.validate(), name
        obj = bpy.data.objects.new(name,mesh)
        bpy.context.collection.objects.link(obj)
        self.objs.append(obj)
        self.reset()

    def beam(self,a,b,w,h,color,grain=WOOD,shade=1):
        # A square-ended timber with its grain following the major axis.
        axis = Vector(b)-Vector(a)
        length = axis.length
        d = axis.normalized()
        u = d.cross(Vector((0,1,0)) if abs(d.y)<.99 else Vector((0,0,1))).normalized()
        v = d.cross(u).normalized()
        points,uv=[],[]
        for t,p in enumerate([Vector(a), Vector(b)]):
            for i,(m,n) in enumerate([(-1,-1),(1,-1),(1,1),(-1,1)]):
                points.append(p + u*w*m/2 + v*h*n/2)
                # Stagger opposite faces to avoid constant UV across end grain.
                uv.append(((m*w+n*h)*.23,t*length*.43+m*w*.045))
        faces = [(3,2,1,0),(4,5,6,7)] + [(i,(i+1)%4,(i+1)%4+4,i+4) for i in range(4)]
        self.surface(points,faces,color,grain,uv,shade)

    def box(self,x,y,z,w,h,d,color,grain=WOOD,shade=1):
        center = Vector((x,y,z))
        axis = max(range(3),key=(w,h,d).__getitem__)
        step = Vector((0,0,0))
        step[axis] = (w,h,d)[axis]/2
        tw,th = [(d,h),(w,d),(w,h)][axis]
        self.beam(center-step,center+step,tw,th,color,grain,shade)

    def round(self,x,y,z,rings,color,n=8,grain=PLASTER,squash=1,shade=1):
        pts,faces,uv = [],[],[]
        for j,(height,r) in enumerate(rings):
            for i in range(n):
                th = i*2*pi/n
                pts.append((x+cos(th)*r, y+height, z+sin(th)*r*squash))
                uv.append(((cos(th)+sin(th))*r*.6,height*.55))
                a,b = j*n+i,j*n+(i+1)%n
                if j:
                    faces.append((a-n,a,b,b-n))
        self.surface(pts,faces,color,grain,uv,shade,True)
        self.surface(pts,[tuple(range(n)), tuple(reversed(range(len(pts)-n,len(pts))))],color,grain,uv,shade)


kit = Kit()
box,beam,lathe,surface = kit.box,kit.beam,kit.round,kit.surface


def lattice(z,y=0):
    for x in [-3.2,0,3.2]:
        box(x,y+1.62,z,2.92,1.88,.08,'b19a76',PLASTER)
        for i in range(-7,8):
            box(x+i*.192,y+1.64,z+.083,.057,1.87,.075,dark)
        for dy in (.74,1.05,2.22,2.52):
            box(x,y+dy,z+.10,2.98,.07,.11,dark)
        for i in (-1,1):
            beam((x+i*1.12,y+1.66,z+.105),(x+i*.15,y+2.2,z+.105),.06,.055,oak)
            beam((x+i*1.12,y+1.66,z+.105),(x+i*.15,y+1.09,z+.105),.06,.055,oak)


def floor(open_shop):
    box(0,.085,0,10.8,.41,8.7,stone,PLASTER)
    box(0,.30,0,10.6,.10,8.6,'baac94',PLASTER)
    box(0,1.81,-3.88,9.94,3,.16,wall,PLASTER)
    box(0,3.24,0,10,.30,8,dark)
    for s in SIDES:
        box(4.89*s,1.84,0,.18,3,7.65,wall,PLASTER)
        for z in (-3.86,-1.25,1.25,3.86):
            box(s*4.97,1.82,z,.16,2.95,.18,dark)
        for y in (.51,2.96):
            box(s*5,y,0,.15,.29,8,oak)
        box(4.99*s,1.75,.04,.13,1.5,1.94,'61483a')
        for i in range(-4,5):
            box(5.07*s,1.75,.20*i,.08,1.45,.07,pine)
        for x in (-4.82,-1.61,1.61,4.82):
            lathe(x,.35,s*3.87,[(0,.26),(.13,.26),(.24,.17)],stone)
            lathe(x,.55,s*3.87,[(0,.168),(2.58,.138)],red,8,WOOD)
        box(0,3.09,s*3.98,10.48,.38,.36,oak)
        box(0,2.90,s*4.00,10.20,.065,.36,pine)
    if open_shop:
        # Dark recess and lower cupboards, shelves and rice jars.
        box(0,1.69,1.22,9.7,2.74,.08,'37251e')
        for x in (-3.4,-1.7,0,1.7,3.4):
            box(x,1.68,1.52,.12,2.74,.48,oak)
        for y in (.72,1.38,2.01):
            box(0,y,1.58,9.45,.085,.48,pine)
        for i in range(-5,6):
            y = 1.42 if i%3 else 2.05
            lathe(i*.75,y,1.60,[(0,.115),(.24,.19),(.33,.12),(.38,.11)],
                  rng.choice(('b9905e',sea,'805242','a7ad92')),6)
        box(0,.78,3.82,9.47,.87,.66,oak)
        for i in range(-15,16):
            box(i*.297,.79,4.16,.284,.71,.06,rng.choice([oak,oak,pine]))
        box(0,1.23,3.95,9.43,.105,.81,dark)
        box(0,.41,4.16,9.5,.12,.15,dark)
        for s in SIDES:
            box(s*3.22,2.58,4.04,2.92,.56,.047,sea,STRAW)
            box(s*3.22,2.33,4.04,2.96,.05,.075,brass)
            for i in range(-4,5):
                box(s*3.22+i*.32,2.57,4.071,.024,.40,.02,'859991')
    else:
        box(0,1.75,3.78,9.74,2.9,.22,oak)
        lattice(3.93)
        for x in (-4.7,-1.66,1.66,4.7):
            box(x,1.65,4.02,.18,2.58,.21,dark)
    kit.end('Shop' if open_shop else 'Residence')


def balcony():
    box(0,.08,4.5,10.65,.24,1.43,dark)
    for h in (.45,1.03):
        box(0,h,5.14,10.43,.115,.13,red)
    for i in range(-5,6):
        x=i*1.02
        box(x,.61,5.14,.14,1.10,.14,red)
        box(x,1.17,5.14,.20,.09,.20,pine)
        beam((x,-.78,4.01),(x,-.13,5.10),.15,.20,oak)
        if i<5:
            beam((x+.02,.49,5.14),(x+1,.99,5.14),.065,.065,oak)
            beam((x+.02,.99,5.14),(x+1,.49,5.14),.065,.065,oak)
    for side in SIDES:
        box(5.10*side,.65,4.6,.12,.7,1.06,red)
    kit.end('Balcony')


def brackets():
    for x in (-4.82,-3.22,-1.61,0,1.61,3.22,4.82):
        z = 4.12
        box(x,-.39,z,.32,.235,.48,red)
        box(x,-.20,z+.14,.25,.17,.90,sea)
        box(x,-.08,z+.36,.96,.14,.18,red)
        for s in SIDES:
            beam((x+s*.28,-.14,z+.45),(x+s*.50,.024,z+.45),.17,.135,oak)
            box(x+s*.46,.07,z+.46,.235,.135,.255,pine)
        beam((x,-.25,z+.24),(x,.17,z+1.08),.16,.15,red)
    box(0,.21,4.96,10.58,.17,.14,dark)
    box(0,.265,5.01,10.51,.038,.11,brass)
    kit.end('Brackets')


def roof(kind):
    thatch = kind=='Thatch'
    hip = kind=='Hip'
    grain = STRAW if thatch else TILE
    color = 'ae8a57' if thatch else slate
    edge = '805736' if thatch else ink
    hw,hd,rise = 5.91,5.34,2.78
    ridge = 2.87 if hip else hw
    lift = .66 if hip else (.15 if thatch else .42)
    steps = 6

    def pt(t,u,s,end=False):
        y = .26 + rise*(1-t)**1.47 + lift*abs(u)**4*t**3
        return (s*(ridge+(hw-ridge)*t),y,u*hd*t) if end else (u*(ridge+(hw-ridge)*t),y,s*t*hd)

    box(0,.16,0,10.06,.50,8.04,dark)
    box(0,.31,0,10.57,.17,9.48,oak)
    for s in SIDES:
        for end in ([False,True] if hip else [False]):
            count = 12
            points,faces,uv = [],[],[]
            for j in range(steps+1):
                for i in range(count+1):
                    t,u = j/steps, 2*i/count-1
                    p = pt(t,u,s,end)
                    points.append(p)
                    uv.append((p[2 if end else 0]*.5,t*3))
                    if i and j:
                        k = len(points)-1
                        face = (k-count-2,k-1,k,k-count-1)
                        if end and j == 1:
                            face = face[:3]
                        faces.append(face if s*(1 if end else -1)<0 else face[::-1])
            surface(points,faces,color,grain,uv,smooth=True)
            for i in range(count):
                a,b = (pt(1,2*k/count-1,s,end) for k in (i,i+1))
                beam(a,b,.21,.26,edge)
                a,b = ([v[0],v[1]-.135,v[2]] for v in (a,b))
                beam(a,b,.16,.118,'905d37' if thatch else oak)
        for hside in SIDES:
            for j in range(steps):
                a,b=(pt(k/steps,hside,s) for k in (j,j+1))
                beam(a,b,.24,.32,edge)
                if not hip:
                    xa,xb=[(p[0]*.84,-.04,p[2]) for p in (a,b)]
                    ya,yb=[(p[0]*.84,p[1],p[2]) for p in (a,b)]
                    face=(0,1,2,3) if hside*s>0 else (3,2,1,0)
                    surface([xa,ya,yb,xb],[face],wall if not thatch else 'ba9865',PLASTER)
                    beam((ya[0],ya[1]-.12,ya[2]),(yb[0],yb[1]-.12,yb[2]),.19,.21,oak)
    if thatch:
        # Ragged reed sheaves overhang the mud plaster walls.
        for side in SIDES:
            for i in range(75):
                x=(i-37)*.155
                y=.255+.155*abs(x/hw)**4
                beam((x,y+.11,4.95*side),(x+rng.uniform(-.055,.055),y-rng.uniform(.045,.29),side*rng.uniform(5.39,5.74)),
                     .17,.146,rng.choice(['b49766','99744a','c29d63','a68954']),STRAW)
    box(0,rise+.35,0,ridge*2+.35,.32,.43,edge)
    if not thatch:
        box(0,rise+.54,0,ridge*2+.59,.09,.51,'858376')
        for s in SIDES:
            for i in range(4):
                y = rise + .5 + i*.165
                x = ridge + .11 + i*.18 - .084*i*i
                beam((s*x,y,0),(s*(ridge+.11+(i+1)*.18-.084*(i+1)**2),y+.165,0),.42-.04*i,.33-.045*i,ink)
            if not hip:
                box(5.82*s,rise-.24,0,.13,1.48,.20,red)
                for z in SIDES:
                    beam((5.82*s,rise-.45,0),(5.82*s,rise-.73,.31*z),.12,.17,red)
    kit.end(kind)


def tile_ends():
    # Half-round ceramic cover tiles; real relief near the street.
    for i in range(-23,24):
        x=i*.25
        y=.28+.42*abs(x/5.91)**4
        points,faces=[],[]
        for j in range(2):
            for k in range(5):
                t=k*pi/4
                points.append((x+.084*cos(t),y+.13*sin(t)+.061*j,5.52-.68*j))
                if j and k:
                    faces.append((k-1,k,5+k,4+k))
        surface(points,faces,'7c817f',PLASTER)
        surface(points,[(0,1,2,3,4)],'969488',PLASTER)
        box(x,y-.17,5.37,.135,.135,.2,pine)
    kit.end('TileEnds')


def hut():
    box(0,1.16,0,6,2.72,5,'c2a072',PLASTER)
    box(0,.21,0,6.32,.49,5.26,stone,PLASTER)
    box(0,1,2.52,1.48,2.2,.13,dark)
    for i in range(-3,4):
        box(.19*i,1.1,2.62,.18,2.05,.093,oak)
    for y in (.47,1.76,2.15):
        box(0,y,2.68,1.5,.113,.09,dark)
    for s in SIDES:
        box(1.87*s,1.44,2.51,.98,.92,.08,dark)
        for i in range(-3,4):
            box(1.87*s+.13*i,1.44,2.57,.044,.9,.055,pine)
        for x in (.77,2.95):
            box(x*s,1.28,2.54,.14,2.55,.15,dark)
        box(3*s,1.02,0,.12,2.46,.15,dark)
    box(0,2.39,2.59,6.27,.27,.24,oak)
    box(1.8,3.79,.12,.53,2.66,.49,'907d67',PLASTER)
    box(1.8,5.05,.12,.63,.22,.56,'74624f',PLASTER)
    kit.end('Hut')


def lantern():
    box(0,-.14,0,.026,.28,.026,oak)
    lathe(0,-.7,0,[(-.45,.13),(-.35,.26),(-.14,.33),(.14,.33),(.35,.26),(.45,.13)],'e55e32',12,STRAW)
    for s in SIDES:
        lathe(0,-.70+.45*s,0,[(-.035,.155),(.035,.155)],brass,10)
        lathe(0,-.70+.215*s,0,[(-.015,.318),(.015,.318)],'b33121',12)
    lathe(0,-1.15,0,[(-.35,.047),(0,.013)],'d44d23',6,STRAW)
    kit.end('Lantern')


floor(True)
floor(False)
balcony()
brackets()
for k in ('Gable','Hip','Thatch'):
    roof(k)
tile_ends()
hut()
lantern()

def bridge():
    # 96 m continuous deck, separate section for the scanned timber material.
    pts, faces, uv = [],[],[]
    zs = (-6,-5.2,-2.9,0,2.9,5.2,6)
    for i in range(97):
        x=i-48
        y=8.2*(1-(x/48)**2)**1.25
        for j,z in enumerate(zs):
            pts.append((x,y+.026,z))
            uv.append((x/2.85,z/4.4))
            if i and j:
                k=len(pts)-1
                faces.append((k-8,k-7,k,k-1))
    surface(pts,faces,'ffce9f',WOOD,uv,smooth=True)
    # Darken toward the balustrades.
    for i,(_,_,z) in enumerate(pts):
        for c in range(3):
            kit.c[i*4+c] *= 1-.42*(abs(z)/6)**4
    kit.end('Deck')
    # Sheared to fit each four-metre span on the web. Two alternating
    # systems of beams interleave beneath transverse stringers.
    box(0,-.10,0,4,.18,11.99,oak)
    for i in range(-4,5):
        box(0,-.455-.38*(i%2),1.385*i,4.1,.58,.54,red if i%2 else '763625')
    box(-2,-.72,0,.53,.51,13.14,oak)
    box(0,-1.13,0,.46,.45,12.97,dark)
    for s in SIDES:
        z=s*5.81
        box(0,-.21,s*6.01,4,.32,.22,red)
        box(-2,.55,z,.245,1.51,.245,red)
        box(-2,.119,z,.30,.25,.30,dark)
        box(-2,1.32,z,.30,.079,.30,brass)
        lathe(-2,1.35,z,[(0,.11),(.09,.153),(.22,.022)],red)
        for y,h in [(.23,.1),(.80,.075),(1.10,.15)]:
            box(0,y,z,4,h,h+.05,red)
        for i in range(7):
            box(i*.50-1.5,.518,z,.085,.51,.082,oak)
        box(-2,-.72,6.575*s,.31,.30,.035,'654031')
        for side in SIDES:
            beam((side*1.94,-.32,s*6.02),(0,-1.07,s*6.02),.18,.21,red)
        for i in range(2):
            x=-1+i*2
            box(x,.535,z,.105,.96,.12,red)
            box(x,.99,z,.19,.12,.18,pine)
            for dx in SIDES:
                beam((x,.775,z),(x+dx*.58,.27,z),.076,.064,red)
    kit.end('ArchSpan')


def crane():
    lathe(0,-1,0,[(0,.55),(1.16,.55),(1.29,.42),(1.60,.39),(1.70,.24)],stone,10)
    lathe(0,0,0,[(.62,.22),(7,.164)],vermilion,10,WOOD)
    for y in [.66,.81,4.9,5.01,6.17,6.51,6.81]:
        lathe(0,y,0,[(0,.24),(.09,.24)],brass,10)
    box(0,6.29,0,1.8,.143,.153,red)
    box(0,6.44,0,.143,.143,1.8,red)
    lathe(0,6.80,0,[(0,.225),(.17,.32),(.28,.32)],pine)
    for s in SIDES:
        box(.08*s,7.24,0,.025,.36,.025,ink)
        beam((-.10,7.40,.08*s),(-.47,7.33,.15*s),.11,.10,ink)
    lathe(0,7.55,0,[(-.16,.14),(-.01,.36),(.13,.20),(.17,.09)],'f8efd8',10,squash=.48)
    beam((.17,7.57,0),(.345,7.93,0),.10,.09,paper)
    beam((.345,7.90,0),(.27,8.15,0),.069,.072,paper)
    lathe(.31,8.18,0,[(-.07,.075),(.01,.102),(.08,.056)],paper)
    lathe(.31,8.25,0,[(0,.055),(.033,.04)],vermilion)
    beam((.37,8.18,0),(.66,8.13,0),.034,.032,brass)
    kit.end('Crane')


def goods():
    box(0,.79,0,2.54,.16,1.15,oak)
    for s in SIDES:
        box(0,.62,.49*s,2.33,.18,.074,dark)
        for t in SIDES:
            box(s*1.09,.36,.47*t,.118,.82,.118,pine)
        box(s*1.09,.255,0,.11,.11,1.15,oak)
    kit.end('Table')
    for i in range(3):
        x=.78*(i-1)
        lathe(x,.87,0,[(0,.252),(.125,.36),(.18,.36)],'be8d53',12,STRAW)
        lathe(x,1.04,0,[(0,.368),(.028,.368)],oak,12)
        for k in range(7):
            angle=k*pi/3
            r=.20 if k<6 else 0
            lathe(x+r*cos(angle),1.10+.09*(k==6),r*sin(angle),
                  [(-.058,.057),(.0,.107),(.078,.047)],
                  ['d49142','95a45f','bc4c2a'][i],6)
    kit.end('Fruit')
    for i in range(4):
        for s in SIDES:
            x=.565*(i-1.5)
            lathe(x,.87,.24*s,[(0,.144),(.27,.217),(.386,.123),(.415,.105),(.46,.123)],
                  rng.choice([sea,'998472','8d4a36','d7b486']),9)
            lathe(x,1.33,.24*s,[(0,.134),(.04,.126),(.108,.038)],rng.choice([red,oak,brass]),8,STRAW)
    kit.end('Jars')


def shade():
    # Paper parasol with recessed pleats, tapered ribs and a bamboo finial.
    lathe(0,-.15,0,[(0,.056),(3.31,.04)],dark,8,WOOD)
    lathe(0,3.02,0,[(0,.25),(.16,.12),(.28,.054)],red,10)
    for i in range(20):
        points,faces=[],[]
        for j in range(4):
            r,y = [(.05,3.13),(1.32,2.59),(1.71,2.38),(1.89,2.28)][j]
            for k in range(3):
                a=(i+k*.5)*pi/10
                points.append((r*cos(a),y-.031*(k==1),r*sin(a)))
                if j and k:
                    p=len(points)-1
                    faces.append((p-4,p-3,p,p-1))
        surface(points,faces,paper if i%2 else 'eed19a',STRAW)
        beam(points[6],points[8],.042,.056,red)
        beam((0,3.07,0),points[-3],.035,.051,oak)
        beam((0,2.41,0),points[3],.025,.025,oak)
    kit.end('Parasol')

    for s in SIDES:
        for t in SIDES:
            box(s*1.25,1.13-.09*t,t*.74,.083,2.33-.19*t,.083,oak)
        beam((1.25*s,2.53,-.88),(1.25*s,2.13,1.12),.086,.086,oak)
        box(0,2.33-.166*s,.75*s,2.96,.123,.096,dark)
    for i in range(14):
        points=[]
        for j in range(6):
            z=-1+j*.45
            for x in [(i-7)*.23,(i-6)*.23]:
                y=2.58-.086*j-.10*(1-(x/1.62)**2)
                points.append((x,y,z))
        points.extend([(x,y-.23+.02*(i%2),z+.02) for x,y,z in points[-2:]])
        faces=[(k,k+2,k+3,k+1) for k in range(0,12,2)]
        surface(points,faces,'e7bc7a' if i%4<2 else 'd8aa68',STRAW)
    kit.end('Awning')


def gate():
    # Width along X. Rotate -90 degrees at the city entrance.
    for s in SIDES:
        x=s*8.5
        box(x,6.4,0,1.2,13.1,13.6,stone,PLASTER)
        box(s*7.71,5.05,0,.36,10.10,11.94,red)
        for y in (1,2.73,4.46,6.19,7.92,9.65):
            box(s*7.48,y,0,.166,.27,11.75,dark)
            for i in range(11):
                box(7.39*s,y,i-5,.085,.14,.14,brass)
        for i in range(-2,3):
            z=i*2.97
            lathe(7.20*s,0,z,[(0,.53),(.48,.53),(.66,.39)],stone)
            lathe(7.20*s,.65,z,[(0,.36),(9.58,.33)],'843c29',12,WOOD)
            box(0,10.71,z,16.45,.61,.63,oak)
            beam((7.22*s,8.75,z),(5.62*s,10.54,z),.33,.45,red)
        for t in SIDES:
            box(x,5.75,6.7*t,1.48,11.50,.75,red)
        for t in (s,):
            box(x,.48,6.76*t,1.71,1.10,1.06,stone)
            box(0,11.6,6.34*t,18.54,1.48,1.02,'673522')
            box(0,11,6.88*t,18.1,.14,.14,brass)
            box(0,12.18,6.88*t,18.1,.14,.14,brass)
    box(0,12,0,17,2,12.49,dark)
    box(0,13.7,0,26,1.43,13.99,stone,PLASTER)
    box(0,14.35,0,26.67,.24,14.11,wall,PLASTER)
    for t in SIDES:
        for i in range(-8,9):
            box(i*1.54,15.12,t*6.82,.225,1.5,.225,red)
            box(i*1.54,15.91,t*6.82,.31,.11,.31,brass)
        for y in (14.75,15.53):
            box(0,y,t*6.82,24.96,.185,.21,red)
            box(t*12.36,y,0,.21,.185,13.56,red)
    kit.end('CityGate')


def silk_arch():
    for x in SIDES:
        for z in SIDES:
            lathe(x*4.5,0,z*1.16,[(0,.44),(.51,.40),(.66,.25)],stone,10)
            lathe(x*4.5,.60,z*1.16,[(0,.191),(8.78,.15)],red,9,WOOD)
            for y in (2.87,4.81,6.75,8.68):
                lathe(x*4.5,y,z*1.16,[(0,.23),(.116,.23)],brass,10)
    # Red and blue silk valances gathered into three scallops at each level.
    for level,y in enumerate((4.11,6.44,8.64)):
        box(0,y,0,10.82,.31,2.73,dark)
        box(0,y+.18,0,10.60,.12,2.88,brass)
        box(0,y+.48,0,9.87,.50,2.45,'41656d',STRAW)
        for s in SIDES:
            box(4.5*s,y+.39,0,.28,.65,3.33,red)
            for j in range(3):
                center=3*(j-1)
                pts,faces=[],[]
                for i in range(13):
                    u=i/6-1
                    for k in range(3):
                        bottom = y-.29*k-(1-u*u)*.52
                        pts.append((center+u*1.50,bottom,s*(1.446+.118*sin(pi*k/2)+.04*sin(6*pi*u))))
                        if i and k:
                            p=len(pts)-1
                            faces.append((p-4,p-3,p,p-1))
                surface(pts,faces,vermilion if (level+j)%2 else '47687e',STRAW,smooth=True)
                for i in range(12):
                    beam(pts[i*3+2],pts[i*3+5],.046,.039,brass)
            for x in (-4.5,-1.5,1.5,4.5):
                lathe(x,y-.17,s*1.56,[(-.26,.11),(0,.31),(.23,.14)],red,8)
                lathe(x,y-.67,s*1.56,[(-.24,.07),(.31,.034)],brass,6)
    for i in range(-5,6):
        x=.876*i
        height=2.54-.175*abs(i)
        box(x,8.99+height/2,0,.093,height,.096,oak)
        lathe(x,8.99+height,0,[(0,.133),(.39,.023)],'d8b160',8)
        if i:
            beam((x,8.98,0),(x*.79,8.99+height-.24,0),.058,.082,red)
    kit.end('SilkArch')


def landing():
    # Quay on round timber piles, local +Z faces the river.
    for i in range(28):
        x = (i-13.5)*.36
        box(x,-.116,0,.352,.205,7.85,oak if i%3 else pine)
    for z in (-3.5,-.1,3.53):
        box(0,-.43,z,10.88,.45,.31,dark)
        for x in (-4.62,0,4.62):
            lathe(x,-3.4,z,[(0,.216),(3.38,.157)],oak,7,WOOD)
    for x in (-4.84,4.84):
        for z in (.05,3.48):
            lathe(x,0,z,[(0,.166),(.92,.16)],dark,8,WOOD)
            for dy in (.57,.66,.75):
                lathe(x,dy,z,[(0,.18),(.068,.18)],'aa8c61',8,STRAW)
    kit.end('Pier')

    # Two layers of tied grain sacks, a stave barrel and a sealed pottery jar.
    for j in range(2):
        for i in range(3-j):
            x=i*.86+j*.43-.9
            z=rng.uniform(-.20,.04)
            y=j*.54
            lathe(x,y,z,[(0,.30),(.14,.44),(.37,.46),(.53,.39),(.575,.23)],
                  rng.choice(['c4a373','a98a61','e1c293']),8,STRAW,squash=.86)
            for t in SIDES:
                box(x+.174*t,y+.571,z,.041,.038,.56,oak)
                box(x+.174*t,y+.307,z+.34,.038,.46,.04,oak)
    for z in (-.41,.41):
        lathe(1.35,0,z,[(0,.287),(.41,.345),(.884,.31)],pine,12,WOOD)
        for y in (.11,.62,.82):
            lathe(1.35,y,z,[(0,.34),(.059,.34)],'574d42',12)
    lathe(-1.63,0,.47,[(0,.223),(.53,.37),(.71,.207),(.76,.20)],'70432e',10)
    lathe(-1.63,.76,.47,[(0,.235),(.12,.164)],red,10,STRAW)
    kit.end('Cargo')


def lookout():
    for sx in SIDES:
        for sz in SIDES:
            beam((sx*2,0,sz*2),(sx*1.68,12.29,sz*1.68),.35,.35,dark)
            for i in range(3):
                y=i*3.92
                w=2-.108*i
                beam((sx*w,y+.15,sz*w),(-sx*(w-.10),y+3.86,sz*(w-.1)),.18,.18,pine)
                beam((sx*w,y+.15,sz*w),(sx*(w-.10),y+3.86,-sz*(w-.1)),.18,.18,pine)
            beam((sx*1.7,12.14,sz*1.7),(sx*1.7,14.5,sz*1.7),.19,.19,red)
        for i in range(4):
            w=2-.108*i
            box(0,.18+i*3.92,sx*w,2*w+.38,.22,.19,oak)
            box(sx*w,.18+i*3.92,0,.19,.22,2*w+.38,oak)
        for i in range(-4,5):
            box(i*.56,12.64,2.24*sx,.093,.92,.093,red)
            box(2.24*sx,12.64,i*.56,.093,.92,.093,red)
        box(0,13.03,2.24*sx,4.67,.12,.135,oak)
        box(2.24*sx,13.03,0,.135,.12,4.67,oak)
    box(0,12.05,0,4.78,.28,4.78,oak)
    box(0,14.41,0,4.12,.21,4.12,dark)
    lathe(1.32,12.21,1.03,[(0,.36),(.4,.43),(.78,.36)],red,10)
    lathe(1.32,12.97,1.03,[(0,.38),(.058,.38)],paper,10)
    kit.end('Lookout')


def sedan():
    box(0,.505,0,1.26,.15,1.15,dark)
    box(0,1.15,0,1.07,1.19,1.045,'405354',STRAW)
    for side in SIDES:
        box(0,.75,side*.45,3.55,.097,.11,oak)
        for x in SIDES:
            box(x*.542,1.13,side*.532,.057,1.26,.059,'763a24')
        for h in (.64,1.61):
            box(0,h,side*.54,1.1,.047,.042,brass)
            box(side*.54,h,0,.042,.047,1.1,brass)
        box(0,1.23,side*.537,.57,.55,.032,'9c9475',STRAW)
        for i in range(-3,4):
            box(i*.084,1.23,side*.56,.026,.55,.034,dark)
        for h in (.96,1.5):
            box(0,h,side*.552,.64,.042,.052,oak)
    box(0,1.758,0,1.36,.085,1.36,oak)
    lathe(0,1.76,0,[(0,.87),(.19,.529),(.32,.165)],'3f4b4a',8)
    lathe(0,2.08,0,[(0,.105),(.12,.066)],brass,8)
    kit.end('Sedan')


def wheel(x,y,z,r):
    for j in range(16):
        a,b = j*pi/8, (j+1)*pi/8
        p = (x+r*cos(a),y+r*sin(a),z)
        q = (x+r*cos(b),y+r*sin(b),z)
        beam(p,q,.124,.085,dark)
        if j%2==0:
            beam((x,y,z),p,.054,.048,pine)
    box(x,y,z,.18,.18,.23,oak)


def carts():
    wheel(.23,.53,0,.49)
    for s in SIDES:
        beam((-1.72,.91,s*.52),(.86,.47,s*.18),.071,.096,pine)
        box(-.65,.35,s*.33,.1,.72,.08,dark)
        box(-.21,.71,s*.37,1.61,.06,.48,oak)
        for i in range(3):
            lathe(i*.48-.68,.76,s*.35,[(0,.18),(.18,.248),(.32,.216),(.36,.12)],
                  'b99a6b' if i!=1 else wall,7,STRAW)
    kit.end('Barrow')

    box(0,.861,0,3.20,.18,1.81,dark)
    box(0,.743,0,.171,.15,2.27,oak)
    for s in SIDES:
        wheel(.0,.75,s*1.08,.71)
        box(0,1.22,s*.85,3.14,.53,.083,pine)
        box(0,1.48,s*.86,3.28,.09,.113,dark)
        for x in (-1.49,-.5,.5,1.49):
            box(x,1.21,s*.91,.079,.69,.09,oak)
        beam((-.51,.707,s*.61),(-3.16,.43,s*.61),.114,.113,oak)
        box(-1.22,.36,.60*s,.16,.76,.14,dark)
        for x in (-.96,-.33,.33,.96):
            lathe(x,.95,s*.38,[(0,.28),(.35,.33),(.54,.26),(.62,.17)],'b4a077',7,STRAW)
    for i in range(12):
        a,b=i*pi/12,(i+1)*pi/12
        points=[(x,1.54+.98*sin(t),.94*cos(t)) for t in (a,b) for x in (-1.37,1.37)]
        surface(points,[(0,2,3,1)],'c7a66b',STRAW)
        for x in (-1.37,-.48,.48,1.37):
            beam((x,*points[0][1:]),(x,*points[2][1:]),.061,.056,oak)
    kit.end('Wagon')


def farm():
    for j in range(12):
        a, b = (j*pi/6,(j+1)*pi/6)
        for h in (.14,.42,.72):
            a += .23
            b += .23
            beam((.76*cos(a),h,.76*sin(a)),(.76*cos(b),h,.76*sin(b)),.28,.271,stone,PLASTER)
    lathe(0,.035,0,[(0,.7),(.04,.7)],'262f34',12)
    for s in SIDES:
        box(s*1.05,1.12,0,.15,2.33,.15,dark)
        box(s*1.05,.18,0,.28,.45,.31,stone,PLASTER)
        beam((s*1.05,1.87,0),(s*.76,2.25,0),.093,.10,pine)
    box(0,2.24,0,2.48,.14,.15,oak)
    box(0,2.21,0,.64,.24,.24,pine)
    box(0,1.59,.14,.024,1.38,.023,oak)
    lathe(0,.8,.14,[(0,.19),(.34,.21)],oak,8,WOOD)
    for y in (.86,1.10):
        lathe(0,y,.14,[(0,.22),(.034,.22)],dark,8)
    kit.end('Well')

    lathe(0,0,0,[(-.12,1.04),(.69,1.31),(1.31,1.17),(1.78,.76),(2.42,.20)],'b99957',11,STRAW)
    for j in range(33):
        a=j*pi*2/33
        for r0,r1,h0,h1 in [(.1,.86,2.41,1.67),(.82,1.29,1.68,1.15),(1.18,1.38,1.26,.47)]:
            beam((r0*cos(a),h0,r0*sin(a)),(r1*cos(a),h1+rng.uniform(-.15,.11),r1*sin(a)),
                 .17,.10,rng.choice(['b1935e','a9854a','ba9c62']),STRAW)
    kit.end('Hay')


def signpost():
    # Standing silk sign box in front of the wine shop, with a small cap.
    box(0,.095,0,1.11,.19,.91,stone,PLASTER)
    box(0,.235,0,1.04,.14,.82,dark)
    box(0,1.63,0,.945,2.76,.68,'d5ac77',STRAW)
    for x in SIDES:
        for z in SIDES:
            box(x*.47,1.63,z*.35,.05,2.84,.061,red)
    for y in (.38,2.83):
        box(0,y,0,1.02,.064,.789,brass)
    for y in (.51,1.01,1.51,2.01,2.51,2.94):
        box(0,y,0,1.01,.041,.75,oak)
    box(0,3.03,0,1.16,.092,.87,dark)
    for z in SIDES:
        for j in range(4):
            beam((-.6,3.10+(3-j)*.053,z*(j+.5)*.13),(.6,3.10+(3-j)*.053,z*(j+.5)*.13),.15,.08,ink)
    box(0,3.32,0,1.23,.105,.14,slate)
    kit.end('ShopLight')


def wall_span():
    # Rammed earth in individual lifts with stone footings.
    for s in SIDES:
        for i in range(20):
            y=i*.65
            d=6.14-y*.081
            w=d-.65*.081
            corners = [(s*d,y,-6),(s*w,y+.65,-6),(s*w,y+.65,6),(s*d,y,6)]
            uv=[(-1.8,y*.32),(-1.8,(y+.65)*.32),(1.8,(y+.65)*.32),(1.8,y*.32)]
            surface(corners,[(0,1,2,3) if s>0 else (3,2,1,0)],'b49b78',PLASTER,uv)
        for row in range(3):
            for i in range(7):
                box(6.04*s,.22+row*.415,-5.14+1.714*i,.29,.406,1.705,'95836c',PLASTER)
    box(0,13.59,0,10.35,1.32,12,'867663',PLASTER)
    box(0,14.30,0,10.65,.22,12,stone,PLASTER)
    kit.end('Rampart')


def distant():
    # Reduced silhouettes with contrasting frame marks and upturned eaves.
    box(0,1.7,0,10,3.4,8,wall,PLASTER)
    for s in SIDES:
        box(0,2.98,4.10*s,10.34,.32,.32,oak)
        for x in (-3.2,0,3.2):
            surface([(x+dx*1.41,y,s*4.016) for dx in SIDES for y in (.73,2.63)],
                    [(0,2,3,1)],'684a38')
            for dx in (-.84,-.28,.28,.84):
                surface([(x+dx+d*.057,y,s*4.025) for d in SIDES for y in (.75,2.61)],
                        [(0,2,3,1)],pine)
        for x in (-4.79,-1.59,1.59,4.79):
            surface([(x+dx*.15,y,s*4.11) for dx in SIDES for y in (.0,3.12)],
                    [(0,2,3,1)],dark)
        box(0,.40,s*4.09,10.24,.31,.29,oak)
        box(5*s,1.7,0,.11,1.31,1.94,oak)
    kit.end('FarFloor')
    for s in SIDES:
        pts,uv,faces = [],[],[]
        for j,(y,z) in enumerate([(3.04,0),(1.02,2.86),(.25,5.35)]):
            for i,x in enumerate([-5.89,-4.36,0,4.36,5.89]):
                pts.append((x,y+.39*(x/5.89)**4*(j/2),z*s))
                uv.append((x*.5,z*.59))
                if i and j:
                    k=len(pts)-1
                    faces.append((k-6,k-1,k,k-5) if s>0 else (k-5,k,k-1,k-6))
        surface(pts,faces,slate,TILE,uv,smooth=True)
        tri = [(s*5,3.03,0),(s*5,0,5.16),(s*5,0,-5.16)]
        surface(tri,[(0,1,2)],oak)
        for i in range(4):
            a,b=pts[10+i:12+i]
            points = [a,b,(b[0],b[1]-.34,b[2]),(a[0],a[1]-.34,a[2])]
            surface(points,[(0,1,2,3)],dark)
        box(s*5.90,3.30,0,.324,.65,.25,ink)
    box(0,3.12,0,12,.23,.37,ink)
    kit.end('FarRoof')


bridge()
crane()
goods()
shade()
gate()
silk_arch()
landing()
lookout()
sedan()
carts()
farm()
signpost()
wall_span()
distant()

bpy.ops.export_scene.gltf(
    filepath=str(ASSETS/'architecture.glb'), export_format='GLB', export_materials='NONE',
    export_vertex_color='ACTIVE', export_yup=True, export_animations=False,
)
# Lay the modules out in the source file for inspection and further edits.
# The web library has already been exported at origin.
for i,obj in enumerate(kit.objs):
    x,y = i%5, i//5
    obj.location = (x*30-60,y*22-50,0) if obj.name!='Deck' else (0,-80,0)
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        area.spaces.active.shading.color_type='VERTEX'
        area.spaces.active.region_3d.view_distance=114
bpy.ops.wm.save_as_mainfile(filepath=str(SOURCE/'architecture.blend'),compress=True)
