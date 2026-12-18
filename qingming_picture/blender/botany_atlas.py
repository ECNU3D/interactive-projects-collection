"""Procedural leaf, bark and flower atlas. Runs inside Blender as part of botany.py."""
import math
from random import Random
import struct
import zlib

import numpy as np


SIZE = 512
rng = Random(1051)
uniform = rng.uniform
cos, sin = math.cos, math.sin


def flower(x, y, radius, petals, core):
    phase = uniform(0, 6.28)
    for n in range(5):
        a = phase + math.tau * n/5
        stroke(x, y, cos(a) * radius, sin(a) * radius, radius * .38, petals)
    stroke(x - .23 * radius, y, .5 * radius, 0, radius * .27, core)


def stroke(x0, y0, dx, dy, width, rgb, leaf=False):
    # Analytic, tapered brush with a crease down its midrib. Use a local bounding box.
    length = max(.001, math.hypot(dx, dy))
    x1 = max(0, math.floor(x0 + min(dx, 0) - width - 1))
    x2 = min(SIZE, math.ceil(x0 + max(dx, 0) + width + 2))
    y1 = max(0, math.floor(y0 + min(dy, 0) - width - 1))
    y2 = min(SIZE, math.ceil(y0 + max(dy, 0) + width + 2))
    if x2 <= x1 or y2 <= y1:
        return
    yy, xx = np.ogrid[y1:y2, x1:x2]
    lengthwise = ((xx-x0) * dx + (yy-y0) * dy) / length**2
    across = ((yy-y0) * dx - (xx-x0) * dy) / length
    t = np.clip(lengthwise, 0, 1)
    w = width * (4*t*(1-t))**.65 if leaf else width * (1.25 - .42*t)
    mask = np.clip(w + .5 - np.hypot((lengthwise-t)*length, across), 0, 1)
    tone = (.81 + t*.26 + .11*(across > 0) + .22*(np.abs(across)<.48)) if leaf else 1.
    # Premultiplied while painting. Transparent edge colors are dilated when packing.
    old = tile[y1:y2, x1:x2, :]
    old[:,:,:3] *= (1-mask[:,:,None])
    old[:,:,:3] += np.asarray(rgb) * (mask*tone)[:,:,None]
    old[:,:,3] += (1-old[:,:,3])*mask


def bark():
    y, x = np.mgrid[:SIZE, :SIZE]
    gen = np.random.default_rng(9001)
    def noise(nx, ny):
        values = gen.uniform(-1, 1, (ny, nx))
        u, v = x*nx/SIZE, y*ny/SIZE
        i, j = u.astype(int), v.astype(int)
        n, m = (i + 1) % nx, (j + 1) % ny
        s, t = u-i, v-j
        return ((1-s)*values[j,i] + s*values[j,n])*(1-t) + ((1-s)*values[m,i] + s*values[m,n])*t
    warp = noise(7,5)*.82 + noise(23,15)*.17 + noise(43,57)*.06
    grain = np.sin(82*np.pi*x/SIZE + 8*warp)
    fine = np.sin(318*np.pi*x/SIZE + 14*warp)
    cracks = noise(45,16)
    relief = .99 + .13*noise(16,4) + .09*grain + .065*fine + .24*noise(131,53)
    relief -= .59 * np.clip(np.maximum(0, -grain - .78)*5 + (-cracks - .42)*2, 0, 1)
    relief += .16*gen.uniform(-1, 1, x.shape)
    mist = np.clip(.52 + noise(6,9) + .24*cracks + noise(62,68)*.38, 0, 1)
    lichen = np.clip(.05+noise(11,22)+noise(84,71)*.56+.42*cracks-.68,0,1)
    tile[:,:,:3] = (relief[:,:,None]*[118, 93, 66] + mist[:,:,None]*[-9, 9, 4]
                    + lichen[:,:,None]*[82, 96, 65])
    tile[:,:,3] = 1


def hanging():
    # Pollard willow: the attachment is at the top of the texture.
    for j in range(13):
        reach = (j/12-.5)*391 + uniform(-18,18)
        length = uniform(308, 480) - abs(reach)*.26
        bend = uniform(-28, 28)
        x, y = 256, 7
        lum = .65 + .4*j/12
        for i in range(1, 35):
            t = i/34
            nx = 256 + reach*(1 - (1-t)**3.5) + bend*sin(t*5)
            ny = 7 + length*t**1.24
            stroke(x, y, nx-x, ny-y, 2.4-t*1.6, [109, 106, 44])
            for side in [-1, 1]:
                a = side * uniform(.13, 1.18)
                length_leaf = uniform(14,36)*(1-.23*t)
                shade = lum * uniform(.76,1.21)
                hue = np.array(rng.choice([[159,177,63],[167,183,66],[144,161,58],[129,158,59],[177,176,74]]))*shade
                s = uniform(0,.81)
                if rng.random() > .08:
                    stroke(x+(nx-x)*s, y+(ny-y)*s, sin(a)*length_leaf + (nx-x)*.46,
                           cos(a)*length_leaf, uniform(2.1,4.4), hue, True)
            x,y = nx,ny


