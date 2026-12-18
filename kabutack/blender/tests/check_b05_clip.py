"""Regress the exported Spydon clip at keys and half-keys. Needs NumPy and SciPy."""
import argparse
import base64
import gzip
import json
from pathlib import Path
import struct

import numpy as np
from scipy.spatial import ConvexHull, cKDTree

from check_b08_arms import read_clip


def load(path):
    data = path.read_bytes()
    magic, version, length, header, kind = struct.unpack_from('<4sIII4s', data)
    assert magic == b'glTF' and version == 2 and length == len(data) and kind == b'JSON'
    offline = path.with_suffix('.js').read_text(encoding='ascii').split('"')[-2]
    assert data == gzip.decompress(base64.b64decode(offline, validate=True)), path
    return json.loads(data[20:20 + header]), memoryview(data)[28 + header:]


def stills(folder):
    for mode in ('normal', 'super'):
        doc, _ = load(folder / (mode + '.glb'))
        names = [m['name'] for m in doc['nodes']]
        features = {'Optic / black pupil': 2, 'Optic / white glint': 2,
                    'Forehead / jewel': 1, 'Mouth / fang': 2, 'Web / curled gold tip': 4,
                    'Badge / central key': 1, 'Badge / upper eye': 2}
        helmet = {'Sight / ruby wraparound': 2, 'Crest / seamless wishbone': 1,
                  'Crest / outer tine': 2, 'Muzzle / folded louvre': 6}
        features.update({k: v if mode == 'super' else 0 for k, v in helmet.items()})
        for name, count in features.items():
            actual = sum(name in n for n in names)
            assert actual == count, (mode, name, actual, count)


def check_front(doc, blob, matrices):
    """Orthographic rays against the delivered triangles catch recessed or occluded eyes."""
    def read(i):
        a = doc['accessors'][i]
        view = doc['bufferViews'][a['bufferView']]
        dtype = {5121: 'u1', 5123: '<u2', 5125: '<u4', 5126: '<f4'}[a['componentType']]
        offset = view.get('byteOffset', 0) + a.get('byteOffset', 0)
        size = {'VEC3': 3, 'VEC4': 4, 'SCALAR': 1}[a['type']]
        return np.frombuffer(blob, dtype, a['count'] * size, offset).reshape(-1, size)

    for f, tests in [(0, [(75, 1330, 'K15'), (122, 1340, 'K07'), (34, 1157, 'S04'),
                           (7, 1456, 'S07')]),
                     (-1, [(51, 1922, 'S06'), (73, 1986, 'S01'),
                            (80, 1193, 'K05'), (10, 1081, 'K05')])]:
        rays = [(s * x / 1000, y / 1000, material) for x, y, material in tests for s in (-1, 1)]
        hits = [(-np.inf, '')] * len(rays)
        for primitive in doc['meshes'][0]['primitives']:
            attrs = primitive['attributes']
            joints = read(attrs['JOINTS_0'])[:, 0]
            m = matrices[f, joints]
            xyz = np.einsum('ijk,ik->ij', m[:, :3, :3], read(attrs['POSITION'])) + m[:, :3, 3]
            faces = read(primitive['indices']).reshape(-1, 3)
            material = doc['materials'][primitive['material']]['name'].split()[0]
            tri = xyz[faces]
            low, high = tri[:, :, :2].min(1), tri[:, :, :2].max(1)
            for i, (x, y, _) in enumerate(rays):
                near = (low[:, 0] <= x) & (x <= high[:, 0]) & (low[:, 1] <= y) & (y <= high[:, 1])
                a, b, c = tri[near].transpose(1, 0, 2)
                u, v = b - a, c - a
                det = u[:, 0] * v[:, 1] - u[:, 1] * v[:, 0]
                dx, dy = x - a[:, 0], y - a[:, 1]
                with np.errstate(divide='ignore', invalid='ignore'):
                    s = (dx * v[:, 1] - dy * v[:, 0]) / det
                    t = (dy * u[:, 0] - dx * u[:, 1]) / det
                    hit = (s >= 0) & (t >= 0) & (s + t <= 1)
                if hit.any():
                    depth = (a[hit, 2] + s[hit] * u[hit, 2] + t[hit] * v[hit, 2]).max()
                    hits[i] = max(hits[i], (depth, material))
        failures = [(ray, hit) for ray, hit in zip(rays, hits) if ray[2] != hit[1]]
        assert not failures, (f, failures)
    print('Front visibility passed for pupils, sclerae, fangs, jewel, visor, crest and badge')


