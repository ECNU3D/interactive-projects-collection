"""Take the makeup off the face plate and quieten its colour.

    python blender/albedo_grade.py

Reads blender/wukong-albedo-source.png, writes blender/wukong-albedo.png.
The features stay where they are, so the mesh in simian.py still lines up.
- The red shadow around both eyes and toward the temples moves to the hue
  of the surrounding skin and keeps its depth. Brows and lashes keep their value.
- The pink lips become a muted brown rose, a little darker.
- Skin and fur lose some saturation. The fur stays golden.
"""
from pathlib import Path

import numpy as np
from PIL import Image

root = Path(__file__).resolve().parent
rgb = np.asarray(Image.open(root/'wukong-albedo-source.png').convert('RGB')).astype(np.float32)/255
n = rgb.shape[0]
y, x = np.mgrid[0:n, 0:n].astype(np.float32)


def to_hsv(c):
    r, g, b = c[..., 0], c[..., 1], c[..., 2]
    v = c.max(-1)
    d = v-c.min(-1)
    s = np.where(v > 0, d/np.maximum(v, 1e-6), 0)
    safe = np.maximum(d, 1e-6)
    h = np.where(v == r, (g-b)/safe % 6, np.where(v == g, (b-r)/safe+2, (r-g)/safe+4))/6
    return np.where(d > 0, h, 0), s, v


def to_rgb(h, s, v):
    i = np.floor(h*6) % 6
    f = h*6-np.floor(h*6)
    p, q, t = v*(1-s), v*(1-f*s), v*(1-(1-f)*s)
    choices = [(v, t, p), (q, v, p), (p, v, t), (p, q, v), (t, p, v), (v, p, q)]
    out = np.zeros(h.shape+(3,), np.float32)
    for k, (r, g, b) in enumerate(choices):
        m = i == k
        out[m] = np.stack([r[m], g[m], b[m]], -1)
    return out


def ellipse(cx, cy, rx, ry):
    return np.exp(-((x-cx)/rx)**2-((y-cy)/ry)**2)


h, s, v = to_hsv(rgb)
# Signed hue, so that pink just below 360 degrees sits next to red at 0.
h = np.where(h > .5, h-1, h)
# Eye shadow: both sockets and a tail toward each temple.
eyes = np.zeros_like(x)
for cx, tail in ((389, -1), (865, 1)):
    eyes = np.maximum(eyes, ellipse(cx, 438, 175, 92))
    eyes = np.maximum(eyes, ellipse(cx+tail*150, 425, 95, 70))
red = np.clip((.072-np.abs(h-.045))/.04, 0, 1)*np.clip((s-.45)/.15, 0, 1)
w = eyes*red
# Shadows in skin stay saturated: only the hue moves, from red to warm brown.
h = h+(.058-h)*w*.85
s = s+(np.minimum(s, .7)-s)*w
v = v+(np.maximum(v, .7)-v)*w*.2
# Lips.
lips = ellipse(627, 960, 222, 58)*np.clip((.06-h)/.04, 0, 1)
h = h+(.046-h)*lips
s = s-(s-.54)*lips*.8
v = v*(1-.16*lips)
# Overall colour: quieter skin, golden but less orange fur.
s = s*.86
out = to_rgb(h % 1, np.clip(s, 0, 1), np.clip(v, 0, 1))
Image.fromarray((np.clip(out, 0, 1)*255+.5).astype(np.uint8)).save(root/'wukong-albedo.png')
print('wrote', root/'wukong-albedo.png')
