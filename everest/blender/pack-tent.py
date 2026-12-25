"""blender -b --python blender/pack-tent.py. EXR layers -> 8-bit WebP, value = SCALE * x^2.2.
The sky layer keeps the open door in its alpha channel."""
import bpy,numpy as np
from pathlib import Path
R=Path(__file__).resolve().parents[1];s=bpy.context.scene
s.view_settings.view_transform='Raw';s.render.image_settings.file_format='WEBP'
def load(p):
    i=bpy.data.images.load(str(p));i.colorspace_settings.name='Non-Color';w,h=i.size;a=np.empty(w*h*4,np.float32);i.pixels.foreach_get(a);return a.reshape(h,w,4)
def save(a,name,q):
    h,w,_=a.shape;i=bpy.data.images.new(name,w,h,alpha=True);i.colorspace_settings.name='Non-Color';i.alpha_mode='CHANNEL_PACKED';i.pixels.foreach_set(a.astype(np.float32).ravel());i.file_format='WEBP'
    p=R/'assets'/(name+'.webp');i.save(filepath=str(p),quality=q);print('PACK',name,w,h,p.stat().st_size)
al=load(R/'.cache/tent/sky.exr')[...,3:].copy()
SCALE={'sky':1.,'sun':1.3,'lamp':.3,'fire':.12}
for n,q in (('sky',93),('sun',92),('lamp',92),('fire',88)):
    a=load(R/('.cache/tent/%s.exr'%n));k=a[...,3:]
    print('RANGE',n,np.percentile(a[...,:3],[50,90,99,99.9]))
    c=np.clip(a[...,:3]/SCALE[n],0,1)**(1/2.2)
    save(np.dstack([c,np.ones_like(k)]),'tent-'+n,q)
m=load(R/'.cache/tent/mask.png')[...,0];h,w=m.shape
a=al[:al.shape[0]//2*2,:al.shape[1]//2*2,0];a=a.reshape(a.shape[0]//2,2,a.shape[1]//2,2).mean((1,3))
mm=np.kron(m,np.ones((2,2),np.float32))[:a.shape[0],:a.shape[1]];mm=mm if mm.shape==a.shape else np.pad(mm,((0,a.shape[0]-mm.shape[0]),(0,a.shape[1]-mm.shape[1])))
save(np.dstack([a,mm,np.zeros_like(a),np.ones_like(a)]),'tent-mask',95)
