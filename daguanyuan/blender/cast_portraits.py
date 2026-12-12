"""Assemble the five reconstructed costume busts and their full-length garments."""
from functools import lru_cache
from pathlib import Path
import numpy as np
from meshwork import Mesh, ellipsoid, lathe, shade

SILKS = {
    "baoyu": 0xA64B42, "daiyu": 0xB9C5AC, "baochai": 0xC4AA77,
    "tanchun": 0x477778, "xiangyun": 0xAC91A6,
}

@lru_cache(maxsize=1)
def busts():
    with np.load(Path(__file__).with_name("cast-busts.npz")) as archive:
        return dict(archive)

def reconstructed_figure(spec):
    role = spec["id"]
    data = busts()
    vertices = data[role+"_v"]
    triangles = data[role+"_f"]
    front = data[role+"_mask"]
    mesh = Mesh()
    mesh.part(vertices, triangles.tolist(), 0xffffff, "cast-portrait-"+role, True)
    uv = np.where(front[:,None,None], data[role+"_uf"][triangles], data[role+"_ub"][triangles])
    # A profile needs its own depth/height projection across the edge of the hair
    # and collar. Projecting the frontal image there collapses an entire strip to a line.
    side = data[role+"_side"]
    side_faces = np.flatnonzero(side)
    mesh.materials.append("cast-profile-"+role)
    for index in side_faces:
        mesh.fm[index] = 1
    uv[side_faces] = data[role+"_us"][triangles[side_faces]]
    uv[side == 2, :, 0] += .5
    mesh.uvs.update(enumerate(uv.tolist()))
    # The photographed robe ends below the sash. Tuck the full skirt underneath it.
    hem = float(vertices[:,2].min())
    silk = SILKS[role]
    for side in (-1,1):
        ellipsoid(mesh, (side*.082,-.033,.063), (.054,.112,.042), 0x423833, n=20)
    pleats = .052 if role=="baoyu" else .088
    profile = [(.09,.236,.167),(.125,.239,.169),(.32,.222,.151),
               (.59,.19,.132),(hem,.153,.115),(hem+.09,.137,.101)]
    lathe(mesh, (0,0,0), profile, silk, "robe-damask", 96, fold=pleats, pleats=18)
    lathe(mesh, (0,0,0), [(.111,.242,.173),(.124,.242,.173)],
          shade(silk,1.20), "brocade", 96, fold=pleats, pleats=18)
    factor = spec["o"].get("h",1.66)/1.66
    mesh.v = [(x*factor,y*factor,z*factor) for x,y,z in mesh.v]
    return mesh
