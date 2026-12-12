"""Head sculpts, fitted brows and dressed hair for the close interview cameras."""
from functools import lru_cache
from pathlib import Path
from zipfile import ZipFile
import math
import numpy as np
from mathutils.bvhtree import BVHTree
from meshwork import V, UP, TAU, rings, ellipsoid, tube, shade

# Individual cheek, jaw and lip shapes are offsets on the same anatomical topology as the skin UVs.
SCULPTS = {
    "baoyu": {"head-oval": .32, "chin-width-decr": .24, "mouth-angles-up": .57, "head-age-decr": .18},
    "daiyu": {"head-oval": .67, "chin-width-decr": .38, "mouth-cupidsbow-incr": .24, "mouth-angles-up": .22},
    "baochai": {"head-round": .42, "mouth-angles-up": .45, "mouth-lowerlip-volume-incr": .20},
    "tanchun": {"head-diamond": .42, "chin-prominent-incr": .18, "mouth-angles-up": .35},
    "xiangyun": {"head-round": .53, "head-age-decr": .23, "mouth-angles-up": .65, "mouth-dimples-in": .34},
}
GOWNS = {
    "baoyu": (0xae3947, 0x863444, 0xe7c387),
    "daiyu": (0xc3d4c5, 0x729a97, 0xe8d8b8),
    "baochai": (0xdac791, 0x9cb2a5, 0xece2c2),
    "tanchun": (0x729e99, 0x4d757c, 0xead2a4),
    "xiangyun": (0xb999aa, 0x8797ae, 0xead8b7),
}

@lru_cache(maxsize=1)
def targets():
    with ZipFile(Path(__file__).with_name("portrait-targets.zip")) as source:
        arrays = {p[:-7]: np.loadtxt(source.open(p)) for p in source.namelist() if p.endswith(".target")}
    return {k: (a[:, 0].astype(int), a[:, 1:]) for k, a in arrays.items()}

def sculpt(xyz, ident):
    if ident not in SCULPTS:
        return xyz
    result = xyz.copy()
    for k, weight in SCULPTS[ident].items():
        indices, delta = targets()[k]
        result[indices] += delta * weight
    return result

@lru_cache(maxsize=1)
def face_fields():
    with np.load(Path(__file__).with_name("portrait-fit.npz")) as data:
        return {k: data[k].copy() for k in data}

def fit_features(points, ident):
    if ident not in GOWNS:
        return points
    coords=np.asarray(points,dtype=float)
    uv=np.column_stack((320+coords[:,0]*640/.308,320-(coords[:,2]-1.513)*640/.308))
    uv=np.clip(uv/16,0,39.999)
    ij=uv.astype(int);u,v=(uv-ij).T
    x,y=ij.T;field=face_fields()[ident]
    delta=(field[y,x]*(1-u)[:,None]+field[y,x+1]*u[:,None])*(1-v)[:,None]
    delta+=(field[y+1,x]*(1-u)[:,None]+field[y+1,x+1]*u[:,None])*v[:,None]
    strength=np.clip((-coords[:,1]-.006)/.05,0,1)*.308/640
    coords[:,0]+=delta[:,0]*strength
    coords[:,2]-=delta[:,1]*strength
    return [V(p) for p in coords]

def face_tree(head, faces):
    return BVHTree.FromPolygons(head, faces)

def brows(m, tree, eyes, ident, female):
    # Taper each individual brow hair onto the surface. A solid ribbon reads as painted ink.
    for eye in eyes:
        sign = 1 if eye.x > 0 else -1
        count = 72 if female else 83
        for j in range(count):
            t = j/(count-1)
            x = sign*(abs(eye.x)-.015+.038*t)
            arch = (.0042 if ident in ("daiyu","tanchun") else .0032)*math.sin(math.pi*t)
            z = eye.z+.0165+arch+.0008*t
            width = (.0021 if female else .0029)*math.sin(math.pi*(.035+.94*t))**.63
            phase = (j*.61803399)%1
            z += width*(phase-.6)
            tip = sign*(.0016+.0036*t)
            points=[]
            for k in range(4):
                u=k/3
                sx=x+tip*u
                sz=z+.0020*(1-t)*u+.0007*math.sin(u*math.pi)
                for edge in (-1,1):
                    h=sz+edge*(.00015+.00025*math.sin(math.pi*u))*(1-.72*u)
                    hit=tree.ray_cast(V((sx,-.25,h)),V((0,1,0)))[0]
                    points.append((sx,(hit.y if hit else eye.y-.012)-.00036,h))
            m.part(points,[(k*2,k*2+1,k*2+3,k*2+2) for k in range(3)],
                   shade(0x6b5349,.89+.27*phase),"brow",True)

