"""python blender/heads.py NAME... Modelled heads for the people in camp.
blender/head-base.npz is "Head (Animation) - Realistic" from the Human Base Meshes
bundle v1.4.1 of the Blender Studio (CC0). The mesh is bent until its features lie
on the features measured below, then the photographs in .cache/heads are laid over
it. Eyes, hair, beard, glasses, hat and braid are separate geometry.
Units: centimetres, x to the left hand, y up, z ahead."""
import numpy as np,cv2,sys,json,struct
from pathlib import Path
from scipy import ndimage as nd
from scipy.interpolate import RBFInterpolator as RBF
R=Path(__file__).resolve().parents[1];S=R/'.cache/heads';OUT=S/'out';OUT.mkdir(exist_ok=True)
A=2048
rng=np.random.default_rng(7)
def step(a,b,x):t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def unit(v):return v/(np.linalg.norm(v,axis=-1,keepdims=True)+1e-9)
# Features in the photographs (pixels). f: front view, the half on the viewer's right; s: side view.
P=dict(
doctor=dict(f=dict(nas=(498,577),tip=(502,705),sub=(505,766),ulip=(505,813),seam=(505,836),llip=(505,878),crease=(505,894),chin=(510,1002),ein=(561,594),eout=(697,583),up=(617,554),lo=(617,595),pupil=(617,572),wing=(577,739),mc=(596,836),c1=(775,702),c2=(754,802),c2b=(740,842),c3=(710,897),c4=(645,957),et=(825,552),eo=(834,582),eb=(770,759)),
 s=dict(glab=(1177,502),nas=(1200,577),tip=(1146,687),sub=(1187,732),ulip=(1181,772),seam=(1200,803),llip=(1193,824),crease=(1216,867),chinf=(1214,902),chinb=(1280,952),throat=(1380,946),mc=(1270,800),wing=(1247,697),pupil=(1252,559),up=(1255,539),lo=(1260,583),eout=(1332,569),et=(1650,539),eb=(1575,747),ek=(1714,597))),
mingma=dict(f=dict(nas=(589,605),tip=(587,740),sub=(583,796),ulip=(583,836),seam=(584,858),llip=(580,898),crease=(580,911),chin=(572,1025),ein=(627,611),eout=(755,613),up=(689,587),lo=(690,611),pupil=(691,598),wing=(640,753),mc=(680,853),c1=(832,686),c2=(810,816),c2b=(800,861),c3=(772,918),c4=(705,982),et=(872,575),eo=(897,616),eb=(825,798)),
 s=dict(glab=(1217,543),nas=(1255,586),tip=(1190,741),sub=(1247,775),ulip=(1247,821),seam=(1267,841),llip=(1260,868),crease=(1280,911),chinf=(1274,946),chinb=(1320,995),throat=(1420,1003),mc=(1345,825),wing=(1297,736),pupil=(1310,577),up=(1310,565),lo=(1312,593),eout=(1390,586),et=(1702,531),eb=(1626,761),ek=(1759,616))),
pasang=dict(f=dict(nas=(564,670),tip=(575,795),sub=(572,843),ulip=(572,883),seam=(572,907),llip=(570,946),crease=(570,956),chin=(567,1072),ein=(617,675),eout=(737,663),up=(675,648),lo=(675,677),pupil=(676,662),wing=(634,798),mc=(672,906),c1=(825,721),c2=(816,821),c2b=(805,901),c3=(779,956),c4=(710,1022),et=(865,608),eo=(875,636),eb=(820,813)),
 s=dict(glab=(1260,603),nas=(1292,661),tip=(1237,776),sub=(1285,821),ulip=(1284,866),seam=(1310,885),llip=(1301,913),crease=(1324,956),chinf=(1316,996),chinb=(1370,1038),throat=(1465,1031),mc=(1370,871),wing=(1340,776),pupil=(1349,646),up=(1350,633),lo=(1350,663),eout=(1415,648),et=(1720,565),eb=(1647,790),ek=(1777,636))),
yangjin=dict(f=dict(nas=(519,590),tip=(530,713),sub=(524,760),ulip=(525,810),seam=(524,838),llip=(522,880),crease=(522,893),chin=(525,993),ein=(585,593),eout=(705,590),up=(635,562),lo=(635,597),pupil=(637,580),wing=(589,728),mc=(630,823),c1=(787,683),c2=(760,783),c2b=(745,843),c3=(715,888),c4=(660,943),et=(845,530),eo=(860,558),eb=(780,740)),
 s=dict(glab=(1297,500),nas=(1315,588),tip=(1261,703),sub=(1312,745),ulip=(1307,788),seam=(1335,812),llip=(1320,843),crease=(1341,883),chinf=(1339,915),chinb=(1410,976),throat=(1515,963),mc=(1400,805),wing=(1360,708),pupil=(1380,558),up=(1380,538),lo=(1380,579),eout=(1442,565),et=(1795,520),eb=(1707,728),ek=(1852,608))),
nima=dict(f=dict(nas=(523,590),tip=(532,731),sub=(528,781),ulip=(530,826),seam=(530,857),llip=(526,893),crease=(526,911),chin=(532,1048),ein=(579,590),eout=(708,588),up=(635,560),lo=(635,593),pupil=(635,577),wing=(595,758),mc=(635,856),c1=(800,696),c2=(785,806),c2b=(774,866),c3=(760,916),c4=(700,981),et=(862,561),eo=(878,611),eb=(815,788)),
 s=dict(glab=(1177,546),nas=(1212,608),tip=(1144,733),sub=(1192,778),ulip=(1191,826),seam=(1211,852),llip=(1199,881),crease=(1219,921),chinf=(1220,966),chinb=(1285,1018),throat=(1370,1020),mc=(1280,841),wing=(1245,726),pupil=(1270,576),up=(1267,560),lo=(1270,603),eout=(1345,591),et=(1655,541),eb=(1555,775),ek=(1700,611))),
hans=dict(f=dict(nas=(553,640),tip=(550,766),sub=(548,801),ulip=(550,848),seam=(550,862),llip=(550,884),crease=(550,896),chin=(550,1008),ein=(590,638),eout=(705,646),up=(650,622),lo=(650,644),pupil=(649,632),wing=(607,758),mc=(640,861),c1=(780,711),c2=(772,801),c2b=(757,861),c3=(730,925),c4=(660,980),et=(842,606),eo=(854,621),eb=(797,796)),
 s=dict(glab=(1297,556),nas=(1320,603),tip=(1265,706),sub=(1312,737),ulip=(1322,781),seam=(1332,801),llip=(1328,818),crease=(1342,848),chinf=(1336,890),chinb=(1395,938),throat=(1470,970),mc=(1387,796),wing=(1372,701),pupil=(1380,586),up=(1382,573),lo=(1382,603),eout=(1445,593),et=(1725,545),eb=(1645,756),ek=(1767,606))))
# Hair: colour (r,g,b), length on top and at the sides (cm), cards, lift; irises.
STYLE=dict(mingma=dict(hair=(22,20,20),top=4.2,side=2.2,n=760,lift=.34,iris=(62,38,22)),pasang=dict(hair=(20,18,18),top=4.8,side=1.2,n=760,lift=.42,iris=(70,42,24)),
 nima=dict(hair=(24,22,21),top=3.4,side=2.0,n=760,lift=.55,iris=(58,36,22)),hans=dict(hair=(206,200,192),top=4.4,side=3.4,n=820,lift=.55,iris=(104,112,88),beard=True),
 doctor=dict(hair=(24,20,20),iris=(56,34,22),tail=True,glasses=True),yangjin=dict(hair=(26,21,20),iris=(60,36,22),hat=True,braid=True))
# The same features on the base mesh: x, y and, where the front view cannot tell, z.
BF=dict(nas=(0,76.6),tip=(0,73.2),sub=(0,71.95),ulip=(0,70.3),seam=(0,69.45),llip=(0,68.4),crease=(0,67.7),chin=(0,65.1),ein=(1.88,76.22),eout=(4.85,76.5),up=(3.3,77.0),lo=(3.3,76.03),pupil=(3.23,76.67),wing=(1.9,72.6),mc=(2.68,69.38),c1=(9,73.2),c2=(9,70.7),c2b=(9,69.4),c3=(5.75,68.0),c4=(3.7,66.3),et=(8.35,77.35,4.1),eo=(8.93,75.9,2.9),eb=(7.55,71.75,5.4))
BS=dict(glab=(14.9,78.7),nas=(14.55,76.6),tip=(16.93,73.2),sub=(15.4,71.95),ulip=(15.82,70.2),seam=(15.25,69.45),llip=(15.5,68.8),crease=(14.62,67.6),chinf=(14.5,66.5),chinb=(13.2,65.12),throat=(9.1,64.55),mc=(14.05,69.38),wing=(14.45,72.6),pupil=(13.80,76.67),up=(14.25,77.0),lo=(14.0,76.03),eout=(12.75,76.5),et=(4.1,77.35),eb=(5.4,71.75),ek=(2.45,75.7))
D=dict(np.load(R/'blender/head-base.npz'))
V0=D['head_v'].astype(float);V0[:,0]-=1.4625666;V0*=100;F0=D['head_f'];L0=D['head_l'];UV=D['head_uv'].astype(float)
def islands():
    from scipy.sparse import coo_matrix;from scipy.sparse.csgraph import connected_components as cc
    k=np.unique(np.round(UV*8192).astype(int)@np.array([1,100000]),return_inverse=True)[1].ravel();t=k[L0];return cc(coo_matrix((np.ones(len(t)*2),(t[:,[0,1]].ravel(),t[:,[1,2]].ravel())),(k.max()+1,)*2))[1][t[:,0]]
ISL=islands()
def normals(v,f):
    n=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]);o=np.zeros_like(v);[np.add.at(o,f[:,i],n) for i in range(3)];return unit(o)
