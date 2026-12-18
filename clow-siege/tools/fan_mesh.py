"""Build the in-game hand directly from the 52 Blender exports, without editing them.

Requires NumPy, SciPy, Pillow and Node with meshoptimizer. Geometry is in the
atlas's local coordinates, facing +Z after a 90-degree X rotation. Textures
are already in the game; verify correspondence instead of embedding duplicates.
"""
import argparse
import base64
import io
import json
import struct
import subprocess
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components

ROOT = Path(__file__).resolve().parents[1]
SOURCE = Path.home() / 'Desktop/百变小樱魔法卡/库洛牌3D模型/单张模型_GLB'


def b64(a, dtype):
    return base64.b64encode(a.astype(dtype, copy=False).tobytes()).decode('ascii')


def read_glb(source, number):
    key = f'C{number:02d}'
    path, = source.glob(key + '_*.glb')
    data = path.read_bytes()
    magic, version, size, n, kind = struct.unpack_from('<4sIII4s', data)
    if (magic, version, size, kind) != (b'glTF', 2, len(data), b'JSON'):
        raise ValueError(f'Expected a GLB 2.0 file: {path}')
    doc = json.loads(data[20:20+n])
    assert doc['nodes'][0]['extras']['ID'] == key

    def view(index):
        d = doc['bufferViews'][index]
        assert not d.get('byteStride')
        start = 28 + n + d.get('byteOffset', 0)
        return memoryview(data)[start:start + d['byteLength']]

    def array(index):
        a = doc['accessors'][index]
        count = a['count']
        width = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}[a['type']]
        dtype = {5126: '<f4', 5125: '<u4', 5123: '<u2'}[a['componentType']]
        return np.frombuffer(view(a['bufferView']), dtype, count*width,
                             a.get('byteOffset', 0)).reshape(count, width)

    def orient(points):
        return np.column_stack((points[:, 0], -points[:, 2], points[:, 1]))

    # Compare the entire image, including all four borders, with the reused WebP.
    image = io.BytesIO(view(doc['images'][0]['bufferView']))
    original = np.asarray(Image.open(image).convert('RGB'), dtype=np.int16)
    thumb = np.asarray(Image.open(ROOT/'assets/thumbs'/f'{key}.webp').convert('RGB'))
    assert original.shape == thumb.shape, key
    assert np.abs(original-thumb).mean() < 2, key

    colors = []
    for mat in doc['materials']:
        rgb = mat['pbrMetallicRoughness'].get('baseColorFactor', [1, 1, 1])[:3]
        colors.append(rgb)
    # On aerial cards the two centre stones and the rim use the same material.
    if len(colors) == 14:
        colors.extend(colors[10:12])
    assert len(colors) == 16 and colors[0] == [1, 1, 1]
    primitives = []
    for p in doc['meshes'][0]['primitives']:
        attrs = p['attributes']
        m = p['material']
        assert m == len(primitives)
        pos = orient(array(attrs['POSITION']))
        normal = orient(array(attrs['NORMAL']))
        uv = array(attrs['TEXCOORD_0'])
        vertices = np.column_stack((pos, normal, uv, np.full(len(pos), m, 'f4'),
                                    np.zeros(len(pos), 'f4')))
        triangles = array(p['indices']).astype('u4').reshape(-1, 3)
        primitives.append((vertices, triangles))
    return primitives, colors


def face_data(vertices):
    # The outward enamel surface is a 149 x 333 grid. Keep the curved outline,
    # including extra samples near the four corners. Omit the inset bottom cap.
    grid = vertices[vertices[:, 5] > 0].reshape(333, 149, 10)
    assert np.all(np.diff(grid[:, :, 0], axis=1) > 0)
    assert np.all(np.diff(grid[:, :, 1], axis=0) > 0)
    reduced = grid[np.r_[0, 1, 3, 5, 8:325:4, 327, 329, 331, 332], ::4]
    h, w = reduced.shape[:2]
    start = np.arange(h*w).reshape(h, w)[:-1, :-1].ravel()
    faces = (start[:, None] + np.array([0, 1, w+1, 0, w+1, w])).reshape(-1, 3)
    return reduced.reshape(-1, 10), faces


SIMPLIFY = """
const path = require('node:path')
const {MeshoptSimplifier: M} = require(require.resolve('meshoptimizer',
  {paths: [process.cwd(), path.resolve('../tiangong')]}))
M.ready.then(() => {
  const data = JSON.parse(require('node:fs').readFileSync(0, 'utf8'))
  function read(key, Type) {
    const b = Buffer.from(data[key], 'base64')
    return new Type(b.buffer, b.byteOffset, b.byteLength / 4)
  }
  const [indices, error] = M.simplifyWithAttributes(read('i', Uint32Array),
    read('v', Float32Array), 3, read('attr', Float32Array), 4, [.2,.2,.2,1],
    null, data.count*3, .012, ['Permissive'])
  process.stdout.write(Buffer.from(indices.buffer, indices.byteOffset, indices.byteLength))
})
"""


