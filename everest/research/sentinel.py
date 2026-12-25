import rasterio as r, os,certifi,numpy as np,concurrent.futures
from pathlib import Path
os.environ['CURL_CA_BUNDLE']=certifi.where()
d=Path('research/geo')
def band(i):
 dest=Path(f'.cache/b{i}.npy')
 if not dest.exists():
  u=f'https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/45/R/VM/2025/4/S2B_45RVM_20250421_0_L2A/B0{i}.tif'
  with r.Env(GDAL_DISABLE_READDIR_ON_OPEN="EMPTY_DIR",GDAL_HTTP_MAX_RETRY='2'):
   with r.open('/vsicurl/'+u) as f:
    w=r.windows.from_bounds(481500,3090300,499500,3114300,transform=f.transform)
    a=f.read(1,window=w);np.save(dest,a)
 return np.load(dest)
with concurrent.futures.ThreadPoolExecutor(3) as p:a=np.stack(list(p.map(band,[4,3,2])))
print(np.percentile(a,[0,2,10,50,90,98,100]))
with r.open(d/'S2B-20250421-10m.tif','w',driver='GTiff',width=1800,height=2400,count=3,dtype='uint16',compress='deflate',predictor=2,crs=32645,transform=r.transform.from_origin(481500,3114300,10,10)) as out:out.write(a)
# Display only, percentile stretch by shared luminance, no radiometric claims
g=np.mean(a,axis=0)
lo,hi=np.percentile(g,[.3,99.8])
y=np.clip((g-lo)/(hi-lo),0,1)**.68
img=np.clip((a-g)*.055+12+y*235,0,255).astype('uint8')
with r.open(d/'satellite.jpg','w',driver='JPEG',width=1800,height=2400,count=3,dtype='uint8',quality=94) as out:out.write(img)
