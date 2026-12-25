"""Run from everest/. Inputs in .cache, output in research/geo. No network calls.
Requires rasterio, numpy, scipy, pyproj and contourpy.
"""
import json, glob, csv
from pathlib import Path
import rasterio as rio
from rasterio.merge import merge
from rasterio.warp import reproject,Resampling
from pyproj import Transformer
import numpy as np
from contourpy import contour_generator
from scipy.ndimage import map_coordinates
from scipy.spatial import cKDTree

out=Path('research/geo')
out.mkdir(exist_ok=True)
x0,y0=481500,3114300
grid=rio.transform.from_origin(x0,y0,30,30)
tiles=[rio.open(p) for p in sorted(glob.glob('.cache/Copernicus_DSM_COG_10_N2?_00_E086_00_DEM.tif'))]
assert len(tiles)==2 and tiles[0].bounds.top==tiles[1].bounds.bottom
a,gt=merge(tiles,bounds=(86.795,27.92,86.9998,28.18))
z=np.zeros((800,600),'float32')
reproject(a[0],z,src_transform=gt,src_crs=4326,dst_transform=grid,dst_crs=32645,resampling=Resampling.bilinear)
assert np.isfinite(z).all() and z.min()>3500 and 8700<z.max()<9000
with rio.open(out/'everest-30m.tif','w',driver='GTiff',width=600,height=800,count=1,dtype='float32',compress='deflate',predictor=3,crs=32645,transform=grid) as f:
 f.write(z,1);f.update_tags(source='Copernicus GLO-30',vertical='EGM2008, metres')
print(z.min(),z.max(),np.unravel_index(z.argmax(),z.shape))
with rio.open(out/'height-20cm.png','w',driver='PNG',width=600,height=800,count=1,dtype='uint16') as f:f.write(np.rint(z*5).astype('uint16'),1)
# 100 m isolines, separate vectors in WGS84
toLL=Transformer.from_crs(32645,4326,always_xy=True)
toXY=Transformer.from_crs(4326,32645,always_xy=True)
c=contour_generator(x=np.arange(600)*30+x0+15,y=y0-np.arange(800)*30-15,z=z)
features=[]
def feature(t,coords,**tags):
 return dict(type='Feature',geometry=dict(type=t,coordinates=coords),properties=tags)
def save(name,l):
 (out/name).write_text(json.dumps(dict(type='FeatureCollection',features=l),ensure_ascii=False,separators=(',',':')),encoding='utf8')
for elev in range(4000,8900,100):
 lines=[np.round(np.array(toLL.transform(*p.T)).T,6).tolist() for p in c.lines(elev) if len(p)>1]
 if lines:features.append(feature('MultiLineString',lines,metres=elev))
save('contours-100m.geojson',features)
# Compute relief and contours on a fine display grid only
u,v=np.mgrid[0:2400,0:1800].astype('float32')
h=map_coordinates(z,[(u-1)/3,(v-1)/3],order=3,mode='nearest')
dy,dx=np.gradient(h,10)
s=np.sqrt(dx**2+dy**2+1)
lum=np.clip((.56*dx+.54*dy+.63)/s,0,1)
rgb=np.array([[34,53,66],[65,85,94],[116,133,137],[165,184,194],[206,218,226],[243,245,248]])
g=np.clip((h-4100)/4800,0,1)
base=np.stack([np.interp(g,np.linspace(0,1,6),k) for k in rgb.T])
color=base*(.47+.78*lum)+np.array([7,12,20])[:,None,None]*(1-lum)
for step,weight in [(100,.16),(500,.24)]:
 color*=1-weight*np.clip(1-np.abs((h+step/2)%step-step/2)/(s*6),0,1)
with rio.open(out/'relief.jpg','w',driver='JPEG',width=1800,height=2400,count=3,dtype='uint8',quality=94) as f:f.write(np.clip(color,0,255).astype('uint8'))
# OSM kept separate. Do not silently snap to camps, bridge gaps or use as a track.
osm=json.load(open('.cache/osm.json',encoding='utf8'))
el={e['id']:e for e in osm['elements']}
ways={'N':[311419001,1289390087,-815160345,-556603351],'S':[759644765,1274622141,1380301536,1576804925,1576804926,518618562]}
camps={'N':[11956009447,11956078353,1348498380,1348498379,1348498378,11956078759,164979149],'S':[5225912921,4880806686,4880806685,5058632244,576713400,1326607409,164979149]}
def pos(e):return [e['lon'],e['lat']]
def xy(q):
 x,y=toXY.transform(*q);return (x-x0,y0-y)
def sample(x,y):return float(map_coordinates(z,[[y/30-.5],[x/30-.5]],order=1)[0])
lines=[];atlas={}
with (out/'camp-check.csv').open('w',encoding='utf-8-sig',newline='') as f:
 w=csv.writer(f);w.writerow(['坡','OSM 节点','OSM 名称','OSM 标高 m','DSM m','高差 DSM-标高 m','到示意线最近采样点 m'])
 for route,ids in ways.items():
  paths=[];points=[]
  for i in ids:
   coords=[pos(p) for p in el[abs(i)]['geometry'][::1 if i>0 else -1]]
   lines.append(feature('LineString',coords,osm_way=abs(i),side=route))
   p=np.array(list(map(xy,coords)))
   paths.append(p.round().astype(int).tolist())
   for j,k in zip(p[:-1],p[1:]):points.extend(np.linspace(j,k,1+int(np.linalg.norm(k-j)/15),endpoint=False))
   points.append(p[-1])
  tree=cKDTree(points);markers=[]
  for i in camps[route]:
   n=el[i];q=pos(n);x,y=xy(q);z0=sample(x,y);t=n['tags'];m=int(round(tree.query([x,y])[0]))
   lines.append(feature('Point',q,side=route,osm_node=i,**t))
   name=t.get('name:en',t.get('name',''));ele=float(t['ele'])
   row=[route,i,name,ele,round(z0,1),round(z0-ele,1),m];w.writerow(row);print(row)
   markers.append([round(x),round(y),ele,round(z0),i,m])
  atlas[route]=dict(paths=paths,markers=markers)
save('osm.geojson',lines)
(out/'routes.js').write_text('window.ROUTES='+json.dumps(atlas,separators=(',',':')),encoding='utf8')
