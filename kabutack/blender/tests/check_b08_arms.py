"""Offline validation of the B08 transformation GLB. Requires NumPy and SciPy.

Read all 301 keys plus 300 half-frame interpolants. Distances in millimetres.
The arm mount is inserted into the chest socket. The movable pauldron and
upper shell have to clear the hinged hood once it swings behind the arm.
"""
from pathlib import Path
from functools import lru_cache
import json
import struct
import sys

import numpy as np
from scipy.spatial import ConvexHull, cKDTree
from scipy.spatial.transform import Rotation


def read_clip(path, *, split_hood=True, triangles=None):
    data = path.read_bytes()
    magic, version, size, header, kind = struct.unpack_from('<4sIII4s', data)
    assert magic == b'glTF' and version == 2 and size == len(data) and kind == b'JSON'
    g = json.loads(data[20:20 + header])

    def read(i):
        accessor = g['accessors'][i]
        view = g['bufferViews'][accessor['bufferView']]
        dtype = {5121: 'u1', 5123: '<u2', 5125: '<u4', 5126: '<f4'}[accessor['componentType']]
        width = {'SCALAR': 1, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}[accessor['type']]
        offset = 28 + header + view.get('byteOffset', 0) + accessor.get('byteOffset', 0)
        assert 'byteStride' not in view
        return np.frombuffer(data, dtype, accessor['count'] * width, offset).reshape(-1, width)

    skin = g['skins'][0]
    lookup = {node: i for i, node in enumerate(skin['joints'])}
    nodes = [g['nodes'][p] for p in lookup]
    names = {node['name']: i for i, node in enumerate(nodes)}
    parent = {lookup[c]: i for i, node in enumerate(nodes)
              for c in node.get('children', []) if c in lookup}
    animation = g['animations'][0]
    keys = read(animation['samplers'][0]['input']).ravel()
    assert np.allclose(keys, np.arange(301) / 30)
    times = np.arange(601) / 60
    attrs = {k: np.tile(np.array([n[k] for n in nodes], dtype=float), (601, 1, 1))
             for k in ('translation', 'rotation', 'scale')}
    for channel in animation['channels']:
        sampler = animation['samplers'][channel['sampler']]
        assert sampler['interpolation'] == 'LINEAR'
        assert np.array_equal(keys, read(sampler['input']).ravel())
        target = channel['target']
        key = target['path']
        dest = attrs[key][:, lookup[target['node']]]
        values = read(sampler['output']).astype(float)
        dest[::2] = values
        following = values[1:].copy()
        if key == 'rotation':
            following[np.sum(following * values[:-1], axis=1) < 0] *= -1
        dest[1::2] = .5 * (values[:-1] + following)
    shape = (601, len(nodes))
    world = np.zeros((*shape, 4, 4))
    rotation = Rotation.from_quat(attrs['rotation'].reshape(-1, 4)).as_matrix()
    world[:, :, :3, :3] = rotation.reshape(*shape, 3, 3) * attrs['scale'][:, :, None, :]
    world[:, :, :3, 3] = attrs['translation']
    world[:, :, 3, 3] = 1
    for i in range(len(nodes)):
        if i in parent:
            assert parent[i] < i
            world[:, i] = world[:, parent[i]] @ world[:, i]
    inverse = read(skin['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1)
    skinning = world @ inverse
    points, indices, faces = [], [], []
    offset = 0
    for primitive in g['meshes'][0]['primitives']:
        a = primitive['attributes']
        assert np.allclose(read(a['WEIGHTS_0'])[:, 0], 1)
        points.append(read(a['POSITION']))
        faces.append(read(primitive['indices']).astype(np.int64).reshape(-1, 3) + offset)
        offset += len(points[-1])
        indices.append(read(a['JOINTS_0'])[:, 0])
    points = np.vstack(points).astype(float)
    indices = np.concatenate(indices)
    mesh = {name: points[indices == i] for name, i in names.items()}
    faces = np.vstack(faces)
    assert np.all(indices[faces] == indices[faces[:, :1]])
    if triangles is not None:
        for name in triangles:
            triangles[name] = points[faces[indices[faces[:, 0]] == names[name]]]
    if not split_hood:
        return times, names, parent, world, inverse, skinning, mesh
    # Keep complete triangles at both boundaries of the elbow opening.
    # A single hull across the upper and lower grilles fills that empty space.
    for side in ('.L', '.R'):
        name = 'Hood' + side
        hood = faces[indices[faces[:, 0]] == names[name]]
        heights = points[hood, 1].mean(axis=1)
        bank = np.digitize(heights, [1.005, 1.17])
        for i in range(3):
            part = name + str(i)
            names[part] = names[name]
            mesh[part] = points[np.unique(hood[bank == i])]
    return times, names, parent, world, inverse, skinning, mesh


def prove_clearance(a, b, minimum):
    """Find a separating plane for each pair of animated convex point sets.

    At each iteration the closest support of A-B along v gives a conservative
    distance bound. Move v towards that support by a line search. Positive
    projections prove separation. Failure is a contact flag for inspection.
    """
    va, ma = a
    vb, mb = b
    idx = np.arange(len(ma))
    direction = ma[:, :3, :3] @ va.mean(axis=0) + ma[:, :3, 3]
    direction -= mb[:, :3, :3] @ vb.mean(axis=0) + mb[:, :3, 3]

    def support(v, m, axis):
        frame = m[idx]
        local = np.einsum('ij,ijk->ik', axis, frame[:, :3, :3])
        vertices = v[np.einsum('ij,kj->ik', local, v).argmin(axis=1)]
        return np.einsum('ijk,ik->ij', frame[:, :3, :3], vertices) + frame[:, :3, 3]

    for _ in range(60):
        axis = direction / np.maximum(1e-14, np.linalg.norm(direction, axis=1, keepdims=True))
        point = support(va, ma, axis) - support(vb, mb, -axis)
        pending = (point * axis).sum(axis=1) < minimum
        idx = idx[pending]
        if not len(idx):
            break
        direction = direction[pending]
        delta = point[pending] - direction
        fraction = -(direction * delta).sum(axis=1) / np.maximum((delta * delta).sum(axis=1), 1e-18)
        direction += np.clip(fraction, 0, 1)[:, None] * delta
    return idx


def check(path):
    times, names, parent, world, inverse, mats, mesh = read_clip(path)
    arm = [k[:-2] for k in names if k.startswith('Arm.') and k.endswith('.L')]
    assert len(arm) == 24
    assert np.isfinite(mats).all()

    def posed(name, frame):
        m = mats[frame, names[name]]
        return mesh[name] @ m[:3, :3].T + m[:3, 3]

    for second in (0., 9.65, 10.):
        f = round(second * 60)
        worst = 0
        for part in arm:
            a = posed(part + '.L', f)
            b = posed(part + '.R', f) * [-1, 1, 1]
            worst = max(worst, cKDTree(a).query(b)[0].max(), cKDTree(b).query(a)[0].max())
        print(f'{second:.2f}s whole-arm mesh reflection error {worst*1000:.5f} mm')
        assert worst < .0001

    @lru_cache(None)
    def hull(name):
        v = mesh[name]
        return v[ConvexHull(v, qhull_options='QJ').vertices]

    def check_pair(a, b, minimum_mm=1):
        def shape(name):
            return hull(name), mats[:, names[name]]
        flags = prove_clearance(shape(a), shape(b), minimum_mm / 1000)
        if len(flags):
            raise AssertionError(f'{a} and {b} need a clearance check near {times[flags[0]]:.3f}s')

    for side in ('.L', '.R'):
        worst = 0
        for part in arm:
            if part == 'Arm.Mount':
                continue
            # The child pivot must stay on the parent link, including when the
            # upper tube changes length. The socket itself travels on a slide.
            j = names[part + side]
            rest = np.linalg.inv(inverse[j])[:, 3]
            attached = mats[:, parent[j]] @ rest
            gap = np.linalg.norm(attached[:, :3] - world[:, j, :3, 3], axis=1)
            worst = max(worst, gap.max())
        print(f'{side} maximum pivot drift {worst*1000:.5f} mm')
        assert worst < .0001
        hood = 'Hood' + side
        for arm_part in ('Arm.Fore', 'Arm.Wrist'):
            for body in ('Frame', 'Jaw', hood, 'Leg.Thigh' + side):
                check_pair(arm_part + side, body)
        # Conservative lower bounds for the deployed and stowed sections.
        margins = {'Arm.Mount': 15, 'Arm.Pad': 15, 'Arm.Upper': 15, 'Arm.Fore': 12}
        for arm_part, minimum_mm in margins.items():
            for section in range(3):
                check_pair(arm_part + side, hood + str(section), minimum_mm)
    print("Hood clearance verified for both arms, 15 mm at shoulder and 12 mm at forearm")
    print('PASS — 601 samples, 48 arm joints')


if __name__ == '__main__':
    default = Path(__file__).resolve().parents[2] / 'review/b08/models/change.glb'
    check(Path(sys.argv[1]) if len(sys.argv) > 1 else default)

