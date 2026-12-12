"""Window joinery and working lanterns. Light anchors use the same transforms as the meshes."""
import math
import random
from meshwork import V, UP, TAU, Matrix, box, lathe, tube, shade

def cut(poly, nx, nz, offset):
    result = []
    for p, q in zip(poly, poly[1:] + poly[:1]):
        a = p[0]*nx + p[1]*nz - offset
        b = q[0]*nx + q[1]*nz - offset
        if a <= 0:
            result.append(p)
        if (a < 0) != (b < 0):
            t = a/(a-b)
            result.append((p[0]+t*(q[0]-p[0]), p[1]+t*(q[1]-p[1])))
    return result

def tracery(m, a, h, kind, seed):
    # Clipped hexagonal cells make tortoiseshell panels. Displaced centres make ice-crack screens.
    rng = random.Random(seed)
    pitch = .30 if kind == "tortoise" else .34
    seeds = []
    for j in range(-1, math.ceil(2*h/(pitch*.866))+2):
        for i in range(-1, math.ceil(2*a/pitch)+2):
            dx, dz = (rng.uniform(-.32,.32),rng.uniform(-.32,.32)) if kind=="ice" else (0,0)
            seeds.append((-a + pitch*(i + .5*(j%2) + dx), -h + pitch*(.866*j + dz)))
    segments = set()
    root = m.transform
    for x,z in seeds:
        poly = [(-a,-h),(a,-h),(a,h),(-a,h)]
        for px,pz in seeds:
            dx,dz = px-x,pz-z
            if (dx==0 and dz==0) or dx*dx+dz*dz>(2.2*pitch)**2:
                continue
            poly = cut(poly,dx,dz,(px*px+pz*pz-x*x-z*z)*.5)
            if not poly: break
        for p,q in zip(poly,poly[1:]+poly[:1]):
            key = tuple(sorted((tuple(round(k,4) for k in p),tuple(round(k,4) for k in q))))
            if key in segments: continue
            segments.add(key)
            dx,dz = q[0]-p[0],q[1]-p[1]
            length=math.hypot(dx,dz)
            if length<.010: continue
            m.transform=root@Matrix.Translation(((p[0]+q[0])/2,0,(p[1]+q[1])/2))@Matrix.Rotation(-math.atan2(dz,dx),4,"Y")
            box(m,length+.011,.039,.024,0x654536,"wood",.002)
    m.transform=root

def light_anchor(m, point, power):
    p = m.transform @ V(point)
    m.lamps.append([round(p.x,3),round(p.z,3),round(-p.y,3),power])

def hanging_lamp(m, hook, formal):
    radius = .30 if formal else .235
    drop = .78 if formal else .60
    center = hook-UP*drop
    light_anchor(m,center,46 if formal else 31)
    tube(m,[hook,center+UP*.27],[.015,.013],0x674e34,"brass",7)
    profile = [(-.27,.50),(-.23,.72),(-.13,.95),(0,1),(.13,.95),(.23,.72),(.27,.50)]
    count = 24 if formal else 8
    lathe(m,center,[(h,radius*r,radius*r) for h,r in profile],0xd98a58 if formal else 0xe2c597,
          "lantern-silk" if formal else "lantern-ivory",count)
    for i in range(12 if formal else 8):
        a=TAU*i/(12 if formal else 8)
        d=V((math.cos(a),math.sin(a),0))
        tube(m,[center+d*(radius*r+.003)+UP*h for h,r in profile],[.007]*len(profile),0x7d5432,"wood",5)
    for s in [-1,1]:
        lathe(m,center+UP*s*.275,[(-.013,radius*.54,radius*.54),(.013,radius*.54,radius*.54)],0x94703f,"brass",16)
    for i in range(5):
        a=i*TAU/5; start=center-UP*.29+V((.018*math.cos(a),.018*math.sin(a),0))
        tube(m,[start,start-UP*.090,start+V((.012*math.cos(a),.012*math.sin(a),-.205))],[.007,.009,.004],0x9a4d38,"silk",5)

def bridge_lamp(m, x, y, z):
    root=m.transform
    m.transform=root@Matrix.Translation((x,y,z))
    color=0xa39e8b
    lathe(m,(0,0,0),[(0,.205,.205),(.07,.21,.21),(.12,.15,.15),(.17,.12,.12),
                       (.55,.102,.102),(.61,.145,.145),(.66,.195,.195),(.70,.18,.18)],color,"stone",6)
    lathe(m,(0,0,0),[(.71,.131,.131),(1.01,.131,.131)],0xe4c49a,"lantern-ivory",6)
    for i in range(6):
        a=i*TAU/6;px=.15*math.cos(a);py=.15*math.sin(a)
        tube(m,[(px,py,.69),(px,py,1.02)],[.023,.021],color,"stone",6)
    lathe(m,(0,0,0),[(1.01,.17,.17),(1.047,.255,.255),(1.084,.225,.225),(1.12,.15,.15),
                       (1.17,.059,.059),(1.20,.058,.058),(1.25,.024,.024)],shade(color,.91),"stone",6)
    light_anchor(m,(0,0,.86),16)
    m.transform=root
