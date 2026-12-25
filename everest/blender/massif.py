"""Finer mountains from the 30 m survey: python blender/massif.py
Upsamples research/geo to 7.5 m, sharpens the crests, cuts gullies that follow the
fall line, lets snow settle and slide, and writes assets/massif-*.webp.
The satellite picture says how much snow lies where. The gullies and flutes are
invented detail, not survey data. No network calls."""
import re, json, sys, math
import numpy as np, cv2
from numba import njit, prange
from scipy.ndimage import gaussian_filter as blur, zoom
G='research/geo/';K=4;C=30/K
raw=np.frombuffer(__import__('base64').b64decode(re.search(r'GRID\s*=\s*["\'`]([^"\'`]+)',open(G+'grid.js').read()).group(1)),'<u2').reshape(800,600).astype('f4')*.1+4000
# Two survey tiles meet at 28 degrees north. Even out the step between them.
row=np.abs(np.diff(raw-blur(raw,(2,0)),axis=0)).mean(1);seam=int(row[540:600].argmax())+540;print('seam',seam,row[seam]/np.median(row))
gap=np.median(raw[seam+1]-raw[seam]-.5*(raw[seam]-raw[seam-1]+raw[seam+2]-raw[seam+1]));print('gap',gap)
soft=blur(raw,(2.2,0));fade=np.exp(-((np.arange(800)-seam-.5)/2.2)**4)[:,None];raw=raw*(1-fade)+soft*fade
def finer(a,k=K,mode=cv2.INTER_CUBIC):
    # texel centres: output i sits at (i+.5)/k-.5
    return cv2.resize(a.astype('f4'),(a.shape[1]*k,a.shape[0]*k),interpolation=mode)
# The game rebuilds this smooth surface itself: a uniform cubic B-spline of the 30 m cells.
def spline(a):
    f=(np.arange(K)+.5)/K-.5
    for axis in (0,1):
        a=np.moveaxis(a,axis,0);n=len(a);parts=[]
        for u in f:
            i0=np.arange(n)+(0 if u>=0 else -1);v=u if u>=0 else u+1
            W=[(1-v)**3/6,(3*v**3-6*v*v+4)/6,(-3*v**3+3*v*v+3*v+1)/6,v**3/6]
            parts.append(sum(W[j]*a[np.clip(i0-1+j,0,n-1)] for j in range(4)))
        a=np.moveaxis(np.stack(parts,1).reshape(n*K,-1),0,axis)
    return a.astype('f4')
H0=spline(raw);h,w=H0.shape
# --- how white the ground is in the satellite picture, with shadows taken out
import tifffile
sat=tifffile.imread(G+'S2B-20250421-10m.tif').astype('f4')/1e4
if sat.shape[0]==3:sat=sat.transpose(1,2,0)
R,Gr,B=[cv2.resize(sat[...,i],(w,h),interpolation=cv2.INTER_CUBIC) for i in range(3)]
lum=(R+Gr+B)/3;blue=B/np.maximum(R,.02)
step=lambda a,b,x:np.clip((x-a)/(b-a),0,1)**2*(3-2*np.clip((x-a)/(b-a),0,1))
white=np.maximum(step(.22,.52,lum),step(1.12,1.45,blue)*step(.05,.11,lum))
print('white',white.mean(),'lum',np.percentile(lum,[2,25,50,75,98]).round(3),'blue',np.percentile(blue,[2,50,98]).round(2))
# --- crests: put back what the 30 m radar average rounded off
def grad(a):
    gy,gx=np.gradient(a,C);return gx,gy
gx,gy=grad(blur(H0,3));steep=np.hypot(gx,gy)
wild=step(.35,.95,steep)
H=H0+wild*(1.35*(H0-blur(H0,5))+.42*(H0-blur(H0,16)))
# --- gullies along the fall line, five sizes, each following the ones before
@njit(parallel=True,fastmath=True,cache=True)
def gully(sx,sy,wave,seed,out):
    h,w=sx.shape
    for y in prange(h):
        for x in range(w):
            g=math.hypot(sx[y,x],sy[y,x])+1e-5;px=-sy[y,x]/g;py=sx[y,x]/g
            X=x*7.5/wave*.62;Y=y*7.5/wave*.62;ix=math.floor(X);iy=math.floor(Y);c=0.;s=0.
            for j in range(-1,3):
                for i in range(-1,3):
                    a=(ix+i)*374761393+(iy+j)*668265263+seed*1442695
                    a=(a^(a>>13))*1274126177&0x7fffffff;u=(a&1023)/1023;v=((a>>10)&1023)/1023
                    dx=X-ix-i-u*.9;dy=Y-iy-j-v*.9;q=dx*dx+dy*dy
                    if q>3.2:continue
                    k=math.exp(-2.1*q);f=(dx*px+dy*py)*6.2832/.62
                    c+=k*math.cos(f);s+=k*math.sin(f)
            m=math.sqrt(c*c+s*s)+1e-6;v=c/m*min(1.,m*2.6)
            out[y,x]=1-2*math.sqrt(max(0.,.5-.5*v))
