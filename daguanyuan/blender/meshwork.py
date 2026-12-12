"""Metre-scale modeling primitives. Meshes are authored in Blender's Z-up space."""
import math
import bpy
import numpy as np
from mathutils import Vector, Matrix, Quaternion
from functools import lru_cache

TAU = math.tau
V = Vector
UP = V((0, 0, 1))
IDENTITY = Matrix.Identity(4)
MATERIALS = {}
DENSITY = {"brick": .57, "mandi": .42, "cobble": .58, "stone": .5,
           "rock": .42, "wood": .58, "grass": .36, "earth": .42, "plaster": .35, "costume": 4.8, "robe-damask": 5.2, "bark": .85}
def srgb(c):
    return tuple(((c >> k) & 255) / 255 for k in (16, 8, 0))
def shade(c, factor):
    return tuple(min(1, v * factor) for v in (srgb(c) if isinstance(c, int) else c))
def material(name):
    if name not in MATERIALS:
        m = bpy.data.materials.new(name)
        m.use_nodes = True
        bs = m.node_tree.nodes.get('Principled BSDF')
        roughness = {"silk": .62, "liuli": .32, "brass": .33, "water": .22, "coiffure": .56,
                     "pearl": .26, "jade": .32, "iris-detail": .31, "sclera": .41, "robe-damask": .54}
        bs.inputs['Roughness'].default_value = .56 if name.startswith("hair-") else roughness.get(name,.85)
        bs.inputs['Metallic'].default_value = .6 if name == "brass" else 0
        col = m.node_tree.nodes.new("ShaderNodeVertexColor")
        col.layer_name = "Pigment"
        m.node_tree.links.new(col.outputs["Color"], bs.inputs["Base Color"])
        m.use_backface_culling = not name.startswith("hair-") and name not in ("brow","silk-petal","robe-damask","botany","thatch","silk","costume","water","fern_02","shrub_03","grass_medium_01","woodland_leaves","folium")
        MATERIALS[name] = m
    return MATERIALS[name]

class Mesh:
    def __init__(self):
        self.v, self.f, self.c, self.fm, self.sm, self.uvs = [], [], [], [], [], {}
        self.materials = []
        self.lamps = []
        self.transform = IDENTITY
    def part(self, vertices, faces, color, mat="botany", smooth=False, uv=None, colors=None):
        base, f0 = len(self.v), len(self.f)
        self.v.extend(tuple(self.transform @ V(p)) for p in vertices)
        self.f.extend(tuple(base+i for i in f) for f in faces)
        rgb = srgb(color) if isinstance(color,int) else color
        self.c.extend(colors if colors is not None else [rgb]*len(vertices))
        if mat not in self.materials: self.materials.append(mat)
        self.fm.extend([self.materials.index(mat)]*len(faces))
        self.sm.extend([smooth]*len(faces))
        if uv is not None:
            for i,f in enumerate(faces): self.uvs[f0+i]=[uv[j] for j in f]
    def finish(self,name,collection):
        if not self.f: return None
        mesh=bpy.data.meshes.new(name)
        mesh.from_pydata(self.v, [], self.f, shade_flat=False)
        mesh.update()
        for k in self.materials: mesh.materials.append(material(k))
        mesh.polygons.foreach_set("material_index",self.fm)
        mesh.polygons.foreach_set("use_smooth",self.sm)
        color=mesh.color_attributes.new(name="Pigment",type="BYTE_COLOR",domain="POINT")
        rgba=np.ones((len(self.c),4),dtype=np.float32)
        rgba[:,:3]=self.c
        color.data.foreach_set("color_srgb",rgba.ravel())
        # Planar metres on each face, independent of parent rotation or Blender origins.
        idx=np.empty(len(mesh.loops),np.int32)
        mesh.loops.foreach_get("vertex_index",idx)
        loops=np.empty(len(mesh.polygons),np.int32)
        mesh.polygons.foreach_get("loop_total",loops)
        normals=np.empty((len(loops),3),np.float32)
        mesh.polygons.foreach_get("normal",normals.ravel())
        axis=np.repeat(np.argmax(abs(normals),axis=1),loops)
        coords=np.asarray(self.v)[idx]
        uv=np.column_stack((np.where(axis==0,coords[:,1],coords[:,0]),np.where(axis==2,coords[:,1],coords[:,2])))
        scale=np.repeat(np.asarray([DENSITY.get(self.materials[m],.6) for m in self.fm]),loops)
        uv*=scale[:,None]
        offsets=np.cumsum(loops)-loops
        for fi,custom in self.uvs.items(): uv[offsets[fi]:offsets[fi]+loops[fi]]=custom
        mesh.uv_layers.new(name="Surface").data.foreach_set("uv",np.asarray(uv,np.float32).ravel())
        ob=bpy.data.objects.new(name,mesh)
        collection.objects.link(ob)
        return ob

