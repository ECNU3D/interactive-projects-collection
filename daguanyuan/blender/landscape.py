import math, random
import bpy
import numpy as np
from meshwork import *

def ground(plan,collection):
    # Both banks and water use the same signed distance field and overlap under the shoreline.
    xs=np.arange(-302,304,2.); zs=np.arange(-922,86,2.)
    x,z=np.meshgrid(xs,zs)
    hill=np.zeros_like(x); dist=np.full_like(x,1.e5)
    for k in plan["hills"]:
        t=np.clip(1-np.hypot(x-k["x"],z-k["z"])/k["r"],0,1)
        hill+=k["h"]*t*t*(3-2*t)
    for s in plan["streams"]:
        a,b=s["a"]; dx,dz=np.subtract(s["b"],s["a"])
        t=np.clip(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz),0,1)
        dist=np.minimum(dist,np.hypot(x-a-dx*t,z-b-dz*t)-s["w"]/2)
    riparian=np.clip(1-np.abs(dist)/3,0,1)
    dist+=riparian*(.21*np.sin(x*.89+z*.37)+.12*np.cos(z*1.12-x*.27))
    bank=np.clip((dist+2.6)/3.8,0,1)
    h=-1.55+(hill+1.52)*bank**1.18
    m=Mesh(); water=Mesh()
    p=np.stack([x,-z,h],axis=-1); n=len(xs)
    mats=["grass","earth"]
    m.v=p.reshape(-1,3).tolist(); m.materials=mats
    green=.82+.12*np.sin(x*.057+np.cos(z*.048))+.06*np.cos(z*.073+x*.036)
    shore=np.clip(.78+dist*.07+.06*np.cos(x*.57+z*.33),.57,.96)
    pigment=np.stack([green*.93,green,green*.87],axis=-1)
    pigment[z>-211]=[.75,.71,.63]
    pigment[dist<1.6]=np.stack([shore*.82,shore*.87,shore*.66],axis=-1)[dist<1.6]
    m.c=pigment.reshape(-1,3).tolist()
    for row in range(len(zs)-1):
        for col in range(n-1):
            i=row*n+col
            f=(i,i+n,i+n+1,i+1)
            dc=float(dist[row:row+2,col:col+2].mean())
            m.f.append(f); m.sm.append(True)
            m.fm.append(1 if zs[row]>-211 or dc<.5 else 0)
            if np.min(dist[row:row+2,col:col+2])<1.6:
                pts=[(m.v[j][0],m.v[j][1],-.57) for j in f]
                water.part(pts,[(0,1,2,3)],0x799f91,"water")
    return [m.finish("Terrain",collection),water.finish("QinfangWater",collection)]

def trail(plan,collection):
    m=Mesh(); randomizer=random.Random(883); used=set()
    for (ax,az),(bx,bz) in zip(plan["route"],plan["route"][1:]):
        if max(az,bz)>-216: continue
        dx,dz=bx-ax,bz-az; length=math.hypot(dx,dz)
        for j in range(round(length/.92)):
            t=(j+.5)*.92/length
            x,z=ax+dx*t,az+dz*t
            if any(a-1<x<b+1 and c-1<z<d+1 for a,b,c,d in plan["yards"]): continue
            key=(round(x),round(z))
            if key in used: continue
            used.add(key)
            if any(p["x0"]-1<x<p["x1"]+1 and p["z0"]-1<z<p["z1"]+1 for p in plan["platforms"]): continue
            wet=False
            for s in plan["streams"]:
                a,b=s["a"]; ex,ez=s["b"]; vx,vz=ex-a,ez-b
                u=max(0,min(1,((x-a)*vx+(z-b)*vz)/(vx*vx+vz*vz or 1)))
                if math.hypot(x-a-u*vx,z-b-u*vz)<s["w"]/2+1.5: wet=True;break
            if wet: continue
            h=0
            for k in plan["hills"]:
                u=max(0,1-math.hypot(x-k["x"],z-k["z"])/k["r"])
                h+=k["h"]*u*u*(3-2*u)
            m.transform=place(x,-z,h+.022,math.atan2(dx,dz)+randomizer.uniform(-.12,.12))
            box(m,randomizer.uniform(1.13,1.70),randomizer.uniform(.64,.84),.09,shade(0xbbafa0,randomizer.uniform(.89,1.09)),"rock",.04)
    return m.finish("GardenPaths",collection)

def scholar_rock(variant,collection):
    # Positive limestone lobes and negative water-worn tunnels form a single continuous surface.
    meta=bpy.data.metaballs.new("Limestone")
    meta.resolution=.13; meta.render_resolution=.11; meta.threshold=.67
    ob=bpy.data.objects.new("Limestone",meta); collection.objects.link(ob)
    def element(p,r,size,negative=False):
        e=meta.elements.new(); e.type='ELLIPSOID'; e.co=p; e.radius=r
        e.size_x,e.size_y,e.size_z=size; e.use_negative=negative; e.stiffness=2
    rng=random.Random(319+variant*151)
    for i in range(12):
        a=i*2.4; rad=rng.uniform(.15,1.6)
        element((rad*math.cos(a),rad*math.sin(a),rng.uniform(.15,1.35)),1,(rng.uniform(.62,1.0),rng.uniform(.54,1),rng.uniform(.7,1.5)))
    for p,sz in [((.15,.2,1.6),(1.1,.7,1.5)),((.45,.12,2.6),(.81,.71,1.15)),((.63,.10,3.18),(.90,.62,.7))]:
        element(p,1,sz)
    for p,sz in [((.13,-.02,1.50),(.50,1.8,.42)),((.62,-.02,2.52),(.34,1.5,.32)),((-.64,.13,.65),(.3,1.2,.30))]:
        element(p,.95,sz,True)
    bpy.context.view_layer.update()
    ev=ob.evaluated_get(bpy.context.evaluated_depsgraph_get())
    data=bpy.data.meshes.new_from_object(ev)
    m=Mesh(); v=[tuple(v.co) for v in data.vertices]
    cols=[shade(0xb3b2a3,.90+.075*math.sin(x*11+z*3+y*1.7)+.04*math.cos(y*17+z*6)) for x,y,z in v]
    m.part(v,[tuple(p.vertices) for p in data.polygons],0xb3b2a3,"rock",True,colors=cols)
    bpy.data.objects.remove(ob,do_unlink=True); bpy.data.meshes.remove(data); bpy.data.metaballs.remove(meta)
    return m
