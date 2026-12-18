"""Validate delivered cast GLBs. Example: python blender/tests/check_cast.py b03 dk tj
Needs NumPy and SciPy. Use --motion-only during motion editing.
"""
import argparse
import base64
import gzip
import json
import struct
from pathlib import Path

import numpy as np
from scipy.spatial import ConvexHull, cKDTree
from scipy.spatial.transform import Rotation

from check_b08_arms import read_clip

ROOT = Path(__file__).resolve().parents[2] / 'review'
CODES = 'b03 b06 b07 b09 b10 dk tj ref arena sup ap717 work earth sky sea'.split()


def asset(path):
    data = path.read_bytes()
    magic, version, size, length, kind = struct.unpack_from('<4sIII4s', data)
    assert magic == b'glTF' and version == 2 and size == len(data) and kind == b'JSON', path
    script = path.with_suffix('.js').read_text('ascii').split('"')[-2]
    assert gzip.decompress(base64.b64decode(script, validate=True)) == data, path
    doc = json.loads(data[20:20+length])
    assert len(doc['meshes']) and len(doc['materials'])
    return doc, memoryview(data)[28+length:]


def still_geometry(path):
    """World-space vertices, including matrices and TRS used by Blender's exporter."""
    doc, data = asset(path)

    def mesh(node, parent):
        item = doc['nodes'][node]
        if 'matrix' in item:
            mat = np.array(item['matrix']).reshape((4, 4)).T
        else:
            mat = np.eye(4)
            q = Rotation.from_quat(item.get('rotation', [0, 0, 0, 1]))
            mat[:3, :3] = q.as_matrix() * np.asarray(item.get('scale', [1, 1, 1]))
            mat[:3, 3] = item.get('translation', [0, 0, 0])
        m = parent @ mat
        if 'mesh' in item:
            for p in doc['meshes'][item['mesh']]['primitives']:
                a = doc['accessors'][p['attributes']['POSITION']]
                b = doc['bufferViews'][a['bufferView']]
                assert a['componentType'] == 5126 and a['type'] == 'VEC3'
                v = np.ndarray((a['count'], 3), '<f4', data,
                               b.get('byteOffset', 0) + a.get('byteOffset', 0),
                               strides=(b.get('byteStride', 12), 4))
                yield v @ m[:3, :3].T + m[:3, 3]
        for k in item.get('children', []):
            yield from mesh(k, m)

    points = np.vstack([v for node in doc['scenes'][doc.get('scene', 0)]['nodes']
                        for v in mesh(node, np.eye(4))])
    assert np.isfinite(points).all() and len(points) > 1000, path
    return points


def visibility(tri, matrices, names, angle=0., tilt=6.):
    """Sample an orthographic depth buffer. Return visible cell counts by joint."""
    a, p = np.deg2rad([angle, tilt])
    ca, sa, cp, sp = np.cos(a), np.sin(a), np.cos(p), np.sin(p)
    view = np.array([[ca, 0, -sa], [-sa*sp, cp, -ca*sp], [sa*cp, sp, ca*cp]])
    points, labels = [], []
    for k, faces in tri.items():
        if not len(faces):
            continue
        m = matrices[names[k]]
        if np.linalg.norm(m[:3, 0]) < .007:
            continue
        points.append((faces.reshape(-1, 3) @ m[:3, :3].T + m[:3, 3]) @ view.T)
        labels.extend([names[k]] * len(faces))
    xyz, labels = np.vstack(points).astype('f').reshape(-1, 3, 3), np.asarray(labels)
    # Only evaluate the scan lines and columns in each triangle's bounding box.
    low = xyz[:, :, :2].min(axis=(0, 1))
    high = xyz[:, :, :2].max(axis=(0, 1))
    scale = 150 / max(high - low)
    xyz[:, :, :2] = (xyz[:, :, :2] - low) * scale + .5
    lo = np.ceil(xyz[:, :, :2].min(axis=1)).astype('i')
    hi = np.floor(xyz[:, :, :2].max(axis=1)).astype('i')
    use = np.all(hi >= lo, axis=1)
    lo, hi, xyz, labels = (q[use] for q in (lo, hi, xyz, labels))
    score = np.zeros(len(names), int)
    for j in range(151):
        ids = np.where((j >= lo[:, 1]) & (j <= hi[:, 1]))[0]
        if not len(ids):
            continue
        n = hi[ids, 0] - lo[ids, 0] + 1
        ix = np.repeat(ids, n)
        x = np.arange(len(ix)) + np.repeat(lo[ids, 0] - np.cumsum(n) + n, n)
        a, b, c = xyz[ix].transpose(1, 0, 2)
        u, v = b-a, c-a
        dx, dy = x-a[:, 0], j-a[:, 1]
        det = u[:, 0]*v[:, 1] - u[:, 1]*v[:, 0]
        with np.errstate(divide='ignore', invalid='ignore'):
            s = (dx*v[:, 1]-dy*v[:, 0]) / det
            t = (dy*u[:, 0]-dx*u[:, 1]) / det
            z = a[:, 2] + s*u[:, 2] + t*v[:, 2]
            hits = (s >= 0) & (t >= 0) & (s+t <= 1)
        buffer = np.full(151, -np.inf)
        np.maximum.at(buffer, x[hits], z[hits])
        winners = hits & (buffer[x] == z)
        np.add.at(score, labels[ix[winners]], 1)
    return {name: int(score[i]) for name, i in names.items() if score[i]}


