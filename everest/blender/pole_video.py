"""Estimate the visible shaft slope from a rear 3/4 view. No metric depth."""
import cv2
import numpy as np
from pathlib import Path
import csv,json
v=cv2.VideoCapture('.cache/north/videos/BV1Y54y167Um.mp4')
v.set(cv2.CAP_PROP_POS_FRAMES,445)
# Frame, approximate upper point on visible shaft, approximate dx/dy.
# Search along dark ridges between the backpack and ground. Both sides of
# the shaft must be brighter; this rejects the silhouette of the trousers.
knots=np.array([[445,55,139,.36],[447,53,130,.42],[449,56,131,.46],[451,67,145,.53],[453,73,158,.58],[455,77,169,.63],[457,83,157,.68],[459,85,155,.77],[461,98,134,.8],[463,101,119,.84],[465,102,111,.83],[467,101,104,.8],[469,99,71,.69],[471,79,45,.43],[473,70,38,.26],[475,21,128,-.22]])
rows=[]
for i in range(445,474):
 ok,frame=v.read()
 assert ok
 gray=cv2.cvtColor(frame[298:606,540:764],cv2.COLOR_BGR2GRAY).astype('f')
 x,y,s=[np.interp(i,knots[:,0],z) for z in knots[:,1:].T]
 slopes=np.arange(s-.133,s+.133,.005)
 dx=np.arange(-16,17)
 h=np.arange(1,min(102,299-int(y)))
 xx=x+dx[:,None,None]+slopes[None,:,None]*h
 yy=np.broadcast_to(y+h,xx.shape)
 def sample(offset):return gray[yy.astype(int),np.clip(np.rint(xx+offset).astype(int),0,223)]
 energy=np.minimum(sample(-3),sample(3))-sample(0)
 response=np.mean(np.clip(energy,-16,68),axis=2)
 r,c=np.unravel_index(np.argmax(response),response.shape)
 rows.append((i,i/25,int(x+dx[r]),int(y),round(slopes[c],3),round(float(response[r,c]),2)))
with Path('research/shaft-v09.csv').open('w',newline='') as fh:
 out=csv.writer(fh)
 out.writerow(['frame','seconds','crop_x','crop_y','dx_dy','contrast'])
 out.writerows(rows)
# Do not map screen rotation to a world angle. Retain only the time
# profile, smoothing the weak final frames to reduce compression noise.
angles=np.arctan([r[4] for r in rows])
smooth=np.convolve(np.pad(angles,(2,2),mode='edge'),[1,2,4,2,1],mode='valid')/10
peak=int(np.argmax(smooth))
def curve(y):return np.clip((y-y[0])/(y[-1]-y[0]),0,1).round(5).tolist()
print('Peak at frame',445+peak)
Path('assets/pole-video.json').write_text(json.dumps([curve(smooth[:peak+1]),curve(smooth[peak:])]))
