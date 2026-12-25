"""blender -b --python blender/pack-mess.py. Dining tent EXR layers -> WebP, value = SCALE * x^2.2."""
import bpy,sys,numpy as np
from pathlib import Path
R=Path(__file__).resolve().parents[1];D=R/'.cache/mess';s=bpy.context.scene
s.view_settings.view_transform='Raw';s.render.image_settings.file_format='WEBP'
def load(p):
    i=bpy.data.images.load(str(p));i.colorspace_settings.name='Non-Color';w,h=i.size;a=np.empty(w*h*4,np.float32);i.pixels.foreach_get(a);return a.reshape(h,w,4)
def save(a,name,q):
    h,w,_=a.shape;i=bpy.data.images.new(name,w,h,alpha=True);i.colorspace_settings.name='Non-Color';i.alpha_mode='CHANNEL_PACKED';i.pixels.foreach_set(a.astype(np.float32).ravel());i.file_format='WEBP'
    p=R/'assets'/(name+'.webp');i.save(filepath=str(p),quality=q);print('PACK',name,w,h,p.stat().st_size)
SCALE={'sky':1.2,'lamp':.5};enc=lambda a,k:np.clip(a[...,:3]/SCALE[k],0,1)**(1/2.2)
def fit(a,w,h):
    y=(np.arange(h)+.5)*a.shape[0]/h-.5;x=(np.arange(w)+.5)*a.shape[1]/w-.5;y0=np.clip(y.astype(int),0,a.shape[0]-2);x0=np.clip(x.astype(int),0,a.shape[1]-2);fy=np.clip(y-y0,0,1)[:,None,None];fx=np.clip(x-x0,0,1)[None,:,None]
    g=lambda j,i:a[y0+j][:,x0+i];return (g(0,0)*(1-fx)+g(0,1)*fx)*(1-fy)+(g(1,0)*(1-fx)+g(1,1)*fx)*fy
for n,q in (() if 'mask' in sys.argv or 'bite' in sys.argv else (('sky',91),('lamp',91))):
    a=load(D/(n+'.exr'));print('RANGE',n,np.percentile(a[...,:3],[50,90,99,99.9]));save(np.dstack([enc(a,n),np.ones(a.shape[:2])]),'mess-'+n,q)
m=load(D/'mask.png');save(np.dstack([np.zeros(m.shape[:2]),m[...,1],m[...,2],np.ones(m.shape[:2])]),'mess-mask',94)
if 'mask' in sys.argv:sys.exit()
BITE='bite' in sys.argv
for kind in ('noodle','dal','fried','momo'):
    rows=[np.hstack([fit(enc(load(D/('%s%d_%s.exr'%(kind,l,k))),k),768,736) for l in range(3)]) for k in('lamp','sky')]
    a=np.vstack(rows);BITE or save(np.dstack([a,np.ones(a.shape[:2])]),'food-'+kind,90)
    b=load(D/('bite_%s.exr'%kind));al=np.clip(b[...,3:],0,1);c=np.where(al>.003,b[...,:3]/np.maximum(al,.003),0);save(np.dstack([np.clip(c,0,1)**(1/2.2),al[...,0]]),'bite-'+kind,90)