def check(code, motion_only=False):
    folder = ROOT / code / 'models'
    path = folder / 'change.glb'
    doc, _ = asset(path)
    extra = doc['scenes'][0]['extras']
    chapter_file = (folder / 'chapters.js').read_text(encoding='utf8').split('=', 1)[1].strip().rstrip(';')
    chapters = extra['chapters']
    assert chapters == json.loads(chapter_file) and chapters[0][0] == 0 and chapters[-1][0] < 10
    assert all(y[0] > x[0] for x, y in zip(chapters, chapters[1:]))
    tri = {doc['nodes'][i]['name']: None for i in doc['skins'][0]['joints']}
    time, idx, _, world, inverse, mat, mesh = read_clip(path, split_hood=False, triangles=tri)
    assert len(time) == 601 and len(idx) == len(tri)
    assert np.isfinite(mat).all() and np.all(np.linalg.det(mat[:, :, :3, :3]) > 0)
    sizes = np.linalg.norm(world[:, :, :3, 0], axis=2)
    directions = world[:, :, :3, :3] / sizes[:, :, None, None]
    assert np.max(abs(directions.transpose(0, 1, 3, 2) @ directions - np.eye(3))) < .0001
    positions = world[:, :, :3, 3]
    # The web viewer draws a secondary rig overlay using bone tail and active range.
    for i, node_id in enumerate(doc['skins'][0]['joints']):
        joint = doc['nodes'][node_id]
        overlay = joint['extras']
        assert len(overlay['tail']) == 3 and np.isfinite(overlay['tail']).all()
        frames = np.flatnonzero(sizes[::2, i] > .048)
        limits = frames[[0, -1]] / 30 if len(frames) else [-1., -1.]
        assert np.allclose(overlay['active'], limits), (joint['name'], 'overlay timing')

    def sample(key):
        a = np.array(extra[key])
        assert np.isfinite(a).all() and np.allclose(a[:, 0], time[::2], atol=.00001)
        return np.array([np.interp(time, a[:, 0], column) for column in a.T[1:]])

    center, height, diameter, ground = sample('cameraPath')
    widths = sample('widthPath')
    assert sample('heroPath').shape == (2, 601) and len(widths) == 18
    # Mirror airFraming in review/engine/motion.js.
    weights = np.maximum(0, 1 - np.abs(np.subtract.outer(time[::2], time[::2])) / .19)
    lift = (weights @ ground[::2].clip(0)) / weights.sum(axis=1)
    q = np.clip(lift / (.16*height[::2]), 0, 1)
    offset = np.interp(time, time[::2], .055 * height[::2] * q*q*(3-2*q))
    center -= offset
    height += offset
    assert min(height.min(), diameter.min(), widths.min()) > 0

    low = np.full(len(time), 100.)
    high = -low.copy()
    screen, speed = 0., (0., '', 0)
    # A convex hull suffices for extrema of projection, displacement and height.
    for k, vertices in mesh.items():
        if not len(vertices):
            continue
        v = np.unique(vertices, axis=0)
        hull = v[ConvexHull(v, qhull_options='QJ').vertices]
        m = mat[:, idx[k]]
        xyz = hull @ m[:, :3, :3].transpose(0, 2, 1) + m[:, None, :3, 3]
        active = sizes[:, idx[k]] >= .007
        x, y, z = xyz.transpose(2, 0, 1)
        low = np.minimum(low, np.where(active, y.min(1), np.inf))
        high = np.maximum(high, np.where(active, y.max(1), -np.inf))
        delta = np.sqrt(np.sum(np.diff(xyz, axis=0)**2, axis=2)).max(axis=1)
        delta[~active[1:] | ~active[:-1]] = 0
        speed = max(speed, (float(delta.max()), k, int(delta.argmax())))
        radial = np.sqrt(x*x+z*z).max(axis=1)
        screen = max(screen, float((1.82 * radial / diameter)[active].max(initial=0.)))
        for a, w in enumerate(widths):
            r = a*np.pi / len(widths)
            span = abs(x*np.cos(r)-z*np.sin(r)).max(axis=1)
            screen = max(screen, float((1.82 * span / w)[active].max(initial=0.)))
    screen = max(screen, float(np.max(1.72 * np.maximum(high-center, center-low) / height)))
    # Adjacent half-frame movement must stay below a generous limit for fast spins.
    print(f'{code:5} {len(idx):3} bones | screen {screen:.3f} | floor {low.min()*1000:.2f}..'
          f'{low.max()*1000:.2f} mm | largest half-step {speed[0]*1000:.2f} mm '
          f'{speed[1]} at {speed[2]/60:.3f}s', flush=True)
    assert screen < 1 and np.min(high-low) > .15, (code, screen)
    assert low.min() > -.006, (code, 'floor', time[low.argmin()], low.min())
    gap = abs(low[::2]-ground[::2])
    assert gap.max() < .006, (code, 'ground offset', time[2*gap.argmax()], gap.max())
    assert speed[0] < .25, (code, 'abrupt motion', speed)
    assert speed[0] > .0002, (code, 'frozen animation')
    # Catch a sudden reversal or one-frame position spike independently of speed.
    jerk = np.linalg.norm(np.diff(positions, n=2, axis=0), axis=2)
    jerk[np.minimum.reduce([sizes[:-2], sizes[1:-1], sizes[2:]]) < .007] = 0.
    i, j = np.unravel_index(jerk.argmax(), jerk.shape)
    assert jerk[i, j] < .065, (code, 'pivot instability', time[i+1], list(idx)[j], jerk[i, j])
    if code in ('b03', 'b06', 'b07', 'b09'):
        assert low.max() > .12 and max(abs(low[0]), abs(low[-1])) < .002

    def points(frame):
        return np.vstack([v @ m[:3, :3].T + m[:3, 3] for k, v in mesh.items()
                          if len(v) and sizes[frame, idx[k]] >= .007 for m in [mat[frame, idx[k]]]])

    if not motion_only:
        stills = {'normal': 0, 'super': 600}
        if code in ('b03', 'b06'):
            stills['extra'] = 306 if code == 'b03' else 196
        # Match both static and skinned geometry in 26 support directions.
        axes = np.indices((3, 3, 3)).reshape((3, -1)) - 1
        for name, f in stills.items():
            static = still_geometry(folder / (name + '.glb'))
            delta = abs((points(f) @ axes).max(0) - (static @ axes).max(0))
            assert delta.max() < .001, (name, 'inconsistent silhouette', delta.max())

    def visible(f, parts, angle=0., tilt=6.):
        scores = visibility(tri, mat[f], idx, angle, tilt)
        assert scores and sum(scores.values()) > 220, (f / 60, 'nearly invisible pose', scores)
        for part in parts.split():
            assert scores.get(part, 0) >= 3, (f/60, part, scores)

    def moves(part, distance):
        p = positions[:, idx[part]]
        assert np.linalg.norm(p - p[0], axis=1).max() > distance, part

    def turns(part, degrees):
        r = directions[:, idx[part]]
        cosines = (np.trace(r @ r[0].T, axis1=1, axis2=2) - 1) * .5
        assert cosines.min() < np.cos(np.radians(degrees)), part

    # Reflect paired surfaces in both held poses to catch a reversed wrist or thumb.
    hands = {'b03': 'Rider Wing', 'b06': 'HookA HookB Hand Shield', 'b07': 'Palm Digits',
             'b09': 'Cuff Hand', 'b10': 'Hand Finger0 Finger1 Finger2 Finger3',
             'ap717': 'Hand Finger0 Finger1 Finger2 Finger3', 'ref': 'Hand Digit0 Digit1 Digit2 Digit3',
             'tj': 'Shoulder Elbow Hand', 'dk': 'Wrist Claw Thumb Finger'}
    for part in hands.get(code, '').split():
        other = {'HookA': 'HookB', 'HookB': 'HookA'}.get(part, part)
        left, right = part + '.L', other + '.R'
        for f in (0, 600):
            def surface(k):
                m = mat[f, idx[k]]
                return mesh[k] @ m[:3, :3].T + m[:3, 3]
            assert abs(sizes[f, idx[left]] - sizes[f, idx[right]]) < .001
            if sizes[f, idx[left]] < .02:
                continue
            a, b = surface(left), surface(right) * [-1, 1, 1]
            mismatch = max(cKDTree(p).query(q)[0].max() for p, q in [(a, b), (b, a)])
            assert mismatch < .006, (code, f/60, part, 'mirror mismatch', mismatch)

    if code == 'b03':
        visible(0, 'Pupil.L Pupil.R Chassis')
        visible(306, 'Pupil.L Pupil.R Wing.L Wing.R', 27, 27)
        visible(600, 'Rider Rider.L Rider.R Eye.L Eye.R')
        visible(504, 'Pupil.L Pupil.R Rider Wing.L Wing.R', 25, 28)
        # In the latched pose the shrouds tuck below the crest (tt-8).
        for k in ('Eye.L', 'Eye.R'):
            m = mat[-1, idx[k]]
            cap = np.max(mesh[k] @ m[1, :3] + m[1, 3])
            assert high[-1] - .21 < cap < high[-1] - .04, (k, 'pack elevation', cap)
            assert directions[-1, idx[k], 1, 2] > .97, (k, 'optics should face up')
        turns('Chassis', 86)
        assert sizes[0, idx['Rider']] < .007 and sizes[-1, idx['Rider']] > .98
    elif code == 'b06':
        visible(0, 'Mask Shield.R Shield.L')
        visible(196, 'Shield.L', 83)
        visible(600, 'Head Chest Hand.L Hand.R')
        turns('Axle', 170)
    elif code == 'b07':
        visible(87, 'Tad.L Tad.R Frog', 0, 21)
        visible(600, 'Head Boot.L Boot.R')
        turns('Hull', 170)
    elif code == 'b09':
        visible(0, 'Shark Jaw')
        visible(600, 'Diver Chest')
        turns('Boot.L', 167)
        moves('Tail', .30)
    elif code in ('b10', 'ap717'):
        visible(0, 'Head Body Hand.R Hand.L')
        moves('Hand.R', .31)
        if code == 'b10':
            turns('Wing.L', 20)
    elif code == 'dk':
        visible(0, 'Cockpit Goggles Claw.L Claw.R')
        visible(486, 'Pilot')
        visible(600, 'Helmet Roller.L Roller.R')
        turns('Door.R', 85)
        moves('Body', .62)
        turns('Body', 170)
        turns('Track.L', 170)
        moves('Track.L', 1.7)
        turns('Goggles', 37)
        turns('Claw.L', 78)
        turns('Door.L', 90)
    elif code == 'tj':
        visible(0, 'Canopy Foil.L Foil.R')
        visible(600, 'Mask Elbow.L Elbow.R Canopy Foil.R Foil.L')
        for name in ('Canopy','Foil.L','Foil.R'):
            assert np.allclose(sizes[:,idx[name]],1,atol=.0001),name
        turns('Canopy', 170)
    elif code == 'work':
        visible(0, 'Grip Fore.L Fore.R Helmet')
        moves('Grip', .19)
        turns('Grip', 65)
        # Both wrist tips should stay pinned to the shovel, even at half-frames.
        grip = idx['Grip']
        for k in ['Fore.L', 'Fore.R']:
            fore = idx[k]
            point = -inverse[grip, :3, 3] + [.306 * np.sign(-inverse[fore, 0, 3]), 0, 0]
            delta = (mat[:, fore]-mat[:, grip]) @ np.r_[point, 1]
            assert np.linalg.norm(delta, axis=1).max() < .001, ('loose grip', k)
    elif code == 'ref':
        visible(0, 'Head Counter.L Counter.R')
        for suffix in ['.L', '.R']:
            turns('Counter'+suffix, 165)
        for k in idx:
            if k.endswith('.Blue'):
                assert sizes[0, idx[k]] > .99 and sizes[-1, idx[k]] < .007
                red = sizes[:, idx[k[:-5]+'.Red']]
                assert red[-1] > .99 and red[0] < .007
                assert np.maximum(red, sizes[:, idx[k]]).min() > .97, k
    elif code == 'sup':
        visible(0, 'Pupil.L Pupil.R Wheel')
        turns('Wheel', 169)
        turns('Strut', 19)
    elif code == 'arena':
        visible(600, 'Blue.Piston Red.Piston Black.Piston Silver.Piston', 19, 43)
        for x in ['Blue', 'Red', 'Black', 'Silver']:
            moves(x+'.Piston', .14)
            for s in ['.L', '.R']:
                turns(x+s, 54)
    else:
        # Auxiliary machines can have different fittings on either side.
        if code in ('earth', 'sky', 'sea'):
            expected = {'Head', 'Trunk'}
            for root in ('Arm', 'Fore', 'Hand', 'Leg', 'Boot'):
                expected.update({root+'.L', root+'.R'})
            assert expected.issubset(idx), (code, 'missing rig parts', expected-set(idx))
        visible(0, '')
        visible(600, '')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('codes', nargs='*', type=str.lower, default=CODES)
    parser.add_argument('--motion-only', action='store_true', help='Skip static exports')
    args = parser.parse_args()
    failures = []
    for code in args.codes:
        try:
            check(code, args.motion_only)
        except (AssertionError, OSError, KeyError):
            import traceback
            traceback.print_exc()
            failures.append(code)
    if failures:
        raise SystemExit('FAILED: ' + ', '.join(failures))
    print('PASS - sampled 301 frames and 300 intermediate poses per clip')

