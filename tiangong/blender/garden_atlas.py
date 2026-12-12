"""Texture bakes for gardens.py. Run with system Python, Pillow and NumPy."""
from math import cos, sin, pi
from pathlib import Path
from random import Random

import numpy as np
from PIL import Image, ImageDraw

out = Path(__file__).resolve().parents[1] / 'build' / 'gardens'
out.mkdir(parents=True, exist_ok=True)
rng = Random(108)
u = rng.uniform
atlas = Image.new('RGBA', (1024, 1024), 'white')


def shade(c, f):
    return tuple(max(0, min(255, round(v*f))) for v in c)


def spray(kind):
    # The end of every twig sits at (0.5, 0) in UV, where its mesh forks.
    base = ((170,144,121), (43,85,63), (57,103,81))[kind]
    img = Image.new('RGBA', (512, 512), base + (0,))
    p = ImageDraw.Draw(img)
    leaves = []
    flowers = []
    for i in range(17):
        s = (-1,1)[i%2]
        a = s * (i/16*1.26 + u(-.12,.12))
        l = 405 - 225*abs(sin(a))**2 + u(-26,24)
        bend = u(-35,35)
        h = u(0,80) if i > 6 else 0

        def point(t):
            return (254 + sin(a)*l*t + bend*sin(t*pi), 507 - h - cos(a)*l*t - (i/16)**2*100*t)

        p.line([(256,509),point(.13)], (81,53,35), width=4)
        for j in range(2,21):
            t = j/20
            x,y = point(t)
            p.line([point(t-.05),(x,y)], (88,69,36), width=int(5-4*t))
            if j < 4:
                continue
            sign = (-1,1)[j%2]
            a2 = a + sign*u(.48,1.4)
            ln = u(48,92) * (1.06-t*.26)
            if kind == 1:
                ln *= .77
            if not (13 < x+ln*sin(a2) < 499 and 13 < y-ln*cos(a2) < 499):
                continue
            leaves.append((x,y,a2,ln,t))
            if kind != 1 and rng.random() < (.39 if kind == 0 else .18):
                flowers.append((x,y, t))

    rng.shuffle(leaves)
    for x,y,a,l,t in leaves:
        dx,dy = sin(a)*l,-cos(a)*l
        if kind == 1:
            needle = rng.choice([(46,79,61),(43,92,71),(75,112,75),(116,143,85)])
            for j in range(24):
                a2 = a+u(-.99,.99)
                length = u(.26,.67)*l
                col = shade(needle, u(.66,1.12)*(.61+.52*t+.26*j/24))
                px,py = x+dx*.55*j/24,y+dy*.55*j/24
                p.line([(px,py),(px+sin(a2)*length,py-cos(a2)*length)],col, width=2)
            continue
        w = u(.08,.13) if kind == 0 else u(.16,.23)
        color = rng.choice([(115,142,64),(70,113,60),(102,127,56),(77,128,80)] if kind==0 else
                           [(50,104,88),(77,123,97),(80,136,123),(98,146,110)])
        col = shade(color,u(.68,1.12)*(.74+.4*t))
        cx,cy = x+dx*.52,y+dy*.52
        for sign in [-1,1]:
            pts = [(x,y)]
            for k in range(1,7):
                t1 = k/7
                w1 = w*sign*sin(t1*pi)**.87
                pts.append((x+t1*dx+dy*w1,y+t1*dy-dx*w1))
            p.polygon(pts+[(x+dx,y+dy)],shade(col,1+sign*.13))
        p.line([(x,y),(cx+dx*.38,cy+dy*.38)],shade(col,1.32))

    for x,y,t in flowers:
        for j in range(rng.randrange(1,4) if kind==0 else rng.randrange(5,10)):
            cx,cy = x + u(-20,20), y+u(-20,20)
            r = u(7,14) if kind == 0 else u(3,7)
            if not (2*r < cx < 511-2*r and 2*r < cy < 511-2*r):
                continue
            col = rng.choice([(252,198,207),(238,146,164),(255,229,225),(255,168,181),(255,214,217)] if kind==0 else
                             [(255,218,120),(245,230,175),(255,248,201)])
            phase = u(0,7)
            for k in range(5):
                a = k*2*pi/5+phase
                xx,yy = cx+cos(a)*.57*r,cy+sin(a)*.57*r
                p.ellipse((xx-r*.41,yy-r*.46,xx+r*.41,yy+r*.46), shade(col,u(.89,1.06)))
                p.line([(cx,cy),(xx,yy)],shade(col,.84))
            p.ellipse((cx-.22*r,cy-.22*r,cx+.22*r,cy+.22*r),(207,65,93) if kind==0 else (220,132,31))
            for k in range(5):
                a = k*2*pi/5+phase
                xx,yy=cx+cos(a)*.22*r,cy+sin(a)*.22*r
                p.ellipse((xx-1,yy-1,xx+1,yy+1),(255,227,132))
    return img


for kind in range(3):
    atlas.paste(spray(kind), ((kind%2)*512, (kind//2)*512))

noise = np.random.default_rng(503)


def field(n, nx, ny):
    v = noise.standard_normal((ny, nx)).astype(np.float32)
    # Sample a tiled field with a one-cell border on every side.
    return np.asarray(Image.fromarray(np.pad(v,2,'wrap')).resize((n,n),Image.Resampling.BICUBIC,
                                                                box=(2,2,nx+2,ny+2)))


def bake(c, f):
    return Image.fromarray(np.clip(np.array(c)[None,None,:]*f[:,:,None],0,255).astype(np.uint8))


bark = field(512, 38, 6)
ridges = np.roll(bark, 2, axis=1) - bark
wood = 1+.15*bark+.18*ridges+.13*field(512, 150, 28)+.12*field(512, 512, 512)
wood += .10*field(512, 28, 43)
grain = (np.arange(512)[None,:]+field(512,13,10)*5+field(512,38,21)*1.5).astype(int)%512
wood = np.take_along_axis(wood,grain,axis=1)
wood += .27*(field(512, 12, 169) > 1.57)
wood -= .24*(field(512, 85, 15) > .94)
wood[:,430:] = 1
atlas.paste(bake((121,97,77),wood),(512,512))
ImageDraw.Draw(atlas).rectangle((944,512,1023,1023),'white')
atlas.save(out/'sprays.png', optimize=True)

# Seamless six metre meadow including tiny blades and fallen petal fragments.
lawn = 1 + .10*field(512,6,6)+.09*field(512,48,48)+.10*field(512,160,160)+.08*field(512,512,512)
grass = bake((103,127,68), lawn)
p = ImageDraw.Draw(grass)
for i in range(12000):
    x,y = u(0,512),u(0,512)
    dx,dy=u(-4,4),u(-5,3)
    p.line((x,y,x+dx,y+dy), shade(rng.choice([(79,101,49),(137,144,79),(124,128,70)]),u(.63,1.19)))
for i in range(17):
    x,y = u(0,512),u(0,512)
    for j in range(16):
        xx,yy=rng.gauss(x,21)%512,rng.gauss(y,19)%512
        p.ellipse((xx,yy,xx+u(1,3),yy+u(1,3)),shade((239,173,159),u(.7,1.08)))
grass.save(out/'meadow.jpg',quality=90)