def projection(times, extra, idx, mats, mesh):
    # Match airFraming in review/engine/motion.js before interpolating camera samples.
    camera = np.asarray(extra['cameraPath'], dtype=float)
    weights = np.maximum(0, 1 - abs(np.subtract.outer(camera[:, 0], camera[:, 0])) / .19)
    lift = (weights @ np.maximum(0, camera[:, 4])) / weights.sum(axis=1)
    q = np.clip(lift / (.16 * camera[:, 2]), 0, 1)
    offset = .055 * camera[:, 2] * q**2 * (3 - 2 * q)
    camera[:, 1] -= offset
    camera[:, 2] += offset

    def interpolated(path):
        a = np.asarray(path)
        assert np.allclose(a[:, 0], times[::2], atol=1e-5) and np.isfinite(a).all()
        return np.column_stack([np.interp(times, a[:, 0], column) for column in a.T[1:]])

    centre, height, diameter, _ = interpolated(camera).T
    widths = interpolated(extra['widthPath'])
    assert interpolated(extra['heroPath']).shape == (601, 2)
    assert widths.shape[1] == 18 and np.min(widths) > 0 and min(height.min(), diameter.min()) > 0
    angles = np.arange(widths.shape[1]) * np.pi / widths.shape[1]
    floor = {}
    worst = 0.
    for key, vertices in mesh.items():
        if not len(vertices):
            continue
        v = np.unique(vertices, axis=0)
        hull = v[ConvexHull(v, qhull_options='QJ').vertices]
        m = mats[:, idx[key]]
        xyz = hull @ m[:, :3, :3].transpose(0, 2, 1) + m[:, None, :3, 3]
        x, y, z = xyz.transpose(2, 0, 1)
        floor[key] = y.min(axis=1)
        # Bound the projection for every azimuth using the same 18 supports,
        # circumscribing cylinder and orthographic margins as the viewer.
        worst = max(worst, (1.72 * np.abs(y - centre[:, None]).max(axis=1) / height).max(),
                    (1.82 * np.sqrt((x*x + z*z).max(axis=1)) / diameter).max())
        for j, a in enumerate(angles):
            span = np.abs(x * np.cos(a) - z * np.sin(a)).max(axis=1)
            worst = max(worst, (1.82 * span / widths[:, j]).max())

    lowest = np.min(list(floor.values()), axis=0)
    print(f'Maximum screen fraction {worst:.4f}, lowest point {lowest.min()*1000:.4f} mm')
    assert worst < 1 and lowest.min() > -.001
    assert np.min(lowest[(times >= 1.5) & (times <= 7.5)]) > .05
    for side in ('.L', '.R'):
        assert np.max(abs(floor['Arm.Boot' + side][times <= 1.05])) < .001
        for k in ('Leg.Foot', 'Leg.Heel'):
            assert np.max(abs(floor[k + side][times >= 7.85])) < .001


def web_anchors(doc, idx, world, mats):
    """Five silk edges close the web. The sixth connects it to the trunk spool."""
    def hub(name):
        return world[:, idx[name], :3, 3]

    def tip(name):
        i = idx[name]
        node = doc['nodes'][doc['skins'][0]['joints'][i]]
        return hub(name) + world[:, i, :3, :3] @ node['extras']['tail']

    anchors = [tip(k) for k in ('Web.Outer.R', 'Web.Inner.R', 'Web.Inner.L', 'Web.Outer.L')]
    anchors.append(hub('Silk.4'))
    gaps = []
    for i, a in enumerate(anchors):
        gaps.extend([hub(f'Silk.{i}') - a, tip(f'Silk.{i}') - anchors[(i+1) % len(anchors)]])
    spool = np.linalg.solve(mats[0, idx['Frame']], [*hub('Silk.5')[0], 1])
    gaps.extend([tip('Silk.5') - anchors[4], hub('Silk.5') - mats[:, idx['Frame'], :3] @ spool])
    deviation = np.linalg.norm(gaps, axis=2).max()
    print(f'Largest silk endpoint deviation {deviation * 1000:.4f} mm')
    assert deviation < .001