def shut():
    """The base mesh has its lips a little apart; bring the lower one up."""
    x=np.abs(V0[:,0]);y,z=V0[:,1],V0[:,2];low=np.interp(x,[0,.5,1,1.5,1.95],[69.16,69.17,69.24,69.30,69.38]);gap=np.interp(x,[0,.5,1,1.5,1.95],[.35,.385,.36,.22,0]);inner=np.zeros(len(V0),bool);inner[np.unique(F0[ISL==3])]=True;w=np.where(inner&(z>11),1,step(1.5,0,low-y)*(y<low+gap*.45)*step(8,12,z));V0[:,1]+=gap*w
shut();N0=normals(V0,F0)
if np.einsum('ij,ij->i',N0,V0-[0,76,4]).mean()<0:raise SystemExit('mesh is inside out')
def raster():
    """Which triangle covers each texel, and where in it."""
    c=S/'raster.npz'
    if c.exists():d=np.load(c);return d['t'],d['w']
    T=np.full((A,A),-1,np.int32);W=np.zeros((A,A,3),np.float32);q=UV[L0]*A;q[...,1]=A-q[...,1]
    for i in np.where(ISL>=5)[0]:
        a,b,c3=q[i];lo=np.floor(q[i].min(0)-1).astype(int);hi=np.ceil(q[i].max(0)+1).astype(int);x,y=np.meshgrid(np.arange(lo[0],hi[0])+.5,np.arange(lo[1],hi[1])+.5);d=(b[0]-a[0])*(c3[1]-a[1])-(c3[0]-a[0])*(b[1]-a[1])
        if abs(d)<1e-9:continue
        u=((x-a[0])*(c3[1]-a[1])-(c3[0]-a[0])*(y-a[1]))/d;v=((b[0]-a[0])*(y-a[1])-(x-a[0])*(b[1]-a[1]))/d;ok=(u>=-.02)&(v>=-.02)&(u+v<=1.02);yy,xx=np.where(ok);T[lo[1]+yy,lo[0]+xx]=i;W[lo[1]+yy,lo[0]+xx]=np.stack([1-u-v,u,v],-1)[ok]
    np.savez(c,t=T,w=W);return T,W
