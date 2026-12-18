"""Read the delivered B08 clip at 60 Hz. Requires NumPy and SciPy."""
import base64
import gzip
import json
from pathlib import Path
import struct

import numpy as np
from scipy.spatial import ConvexHull

from check_b08_arms import read_clip


def check(folder):
    for name in ('change', 'normal', 'super'):
        src = folder / (name + '.glb')
        mirror = src.with_suffix('.js').read_text(encoding='ascii').split('"')[-2]
        payload = src.read_bytes()
        assert payload == gzip.decompress(base64.b64decode(mirror)), src
        if name != 'change':
            static = json.loads(payload[20:20 + struct.unpack_from('<I', payload, 12)[0]])
            irises = [m['name'] for m in static['meshes']
                      if any(static['materials'][p['material']]['name'] == 'K15 | Pupil'
                             for p in m['primitives'])]
            assert len(irises) == 2 and all(any('Pupil.' + s in k for k in irises)
                                            for s in ('L', 'R')), (src, irises)
    path = folder / 'change.glb'
    data = path.read_bytes()
    doc = json.loads(data[20:20 + struct.unpack_from('<I', data, 12)[0]])
    extra = doc['scenes'][0]['extras']
    times, names, _, world, _, matrices, mesh = read_clip(path)
    assert world.shape[1] == 95 and len(extra['chapters']) == 13

    # An iris retracted into the shell can be invisible despite a valid skin.
    for side in ('L', 'R'):
        key = 'Pupil.' + side
        assert len(mesh[key]) > 0
        np.testing.assert_allclose(matrices[:, names[key]], matrices[:, names['Frame']],
                                   rtol=0, atol=1e-5, err_msg=key)
    print('Both pupils follow the chest at all %d samples' % len(times))

    def interpolate(key):
        a = np.asarray(extra[key])
        return np.array([np.interp(times, a[:, 0], c) for c in a[:, 1:].T]).T

    centre, height, diameter, _ = interpolate('cameraPath').T
    width = interpolate('widthPath')
    angles = np.arange(width.shape[1]) * np.pi / width.shape[1]
    axes = np.array([np.cos(angles), -np.sin(angles)])
    lowest = np.full(len(times), np.inf)
    farthest = np.zeros_like(width)
    top = np.zeros_like(times)
    radius = np.zeros_like(times)
    foot = {}
    for idx, node in enumerate(doc['skins'][0]['joints']):
        name = doc['nodes'][node]['name']
        verts = np.unique(mesh[name], axis=0)
        if not len(verts):
            continue
        verts = verts[ConvexHull(verts, qhull_options='QJ').vertices]
        mat = matrices[:, idx]
        points = verts @ mat[:, :3, :3].transpose(0, 2, 1) + mat[:, None, :3, 3]
        h = points[:, :, 1]
        lower = h.min(axis=1)
        if name.startswith('Leg.Foot.'):
            foot[name] = lower
        lowest = np.minimum(lowest, lower)
        top = np.maximum(top, abs(h - centre[:, None]).max(axis=1))
        horiz = points[:, :, ::2]
        radius = np.maximum(radius, np.linalg.norm(horiz, axis=2).max(axis=1))
        # Use one azimuth at a time to keep memory almost constant.
        for j, (x, z) in enumerate(axes.T):
            span = np.abs(x * horiz[:, :, 0] + z * horiz[:, :, 1]).max(axis=1)
            farthest[:, j] = np.maximum(farthest[:, j], span)

    extent = max((2 * .86 * top / height).max(), (2 * .91 * radius / diameter).max(),
                 (2 * .91 * farthest / width).max())
    print('Max projected fraction %.4f, floor %.3f mm' % (extent, lowest.min() * 1000))
    assert extent < 1 and lowest.min() > -.001
    assert np.max(np.abs(np.minimum(foot['Leg.Foot.L'], foot['Leg.Foot.R']))) < .001
    for side, t in (('R', 5.15), ('L', 6.63)):
        airborne = foot['Leg.Foot.' + side]
        assert airborne[np.argmin(abs(times - t))] > .2
    delta = world[1::2, :, :3, 3] - .5 * (world[:-2:2, :, :3, 3] + world[2::2, :, :3, 3])
    deviation = np.linalg.norm(delta, axis=2).max()
    print('Interpolated pivot deviation %.3f mm' % (deviation * 1000))
    assert deviation < .01
    print('PASS — offline mirrors, framing, foot contact and leg order')


if __name__ == '__main__':
    check(Path(__file__).resolve().parents[2] / 'review/b08/models')

