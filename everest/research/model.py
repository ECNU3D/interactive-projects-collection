"""Export a 1:1 textured glTF terrain mesh. No route, invented detail or peak correction."""
from pathlib import Path
import json,struct,rasterio,numpy as np,base64
d=Path(__file__).parent/'geo'
with rasterio.open(d/'everest-30m.tif') as ds:z=ds.read(1)
h,w=z.shape
r,c=np.indices(z.shape)
xyz=np.stack([(c+.5-w/2)*30,z-5000,(r+.5-h/2)*30],-1).astype('<f4').reshape(-1,3)
uv=np.stack([(c+.5)/w,(r+.5)/h],-1).astype('<f4').reshape(-1,2)
v,u=np.gradient(z,30)
n=np.stack([-u,np.ones_like(z),-v],-1).reshape(-1,3)
n/=np.linalg.norm(n,axis=1,keepdims=True)
a=(r*w+c)[:-1,:-1].reshape(-1,1)
idx=(a+np.array([0,w,1,w,w+1,1])).astype('<u4').reshape(-1)
data=bytearray()
views=[]
acc=[]
def add(block):
 views.append(dict(buffer=0,byteOffset=len(data),byteLength=len(block)))
 data.extend(block);data.extend(bytes(-len(data)%4))
for i,(b,t) in enumerate([(xyz,'VEC3'),(uv,'VEC2'),(n,'VEC3'),(idx,'SCALAR')]):
 add(b.tobytes())
 acc.append(dict(bufferView=i,componentType=5125 if i==3 else 5126,count=len(b),type=t))
acc[0].update(min=xyz.min(axis=0).tolist(),max=xyz.max(axis=0).tolist())
add((d/'satellite.jpg').read_bytes())
rights='produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved. The organisations in charge of the Copernicus programme by law or by delegation do not incur any liability for any use of the Copernicus WorldDEM-30. Contains modified Copernicus Sentinel data 2025.'
doc=dict(asset=dict(version='2.0',copyright=rights),scene=0,scenes=[dict(nodes=[0])],nodes=[dict(mesh=0,name='Everest | 30m | UTM 45N')],meshes=[dict(primitives=[dict(attributes=dict(POSITION=0,TEXCOORD_0=1,NORMAL=2),indices=3,material=0)])],materials=[dict(pbrMetallicRoughness=dict(baseColorTexture=dict(index=0),metallicFactor=0,roughnessFactor=1))],textures=[dict(source=0)],images=[dict(bufferView=4,mimeType='image/jpeg')],buffers=[dict(byteLength=len(data))],bufferViews=views,accessors=acc)
j=json.dumps(doc,separators=(',',':')).encode()
j+=b' '*(-len(j)%4)
(d/'everest.glb').write_bytes(struct.pack('<4sIIII',b'glTF',2,28+len(j)+len(data),len(j),0x4E4F534A)+j+struct.pack('<II',len(data),0x004E4942)+data)
print('vertices',len(xyz),'triangles',len(idx)//3,'max index',idx.max())
(d/'grid.js').write_text('window.GRID="'+base64.b64encode(np.rint((z-4000)*10).astype('<u2').tobytes()).decode()+'";',encoding='utf8')