def samp(im,x,y):return cv2.remap(im,np.float32(x),np.float32(y),cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
def photo(name):
    im=cv2.imread(str(S/f'{name}-flat.png')).astype(np.float32);b,g,r=cv2.split(im);bg=step(18,46,g-np.maximum(r,b));bg=np.maximum(bg,cv2.GaussianBlur((bg>.6).astype(np.float32),(0,0),1.2));solid=nd.binary_opening(bg<.35,iterations=2);core=cv2.erode(solid.astype(np.uint8),np.ones((7,7)))>0
    im[...,1]=np.minimum(g,np.maximum(r,b)*.97+2);idx=nd.distance_transform_edt(~core,return_distances=False,return_indices=True);e=im[idx[0],idx[1]];w=cv2.GaussianBlur(core.astype(np.float32),(0,0),1.5)[...,None];return im*w+e*(1-w),solid
def eye_curves(f):
    """Upper and lower lid as pixel curves from the inner to the outer corner."""
    t=np.linspace(0,1,40);out=[]
    for m in('up','lo'):
        a,b,c=[np.array(f[k],float) for k in('ein',m,'eout')];u=(b[0]-a[0])/(c[0]-a[0]);y=b[1]-(a[1]*(1-u)+c[1]*u);x=a[0]+(c[0]-a[0])*t;s=np.where(t<u,np.sin(np.pi/2*t/u),np.sin(np.pi/2*(1-t)/(1-u)))**.8;out.append(np.stack([x,a[1]*(1-t)+c[1]*t+y*s],1))
    return out
def fit(name):
    p=P[name];f={k:np.array(v,float) for k,v in p['f'].items()};s={k:np.array(v,float) for k,v in p['s'].items()};mid=['nas','tip','sub','seam','chin']
    cx=lambda y:np.interp(y,[f[k][1] for k in mid],[f[k][0] for k in mid])
    half=f['pupil'][0]-cx(f['pupil'][1]);h=f['chin'][1]-f['pupil'][1];sf=np.sqrt(3.2/half*11.65/h);py=f['pupil'][1]
    X=lambda q:np.array([(q[0]-cx(q[1]))*sf,76.67+(py-q[1])*sf])
    ss=h*sf/(s['chinb'][1]-s['pupil'][1]);keys=['tip','pupil','sub','chinf','mc','et','eb'];z0=np.mean([BS[k][0]+s[k][0]*ss for k in keys]);Z=lambda q:z0-q[0]*ss
    print(name,'cm per pixel %.4f %.4f'%(sf,ss),'depth error',{k:round(float(Z(s[k])-BS[k][0]),2) for k in keys})
    main=np.unique(F0[ISL==5]);src=[];dst=[]
    side_y=lambda q:76.67+(s['pupil'][1]-q[1])*ss
    for k,b in BF.items():
        x,y=X(f[k]);
        if len(b)>2:q=np.array(b,float)
        elif b[0]==9:
            c=main[(np.abs(V0[main,1]-b[1])<.35)&(V0[main,2]>5)&(V0[main,2]<9.5)];q=V0[c[np.argmax(V0[c,0])]]
        elif b[0]==0:q=np.array([0,b[1],BS['chinb' if k=='chin' else k][0]])
        else:
            c=main[(N0[main,2]>-.15)&(V0[main,2]>8)];i=c[np.argmin(((V0[c,:2]-b)**2).sum(1))];q=np.array([*b,V0[i,2]])
        t=np.array([0 if b[0]==0 else x,y,np.nan]);sk='chinb' if k=='chin' else k
        if sk in s:t[2]=Z(s[sk])
        if k in('up','lo','ein'):t[2]=np.nan
        src.append(q);dst.append(t)
    for k in('glab','chinf','throat'):src.append([0,BS[k][1],BS[k][0]]);dst.append([0,np.nan,Z(s[k])])
    ek=V0[np.unique(F0[ISL==7])];ek=ek[np.argmin(ek[:,2])];src.append(ek);dst.append([np.nan,np.nan,Z(s['ek'])])
    src,dst=np.array(src),np.array(dst)
    # Skull and neck keep their form, only as wide as the face needs.
    w=np.nanmean([dst[list(BF).index(k),0]/src[list(BF).index(k),0] for k in('c1','c2')]);w=np.clip(w,.94,1.1);anchor=[(0,88,4),(0,85.6,11),(0,79,-4.7),(7.8,81,3),(6.3,85.5,4),(0,72,-2.2),(5.6,63,3),(0,60,-4.5),(0,60,7.6),(5.2,82,12.3),(6.2,79,-1)]
    for a in anchor:src=np.vstack([src,a]);dst=np.vstack([dst,[a[0]*(w if a[1]>70 else (1+w)/2),a[1],a[2]]])
    for ax in(1,0,2):   # fill what one view cannot tell from what the other says nearby
        d=dst[:,ax]-src[:,ax];ok=~np.isnan(d)
        if ok.all():continue
        S1,D1=src[ok],d[ok];m=S1[:,0]>.01;S2=np.vstack([S1,S1[m]*[-1,1,1]]);D2=np.append(D1,D1[m]*(-1 if ax==0 else 1));dst[~ok,ax]=src[~ok,ax]+RBF(S2,D2,kernel='linear')(src[~ok])
    m=src[:,0]>.01;a=np.vstack([src,src[m]*[-1,1,1]]);b=np.vstack([dst,dst[m]*[-1,1,1]]);warp=RBF(a,b-a,kernel='thin_plate_spline',smoothing=.02);v=V0+warp(V0);v[np.abs(V0[:,0])<1e-3,0]=0
    # Eyeballs and lids.
    q=np.clip(np.linalg.norm(X(f['eout'])-X(f['ein']))/3.0,.85,1.22);r=1.2*q;main_=np.array([V0[i] for i in range(len(V0)) if 0<V0[i,0]<6 and abs(np.linalg.norm(V0[i]-[3.229,76.669,12.584])-1.28)<.10 and V0[i,2]>13.0 and N0[i,2]>.2]);dz=np.median(warp(main_)[:,2]);e=np.array([X(f['pupil'])[0],X(f['pupil'])[1]-.02,12.584+dz+1.2-r+.02])
    for sx in(1,-1):
        c=e*[sx,1,1];d=v-c;l=np.linalg.norm(d,axis=1);k=(l<r+.03)&(d[:,2]>-.2);v[k]=c+d[k]/l[k,None]*(r+.03)
    curve=dict(f=f,s=s,sf=sf,ss=ss,cx=cx,py=py,X=X,Z=Z,eye=e,er=r,src=src,dst=dst)
    return v,curve
def mix_front(name,im,c):
    """Hide the photographed eyeball: the modelled one takes its place."""
    f=c['f'];u,l=eye_curves(f);poly=np.vstack([u+[0,1.5],l[::-1]-[0,1.0]]).astype(np.int32);m=np.zeros(im.shape[:2],np.uint8);cv2.fillPoly(m,[poly],1);m=cv2.dilate(m,np.ones((3,3)));y0,y1,x0,x1=int(f['up'][1])-40,int(f['lo'][1])+40,int(f['ein'][0])-40,int(f['eout'][0])+40
    q=np.clip(im[y0:y1,x0:x1],0,255).astype(np.uint8);im[y0:y1,x0:x1]=cv2.inpaint(q,m[y0:y1,x0:x1],3,cv2.INPAINT_TELEA);return im
def bake(name,v,c):
    T,W=raster();n=normals(v,F0);im,solid=photo(name);f,s,sf=c['f'],c['s'],c['sf'];im=mix_front(name,im,c);H,Wd=im.shape[:2];on=T>=0;tri=F0[T[on]];w=W[on][...,None];p=(v[tri]*w).sum(1);nn=unit((n[tri]*w).sum(1));isl=ISL[T[on]]
    ax=np.abs(p[:,0]);fy=c['py']-(p[:,1]-76.67)/sf;fx=c['cx'](fy)+ax/sf
    I=[k for k in s if k in BS];tz=[c['Z'](s[k]) for k in I]
    # Side view: where each modelled feature sits in that photograph.
    ys=dict(zip(BF,c['dst'][:len(BF),1]));ys['chinb']=ys['chin'];extra=dict(zip(('glab','chinf','throat','ek'),c['dst'][len(BF):len(BF)+4,1]));ys.update(extra);a=np.array([[c['Z'](s[k]),ys[k]] for k in I]);b=np.array([s[k] for k in I]);lin=lambda q:np.stack([(c['z0']-q[:,0])/c['ss'],s['pupil'][1]-(q[:,1]-76.67)/c['ss']],1) if 'z0' in c else None
    base=lambda q:np.stack([s['pupil'][0]-(q[:,0]-c['Z'](s['pupil']))/c['ss'],s['pupil'][1]-(q[:,1]-76.67)/c['ss']],1);g=np.stack(np.meshgrid(np.linspace(-9,20,117),np.linspace(55,92,149)),-1).reshape(-1,2);far=np.array([[-8,60],[-8,75],[-8,90],[5,92],[20,90],[20,60],[5,56]],float);da=np.vstack([a,far]);dd=np.vstack([b-base(a),far*0])
    # The far points follow the average so that the skull does not shear.
    dd[len(a):]=(b-base(a)).mean(0);off=RBF(da,dd,kernel='thin_plate_spline',smoothing=.5)(g).reshape(149,117,2).astype(np.float32);gx,gy=(p[:,2]+9)/.25,(p[:,1]-55)/.25;q=base(p[:,[2,1]])+np.stack([nd.map_coordinates(off[...,i],np.stack([gy,gx]),order=1,mode='nearest') for i in(0,1)],1);sx,sy=q[:,0],q[:,1]
    # Back view: centre and crown from its outline.
    x0=int(Wd*.68);cols=np.where(solid[int(np.where(solid[:,x0:].sum(1)>40)[0][0])+200:,x0:].sum(0)>0)[0];bt=np.where(solid[:,x0:].sum(1)>40)[0][0];row=np.where(solid[bt+220,x0:])[0];bx0=x0+(row[0]+row[-1])/2;ft=np.where(solid[:,:Wd//3].sum(1)>40)[0][0];by=fy-ft+bt;bx=bx0+ax/sf
    big=lambda x,y:np.concatenate([samp(im,x[i:i+30000,None],y[i:i+30000,None])[:,0] for i in range(0,len(x),30000)])
    cf,cs,cb=big(fx,fy),big(sx,sy),big(bx,by);own=big(c['cx'](fy)+p[:,0]/sf,fy);nz=nn[:,2];wf=step(.32,.66,nz);wb=step(.35,.72,-nz);wf[isl>5]=0;wb[(isl==6)|(isl==7)]=0;
    # Around the mouth, the nose and the eyes only the front view is sharp.
    near=step(1.25,.85,np.hypot(ax/4.6,(p[:,1]-73.2)/7.5))*step(10.0,11.6,p[:,2]);wf=np.maximum(wf,near*step(-.05,.18,nz)*(isl==5));ws=np.clip(1-wf-wb,0,1)
    def img(a):o=np.zeros((A,A)+a.shape[1:],np.float32);o[on]=a;return o
    MF,MS,MB=[cv2.GaussianBlur(img(q),(0,0),5) for q in(wf,ws,wb)];IF,IS,IB=img(cf),img(cs),img(cb)
    IO=img(own);LG=lambda a:np.log(np.maximum(a,4));d=cv2.GaussianBlur((LG(IF)-LG(IO))*on[...,None],(0,0),26)/(cv2.GaussianBlur(on.astype(np.float32),(0,0),26)[...,None]+1e-6);w=img((step(77.7,78.7,p[:,1])*step(5.6,4.4,ax)*(isl==5)*.85).astype(np.float32))[...,None];IF=IF*(1-w)+IO*np.exp(np.clip(d,-.8,.8))*w
    def even(ref,x,w,s=70):
        w=w*(ref.min(-1)>6)*(x.min(-1)>6)*on;q=cv2.GaussianBlur((np.log(np.maximum(ref,4))-np.log(np.maximum(x,4)))*w[...,None],(0,0),s);d=cv2.GaussianBlur(w,(0,0),s);return x*np.exp(np.clip(q/(d[...,None]+.02*d.max()+1e-9),-.7,.7))
    lum=lambda a:a@np.float32([.11,.59,.30])
    hairish=(lambda a:(lum(a)<62)) if name!='hans' else (lambda a:(a.max(-1)-a.min(-1)<46)&(lum(a)>90))
    skin=~(hairish(IF)|hairish(IS));IS=even(IF,IS,np.minimum(MF,MS)*skin)
    IB=even(IS,IB,np.minimum(MS,MB));t=(MF+MS+MB)[...,None]+1e-6;tex=(IF*MF[...,None]+IS*MS[...,None]+IB*MB[...,None])/t
    pos=img(p.astype(np.float32));nor=img(nn.astype(np.float32));isl=img(isl.astype(np.float32)).astype(int)
    # Under the chin no photograph sees anything: carry the skin around it on.
    un=step(.22,.55,-nor[...,1])*(pos[...,2]>5.5)*(pos[...,1]<67.6)*(isl==5);un=np.maximum(un,(step(71.5,70.2,pos[...,1])*step(3.0,1.5,pos[...,2])*(isl==5)) if name in('doctor','yangjin') else 0);ok=((un<.05)&on&(isl==5)&(pos[...,1]>58)&(np.abs(pos[...,0])<7)&(lum(tex)>50)).astype(np.float32);B_=lambda q:cv2.GaussianBlur(q,(0,0),38)+.02*cv2.resize(cv2.GaussianBlur(cv2.resize(q,(256,256),interpolation=cv2.INTER_AREA),(0,0),26),(A,A));fill=B_(tex*ok[...,None])/(B_(ok)[...,None]+1e-6);grain=cv2.GaussianBlur(np.random.default_rng(1).normal(size=(A,A)).astype(np.float32),(0,0),2.2)*14;ni=nd.distance_transform_edt(~on,return_distances=False,return_indices=True);tex=tex[ni[0],ni[1]];un=cv2.GaussianBlur(un.astype(np.float32)[ni[0],ni[1]],(0,0),7)[...,None];tex=tex*(1-un)+(fill*.92+grain[...,None])*un
    return tex,on,pos,nor,isl
def save(path,v,uv,n,J,W,groups,bones,joints,x=None,**more):
    """The compact format of blender/people.py, with one index range per material."""
    lo,hi=v.min(0),v.max(0);idx=np.concatenate([g.reshape(-1) for g in groups]).astype(np.uint32);sizes=[g.size for g in groups]
    head=dict(n=len(v),t=len(idx)//3,lo=lo.round(5).tolist(),hi=hi.round(5).tolist(),bones=bones,joints=joints,groups=sizes,**more);h=json.dumps(head,separators=(',',':')).encode();h+=b' '*((-len(h))%4)
    pos=np.zeros((len(v),4),np.uint16);pos[:,:3]=np.round((v-lo)/(hi-lo)*65535);nr=np.zeros((len(v),4),np.int8);nr[:,:3]=np.round(unit(n)*127)
    Path(path).write_bytes(struct.pack('<I',len(h))+h+pos.tobytes()+np.round(np.clip(uv,0,1)*65535).astype(np.uint16).tobytes()+nr.tobytes()+J.astype(np.uint8).tobytes()+W.astype(np.uint8).tobytes()+(b'' if x is None else np.round(np.clip(x,0,1)*255).astype(np.uint8).tobytes())+idx.astype(np.uint16).tobytes())

# Atlas below the unwrapped face: hair cards, eyes, cloth, long hair, small flats.
CARD=(0,1216,1024,512);EYE=(1040,1216,320,320);CLOTH=(1376,1216,672,512);LONG=(0,1744,512,288);JACK=(520,1744,504,288);INNER=(1040,1744,1000,288);LASH=(1040,1640,320,80);FLAT=dict(mouth=(1040,1560,60,60),teeth=(1112,1560,120,60),frame=(1244,1560,60,60))
def at(box,u,v):x,y,w,h=box;return np.stack([(x+2+np.asarray(u)*(w-4))/A,1-(y+2+np.asarray(v)*(h-4))/A],-1)
def strands(col,w,h,n,g,tip=True):
    """One lock: many hairs that gather towards the tip. Colour and coverage."""
    al=np.zeros((h,w),np.float32);sh=np.full((h,w),.5,np.float32);t=np.linspace(0,1,40)
    for _ in range(n):
        a=g.uniform(.08,.92);b=.5+(a-.5)*g.uniform(.25,.8)+g.normal()*.05;bow=g.normal()*.07;end=g.uniform(.62,1) if tip else 1;x=(a+(b-a)*t**1.4+bow*np.sin(np.pi*t))*w;y=t*end*(h-1);q=np.stack([x,y],1);wd=g.uniform(1.6,3.4)*w/128;tone=g.uniform(.15,1)
        for i in range(39):
            k=max(1.,wd*(1-t[i]**2*.75));p0,p1=[tuple(int(round(z*16)) for z in q[j]) for j in(i,i+1)];cv2.line(al,p0,p1,1.,max(1,int(round(k))),cv2.LINE_AA,4);cv2.line(sh,p0,p1,float(tone*(.55+.45*t[i])),max(1,int(round(k*.7))),cv2.LINE_AA,4)
    c=np.float32(col[::-1])[None,None];dark=max(col)<90;rgb=c*(.55+1.5*sh[...,None]) if dark else c*(.74+.42*sh[...,None]);return rgb,al
def paint_extras(name,tex,alpha):
    g=np.random.default_rng(sum(map(ord,name)));st=STYLE[name];col=st['hair'];put=lambda b,im:tex.__setitem__((slice(b[1],b[1]+b[3]),slice(b[0],b[0]+b[2])),im)
    x,y,w,h=CARD
    for i in range(8):
        rgb,al=strands(col,w//8,h,(26,34,22,30,16,28,38,12)[i],g);tex[y:y+h,x+i*w//8:x+(i+1)*w//8]=rgb;alpha[y:y+h,x+i*w//8:x+(i+1)*w//8]=al
    # Long hair, running along x.
    x,y,w,h=LONG;q=sum(cv2.resize(g.normal(size=(h//a,max(2,w//b))).astype(np.float32),(w,h),interpolation=cv2.INTER_CUBIC)*c for a,b,c in((1,220,.22),(3,300,.26),(9,400,.22)));put(LONG,np.float32(col[::-1])*(1.15+np.clip(q,-.7,1.1))[...,None])
    # Eye: fibres, limbal ring, veins towards the corners, shade under the lid.
    x,y,w,h=EYE;yy,xx=np.mgrid[0:h,0:w];ex,ey=(xx-w/2+.5)/(w/2),(yy-h/2+.5)/(h/2);R0=np.hypot(ex,ey);an=np.arctan2(ey,ex)
    n=cv2.resize(g.normal(size=(1,160)).astype(np.float32),(720,1),interpolation=cv2.INTER_CUBIC)[0];n2=cv2.resize(g.normal(size=(1,46)).astype(np.float32),(720,1),interpolation=cv2.INTER_CUBIC)[0];ai=((an+np.pi)/(2*np.pi)*719).astype(int);RI=.445;pr=.165;u=R0/RI
    iris=np.float32(st['iris'][::-1])[None,None]*(1+.10*n[ai]+.10*n2[ai])[...,None]*(1.25-.35*np.abs(u-.62))[...,None]*(1-.72*step(.80,1.0,u))[...,None];iris=iris*step(pr*.9,pr*1.12,R0)[...,None]+4*(1-step(pr*.9,pr*1.12,R0))[...,None]
    sc=np.float32((172,184,196))[None,None]*(1-.22*step(.40,1,np.abs(ex)))[...,None]*(1-np.float32((.20,.17,.02))*step(.5,1.05,np.abs(ex))[...,None]);v=cv2.GaussianBlur(g.normal(size=(h,w)).astype(np.float32),(0,0),5,sigmaY=2);sc=sc*(1+v*.25)[...,None];m=step(RI*1.05,RI*.94,R0)[...,None];e=(sc*(1-m)+iris*m)*(1-.55*step(.12,-.40,ey))[...,None]*(1-.16*step(.2,.5,ey))[...,None];put(EYE,e)
    x,y,w,h=LASH;al=np.zeros((h,w),np.float32)
    for i in range(120):
        a=(i+g.uniform())/120;t=np.linspace(0,1,14);L=g.uniform(.6,1)*(.55+.45*np.sin(np.pi*min(1,a*1.02))**.5);q=np.stack([(a+(a-.42)*.12*t**1.5+g.normal()*.006*t)*w,(1-t*L)*(h-1)],1)
        for j in range(13):cv2.line(al,tuple(int(z*16) for z in q[j]),tuple(int(z*16) for z in q[j+1]),1.,2 if t[j]<.4 else 1,cv2.LINE_AA,4)
    al[-6:]=1;put(LASH,np.float32((12,12,16)));alpha[y:y+h,x:x+w]=al
    for k,c in dict(mouth=(26,18,46),teeth=(176,200,208),frame=(20,18,18)).items():put(FLAT[k],np.float32(c)[None,None])
    # Cloth of the jacket from the full-length picture, and the layer underneath.
    q=cv2.imread(str(R/f'.cache/people/{name}.png')).astype(np.float32);bw=q.shape[1]//3;q=q[:,2*bw:];sb=(q[...,1]-np.maximum(q[...,0],q[...,2])<18);sb=nd.binary_opening(sb,iterations=2);y0=np.where(sb.sum(1)>30)[0][0];cx=int(np.median(np.where(sb[y0+300])[0]));a,b=dict(mingma=(.250,.33),pasang=(.262,.33),yangjin=(.235,.34),nima=(.170,.29),doctor=(.300,.40),hans=(.250,.35))[name];pc=q[y0+int(a*1200):y0+int(b*1200),cx-75:cx+75];x,y,w,h=JACK;pc=cv2.resize(pc,(w,h),interpolation=cv2.INTER_CUBIC);lo_=cv2.GaussianBlur(pc,(0,0),60);pc=lo_.mean((0,1))+(pc-lo_)*.9+(lo_-lo_.mean((0,1)))*.35;yy,xx=np.mgrid[0:h,0:w];wv=np.sin(xx*1.9)*np.sin(yy*1.9)*.05+cv2.GaussianBlur(g.normal(size=(h,w)).astype(np.float32),(0,0),.9)*.05;put(JACK,pc*(1+wv)[...,None])
    ic=dict(mingma=(58,60,66),pasang=(30,31,34),yangjin=(34,44,74),nima=(168,152,134),doctor=(108,112,122),hans=(44,54,50))[name];x,y,w,h=INNER;f1=cv2.GaussianBlur(g.normal(size=(h,w)).astype(np.float32),(0,0),1.6)*3;f2=cv2.GaussianBlur(g.normal(size=(h,w)).astype(np.float32),(0,0),12)*12;put(INNER,np.float32(ic[::-1])[None,None]*(1+.13*f1+.10*f2)[...,None])
    x,y,w,h=CLOTH
    if st.get('hat'):
        yy,xx=np.mgrid[0:h,0:w].astype(np.float32);rib=(xx/w*24)%1;ro=(yy+np.abs(rib-.5)*22)/h*46%1;kn=.72+.36*np.sin(np.pi*rib)**.7*(.62+.38*np.sin(np.pi*ro));heather=cv2.GaussianBlur(g.normal(size=(h,w)).astype(np.float32),(0,0),1.6)*1.6+cv2.GaussianBlur(g.normal(size=(h,w)).astype(np.float32),(0,0),9)*3;put(CLOTH,np.float32((150,152,156))[None,None]*(kn*(1+.16*heather))[...,None])
class Mesh:
    def __init__(s):s.v=[];s.u=[];s.n=[];s.f=[[],[],[]];s.k=0;s.x=[]
    def add(s,v,u,n,f,g=0,x=None):s.v.append(v);s.u.append(u);s.n.append(n);s.f[g].append(np.asarray(f)+s.k);s.k+=len(v);s.x.append(np.zeros((len(v),4)) if x is None else x)
def grid(a,b,wrap=False):
    i=np.arange(a*b).reshape(a,b);j=np.roll(i,-1,1) if wrap else i[:,1:];i0=i if wrap else i[:,:-1];p,q,r,t=i0[:-1],j[:-1],j[1:],i0[1:];return np.concatenate([np.stack([p,q,r],-1).reshape(-1,3),np.stack([p,r,t],-1).reshape(-1,3)])
def spline(p,n):
    from scipy.interpolate import CubicSpline
    p=np.array(p,float);t=np.append(0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1)));return CubicSpline(t,p)(np.linspace(0,t[-1],n))
def tube(M,path,ra,rb,box,sides=14,g=0,up=(1,0,0),ulen=1,vr=1.,x=None):
    """Sweep an ellipse along a path; u runs along it."""
    path=np.asarray(path,float);n=len(path);ra,rb=np.broadcast_to(ra,n),np.broadcast_to(rb,n);T=unit(np.gradient(path,axis=0));a=np.linspace(0,2*np.pi,sides+1);V=[];N=[];U=[];S=np.array(up,float)
    for i in range(n):
        S=unit(S-T[i]*(S@T[i]));B=np.cross(T[i],S);c,s=np.cos(a)[:,None],np.sin(a)[:,None];V.append(path[i]+S*c*ra[i]+B*s*rb[i]);N.append(unit(S*c/max(ra[i],1e-3)+B*s/max(rb[i],1e-3)));U.append(at(box,np.full(sides+1,abs((i/(n-1)*ulen+1)%2-1)),np.abs((np.abs(np.linspace(-1,1,sides+1))*vr+1)%2-1)))
    f=grid(n,sides+1);V,N,U=map(np.concatenate,(V,N,U));q=np.cross(V[f[:,1]]-V[f[:,0]],V[f[:,2]]-V[f[:,0]]);f=f if np.einsum('ij,ij->i',q,N[f[:,0]]).sum()>0 else f[:,::-1];M.add(V,U,N,f,g,x)
def cards(M,p,n,d,L,wide,lift,g,droop=.24,shade=None):
    k=len(p);s=np.linspace(0,1,5);d=unit(d-n*(d*n).sum(1)[:,None]);side=unit(np.cross(d,n));tw=g.normal(size=(k,1))*.35;side=unit(side+n*tw);sq=g.integers(0,8,k);flip=g.integers(0,2,k)
    c=p[:,None]+d[:,None]*(L*np.cos(lift))[:,None,None]*s[None,:,None]+n[:,None]*(L*np.sin(lift))[:,None,None]*(s*(1.25-.45*s))[None,:,None]-np.array([0,1,0])*(L*droop)[:,None,None]*(s*s)[None,:,None]-n[:,None]*.12*(1-s)[None,:,None]
    w=wide[:,None]*(1-.25*s)[None];V=np.stack([c-side[:,None]*w[...,None]/2,c+side[:,None]*w[...,None]/2],2);T=np.gradient(c,axis=1);N=unit(np.repeat((n[:,None]*.85+unit(np.cross(side[:,None],T))*.35)[:,:,None],2,2));u=np.stack([sq+np.where(flip,.04,.96),sq+np.where(flip,.96,.04)],1)/8
    U=at(CARD,np.broadcast_to(u[:,None],(k,5,2)),np.broadcast_to(s[None,:,None],(k,5,2)));f=grid(5,2);F=(f[None]+np.arange(k)[:,None,None]*10).reshape(-1,3);M.add(V.reshape(-1,3),U.reshape(-1,2),N.reshape(-1,3),F,2)
def look(tex,uv):q=uv*[A,A];return nd.map_coordinates(tex,np.stack([A-q[:,1]-.5,q[:,0]-.5]),order=1,mode='nearest')
def build(name):
    g=np.random.default_rng(11);st=STYLE[name];v,c=fit(name);tex,on,pos,nor,isl=bake(name,v,c);f,s=c['f'],c['s'];T,W=raster();lum=tex@np.float32([.11,.59,.30])
    B0=np.zeros((A,A,3),np.float32);tri=F0[T[on]];B0[on]=(V0[tri]*W[on][...,None]).sum(1)   # position on the base head
    if name=='hans':hs=(tex.max(-1)-tex.min(-1)<50)&(lum>88)
    else:hs=lum<66
    bx,by,bz=np.moveaxis(B0,-1,0);hair=hs&(isl==5)&((by>80.3)|(bz<8.2))&(by>66.5)&~((by<80.5)&(bz>9.5))&~((by<73.5)&(bz>3));beard=hs&(isl==5)&(by<73.0)&(by>63.5)&(bz>3.2)&(np.abs(bx)<8)
    def big_(m):
        l,k=nd.label(cv2.morphologyEx(m.astype(np.uint8),cv2.MORPH_OPEN,np.ones((9,9))));z=nd.sum(np.ones_like(l),l,range(1,k+1));return m&np.isin(l,[i+1 for i in range(k) if z[i]>.12*z.max()])
    near_=nd.distance_transform_edt(~(on&(isl==5)),return_distances=False,return_indices=True);clean=lambda m,a,b:cv2.GaussianBlur(cv2.morphologyEx(cv2.morphologyEx(big_(m)[near_[0],near_[1]].astype(np.float32),cv2.MORPH_CLOSE,np.ones((a,a))),cv2.MORPH_OPEN,np.ones((b,b))),(0,0),7);hair,beard=clean(hair,25,15),clean(beard,21,9)
    if 'n' in st:hair=np.maximum(hair,(step(75.5,77,by)*step(3.2,1.5,bz)*(isl==5)).astype(np.float32))
    if st.get('beard'):beard=np.maximum(beard,(isl==5)*(np.maximum(step(63.8,64.8,by)*step(68.0,67.3,by)*step(5.5,7.5,bz),step(70.2,70.5,by)*step(71.9,71.5,by)*step(3.5,2.9,np.abs(bx))*step(13,14,bz))*.8).astype(np.float32))
    idx0=nd.distance_transform_edt(~on,return_distances=False,return_indices=True)
    # Less of the orange the pictures were given; hair on the crown gets clean strands.
    gray=lum[...,None];m=step(30,75,gray) if name!='hans' else 1.;sat=dict(mingma=.74,pasang=.76,nima=.72,yangjin=.80,hans=.82,doctor=.86)[name];gain=dict(mingma=1.04,pasang=1.08,nima=1.06,yangjin=1.06,hans=1.0,doctor=1.0)[name];tex=tex*(1-m)+(gray+(tex-gray)*sat)*gain*m;im0=tex[idx0[0],idx0[1]];d=cv2.GaussianBlur(im0,(0,0),5)-cv2.GaussianBlur(im0,(0,0),46);a=np.abs(d@np.float32([.11,.59,.30]));fine=im0-cv2.GaussianBlur(im0,(0,0),5);tex=tex-fine*(dict(mingma=.25,nima=.6).get(name,0)*step(40,18,np.abs(fine).max(-1))*(isl==5))[...,None];face=np.clip(1-hair*1.5-beard*1.5,0,1)*(isl==5);tex=tex-d*(dict(nima=.80,mingma=.62,pasang=.5).get(name,.35)*step(64,26,a)*face)[...,None]
    alpha=np.ones((A,A),np.float32);idx=nd.distance_transform_edt(~on,return_distances=False,return_indices=True);tex=tex[idx[0],idx[1]]
    crown=(hair*(step(.45,.8,nor[...,1])*.9+.1 if name!='hans' else .55+.4*step(.4,.8,nor[...,1])))
    if 'n' in st:crown=np.maximum(crown,hair*step(77,80,by)*step(2,-1,bz)*step(6,3.5,np.abs(bx))*.95)
    if name=='doctor':crown=hair*step(.5,.85,hair)*step(79.5,81.5,by)*step(3,7,bz)*.85
    crown=crown[...,None];gn=np.random.default_rng(3).normal(size=(420,420)).astype(np.float32);th=np.arctan2(pos[...,0],pos[...,2]+3);ps=nd.map_coordinates(cv2.GaussianBlur(gn,(0,0),.8),np.stack([(th*66)%419,(np.hypot(pos[...,0],pos[...,2])*1.6)%419]),order=1);tex=tex*(1-crown)+np.float32(st['hair'][::-1])*((1.25 if name!='hans' else .92)+np.clip(ps*(1.1 if name!='hans' else .35),-.7,1.2))[...,None]*crown
    k_=((isl==8)|(isl==9))[...,None];tex=np.where(k_[idx0[0],idx0[1]]&~(on[...,None]&(isl==5)[...,None]),np.float32((92,98,150))[None,None],tex)
    e_=((isl==6)|(isl==7))[...,None];tex=np.where(e_,tex*.62+.38*(tex*e_).sum((0,1))/e_.sum(),tex)
    paint_extras(name,tex,alpha);tex=np.clip(tex,0,255)
    # Vertices with their own texture coordinates.
    keep=ISL>=3;F=F0[keep];L=L0[keep];lab=np.repeat(ISL[keep],3);u16=np.round(UV[L.reshape(-1)]*65535).astype(np.int64);key=np.stack([F.reshape(-1),u16[:,0],u16[:,1],lab],1);uq,inv=np.unique(key,axis=0,return_inverse=True);vi=uq[:,0];U=uq[:,1:3]/65535;lb=uq[:,3];U[(lb==3)|(lb==4)]=at(FLAT['mouth'],.5,.5)
    hv=np.zeros(len(V0));bv=hv.copy();sel=lb>=5;np.maximum.at(hv,vi[sel],look(hair,U[sel]));np.maximum.at(bv,vi[sel],look(beard,U[sel]));ear=np.unique(F0[(ISL==6)|(ISL==7)]);hv[ear]=0;from_=np.where((V0[:,1]>79)&(V0[:,2]<13))[0];from scipy.spatial import cKDTree as KD;dd,ii=KD(V0[from_]).query(V0[from_],24);ww=np.exp(-(dd/.7)**2);hv[from_]=(hv[from_][ii]*ww).sum(1)/ww.sum(1);n=normals(v,F0);skull=v.copy()
    # How far the hair stands off the skull.
    if st.get('hat'):t=.25*np.ones(len(v))
    elif st.get('tail'):t=.95*step(-.1,.6,n[:,1])+.55+.35*step(.2,.8,-n[:,2])
    else:t=st['top']*.33*step(-.05,.75,n[:,1])+st['side']*.24
    v=v+n*(t*step(.25,.95,hv))[:,None]
    if st.get('beard'):v=v+n*(.55*step(.3,.95,bv)*step(74,71.5,V0[:,1]))[:,None]
    v[np.abs(V0[:,0])<1e-3,0]=0;n=normals(v,F0);n[np.abs(V0[:,0])<1e-3,0]=0;n=unit(n);M=Mesh()
    # Movement: jaw weight, upper lid, lower lid.
    X=np.zeros((len(V0),4));up4=np.unique(F0[ISL==4]);lo3=np.unique(F0[ISL==3]);both=np.intersect1d(up4,lo3);b5=np.unique(F0[ISL==5]);edge_=np.concatenate([np.intersect1d(b5,up4),np.intersect1d(b5,lo3)]);o=np.argsort(np.abs(V0[edge_,0]));ex=np.abs(V0[edge_,0])[o];seam=np.interp(np.abs(V0[:,0]),ex,nd.uniform_filter1d(V0[edge_,1][o],9));soft=.06+2.2*step(1.9,3.6,np.abs(V0[:,0]));j=step(soft,-soft,V0[:,1]-seam)*step(3.0,11.5,V0[:,2]-.10*(V0[:,1]-65)*0)*step(60.5,65.5,V0[:,1]-.35*(9-V0[:,2]).clip(0));j[lo3]=np.where(V0[lo3,2]>8,1,j[lo3]);lip_=np.exp(-((V0[:,1]-seam)/1.1)**2)*(V0[:,2]>10);j=j*(1-lip_*.80*np.clip(np.abs(V0[:,0])/2.6,0,1)**2);j[up4]=np.where(np.abs(V0[up4,0])<2.4,0,j[up4]);X[:,0]=j
    e,r=c['eye'],c['er'];el=lambda k:np.degrees(np.arcsin(np.clip((c['X'](f[k])[1]-e[1])/r,-1,1)));a1,a0=el('up'),el('lo')
    for sx in(1,-1):
        d=v-e*[sx,1,1];l=np.linalg.norm(d,axis=1);ph=np.degrees(np.arctan2(d[:,1],np.maximum(d[:,2],1e-6)));q=step(r+1.9,r+.7,l)*step(1.85,1.15,np.abs(d[:,0]))*(d[:,2]>0);mid=a1*.45+a0*.55;X[:,1]+=q*step(a1+33,a1+2,ph)*(ph>mid);X[:,2]+=q*step(a0-20,a0-2,ph)*(ph<=mid)
    M.add(v[vi],U,n[vi],inv.reshape(-1,3),0,X[vi])
    # Eyes.
    k=21;ang=np.linspace(-1.05,1.05,k);gx,gy=np.meshgrid(ang,ang);d=unit(np.stack([np.sin(gx)*np.cos(gy),np.sin(gy),np.cos(gx)*np.cos(gy)],-1)).reshape(-1,3);ft=grid(k,k);uvE=at(EYE,.5+.5*np.clip(d[:,0]*r/1.25,-1,1),.5-.5*np.clip(d[:,1]*r/1.25,-1,1))
    for sx in(1,-1):M.add(e*[sx,1,1]+d*r,uvE,d,ft,1)
    # Lashes along the upper lid.
    cu=eye_curves(f)[0][2:-1:2];P2=np.array([c['X'](q) for q in cu]);q=v[(n[:,2]>0)&(v[:,2]>e[2])&(np.abs(v[:,0]-e[0])<3)];z=np.array([q[np.argsort(((q[:,:2]-a)**2).sum(1))[:3],2].max() for a in P2]);base=np.c_[P2,nd.gaussian_filter1d(z,1.2)+.03];LL=.62 if name in('doctor','yangjin') else .40;fan=(base[:,0]-e[0])*.16;tip=base+np.c_[fan,np.full(len(base),.22),np.full(len(base),.75)]*LL
    for sx in(1,-1):
        V=np.concatenate([base*[sx,1,1],tip*[sx,1,1]]);uu=np.linspace(0,1,len(base));U_=np.concatenate([at(LASH,uu,np.ones(len(uu))),at(LASH,uu,np.zeros(len(uu)))]);x=np.zeros((len(V),4));x[:,1]=step(0,.12,np.tile(uu,2))*step(1,.88,np.tile(uu,2));M.add(V,U_,np.tile([0.,.5,.8],(len(V),1)),grid(2,len(base)),2,x)
    # Teeth, seen only while somebody talks.
    a=np.linspace(-1.15,1.15,15);mz=c['Z'](s['mc']);sy=c['X'](f['seam'])[1];zf=c['Z'](s['seam'])
    for y0,y1,w in((sy-.34,sy+.75,0),(sy-.95,sy-.22,1)):
        q=np.stack([np.sin(a)*2.3,0*a,zf-1.25-(1-np.cos(a))*2.4],1);V=np.concatenate([q+[0,y0,0],q+[0,y1,0]]);x=np.zeros((30,4));x[:,0]=w;M.add(V,at(FLAT['teeth'],np.tile(np.linspace(0,1,15),2),np.full(30,.5)),np.tile(np.c_[np.sin(a),0*a,np.cos(a)],(2,1)),grid(2,15),0,x)
    # Hair and beard as locks.
    def scatter(w,count):
        ar=np.linalg.norm(np.cross(v[F0[:,1]]-v[F0[:,0]],v[F0[:,2]]-v[F0[:,0]]),axis=1)*(ISL==5)*w[F0].min(1);i=g.choice(len(F0),count,p=ar/ar.sum());b=g.dirichlet((1,1,1),count);return (v[F0[i]]*b[...,None]).sum(1),unit((n[F0[i]]*b[...,None]).sum(1))
    if 'n' in st:
        p,q=scatter((hv>.45)*1.,st['n']);wh=np.array([.8,87,-2.2]);d=p-wh;d=unit(d-q*(d*q).sum(1)[:,None]);d+=g.normal(size=d.shape)*.33+np.array([0,-.35,0])*step(.5,.1,q[:,1])[:,None];top=step(.10,.75,q[:,1]);Ln=(st['side']+(st['top']-st['side'])*top)*g.uniform(.65,1.12,len(p));cards(M,p,q,d,Ln,g.uniform(.75,1.35,len(p)),(.13+st['lift']*top)*g.uniform(.6,1.35,len(p)),g)
    if st.get('beard'):
        w=(bv>.42)*1.;p,q=scatter(w,620);d=np.c_[np.sign(p[:,0])*.35*step(0,2,np.abs(p[:,0])),-np.ones(len(p)),.15*np.ones(len(p))]+g.normal(size=p.shape)*.22;mus=step(c['X'](f['ulip'])[1]-.4,c['X'](f['ulip'])[1]+.1,p[:,1])*(np.abs(p[:,0])<3.4);Ln=(1.9-.95*mus)*g.uniform(.7,1.15,len(p));cards(M,p,q,d,Ln,g.uniform(.6,1.0,len(p)),.42*g.uniform(.6,1.3,len(p)),g,.10)
    if st.get('tail'):
        path=spline([(0,74.9,-2.6),(0,74.8,-6.4),(0,72.6,-10.4),(0,67.5,-14.6),(0,61,-18.6),(0,54,-20.6),(0,47,-20.8)],26);t=np.linspace(0,1,26);w=np.interp(t,[0,.10,.16,.35,.7,1],[1.5,1.25,1.4,2.3,2.2,.5]);tube(M,path,w*1.05,w*.72,LONG,16)
        i=g.integers(5,20,170);a=g.uniform(0,2*np.pi,170);Tn=unit(np.gradient(path,axis=0))[i];S=np.tile([1.,0,0],(170,1));Bn=np.cross(Tn,S);q=unit(S*np.cos(a)[:,None]+Bn*np.sin(a)[:,None]);p=path[i]+S*(np.cos(a)*w[i]*.98)[:,None]+Bn*(np.sin(a)*w[i]*.68)[:,None];cards(M,p,q,Tn+g.normal(size=q.shape)*.03,g.uniform(5,8.5,170),g.uniform(1.0,1.7,170),g.uniform(.0,.10,170),g,.03)
        band=path[3]+0;tt=unit(path[4]-path[2]);a=np.linspace(0,2*np.pi,25);ring=band+np.c_[np.cos(a),0*a,0*a]*1.42+np.cross(tt,[1,0,0])*np.sin(a)[:,None]*1.0
        for o in(-.28,.05,.38):tube(M,ring+tt*o,.22,.22,FLAT['frame'],8,0,tt)
    if st.get('glasses'):
        cy=e[1]-.28;zg=max(e[2]+r+.95,c['Z'](s['nas'])+.05);bend=lambda x:zg-.030*np.abs(x)**1.9*.55;a=np.linspace(0,2*np.pi,41);se=lambda t:np.sign(t)*np.abs(t)**.74;xo=e[0]+.05
        for sx in(1,-1):
            x=sx*(xo+2.32*se(np.cos(a)));y=cy+1.58*se(np.sin(a))+.10*(np.abs(x)-xo);tube(M,np.c_[x,y,bend(x)],.075,.10,FLAT['frame'],8,0,(0,0,1));o=sx*(xo+2.38);zz=bend(o);ez=V0[ear];hinge=[o,cy+.95,zz];et=np.array([c['X'](f['et'])[0]-.75,c['X'](f['et'])[1]-.35,c['Z'](s['et'])+.6]);tube(M,spline([hinge,[o+sx*.28,cy+.98,zz-.7],[sx*max(et[0],xo+3.3),(cy+.9+et[1])/2,(zz+et[2])/2],[sx*et[0],et[1],et[2]],[sx*(et[0]-.15),et[1]-1.6,et[2]-1.6]],18),.06,.17,FLAT['frame'],8,0,(1,0,0))
        x=np.linspace(-(xo-2.27),xo-2.27,11);tube(M,np.c_[x,cy+.62+.32*(1-(x/x[-1])**2),bend(x)+.10],.08,.10,FLAT['frame'],8,0,(0,0,1))
    if st.get('hat'):hat(M,v,V0,n,c)
    dress(name,M,v,c);im=np.dstack([tex,alpha*255]).clip(0,255).astype(np.uint8)
    from PIL import Image
    Image.fromarray(cv2.cvtColor(im,cv2.COLOR_BGRA2RGBA)).save(R/f'assets/people/{name}-head.webp',quality=86,method=4,exact=True);print(name,sum(map(len,M.v)),[sum(map(len,q)) for q in M.f],(R/f'assets/people/{name}-head.webp').stat().st_size//1024,'KB');return name
def body(name):
    """The body, with a finer mesh around the neck so the old head can be cut off cleanly."""
    b=(R/f'.cache/people/bodies/{name}.bin').read_bytes();k=struct.unpack('<I',b[:4])[0];h=json.loads(b[4:4+k]);o=4+k;n=h['n'];lo,hi=np.array(h['lo']),np.array(h['hi'])
    v=lo+np.frombuffer(b,np.uint16,n*4,o).reshape(n,4)[:,:3]/65535*(hi-lo);u=np.frombuffer(b,np.uint16,n*2,o+n*8).reshape(n,2)/65535;m=np.frombuffer(b,np.int8,n*4,o+n*12).reshape(n,4)[:,:3]/127;j=np.frombuffer(b,np.uint8,n*4,o+n*16).reshape(n,4);w=np.frombuffer(b,np.uint8,n*4,o+n*20).reshape(n,4)/255.;F=np.frombuffer(b,np.uint16,h['t']*3,o+n*24).reshape(-1,3).astype(int)
    W=np.zeros((n,len(h['bones'])));np.add.at(W,(np.arange(n)[:,None],j),w);X=np.c_[v,u,m,W];t=h['tall']
    for _ in range(6):
        E=np.sort(np.stack([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]],1).reshape(-1,2),1);c=(X[E[:,0],:3]+X[E[:,1],:3])/2;near=(c[:,1]>t*.70)&(c[:,1]<t*.90)&(np.abs(c[:,0])<.24);long_=(np.linalg.norm(X[E[:,0],:3]-X[E[:,1],:3],axis=1)>.013)&near;key=E[:,0]*len(X)+E[:,1];S=np.unique(key[long_])
        if not len(S):break
        ix=np.searchsorted(S,key).clip(0,len(S)-1);mid=np.where(S[ix]==key,len(X)+ix,-1).reshape(-1,3);X=np.r_[X,(X[S//len(X)]+X[S%len(X)])/2];G=[]
        for (a,b_,c_),(p,q,r_) in zip(F,mid):
            z=(p>=0)+(q>=0)+(r_>=0)
            if z==0:G.append((a,b_,c_))
            elif z==3:G+=[(a,p,r_),(p,b_,q),(r_,q,c_),(p,q,r_)]
            else:
                for _k in range(3):
                    if (z==1 and p>=0) or (z==2 and r_<0):break
                    a,b_,c_,p,q,r_=b_,c_,a,q,r_,p
                if z==1:G+=[(a,p,c_),(p,b_,c_)]
                else:G+=[(p,b_,q),(a,p,q),(a,q,c_)]
        F=np.array(G)
    return h,X[:,:3],F,X
SIZE=.985;NOSE=dict(mingma=.020,pasang=.004,yangjin=-.006,nima=.012,doctor=-.016,hans=.014);EYES=dict(mingma=.155,pasang=.160,yangjin=.162,nima=.152,doctor=.142,hans=.163)
def skin_neck(M,H):
    """Carry the open lower edge of the neck five centimetres further down."""
    f=M.f[0][0];P_=M.v[0];_,w=np.unique(np.round(P_,5),axis=0,return_inverse=True);w=w.reshape(-1);E=np.concatenate([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]);k=np.sort(w[E],1);k=k[:,0]*(w.max()+1)+k[:,1];_,i,n=np.unique(k,return_index=True,return_counts=True);E=E[i[n==1]];ym=P_[M.v[0][:,1]>-9][:,1].max();E=E[(P_[E][:,:,1]<ym-.19).all(1)]
    q=P_[E];c_=q.reshape(-1,3).mean(0);d=(q-c_)*[-.12,0,-.12]-[0,.05,0];V=np.concatenate([q[:,0],q[:,1],(q+d)[:,0],(q+d)[:,1]]);m=len(E);i=np.arange(m);U=np.concatenate([M.u[0][E[:,0]],M.u[0][E[:,1]]]*2);n=np.concatenate([M.n[0][E[:,0]],M.n[0][E[:,1]]]*2);F=np.r_[np.c_[i+m,i,i+2*m],np.c_[i+m,i+2*m,i+3*m]];M.add(V,U,n,F,0);H.append(np.tile(np.r_[H[0][E[:,0]],H[0][E[:,1]]],2))
def clip(F,X,f):
    """Keep the part of the mesh where f<0, cutting triangles along the line f=0."""
    s=f[F]>0;keep=F[~s.any(1)].tolist();X=list(X);made={}
    def cut(a,b):
        k=(min(a,b),max(a,b))
        if k not in made:t=f[a]/(f[a]-f[b]);made[k]=len(X);X.append(X[a]+(X[b]-X[a])*t)
        return made[k]
    for t,z in zip(F[s.any(1)&~s.all(1)],s[s.any(1)&~s.all(1)]):
        while not (z[0] and not z[2]) :t=np.roll(t,-1);z=np.roll(z,-1)
        a,b,c=map(int,t)
        if z[1]:keep.append((cut(b,c),c,cut(c,a)))
        else:p,q=cut(a,b),cut(c,a);keep+=[(p,b,c),(p,c,q)]
    return np.array(keep),np.array(X)
def dress(name,M,v,c):
    """Put the head on the body: scale, collar, hood, braid, weights; cut the old head off."""
    st=STYLE[name];h,B,F,X_=body(name);tall=h['tall'];bones=h['bones'];J=dict(zip(bones,h['joints']));ey=tall-EYES[name];zo=NOSE[name];to=lambda q:np.asarray(q)*SIZE*.01+[0,ey-76.67*SIZE*.01,zo];un_y=lambda y:(y-ey)/(SIZE*.01)+76.67
    row=lambda f:tall*(1-f);V=[to(q) for q in M.v];H=[]
    for q,x in zip(M.v,V):
        w=step(58.5,66.5,q[:,1]);far=step(-9,-15,q[:,2]);H.append(w*(1-far)+far*step(50,74,q[:,1])*.55)
    M.v=V;skin_neck(M,H);a=np.linspace(0,2*np.pi,65);S_,C_=np.sin(a),np.cos(a);nk=v*SIZE*.01+[0,ey-76.67*SIZE*.01,zo]
    zc=.5*(np.percentile(nk[(np.abs(v[:,1]-61)<1)][:,2],2)+np.percentile(nk[(np.abs(v[:,1]-61)<1)][:,2],98));ctr=np.array([0,zc])
    def ring(P_,y,dy,lim,out=np.max):
        k=np.abs(P_[:,1]-y)<dy;q=P_[k][:,[0,2]]-ctr;an=np.arctan2(q[:,0],q[:,1]);r=np.hypot(*q.T);ok=r<lim;an,r=an[ok],r[ok];o=np.array([r[np.abs(np.angle(np.exp(1j*(an-t))))<.16].max(initial=0) for t in a]);o[o==0]=np.median(o[o>0]);o=nd.gaussian_filter1d(o[:-1],2.2,mode='wrap');return np.append(o,o[0])
    neck=ring(nk,to([0,61.5,0])[1],.014,.12);chin=to([0,c['dst'][list(BF).index('chin'),1],0])[1];yb=row(.170);base=np.clip(ring(B,yb,.014,.175),neck+.02,.150);front=step(.95,.15,np.minimum(a,2*np.pi-a));back=step(1.6,2.9,np.minimum(a,2*np.pi-a))
    def loft(rows,box,wh,ur=1.,vr=1.):
        P_=np.stack([np.stack([ctr[0]+S_*r,np.broadcast_to(y,65),ctr[1]+C_*r],1) for r,y in rows]);d=np.append(0,np.cumsum(np.linalg.norm(np.diff(P_,axis=0),axis=2).mean(1)));U=at(box,np.broadcast_to(np.abs(((a/np.pi*ur+1)%2)-1),(len(rows),65)),np.broadcast_to(np.abs((d/d[-1]*vr+1)%2-1)[:,None],(len(rows),65)));f=grid(len(rows),65);q=P_.reshape(-1,3);n=normals(q,f);w=n.reshape(len(rows),65,3);w[:,0]=w[:,-1]=unit(w[:,0]+w[:,-1]);return q,U.reshape(-1,2),n,f
    SKIN_=[]
    def add(part,wh,soft=False):
        q,U,n,f=part;m_=len(n)*2//5;out=(n[:m_]*(q[:m_]-np.array([0,0,zc]))*[1,0,1]).sum()
        if out<0:f=f[:,::-1];n=-n
        if soft:SKIN_.append((sum(map(len,M.v)),len(q)))
        M.add(q,U,n,f,0);H.append(np.full(len(q),wh))
    crease=lambda y,s:.0022*np.sin(5*a+s)+.0016*np.sin(11*a+2.3*s)
    # Where the collar meets the jacket: rays from a point in the neck, down and out.
    hood=name!='nima';C0=np.array([0,yb+.07,zc]);front=np.minimum(a,2*np.pi-a);bk=step(1.35,2.5,front);D_=B-C0;hr=np.hypot(D_[:,0],D_[:,2]);el_=np.arctan2(D_[:,1],hr);az=np.arctan2(D_[:,0],D_[:,2]);dist=np.linalg.norm(D_,axis=1)
    side_=np.exp(-((front-1.55)/.5)**2);want=-np.radians(np.interp(front,[0,.6,1.3,2.05,2.45,2.8,np.pi],[33 if name=='doctor' else 40,34 if name=='doctor' else 37,30,30,35,44 if hood else 36,50 if hood else 38]));reach=np.zeros(65)
    for i,(t,e_) in enumerate(zip(a,want)):
        da=np.abs(np.angle(np.exp(1j*(az-t))));k=(da<.20)&(np.abs(el_-e_)<.09)&(dist<np.interp(front[i],[0,1.2,1.9,2.6],[.26,.175,.18,.28]))&(hr>.07);reach[i]=np.percentile(dist[k],50) if k.sum()>3 else 0
    ok_=reach>0;reach=np.interp(np.arange(65),np.where(ok_)[0],reach[ok_]);reach=np.append(q_:=nd.gaussian_filter1d(nd.median_filter(reach[:-1],5,mode='wrap'),2.0,mode='wrap'),q_[0])
    re_=reach*np.cos(want);ye=C0[1]+reach*np.sin(want);notch=np.exp(-(front/.30)**2)
    # Inner layer: close to the neck, a little higher than the jacket.
    high=dict(doctor=.004,nima=-.022,hans=-.010).get(name,-.004);yt=chin-.009+high-.008*step(1.2,.2,front)+.020*bk;R1=neck+.007
    add(loft([(np.maximum(R1+.03,re_*.72),ye+.02),(R1+.012,yb+(yt-yb)*.3),(R1+.004,yb+(yt-yb)*.75),(R1+.003,yt-.004),(R1+.0005,yt),(R1-.003,yt-.003),(R1-.006,yt-.02)],INNER,.2),.22)
    # Jacket collar and hood: one sheet, from under the shoulder seam up to the rim and in again.
    big=dict(mingma=1.,pasang=1.05,yangjin=1.1,doctor=.8,hans=1.1,nima=0)[name];rim=yt-dict(doctor=.010,nima=.010).get(name,.012)-.036*notch+(.010 if hood else .006)*bk;rim=np.maximum(rim,ye+.016);rt=np.minimum(neck+.030+.018*bk*big,re_-.012)
    print(name,'collar',dict(zip([0,45,90,135,180],zip((re_*1000).round()[[0,8,16,24,32]],((ye-yb)*1000).round()[[0,8,16,24,32]],((rim-yb)*1000).round()[[0,8,16,24,32]]))));A_=[(re_-.018,ye-.050),(re_-.006,ye-.016),(re_+.001,ye-.002),(re_+.004,ye+.010)];h_=rim-ye
    def mix(f,bb):return (f[0]*(1-bk*big)+bb[0]*bk*big,f[1]*(1-bk*big)+bb[1]*bk*big) if big else f
    lin=lambda t,o=0.:(re_+(rt-re_)*t**(.8 if hood else 1.35)+o,ye+h_*t)
    A_+=[mix(lin(.25,.006),(re_+.020,ye+h_*.14)),mix(lin(.45,.006),(re_+.027,ye+h_*.40)),mix(lin(.65,.005),(re_+.016,ye+h_*.68)),mix(lin(.85,.003),(re_*.55+rt*.45+.012,ye+h_*.90)),(rt+.002,rim-.002),(rt-.003,rim+.002),(rt-.008,rim-.001),mix((rt-.012,rim-.015),(rt-.006,rim-.026)),(rt-.016,rim-.05)]
    kR=np.stack([np.broadcast_to(q[0],65) for q in A_]);kY=np.stack([np.broadcast_to(q[1],65) for q in A_]);from scipy.interpolate import PchipInterpolator as PI_
    tt=np.linspace(0,len(A_)-1,56);kR=PI_(np.arange(len(A_)),kR)(tt);kY=PI_(np.arange(len(A_)),kY)(tt);mid=np.exp(-((tt-6)/2.0)**2)[:,None]
    fold=1.6*(.0030*np.sin(5*a+.6*tt[:,None])+.0022*np.sin(9*a-1.1*tt[:,None]+1)+.0014*np.sin(17*a+.9*tt[:,None]+2));quilt=(.0045*np.abs(np.sin(tt*np.pi/1.7))[:,None] if name in('yangjin','hans') else 0)
    kR=kR+mid*(fold*(.35+.65*bk)*(1.0 if hood else .5)+quilt*(.5+.5*bk));kY=kY-mid*bk*big*.004*np.cos(2*a)
    Rs=np.zeros((40,65))
    for i in range(65):
        q=(kY[:,i]-ye[i])/(rim[i]-ye[i]);Rs[:,i]=[max(kR[np.abs(q-t)<.06,i].max(initial=0),0) for t in np.linspace(0,1,40)]
        z=Rs[:,i]>0;Rs[:,i]=np.interp(np.arange(40),np.where(z)[0],Rs[z,i])
    add(loft(list(zip(kR,kY)),INNER if name=='doctor' else JACK,0,2.,2.),0.,True)
    lim=want
    if st.get('braid'):
        def on(x,f):
            y=row(f);k=(np.abs(B[:,0]-x)<.02)&(np.abs(B[:,1]-y)<.02);return [x,y,max(B[k,2].max(),-9)+.010]
        q=spline([to((6.2,72.0,.2)),to((7.4,69.2,1.2)),to((8.6,65.4,3.6)),[.098,yb+.022,zc+.095],on(.088,.195),on(.082,.225),on(.080,.255),on(.079,.285)],90);T_=unit(np.gradient(q,axis=0));s_=np.linspace(0,1,90)*19;S0=unit(np.cross(T_,[0,0,1.]));S1=np.cross(T_,S0);w=np.interp(np.linspace(0,1,90),[0,.1,.85,.93,1],[.8,1.,.80,.42,.35])
        for i in range(3):
            ph=s_*np.pi*2/3+i*2*np.pi/3;p=q+S0*(np.sin(ph)*.0085*w)[:,None]+S1*(np.sin(2*ph)*.0042*w)[:,None];k=M.k;tube(M,p,.0088*w,.0062*w,LONG,9,0,S0[0],3);t=np.repeat(np.linspace(0,1,90),10);H.append(step(.34,.02,t)*.9)
        k=M.k;tie=q[80:86];tube(M,tie,.0058,.0058,FLAT['frame'],9,0,S0[0]);H.append(np.zeros(M.k-k));k=M.k;gg=np.random.default_rng(5);m=46;ti=np.repeat(q[85:86],m,0);cards(M,ti*100,unit(gg.normal(size=(m,3))),np.repeat(T_[85:86],m,0)+gg.normal(size=(m,3))*.10,gg.uniform(3.5,6.5,m),gg.uniform(.6,1.0,m),gg.uniform(0,.12,m),gg,.0);M.v[-1]=M.v[-1]*.01;H.append(np.zeros(M.k-k))
    V,U,N,X4=map(np.concatenate,(M.v,M.u,M.n,M.x));H=np.concatenate(H);assert len(H)==len(V),(len(H),len(V));JT=np.zeros((len(V),4));W4=JT.copy();JT[:,0]=bones.index('Head');JT[:,1]=bones.index('Chest');W4[:,0]=np.round(H*255);W4[:,1]=255-W4[:,0]
    # The lower part of the collar moves exactly like the cloth it is sewn to.
    from scipy.spatial import cKDTree as KD_
    full=np.zeros((len(V),len(bones)));np.put_along_axis(full,JT.astype(int)[:,:2],W4[:,:2]/255.,1);tree=KD_(X_[:,:3])
    for i,m_ in SKIN_:
        q=V[i:i+m_];an=np.mod(np.arctan2(q[:,0],q[:,2]-zc),2*np.pi);h0,h1=np.interp(an,a,ye),np.interp(an,a,rim);dd,ii=tree.query(q,8);w=1/(dd+.004);near_=(X_[ii,8:]*w[...,None]).sum(1)/w.sum(1)[:,None];k=step(.72,.10,(q[:,1]-h0)/(h1-h0))[:,None];full[i:i+m_]=full[i:i+m_]*(1-k)+near_*k
    JT=np.argsort(-full,1)[:,:4].astype(float);W4=np.take_along_axis(full,JT.astype(int),1);W4=np.round(W4/W4.sum(1,keepdims=True)*255);W4[:,0]+=255-W4.sum(1)
    f=c['f'];e,r=c['eye'],c['er'];el=lambda k:float(np.degrees(np.arcsin(np.clip((c['X'](f[k])[1]-e[1])/r,-1,1))));hg=to((0,74,5.5))
    save(R/f'assets/people/{name}-head.bin',V,U,N,JT,W4,[np.concatenate(q) for q in M.f],bones,h['joints'],x=X4,eye=np.round(to(e),5).tolist(),lid=[round(el('up'),2),round(el('lo'),2)],hinge=np.round(hg[1:],5).tolist())
    # The old head goes, from the collar up.
    I_=lambda q:np.interp(np.mod(az,2*np.pi),a,q);yy=B[:,1];tq=np.clip((yy-I_(ye))/(I_(rim)-I_(ye)),0,1)*39;Rq=nd.map_coordinates(Rs,[tq,np.mod(az,2*np.pi)/(2*np.pi)*64],order=1,mode='nearest');fa=np.abs(az);sw=step(1.35,1.7,fa)*step(2.75,2.4,fa);val=np.minimum(np.maximum(np.minimum(Rq-.004-hr,yy-I_(ye)+.002),np.maximum(yy-I_(ye)-.010-.012*sw,yy-yb+.004)),.27-hr);F2,X_=clip(F,X_,val);use,iv=np.unique(F2,return_inverse=True);X_=X_[use];F2=iv.reshape(-1,3);W_=X_[:,8:];J_=np.argsort(-W_,1)[:,:4];w_=np.take_along_axis(W_,J_,1);w_/=w_.sum(1,keepdims=True);w_=np.round(w_*255);w_[:,0]+=255-w_.sum(1);assert len(X_)<65536
    save(R/f'assets/people/{name}.bin',X_[:,:3],X_[:,3:5],unit(X_[:,5:8]),J_,w_,F2,bones,h['joints'],**{k:q for k,q in h.items() if k not in('n','t','lo','hi','bones','joints')});print(name,'body',len(X_),len(F2))
def hat(M,v,b,n,c):
    """Ribbed wool hat with a turned-up cuff, wrapped around the hair."""
    cols,rows=97,26;th=np.linspace(0,2*np.pi,cols);f=c['f'];brow=c['X'](f['pupil'])[1]+3.1;V=np.zeros((rows,cols,3));cz=4.2;top=v[:,1].max();er=np.zeros(len(v),bool);er[np.unique(F0[(ISL==6)|(ISL==7)])]=True;sel=(b[:,1]>74)&~er&~((np.abs(b[:,0])>6.9)&(b[:,1]<78)&(b[:,2]<7))
    P_=v[sel]-[0,0,cz];pa=np.arctan2(P_[:,0],P_[:,2]);pr=np.hypot(P_[:,0],P_[:,2]);py=P_[:,1]
    def rad(a,y):
        w=np.exp(-((np.angle(np.exp(1j*(pa-a))))/.16)**2-((py-y)/.9)**2);k=w>.05;return np.max(pr[k]*np.minimum(1,w[k]+.62)) if k.any() else 0
    low=np.array([brow-4.0*(1-np.cos(a))/2-.3*(1-np.cos(2*a)) for a in th]);R0=np.zeros((rows,cols));Y=np.zeros((rows,cols));H=top+1.9
    for j,a in enumerate(th[:-1]):
        for i in range(rows):
            t=i/(rows-1);y=low[j]+(H-low[j])*(1-(1-t)**1.55);Y[i,j]=y;R0[i,j]=rad(a,min(y,82.0))
    R0[:,-1]=R0[:,0];Y[:,-1]=Y[:,0]
    for i in range(1,rows):R0[i]=np.where(R0[i]<.5,R0[i-1],R0[i])
    R0=nd.gaussian_filter(R0,(1.2,2.2),mode=('nearest','wrap'))+.42;t=(Y-low)/(H-low);dome=np.sqrt(np.clip(1-np.clip((t-.36)/.64,0,1)**2.3,0,1));R0=R0*dome;cuff=step(.40,.33,t);R0=R0+.42*cuff;R0[0]-=.35;rib=.10*np.cos(48*th)[None]*step(1.5,4,R0);R0=R0+rib
    V=np.stack([np.sin(th)[None]*R0,Y,cz+np.cos(th)[None]*R0-.9*step(.55,1,t)],-1);U=at(CLOTH,np.abs(((th/np.pi)%2)-1)[None]*np.ones((rows,1)),1-np.where(cuff>.5,t*1.02,t))
    F=grid(rows,cols);nn=normals(V.reshape(-1,3),F);w=nn.reshape(rows,cols,3);w[:,0]=w[:,-1]=unit(w[:,0]+w[:,-1]);nn=w.reshape(-1,3)
    if (nn*(V.reshape(-1,3)-[0,78,cz])).sum()<0:F=F[:,::-1];nn=-nn
    M.add(V.reshape(-1,3),U.reshape(-1,2),nn,F,0)
if __name__=='__main__':
    from concurrent.futures import ProcessPoolExecutor as PP
    raster()
    with PP(6) as p:list(p.map(build,sys.argv[1:] or list(P)))