def simplify(vertices, triangles, target):
    # Merge identical corners for the connectivity test. Lock whole components,
    # never a single side of a seam. Keep the outer case and every gemstone.
    xyz, index = np.unique(vertices[:, :3], axis=0, return_inverse=True)
    corners = index.ravel()[triangles]
    edges = corners.ravel(), np.roll(corners, -1, axis=1).ravel()
    graph = coo_matrix((np.ones(corners.size), edges), shape=(len(xyz), len(xyz)))
    _, labels = connected_components(graph, directed=False)
    groups = labels[corners[:, 0]]
    protected = ((np.abs(vertices[triangles, 0]) > .97).any(axis=1)
                 | (np.abs(vertices[triangles, 1]) > 2.17).any(axis=1)
                 | np.isin(vertices[triangles[:, 0], 8], [10, 11, 13, 14, 15]))
    keep = np.isin(groups, np.unique(groups[protected]))
    params = dict(i=b64(triangles[~keep], '<u4'), v=b64(vertices[:, :3], '<f4'),
                  attr=b64(vertices[:, [3, 4, 5, 8]], '<f4'),
                  count=target-int(keep.sum()))
    assert 0 < params['count'] < len(triangles[~keep])
    out = subprocess.check_output(['node', '-e', SIMPLIFY], cwd=ROOT,
                                  input=json.dumps(params).encode('ascii'))
    reduced = np.frombuffer(out, '<u4').reshape(-1, 3)
    return np.concatenate((triangles[keep], reduced))


def frame_data(parts):
    # All 52 original bodies use the same case design. Use the version whose
    # two central stones have their own material indices (14 and 15).
    assert len(parts) == 16
    vs, fs, offset = [], [], 0
    for v, f in parts[1:]:
        vs.append(v)
        fs.append(f+offset)
        offset += len(v)
    v, remap = np.unique(np.concatenate(vs), axis=0, return_inverse=True)
    f = remap.ravel()[np.concatenate(fs)]
    p, q, r = v[f, :3].transpose(1, 0, 2)
    normals = np.cross(q-p, r-p)
    # Remove inward-facing horizontal caps buried inside the lacquer.
    visible = normals[:, 2] / np.linalg.norm(normals, axis=1)
    front = p[:, 2] + q[:, 2] + r[:, 2] > 0
    a = simplify(v, f[front & (visible >= -.99)], 9950)
    b = simplify(v, f[~front & (visible <= .99)], 9300)
    tri = v[np.concatenate((a, b))]
    # A collapsed edge may meet several facets. Use one material per triangle
    # and restore its flat normal if a new bevel crossed a hard split.
    mat = tri[:, :, 8]
    tri[:, :, 8] = np.where(mat[:, 1] == mat[:, 2], mat[:, 1], mat[:, 0])[:, None]
    p, q, r = tri[:, :, :3].transpose(1, 0, 2)
    cross = np.cross(q-p, r-p)
    length = np.linalg.norm(cross, axis=1)
    nz = length > 1e-10
    tri = tri[nz]
    normal = cross[nz] / length[nz, None]
    sharp = ((tri[:, :, 3:6]*normal[:, None, :]).sum(axis=-1) < .45).any(axis=1)
    tri[sharp, :, 3:6] = normal[sharp, None, :]
    v, f = np.unique(tri.reshape(-1, 10), axis=0, return_inverse=True)
    assert set(v[:, 8]) == set(range(1, 16))
    return v, f.reshape(-1, 3)


def encode(v, f):
    assert np.isfinite(v).all() and v.shape[1] == 10
    assert f.min() == 0 and f.max() == len(v)-1
    assert np.allclose(np.linalg.norm(v[:, 3:6], axis=1), 1, atol=.001)
    return {'v': b64(v, '<f4'), 'i': b64(f, '<u4')}


def build(source):
    template, _ = read_glb(source, 3)
    frame, frame_idx = frame_data(template)
    face, face_idx = face_data(template[0][0])
    print(f'Frame: {len(frame_idx):,} triangles. Enamel: {len(face_idx):,}. '
          f'Total per card: {len(face_idx)+len(frame_idx):,}.')
    cards = [None]
    for number in range(1, 53):
        parts, colors = read_glb(source, number)
        vertices, _ = face_data(parts[0][0])
        assert np.array_equal(vertices[:, [0, 1, 6, 7]], face[:, [0, 1, 6, 7]])
        assert np.logical_and(vertices[:, 2] > 0, vertices[:, 2] < 1).all()
        z = b64(np.rint(vertices[:, 2]*65535), '<u2')
        n = b64(np.rint(vertices[:, 3:6]*127), 'i1')
        cards.append(dict(z=z, n=n, colors=colors))
    assert len({c['z'] for c in cards[1:]}) == 52
    mesh = dict(frame=encode(frame, frame_idx), face=encode(face, face_idx), cards=cards)
    js = 'window.CLOW_MESH=' + json.dumps(mesh, separators=(',', ':')) + ';\n'
    assert len(js) < 5_000_000
    (ROOT/'assets/fan-mesh.js').write_bytes(js.encode('ascii'))
    print(f'{len(js):,} bytes, 52 different reliefs, all textures verified.')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source', type=Path, nargs='?', default=SOURCE)
    build(parser.parse_args().source)