def check(folder, motion_only=False):
    path = folder / 'change.glb'
    doc, blob = load(path)
    extra = doc['scenes'][0]['extras']
    chapters = (folder / 'chapters.js').read_text('utf8').split('=', 1)[1].strip().rstrip(';')
    assert len(extra['chapters']) == 13 and json.loads(chapters) == extra['chapters']
    times, idx, _, world, _, mats, mesh = read_clip(path, split_hood=False)
    assert len(times) == 601 and len(idx) >= 76 and np.isfinite(mats).all()
    assert np.all(np.linalg.det(mats[:, :, :3, :3]) > 0)
    projection(times, extra, idx, mats, mesh)
    if 'Silk.0' in idx:
        web_anchors(doc, idx, world, mats)

    def pose(k, f):
        m = mats[f, idx[k]]
        return mesh[k] @ m[:3, :3].T + m[:3, 3]

    for f in (0, -1):
        errors = {}
        for k in idx:
            if k.endswith('.L') and k.startswith(('Arm.', 'Leg.', 'Panel.')):
                a, b = pose(k, f), pose(k[:-1] + 'R', f) * [-1, 1, 1]
                errors[k] = max(cKDTree(a).query(b)[0].max(), cKDTree(b).query(a)[0].max())
        key = max(errors, key=errors.get)
        print(f'{times[f]:.0f}s mirror error {errors[key]*1000:.5f} mm at {key}')
        # Opposite bevels on the cast doors differ by a fraction of a millimetre.
        assert len(errors) >= 34
        for name, difference in errors.items():
            tolerance = .0002 if name.startswith(('Arm.Door', 'Panel.')) else .0001
            assert difference < tolerance, (name, difference, times[f])

    def axis(name, n):
        v = mats[:, idx[name], :3, n]
        return v / np.linalg.norm(v, axis=1, keepdims=True)

    up = axis('Frame', 1)[:, 1]
    assert up[0] > .999 and abs(up[107]) < .05 and np.max(up[times >= 2.47]) < -.985
    # The scarlet face travels to the waist, then turns its rear emblem forward.
    normal = axis('Face', 2)[:, 2]
    assert normal[240] > .98 and abs(normal[281]) < .16 and np.max(normal[324:]) < -.97
    assert world[0, idx['Face'], 1, 3] > 1.29 and world[-1, idx['Face'], 1, 3] < 1.11
    assert pose('Helmet', 0)[:, 1].max() < 1.1 and pose('Helmet', -1)[:, 1].max() > 2.12
    for side in ('.L', '.R'):
        wrist = world[:, idx['Arm.Wrist' + side], :3, 3]
        assert wrist[0, 1] < .32 and wrist[520, 1] > 1.4 and wrist[-1, 1] > 1.08
        tips = [world[:, idx['Arm.Digit' + i + '.4' + side], :3, 3] for i in ('1', '4')]
        spread = np.linalg.norm(tips[0] - tips[1], axis=1)
        assert spread[520] > spread[-1] + .025
    check_front(doc, blob, mats)
    if not motion_only:
        stills(folder)
    print('PASS - 601 poses, ground contact, roll, revolving badge, mirrored limbs and offline copies')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--motion-only', action='store_true', help='Skip the two static exports')
    parser.add_argument('folder', nargs='?', type=Path,
                        default=Path(__file__).resolve().parents[2] / 'review/b05/models')
    args = parser.parse_args()
    check(args.folder, args.motion_only)

