"""Bake original periodic material channels. Offline only, requires numpy, scipy, pillow."""
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates, gaussian_filter

DEST = Path(__file__).resolve().parents[1] / 'public' / 'textures'
DEST.mkdir(exist_ok=True, parents=True)
N = 1024
rng = np.random.default_rng(81901)
y, x = np.indices((N, N), dtype='f') / N


def noise(n, m=None, u=x, v=y):
    m = m or n
    grid = rng.standard_normal((m, n)).astype('f')
    return map_coordinates(grid, (v*m, u*n), mode='grid-wrap', order=3)


def bake(name, channels, quality=91):
    a = np.stack(channels, axis=2) if isinstance(channels, tuple) else channels
    Image.fromarray(np.clip(a, 0, 255).astype('uint8')).save(DEST / (name+'.jpg'), quality=quality, subsampling=0, optimize=True)


def relief(name, height, rough):
    a, b = (np.roll(height, -1, axis=k)-np.roll(height, 1, axis=k) for k in [1, 0])
    s = 125 / np.sqrt(a*a+b*b+1)
    bake(name, (127.5-a*s, 127.5+b*s, 127.5+s), 94)
    if rough is not None:
        bake(name+'-r', rough)


# Variegated cut quartz, embedded mineral veins and staggered slab edges.
g = noise(4)*.52 + noise(9)*.24 + noise(18)*.15 + noise(42)*.09
fine = noise(85)*.5 + noise(218)*.38 + noise(453)*.25 + noise(750)*.28
pits = np.clip(-fine*2.1-2.5, 0, 1)
vein = np.abs(g + noise(6, 18)*.13 + fine*.022)
mineral = np.exp(-vein*23) * (1+.35*g)
jade = 196 + 9*g + 6*fine - 14*mineral - 13*pits
bake('jade', (jade*1.04, jade*1.03, jade))
row = (y*8).astype(int)
col = x*4 + .5*(row%2)
variation = rng.standard_normal((8, 4))[row, col.astype(int)%4]
edge = np.minimum(np.abs(col-np.rint(col))*N/4, np.abs(y*8-np.rint(y*8))*N/8)
edge += .26*fine - .65*pits
joint = np.clip((edge-.45)/2.7, 0, 1)
ao = .44 + .46*joint + .1*np.clip(edge/10, 0, 1)
stone = (jade-18+variation*10 + 4*noise(31))*ao
bake('slabs', (stone*.945, stone*.98, stone))
relief('slabs-n', .045*fine + .13*g - .09*pits + joint*.72 - mineral*.025, 132 + fine*19 + 14*g + 60*(1-joint) + variation*6)
# Lacquer on longitudinal timber. Thin streaks show through the colour.
grain = noise(74, 3, x+.012*g) + .55*noise(200, 8, x+.009*g) + .2*fine
bake('timber', 214+grain*12+9*g)
relief('waves', .62*noise(10, 24)+.18*noise(22, 50)+.09*noise(51, 94)+.028*noise(100, 184), None)

# Periodic cloud density, optical depth through the top and forward scattered edge.
# Summed optical thickness follows a shallow light ray, evaluated once offline.
u = x + .019*noise(6) + .008*noise(21) + .003*noise(53)
v = y + .018*noise(7) + .007*noise(23) + .003*noise(61)
f = sum(noise(2**i, None, u, v)*(.57**(i-2)) for i in range(2, 10))
height = np.clip(.48+.23*f+.1*np.abs(noise(15,None,u,v)), 0, 1)
shade = np.zeros_like(f)
for i in range(1, 45):
    offset = int(i**1.32)
    depth = np.roll(height, (-offset, -offset), (0, 1)) - height - .0022*offset
    shade += np.clip(depth*18, 0, 1)*.058
sun = np.exp(-shade)
bake('clouds', (height*255, sun*215+26, (g*.26+.5)*255), 95)