def hair_cap(m, tree, female, ident, eyes, hair):
    eye_z = eyes[0].z
    origin = V((0, .004, eye_z+.002))
    sides, bands = (112, 19) if ident in GOWNS else (56, 11)
    backing=ident in GOWNS
    if backing:sides,bands=64,12
    radius = .0005 if backing else (.007 if female else .005)
    def point(a, u):
        front = -math.sin(a)
        low = -.48 + .94*max(0,front)**1.8 - .14*max(0,-front)
        low += .032*math.sin(2*a+.7) + .009*math.sin(a*9)
        low += max(0,front)**3*(.10-.095*math.exp(-((math.cos(a)-.045)/.19)**2))
        if backing:low+=.22*max(0,front)+.05
        rad = low+(math.pi/2-.006-low)*u
        turn = a+.35*math.sin(math.pi*u)*math.cos(a)
        d=V((math.cos(rad)*math.cos(turn), math.cos(rad)*math.sin(turn), math.sin(rad)))
        hit=tree.ray_cast(origin,d)[0]
        if hit is None:
            hit=origin+d*.082
        return hit+d*(.0012+radius*min(1,u*11)+.0015*math.cos(37*a+2.7*u)*math.sin(math.pi*u)),d
    rows=[[point(TAU*i/sides,j/bands)[0] for i in range(sides)] for j in range(bands+1)]
    rings(m,rows,hair,"coiffure",True,False)
    if backing:return rows
    # Narrow locks follow the actual skull silhouette, including the two temples and part.
    for i in range(0,sides,1 if ident in GOWNS else 3):
        a=TAU*i/sides
        samples=[point(a,j/bands) for j in range(1,bands-1)]
        line=[p+d*.00038 for p,d in samples]
        tube(m,line,[.00027+.00040*math.sin(math.pi*j/(len(line)-1)) for j in range(len(line))],
             shade(hair,1.14+.15*(i%4)),"coiffure",4)
    return rows

def coil(m, center, radii, hair):
    ellipsoid(m,center,radii,hair,"coiffure",36,20)
    for j in range(18):
        pts=[]
        for i in range(25):
            t=i/24; lat=math.pi*(t-.5);a=TAU*j/18+t*2.4
            pts.append(center+V(((radii[0]+.0006)*math.cos(a)*math.cos(lat),
                                  (radii[1]+.0006)*math.sin(a)*math.cos(lat),radii[2]*math.sin(lat))))
        tube(m,pts,[.0008+.00065*math.sin(math.pi*i/24) for i in range(25)],shade(hair,1.25),"coiffure",5)

def blossom(m, center, radius, color):
    for layer in range(2):
        for i in range(5):
            a=TAU*(i+.46*layer)/5
            points=[]
            for j in range(6):
                t=j/5;dist=radius*t*(1-.28*layer)
                for k in (-1,0,1):
                    across=k*radius*.35*math.sin(math.pi*(.03+.94*t))**.72
                    points.append(center+V((math.cos(a)*dist-math.sin(a)*across,
                        -.0025*layer-.003*math.sin(math.pi*t)+.002*abs(k),math.sin(a)*dist+math.cos(a)*across)))
            faces=[(j*3+k,j*3+k+1,j*3+k+4,j*3+k+3) for j in range(5) for k in range(2)]
            m.part(points,faces,shade(color,1-.09*layer),"silk-petal",True)
    ellipsoid(m,center+V((0,-.004,0)),(radius*.16,.003,radius*.16),0xb99652,"brass",10,5)

def dress_hair(m, tree, eyes, ident, female, hair):
    hair_cap(m,tree,female,ident,eyes,hair)
    if not female and ident!="baoyu":
        return
    if ident=="baoyu":
        base=V((0,.028,1.651))
        coil(m,base,(.049,.046,.041),hair)
        for j in range(6):
            a=TAU*j/6
            pts=[base+V((math.cos(a)*r,math.sin(a)*r,z)) for r,z in ((.046,-.009),(.048,.005),(.032,.029),(.009,.043))]
            tube(m,pts,[.004,.004,.0028,.002],0xc0a06a,"brass",7)
        tube(m,[base+V((-.072,0,-.002)),base+V((.072,0,.012))],[.0026,.002],0xb1945a,"brass",8)
        ellipsoid(m,base+V((-.067,-.001,0)),(.007,.006,.009),0x91af9c,"jade",16,8)
        return
    paired=ident in ("xiangyun","xiren","xiren2")
    if paired:
        for s in (-1,1):coil(m,V((s*.066,.040,1.618)),(.037,.052,.043),hair)
    else:
        up=.032 if ident=="tanchun" else .0
        coil(m,V((.003,.082,1.618+up)),(.070,.050,.044),hair)
        coil(m,V((-.016,.085,1.582+up)),(.058,.045,.032),hair)
    if ident not in GOWNS:
        return
    z=1.619 if ident!="tanchun" else 1.65
    pin=V((-.073,.004,z))
    tube(m,[pin+V((-.025,0,.013)),pin+V((.153,.049,-.039))],[.0027,.0018],0xc2a468,"brass",9)
    pigment={"daiyu":0xe0d7cb,"baochai":0xceae67,"tanchun":0xabc8b3,"xiangyun":0xd49aa6}[ident]
    for i in range(3):
        off=V((-.013+i*.014,-.005*i,.008*math.sin(i*1.8)))
        blossom(m,pin+off,.015 if i!=1 else .022,pigment)
    for strand in range(2):
        p=pin+V((-.008-strand*.009,-.003,.001));length=.034+strand*.023
        tube(m,[p,p+V((-.002,-.003,-length))],[.0008,.0006],0xb8a06b,"brass",6)
        for j in range(3):
            bead=p+V((-.002,-.003,-(j+1)*length/3))
            ellipsoid(m,bead,(.0032,.0032,.004),0xdfd5c0,"pearl",10,6)
