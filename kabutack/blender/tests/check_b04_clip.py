"""Validate the shipped Ganiran GLBs, including every half-frame. NumPy and SciPy."""
import base64
import gzip
import json
import struct
from pathlib import Path

import numpy as np
from scipy.spatial import ConvexHull, cKDTree
from check_b08_arms import read_clip, prove_clearance


def check(folder):
    for asset in ('normal', 'super', 'change'):
        path = folder / (asset + '.glb')
        data = path.read_bytes()
        mirror = path.with_suffix('.js').read_text(encoding='ascii').split('"')[-2]
        assert gzip.decompress(base64.b64decode(mirror)) == data, path
        doc = json.loads(data[20:20 + struct.unpack_from('<I', data, 12)[0]])
        if asset != 'change':
            nodes = [m['name'] for m in doc['nodes']]
            assert sum('Eye / pupil' in k for k in nodes) == (2 if asset == 'normal' else 0)
            assert sum('Optic / amber glass' in k for k in nodes) == 2
            assert sum('Optic / ruby crystal' in k for k in nodes) == (2 if asset == 'super' else 0)

    triangles = {'Mantle.L': None, 'Mantle.R': None}
    t, idx, _, world, _, mats, mesh = read_clip(path, split_hood=False, triangles=triangles)
    assert len(t) == 601 and len(idx) == 88 and np.isfinite(mats).all()
    extra = doc['scenes'][0]['extras']
    assert len(extra['chapters']) == 13
    camera = np.array(extra['cameraPath'])
    centre, height = [np.interp(t, camera[:, 0], col) for col in camera.T[1:3]]
    horizontal = np.array(extra['widthPath'])
    widths = np.stack([np.interp(t, horizontal[:, 0], col) for col in horizontal.T[1:]], axis=1)
    azimuth = np.arange(widths.shape[1]) * np.pi / widths.shape[1]
    floor = {}
    ratio = 0.

    def hull(points):
        return points[ConvexHull(points, qhull_options='QJ').vertices]

    for k, vertices in mesh.items():
        if not len(vertices):
            continue
        transforms = mats[:, idx[k]]
        points = hull(np.unique(vertices, axis=0)) @ transforms[:, :3, :3].transpose(0, 2, 1)
        points += transforms[:, None, :3, 3]
        floor[k] = points[:, :, 1].min(axis=1)
        ratio = max(ratio, (1.72 * np.abs(points[:, :, 1] - centre[:, None]).max(axis=1) / height).max())
        for j, angle in enumerate(azimuth):
            x = points[:, :, 0] * np.cos(angle) - points[:, :, 2] * np.sin(angle)
            ratio = max(ratio, (1.82 * np.abs(x).max(axis=1) / widths[:, j]).max())

    print('Maximum projection %.4f, lowest point %.3f mm, tail %.3f mm' %
          (ratio, min(a.min() for a in floor.values()) * 1000, floor['Tail09'].min() * 1000))
    assert ratio < 1 and min(a.min() for a in floor.values()) > -.001
    planted = np.minimum(floor['Leg.Foot.R'], floor['Leg.Foot.L'])
    assert np.abs(planted).max() < .001
    assert floor['Tail09'].min() > 0

    def pose(k, frame):
        m = mats[frame, idx[k]]
        return mesh[k] @ m[:3, :3].T + m[:3, 3]

    for side, step, punch in [('.R', 5.3, 8.3), ('.L', 6.28, 7.58)]:
        assert floor['Leg.Foot' + side][round(step * 60)] > .1
        glove = world[:, idx['Arm.Wrist' + side], :3, 3]
        assert glove[round(punch * 60), 2] > glove[-1, 2] + .1
        # Both halves of each claw rotate around the same cross-pin.
        a, b = [world[:, idx['Arm.' + part + side], :3, 3] for part in ['Inner', 'Outer']]
        assert np.max(np.linalg.norm(a - b, axis=1)) < 1e-5
        mantle = triangles['Mantle' + side]
        # A hull across the arch fills in the hollow shoulder. Partition by
        # centroid and keep every triangle intact, including boundary faces.
        c = mantle.mean(axis=1)
        bank = np.digitize(c[:, 2], [-.14, -.06, .015]) * 10
        bank += np.digitize(abs(c[:, 0]), [.31, .40, .45, .49, .52])
        groups = [hull(np.unique(mantle[bank == j].reshape(-1, 3), axis=0))
                  for j in np.unique(bank)]
        for part in ['Upper', 'Mount', 'Fore']:
            arm = 'Arm.' + part + side
            arm_hull = hull(mesh[arm])
            for group in groups:
                contact = prove_clearance((arm_hull, mats[:, idx[arm]]),
                                          (group, mats[:, idx['Mantle' + side]]), .006)
                assert not len(contact), (arm, t[contact[0]], t[contact[-1]])
    for frame in [0, 600]:
        errors = []
        for k in idx:
            if k.startswith('Arm.') and k.endswith('.L'):
                a, b = pose(k, frame), pose(k[:-1] + 'R', frame) * [-1, 1, 1]
                errors.append(cKDTree(a).query(b)[0].max())
        print('Arm mirror error at %gs %.5f mm' % (t[frame], 1000 * max(errors)))
        assert max(errors) < .0001
    print('PASS — 601 poses, both claws, shoulders, floor contact, tail and offline mirrors')


if __name__ == '__main__':
    check(Path(__file__).resolve().parents[2] / 'review/b04/models')

