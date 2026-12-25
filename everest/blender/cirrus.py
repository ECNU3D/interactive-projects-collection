"""Seamless cirrus sheet: fine noise dragged along a wind field (numpy only).

python blender/cirrus.py -> assets/cirrus.jpg   Fibres fade out by themselves,
so the shader never needs a hard threshold and no edge can turn into a line.
"""
import numpy as np
from pathlib import Path
from PIL import Image
N=1024;rng=np.random.default_rng(8848)
fx=np.fft.fftfreq(N)*N;KX,KY=np.meshgrid(fx,fx);K=np.hypot(KX,KY)
def field(lo,hi,slope,squash=1.):
    k=np.hypot(KX*squash,KY);amp=np.where((K>0)&(k>=lo)&(k<=hi),np.maximum(k,1e-6)**-slope,0)
    f=np.fft.ifft2(amp*np.exp(2j*np.pi*rng.random((N,N)))).real;return f/f.std()
def at(a,x,y):
    x%=N;y%=N;i=x.astype(int);j=y.astype(int);u=x-i;v=y-j;p=(i+1)%N;q=(j+1)%N
    return (a[j,i]*(1-u)+a[j,p]*u)*(1-v)+(a[q,i]*(1-u)+a[q,p]*u)*v
s=lambda x:1/(1+np.exp(-x))
psi=field(1,5,2.2);dx=np.roll(psi,-1,1)-np.roll(psi,1,1);dy=np.roll(psi,-1,0)-np.roll(psi,1,0);m=np.hypot(dx,dy).std()
U=1+.13*dy/m;V=-.13*dx/m;L=np.hypot(U,V);U/=L;V/=L
Y,X=np.mgrid[0:N,0:N].astype(float)
def drag(src,steps,h=2.):
    """Trails: long on one side of each condensation head, short on the other."""
    out=np.zeros((N,N));tot=0
    for sign,n in ((1,steps),(-1,steps//4)):
        x,y=X.copy(),Y.copy()
        for i in range(n):
            w=(1-i/n)**1.5;out+=w*at(src,x,y);tot+=w
            x,y=x+sign*h*at(U,x,y),y+sign*h*at(V,x,y)
    return out/tot
from concurrent.futures import ThreadPoolExecutor
jobs=[(np.maximum(field(9,110,1.0,1.8)-.35,0)**1.2,75),(np.maximum(field(60,400,.35),0),15),(np.maximum(field(3,50,1.75,2.2)+.2,0),40)]
with ThreadPoolExecutor(3) as p:long,fine,soft=p.map(lambda j:drag(*j),jobs)
n=lambda a:np.clip((a-np.percentile(a,5))/(np.percentile(a,99.7)-np.percentile(a,5)),0,1.2)
long,fine,soft=n(long),n(fine),n(soft)
patch=s(2.6*field(1.5,11,1.9,2.4)-1.3)
d=patch*(.75*soft**1.4+.45*long**1.2)*(.78+.34*fine)
d=1-np.exp(-1.9*np.clip(d,0,None));d=np.clip(d/np.percentile(d,99.9),0,1)
out=Path(__file__).resolve().parents[1]/'assets/cirrus.jpg'
Image.fromarray((d*255).astype('uint8')).save(out,quality=90);print(out,out.stat().st_size,d.mean())
