"""Tile overlaps and seamless small-scale water normals shared by Blender and WebGL."""
from pathlib import Path
import numpy as np
from PIL import Image
out=Path(__file__).resolve().parents[1]/"assets/garden/textures"
y,x=np.mgrid[0:512,0:512]/512
rng=np.random.default_rng(384)
grain=rng.normal(0,1,x.shape)
seam=np.exp(-(np.minimum(y,1-y)/.040)**2)
h=.018*np.sin(2*np.pi*x)**2-.014*seam+.00017*grain
def normals(h,name,gain):
    dx=(np.roll(h,-1,axis=1)-np.roll(h,1,axis=1))*gain
    dy=(np.roll(h,-1,axis=0)-np.roll(h,1,axis=0))*gain
    n=np.stack([-dx,dy,np.ones_like(h)],axis=-1)
    n/=np.linalg.norm(n,axis=-1,keepdims=True)
    Image.fromarray(np.uint8(np.clip(n*.5+.5,0,1)*255)).save(out/name,quality=92)
v=np.uint8(np.clip(211+5*grain-48*seam+7*np.cos(2*np.pi*x)+3*np.sin(2*np.pi*(x*3+y*2)),0,255))
Image.fromarray(v).convert("RGB").save(out/"ceramic.jpg",quality=86)
normals(h,"ceramic-n.jpg",120)
wave=np.zeros_like(x)
for _ in range(27):
    dx,dy=rng.integers(1,31),rng.integers(-16,17)
    wave+=np.sin(2*np.pi*(dx*x+dy*y)+rng.uniform(0,6.28))/(1+dx+abs(dy))
normals(wave,"ripples-n.jpg",4.4)

# Central midrib, diagonal secondary veins and fine translucent variation on individual leaf meshes.
d=np.abs(x-.5)
rib=np.exp(-(d/.018)**2)
secondary=np.exp(-(np.sin((y-d*.68)*np.pi*10)/.22)**2)*(1-rib)
leaf=np.clip(215+20*rib-15*secondary-30*d+3*grain,0,255).astype("uint8")
Image.fromarray(leaf).convert("RGB").save(out/"folium.jpg",quality=88)