def spray(kind):
    # Branchlets on the same geometry can carry spring foliage, blossoms or needles.
    for j in range(10):
        reach = uniform(-180,180)
        height = uniform(220,424) - abs(reach)*.28
        x,y = 256, 508
        for i in range(1, 8):
            t = i/7
            nx = 256 + reach*t**.78 + uniform(-13,13)
            ny = 508 - height*t + uniform(-13,13)
            stroke(x, y, nx-x, ny-y, 5.5 - t*4, [91, 69, 49])
            x,y = nx,ny
            if i == 1:
                continue
            for k in [-1, 1]:
                angle = k * uniform(.32, 1.25)
                length = uniform(52,94)
                dx, dy = length*sin(angle), -length*cos(angle)
                stroke(x, y, dx, dy, 2, [113,85,49])
                for index in range(11 if kind == "pine" else 5):
                    u = (1+index)/(11 if kind == "pine" else 5)
                    px,py = x+dx*u, y+dy*u
                    slant = (angle + (-1)**index*uniform(.4,1.45))
                    if kind == "peach" and rng.random() < .75:
                        tint = rng.choice([[251,207,194],[255,225,216],[242,149,137],[249,174,170],[235,118,130]])
                        flower(px, py, uniform(5,13), tint, [200,89,57])
                    else:
                        pine = kind == "pine"
                        s = uniform(13, 38)
                        color = [87,122,83] if pine else [124,153,65]
                        shade = uniform(.63, 1.29)
                        stroke(px,py, s*sin(slant), -s*cos(slant), uniform(1.1,3) if pine else uniform(5,12),
                               np.array(color)*shade, True)


def meadow(kind):
    # Thin blades grouped in tufts. Avoid clipped lines at the atlas borders,
    # especially the straight sides responsible for rectangular silhouettes.
    wheat = kind == 'wheat'
    for j in range(61 if wheat else 53):
        x,y = uniform(96,416), 514
        outward = (x-256)/160
        offset = outward*uniform(16,59) + uniform(-72,72)
        height = uniform(342,432) if wheat else uniform(147,444)*(1-abs(outward)*.33)
        col = rng.choice(([126,151,74],[113,134,66],[150,162,78],[134,150,84],[169,165,99]))
        if wheat:
            col = [141,159,82]
        col = np.array(col)*uniform(.73,1.10)
        width = uniform(2.3,5.2)
        for i in range(1,10):
            t = i/9
            dx = offset*(2*i-1)/81
            dy = -height/9
            tone = .69+.38*t
            stroke(x,y,dx,dy,width*(1-.91*t),col*tone)
            if i in (2,5):
                stroke(x,y,uniform(-75,75),uniform(-112,-54),uniform(2,5),col*tone,True)
            x,y = x+dx,y+dy
        if rng.random() < (.49 if wheat else .031):
            for k in range(7):
                stroke(x+dx*k/6,y-k*5,dx*.24+5*(-1)**k,-14,2.6,[168,170,93],True)

def png_chunk(tag, body):
    return struct.pack('>I', len(body)) + tag + body + struct.pack('>I', zlib.crc32(tag + body))


def bake(path):
    global tile
    atlas = np.zeros((SIZE*2, SIZE*4, 4), dtype=np.uint8)
    for i, layer in enumerate(["bark", "willow", "elm", "peach", "pine", "grass", "flowers", "wheat"]):
        tile = np.zeros((SIZE, SIZE, 4), dtype=np.float32)
        if i == 0:
            bark()
        elif i == 1:
            hanging()
        elif i <= 4:
            spray(layer)
        else:
            meadow(layer)
        rgb = tile[:,:,:3]
        alpha = tile[:,:,3:4]
        rgb /= np.maximum(alpha, .00001)
        # Prevent black halos from bilinear filtering or mip levels at grazing angles.
        mask = alpha[:,:,0] > .01
        for _ in range(5):
            for axis in (0,1):
                for direction in (-1,1):
                    dst = np.roll(mask, direction, axis) & ~mask
                    rgb[dst] = np.roll(rgb, direction, axis)[dst]
                    mask |= dst
        rgb[~mask] = rgb[mask].mean(axis=0)
        alpha *= 255
        x,y = i%4*SIZE,i//4*SIZE
        atlas[y:y+SIZE,x:x+SIZE] = np.clip(tile,0,255).astype(np.uint8)
    h,w,_ = atlas.shape
    png = b'\x89PNG\r\n\x1a\n' + png_chunk(b'IHDR',struct.pack('>IIBBBBB',w,h,8,6,0,0,0))
    raw = b''.join(b'\0' + row.tobytes() for row in atlas)
    path.write_bytes(png + png_chunk(b'IDAT', zlib.compress(raw, 9)) + png_chunk(b'IEND',b''))