rng=np.random.default_rng(4)
def noise(size,seed):
    r=np.random.default_rng(seed);a=r.normal(size=(int(h*C/size)+4,int(w*C/size)+4)).astype('f4')
    return cv2.resize(a,(w,h),interpolation=cv2.INTER_CUBIC)
ribs=np.zeros_like(H);patch=noise(900,1);out=np.empty_like(H)
route=json.loads(open(G+'routes.js',encoding='utf8').read().split('=',1)[1].rstrip(';\n '))
near=np.full((h,w),255,'u1')
for side in route.values():
    for p in side['paths']:cv2.polylines(near,[np.round(np.array(p)/C).astype('i4')],False,0,1)
away=step(60,420,cv2.distanceTransform(near,cv2.DIST_L2,5)*C)
rock=1-white
for k,(wave,amp) in enumerate([(420,.13),(210,.145),(105,.15),(52,.135),(27,.10)]):
    a=blur(H,wave/C*.32);gx,gy=grad(a);steep=np.hypot(gx,gy)
    gully(gx,gy,wave,k+3,out)
    # Rock faces are ribbed; snow only where it is steep enough to flute.
    force=(.30+.70*rock)*step(.40,1.1,steep)+.5*white*step(.95,1.5,steep)
    part=np.clip(force,0,1.1)*np.clip(.85+.35*patch,.3,1.4)
    H=H+out*amp*wave*part*away;ribs+=out*part*[.42,.52,.62,.62,.5][k]
# Broken rock and scree.
gx,gy=grad(blur(H,2));steep=np.hypot(gx,gy)
for size,amp in [(60,3.2),(30,2.0),(15,1.1)]:
    n=noise(size,int(size));H+=away*amp*(1-2*np.abs(n)/1.6)*step(.45,1.0,steep)*(.35+.65*rock)
# --- glaciers: crevasses across the flow where the ice bends over a step
big=blur(H0,12);gx,gy=grad(big);fall=np.hypot(gx,gy)
ice=blur(white*step(.05,.12,fall)*(1-step(.42,.62,fall)),4)
gully(-gy,gx,70,21,out);broken=out.copy();gully(-gy*.8+gx*.6,gx*.8+gy*.6,38,22,out);broken=.6*broken+.4*out
H+=ice*away*(3.4*broken+1.6*noise(22,9))*step(.12,.30,fall)
# --- snow: stays where the satellite saw it, but leaves ribs, steep steps and the
# windward side bare and fills the gullies between them
gx,gy=grad(blur(H,.8));fine=np.hypot(gx,gy);gx,gy=grad(blur(H,4));steep=np.hypot(gx,gy)
windy=np.clip((gx*.84+gy*.42)/np.maximum(steep,.05),-1,1)*step(.3,.9,steep)
curve=np.clip(blur(H,1)-blur(H,5),-6,6)/6
alt=step(5000,5900,H0)
score=1.25*(white-.5)+.55*np.clip(1.15-steep,-1.2,.8)+.34*np.clip(steep-fine,-1,1)-.62*ribs*(.35+.65*alt)-.45*curve-(.20+.6*step(6700,7500,H0))*windy+.10*noise(45,31)+.09*noise(17,32)-.95*(1-alt)
cover=step(-.10,.16,score);thick=step(-.1,.9,score)
flat=blur(H,2.2);top=H+(flat-H)*thick*.75+1.2*thick
S=thick
print('snow',cover.mean(),'white',white.mean(),'change',np.percentile(top-H0,[0,1,50,99,100]).round(1))
np.savez('.cache/v12/massif.npz',top=top.astype('f4'),cover=cover.astype('f4'),H0=H0,white=white.astype('f4'),S=S)
gx,gy=grad(top)
q=lambda a:np.clip(np.rint(a),0,255).astype('u1')
from PIL import Image
def save(n,a,quality):
    Image.fromarray(q(a),'L').save('assets/massif-'+n+'.webp',quality=quality,method=5);import os;print(n,os.path.getsize('assets/massif-'+n+'.webp'))
save('rise',(top-H0)*1.4+128,86)          # metres above the smooth survey surface
save('east',128+127*gx/np.sqrt(1+gx*gx+gy*gy),84)
save('south',128+127*gy/np.sqrt(1+gx*gx+gy*gy),84)
save('snow',cover*255,80)
# preview: lit from the south-east at 35 degrees
n=np.sqrt(1+gx*gx+gy*gy);L=np.array([.55,.57,.60]);lit=np.clip((-gx*L[0]+L[1]-gy*L[2])/n,0,1)
col=(.11+.14*cover[...,None]*0+cover[...,None]*.75)*np.ones(3);im=np.clip((lit[...,None]*1.05+.18)*col,0,1)**(1/2.2)*255
cv2.imwrite('.cache/v12/top.jpg',im.astype('u1'))
