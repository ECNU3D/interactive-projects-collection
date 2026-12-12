"""Paint a repeating embroidered hem, a molded lotus tile end, and thin lit window paper."""
import math
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw

out=Path(__file__).resolve().parents[1]/"assets/garden/textures"
rng=np.random.default_rng(714)
h,w=128,512
yy,xx=np.mgrid[:h,:w]
weave=150+5*np.cos(yy*math.pi)+4*np.sin(xx*math.pi*.67)+rng.normal(0,1.8,(h,w))
base=np.uint8(np.clip(np.stack((weave*.98,weave*.91,weave*.79),-1),0,255))
im=Image.fromarray(base); d=ImageDraw.Draw(im)
for y in (8,13,114,119): d.line((0,y,w,y),fill=(224,210,172),width=2)
def stem(x):
    return 64+16*math.sin(x*2*math.pi/256)
for x in range(-1,w+1,3):
    d.line((x,stem(x),x+3,stem(x+3)),fill=(228,209,157),width=2)
for x in range(0,w+1,32):
    sign=1 if (x//32)%2 else -1
    y=stem(x)
    for k in range(10):
        t=k/10
        d.line((x+14*t,y+sign*27*t,x+14*t+7*math.sin(math.pi*t),y+sign*(27*t+2)),fill=(209,197,150),width=2)
    if x%64==0:
        for angle in np.linspace(0,2*math.pi,6,endpoint=False):
            for j in range(5):
                a=angle+(j-2)*.14
                d.line((x,y,x+12*math.cos(a),y+9*math.sin(a)),fill=(236,202+j*4,177),width=2)
        d.ellipse((x-2,y-2,x+2,y+2),fill=(234,218,165))
im.save(out/"brocade.jpg",quality=94)

y,x=np.mgrid[-1:1:256j,-1:1:256j];a=np.arctan2(y,x);r=np.hypot(x,y)
ridge=lambda distance,spread: np.exp(-(distance/spread)**2)
lotus=ridge(r-.87,.029)+.55*ridge(r-.75,.018)+.85*ridge(r-(.44+.15*np.cos(6*a)),.034)
relief=.038*lotus+.049*ridge(r,.15)+rng.normal(0,.0006,r.shape)
dy,dx=np.gradient(relief); normal=np.stack((-dx*42,-dy*42,np.ones_like(r)),-1)
normal/=np.linalg.norm(normal,axis=-1,keepdims=True)
Image.fromarray(np.uint8((normal*.5+.5)*255)).save(out/"eave-seal-n.jpg",quality=92)
Image.fromarray(np.uint8(np.clip(194+24*lotus+8*np.cos(9*r)+rng.normal(0,3,r.shape),0,255))).convert('RGB').save(out/"eave-seal.jpg",quality=89)

y,x=np.mgrid[0:1:256j,0:1:256j]
# A cream paper screen transmits the light differently at its edges and at its centre.
v=.18+.68*np.exp(-(((x-.53)/.49)**2+((y-.39)/.62)**2))+.035*rng.normal(size=x.shape)
Image.fromarray(np.uint8(np.clip(v*255,0,255))).convert("RGB").save(out/"window-glow.jpg",quality=89)