def rings(mesh, rows, color, mat, smooth=True, caps=True, colors=None):
    n=len(rows[0])
    faces=[(j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i)
           for j in range(len(rows)-1) for i in range(n)]
    if caps: faces.extend([tuple(reversed(range(n))),tuple(range((len(rows)-1)*n,len(rows)*n))])
    mesh.part([p for row in rows for p in row],faces,color,mat,smooth,colors=colors)

def lathe(mesh,center,profile,color,mat="costume",n=20,ell=1,fold=0,pleats=12):
    x,y,z=center
    rows=[]
    for height,rx,ry in profile:
        row=[]
        for i in range(n):
            a=TAU*i/n
            f=1+fold*math.cos(a*pleats+.8*height)
            row.append((x+rx*f*math.cos(a),y+ry*ell*f*math.sin(a),z+height))
        rows.append(row)
    rings(mesh,rows,color,mat)

def ellipsoid(mesh,center,radii,color,mat="costume",n=14,stacks=9):
    profile=[]
    for j in range(stacks+1):
        a=math.pi*(j/stacks-.5)
        profile.append((math.sin(a)*radii[2],max(.001,math.cos(a))*radii[0],max(.001,math.cos(a))*radii[1]))
    lathe(mesh,center,profile,color,mat,n)

def tube(mesh,points,radii,color,mat="botany",n=7):
    points=[V(p) for p in points]
    rows=[]; last=None
    for i,(p,r) in enumerate(zip(points,radii)):
        tang=(points[min(len(points)-1,i+1)]-points[max(0,i-1)]).normalized()
        if last is None:
            axis=UP if abs(tang.z)<.9 else V((0,1,0))
            side=tang.cross(axis).normalized()
        else:
            side=(last-tang*last.dot(tang)).normalized()
        last=side
        second=tang.cross(side)
        rows.append([p+r*(side*math.cos(TAU*k/n)+second*math.sin(TAU*k/n)) for k in range(n)])
    rings(mesh,rows,color,mat)

def box(mesh,w,d,h,color,mat,bevel=.022):
    # Octagonal bevel rings give exposed edges a fine highlight without destructive booleans.
    a,b,c=w/2,d/2,h/2
    bevel=min(bevel,a*.24,b*.24,c*.24)
    if bevel<.003:
        rows=[[(x*a,y*b,z*c) for x,y in [(-1,-1),(1,-1),(1,1),(-1,1)]] for z in (-1,1)]
    else:
        rows=[]
        for z,inset in [(-c,bevel),(-c+bevel,0),(c-bevel,0),(c,bevel)]:
            x,y=a-inset,b-inset
            e=max(.0002,bevel-inset*.98)
            rows.append([(-x+e,-y,z),(x-e,-y,z),(x,-y+e,z),(x,y-e,z),
                         (x-e,y,z),(-x+e,y,z),(-x,y-e,z),(-x,-y+e,z)])
    rings(mesh,rows,color,mat,False)

def place(x,y,z,angle=0):
    return Matrix.Translation((x,y,z)) @ Matrix.Rotation(angle,4,"Z")
