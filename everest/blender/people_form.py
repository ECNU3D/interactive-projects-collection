"""python blender/people_form.py NAME... Solid bodies from three orthographic
views of one invented person. Every limb gets an axis, a radius and a depth, the
head follows the side profile. Output: vertices, faces, texture coordinates and
skin weights for blender/people.py."""
import numpy as np,cv2,sys,json,pickle
from pathlib import Path
from scipy import ndimage as nd
from skimage.measure import marching_cubes
R=Path(__file__).resolve().parents[1];S=R/'.cache/people'
TALL={'mingma':1.74,'pasang':1.76,'yangjin':1.66,'nima':1.72,'doctor':1.67,'hans':1.80,'red':1.84,'orange':1.85,'blue':1.83,'gold':1.85}
FACE={'mingma','pasang','yangjin','nima','doctor','hans'}
BARE={'mingma','pasang','nima','hans','doctor'}
N=1200          # rows from crown to sole
VOX=.0050
VS={};SK=.024
def step(a,b,x):t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def sm(a,s):return nd.gaussian_filter1d(a,s,mode='nearest')
def views(name):
    shut=0 if name in FACE else 1
    im=cv2.imread(str(S/f'{name}.png')).astype(np.float32);b,g,r=im[...,0],im[...,1],im[...,2]
    half=g-(r+b)/2;teal=half/np.maximum(g,1);ratio=(g-np.maximum(r,b))/np.maximum(g,1)
    al=1-np.maximum(step(.28,.46,teal)*step(10,26,half),step(.20,.38,ratio)*step(8,22,g-np.maximum(r,b)))
    lab,n=nd.label(cv2.erode((al>.5).astype('uint8'),np.ones((3,3))));size=nd.sum(np.ones_like(al),lab,range(1,n+1));keep=np.argsort(size)[-3:]+1
    out=[]
    for k in sorted(keep,key=lambda k:nd.center_of_mass(lab==k)[1]):
        m=nd.binary_dilation(lab==k,iterations=3)&(al>.5);seen=m.copy();yy0=np.where(m.any(1))[0][0];q=m[yy0:yy0+215];q[:]=nd.binary_fill_holes(q if shut==0 else nd.binary_closing(np.pad(q,40),np.ones((45,45)))[40:-40,40:-40]|q)
        ys,xs=np.where(m);y0,y1,x0,x1=ys.min(),ys.max()+1,xs.min(),xs.max()+1;p=30
        c=im[max(0,y0-p):y1+p,max(0,x0-p):x1+p];mm,sn=[q[max(0,y0-p):y1+p,max(0,x0-p):x1+p] for q in(m,seen)]
        s=N/(y1-y0);sz=(round(c.shape[1]*s),round(c.shape[0]*s))
        c=np.clip(cv2.resize(c,sz,interpolation=cv2.INTER_AREA if s<1 else cv2.INTER_CUBIC),0,255);mm,sn=[cv2.resize(q.astype(np.float32),sz)>.5 for q in(mm,sn)]
        c[...,1]=np.minimum(c[...,1],np.maximum(c[...,0],c[...,2])*1.03+2)
        # Colour runs outwards past the outline.
        inner=nd.binary_erosion(sn,iterations=4);ix=nd.distance_transform_edt(~inner,return_distances=False,return_indices=True);c=c[ix[0],ix[1]]
        top=np.where(mm.any(1))[0][0];out.append((c,mm,top))
    return out
def runs(row):
    d=np.diff(np.concatenate([[0],row.astype(int),[0]]));return list(zip(np.where(d>0)[0],np.where(d<0)[0]))
def fill(a):
    i=np.arange(len(a));ok=~np.isnan(a);return np.interp(i,i[ok],a[ok])
class View:
    """Axis and width of torso, legs and arms in one photograph (pixels)."""
    def __init__(s,c,m,top):
        s.c,s.top=c,top;s.m=m=nd.binary_opening(m,iterations=1);H=m.shape[0]
        neck=m[top+int(.07*N):top+int(.10*N)];s.cx=cx=np.mean(np.where(neck)[1])
        yy=lambda f:top+int(f*N)
        # Crotch: first row from below where the legs join.
        def gap(y):
            q=runs(~m[y,int(cx-.07*N):int(cx+.07*N)]);q=[e for e in q if e[0]>0 and e[1]<int(.14*N)-1 and e[1]-e[0]>3];return q
        y=yy(.72);miss=0
        while y>yy(.40) and miss<6:miss=0 if gap(y) else miss+1;y-=1
        y+=6
        s.crotch=y
        s.xl=np.full(H,np.nan);s.xr=s.xl.copy();s.legs=np.full((2,2,H),np.nan)
        for y in range(top,H):
            r=runs(m[y])
            if not r:continue
            if y<=s.crotch:
                r=[q for q in r if q[1]>cx-.085*N and q[0]<cx+.085*N] or r;s.xl[y],s.xr[y]=min(q[0] for q in r),max(q[1] for q in r)
            else:
                L=[q for q in r if (q[0]+q[1])/2<cx and q[1]-q[0]>12 and cx-q[1]<N*.16];Q=[q for q in r if (q[0]+q[1])/2>=cx and q[1]-q[0]>12 and q[0]-cx<N*.16]
                if L:s.legs[0,0,y],s.legs[0,1,y]=L[-1][0],L[-1][1]
                if Q:s.legs[1,0,y],s.legs[1,1,y]=Q[0][0],Q[0][1]
        # Armpits: last row, going down from the shoulders, before a gap opens.
        s.pit=[];s.arm=[]
        for side in(0,1):
            e=s.xl if side==0 else s.xr;y=yy(.36)
            for y in range(yy(.19),yy(.44)):
                if abs(e[y]-e[y+3])>N*.05:break
            y+=6;s.pit.append((np.median(e[y:y+20]),y))
        for side in(0,1):
            px,py=s.pit[side];M=np.zeros_like(m);xs=np.arange(m.shape[1])[None]
            M[:yy(.60)]=m[:yy(.60)]&((xs<px-2) if side==0 else (xs>px+2))
            lab,n=nd.label(M);M=lab==(np.argmax(nd.sum(M,lab,range(1,n+1)))+1)
            Y,X=np.where(M);far=np.argmax(np.abs(X-px));tip=np.array([X[far],Y[far]],float)
            q=np.abs(X-px)<N*.05;root=np.array([px,Y[q].mean()]);d=tip-root;L=np.hypot(*d);d/=L;nn=np.array([-d[1],d[0]])
            if nn[1]<0:nn=-nn
            u=(X-root[0])*d[0]+(Y-root[1])*d[1];v=(X-root[0])*nn[0]+(Y-root[1])*nn[1]
            n=int(L)+1;lo=np.full(n,np.nan);hi=lo.copy();ui=np.clip(u.astype(int),0,n-1)
            for k in range(n):
                z=v[ui==k]
                if len(z)>6:lo[k],hi[k]=np.percentile(z,1),np.percentile(z,99)
            k0=int(N*.045);lo[:k0]=np.nan;hi[:k0]=np.nan;lo,hi=sm(fill(lo),4),sm(fill(hi),4)
            s.arm.append(dict(root=root,d=d,n=nn,L=L,lo=lo,hi=hi))
        for a in(s.xl,s.xr):a[:]=fill(a)
        for l in s.legs:
            for a in l:
                ok=~np.isnan(a);first=np.where(ok)[0][0];a[:first+6]=np.nan;a[:]=fill(a)
        # Above the armpit the trunk ends at the shoulder line.
        lp,rp=s.pit
        up=np.arange(H)<lp[1];s.xl[up]=np.maximum(s.xl[up],lp[0]-N*(.004+.042*step(lp[1]-20,lp[1]-95,np.arange(H)))[up]);up=np.arange(H)<rp[1];s.xr[up]=np.minimum(s.xr[up],rp[0]+N*(.004+.042*step(rp[1]-20,rp[1]-95,np.arange(H)))[up])
        # Loose gear and keyed holes must not cut into the body.
        h=slice(max(lp[1],rp[1])+10,s.crotch+1);s.xl[h]=nd.grey_opening(nd.median_filter(s.xl[h],9,mode='nearest'),95,mode='nearest');s.xr[h]=nd.grey_closing(nd.median_filter(s.xr[h],9,mode='nearest'),95,mode='nearest')
        s.xl,s.xr=sm(s.xl,2),sm(s.xr,2)
        for l in s.legs:
            h=slice(s.crotch+8,yy(.93));l[0,h]=nd.grey_opening(nd.median_filter(l[0,h],9,mode='nearest'),75,mode='nearest');l[1,h]=nd.grey_closing(nd.median_filter(l[1,h],9,mode='nearest'),75,mode='nearest')
            m0=np.median(l[1,h]-l[0,h]);l[1]=np.maximum(l[1],l[0]+.45*m0);l[:]=nd.gaussian_filter1d(l,2.5,axis=1,mode='nearest')
def build(name):
    k=TALL[name]/N;(cf,mf,tf),(cs,ms,ts),(cb,mb,tb)=views(name);VS[name]=ms
    F=View(cf,mf,tf);B=View(cb,mb,tb);cx=F.cx
    # Side view: front (left edge) and back extents for each row.
    H=N;sf=np.full(H,np.nan);sb=sf.copy()
    for y in range(H):
        r=runs(ms[ts+y])
        if r:
            r=[q for q in r if q[1]-q[0]>8] or r;sf[y],sb[y]=min(q[0] for q in r),max(q[1] for q in r)
    sf,sb=fill(sf),fill(sb);pit=int(np.mean([p[1] for p in F.pit]))-tf;hip=F.crotch-tf
    w=int(.24*N);z0=np.median((sf+sb)[hip:hip+int(.10*N)])/2
    zf=(z0-sf)*k;zb=(z0-sb)*k;body=slice(pit-20,H)
    zf2=nd.grey_opening(zf,w,mode='nearest');zb2=-nd.grey_opening(-zb,w,mode='nearest')
    mix=step(pit-40,pit+20,np.arange(H));zf=zf*(1-mix)+zf2*mix;zb=zb*(1-mix)+zb2*mix
    raw=(z0-sf)*k
    width=(F.xr-F.xl)[tf:tf+H]*k
    wt=np.median(width[pit:hip]);chest=slice(int(.19*N),hip+30)
    depth=zf-zb;lim=np.clip(depth,.56*np.minimum(width,wt),.80*np.minimum(width,wt)+.02);mid=(zf+zb)/2;t=step(.17*N,.21*N,np.arange(H))*(1-step(hip,hip+40,np.arange(H)))
    depth=depth*(1-t)+lim*t;zf,zb=mid+depth/2,mid-depth/2
    zf,zb=sm(zf,3),sm(zb,3)
    # Head rows. The chin is the deepest inward turn under the face.
    face=name in FACE;hy=np.arange(H);chin=int((.135 if face else .150)*N)
    # Grid
    X=np.arange(-(cx-0)*k,(mf.shape[1]-cx)*k,VOX);X=X[np.abs(X)<.98];Y=np.arange(-.02,TALL[name]+.02,VOX);Z=np.arange(-.26,.30,VOX)
    px=X/k+cx;row=(TALL[name]-Y)/k   # row: 0 crown
    gx,gy=np.meshgrid(X,Y,indexing='ij');rr=np.clip(row,0,H-1);at=lambda a:np.interp(rr,np.arange(H),a[:H] if len(a)==H else a[tf:tf+H])
    def halves(xl,xr,zf,zb,n,grow=0):
        c=(xl+xr)/2;h=np.maximum((xr-xl)/2,1e-4);q=np.clip(np.abs(gx-c[None])/h[None],0,1);t=(1-q**n)**(1/n)
        return ((zf+zb)/2)[None]*np.ones_like(gx),((zf-zb)/2)[None]*t,np.abs(gx-c[None])<h[None]
    Q=[]  # (zc, half thickness, valid)
    tl,tr=(at(F.xl)-cx)*k,(at(F.xr)-cx)*k;crY=TALL[name]-(F.crotch-tf)*k;neckY=TALL[name]-chin*k
    prof=at(zf);back=at(zb)
    zc,T,ok=halves(tl,tr,prof,back,2.1);trunk=(Y>crY-.035)&(Y<neckY+.004);Q.append((zc,np.where(trunk[None]&ok,T,-1)))
    # Head: jaw and skull from the front outline, depth from the profile.
    hw=(F.xr-F.xl)[tf:tf+H]*k/2;hc=((F.xr+F.xl)/2)[tf:tf+H];
    if face:
        o=nd.grey_opening(hw[:chin+30],int(.055*N));hw2=hw.copy();o=np.minimum(o,np.where(np.arange(chin+30)>.10*N,np.median(hw[int(.09*N):int(.105*N)])*1.02,9));hw2[:chin+30]=sm(o,5);hw2[chin+30:]=hw2[chin+29];hw2=hw2*(1-.12*step((EYE[name]+.030)*N,chin+8,hy)*(1-step(chin+8,chin+50,hy)));hc=sm(hc,8)
    else:hw2=sm(hw,3)
    cp=np.sqrt(np.clip(1-(1-np.clip(hy/(.060*N),0,1))**2,0,1));hw2=np.minimum(hw2,hw2[int(.060*N)]*cp*1.05+.002);hc=np.where(hy<.03*N,hc[int(.03*N)],hc)
    hl,hr=(at(hc)-cx)*k-at(hw2),(at(hc)-cx)*k+at(hw2)
    hz=raw.copy();smooth=nd.grey_opening(hz,int(.045*N));smooth=sm(smooth,12)
    if face:
        base=np.minimum(smooth,hz+.002);nose=np.clip(hz-base,0,.035);nose[:int(.045*N)]=0
    else:base=sm(hz,3);nose=np.zeros(H)
    cap=np.sqrt(np.clip(1-(1-np.clip(hy/(.060*N),0,1))**2,0,1));q=int(.060*N);ss=sm((z0-sb)*k,3);hb=ss.copy();c0=(base[q]+ss[q])/2;h0=(base[q]-ss[q])/2
    base[:q]=np.minimum(base[:q],c0+h0*cap[:q]*1.04+.004);hb[:q]=np.maximum(hb[:q],c0-h0*cap[:q]*1.04-.004);base[:q]=np.maximum(base[:q],hb[:q]);base[:q],hb[:q]=sm(base[:q+30],5)[:q],sm(hb[:q+30],5)[:q]
    b,bk,nz=at(base),at(hb),at(sm(nose,1.5))
    zc,T,ok=halves(hl,hr,b,bk,2.25 if face else 2.4)
    if face:
        # Flatter cheeks in front, round skull behind, nose and lips on the midline.
        xx=gx-(MID[name][0]-cx)*k;ex=MID[name][1]*k;f=row/N-EYE[name];sig=np.where(f<.030,.0085+.0105*step(-.008,.022,f),.021)
        ridge=nz[None]*np.exp(-(xx/sig[None])**2);eyeY=TALL[name]-EYE[name]*TALL[name]
        sock=.0085*(np.exp(-((np.abs(xx)-ex)/.0150)**2-((gy-eyeY)/.0105)**2));brow=.004*np.exp(-((np.abs(xx)-ex)/.022)**2-((gy-eyeY-.021)/.007)**2);cheek=.004*np.exp(-((np.abs(xx)-ex-.012)/.018)**2-((gy-eyeY+.034)/.015)**2)
        extra=np.where(ok,ridge+brow+cheek-sock,0)
    else:extra=np.zeros_like(gx)
    head=(Y>neckY-.045)&(Y<TALL[name]-.001);HZ=(zc+extra/2,np.where(head[None]&ok,T+extra/2,-1))
    # Legs and boots.
    ank=.135 if not face else .115
    for j in(0,1):
        l,r=(at(F.legs[j,0])-cx)*k,(at(F.legs[j,1])-cx)*k;wd=r-l;up=Y>crY
        l=np.where(up,np.interp(crY-.01,Y,l),l);r=np.where(up,np.interp(crY-.01,Y,r),r);wd=r-l
        d=np.minimum(prof-back,1.18*wd);m=(prof+back)/2*(1-step(.55,.10,Y)*0);m=sm(m,12);zfl,zbl=m+d/2,m-d/2
        an=np.interp(.24,Y,m);toe=np.interp(Y,[0,.03,.06,.10,.15,.24],[.185,.205,.190,.135,.085,.062]);heel=np.interp(Y,[0,.05,.24],[-.092,-.088,-.066]);w=step(.26,.17,Y)
        zfl=zfl*(1-w)+(an+toe)*w;zbl=zbl*(1-w)+(an+heel)*w
        zc,T,ok=halves(l,r,zfl,zbl,2.3);Q.append((zc,np.where((Y<crY+.07)[None]&ok&(Y>0)[None],T,-1)))
    # Arms along their own axes.
    shoulderZ=np.mean((zf+zb)[int(.21*N):int(.25*N)])/2-.004;armdata=[]
    D=cv2.distanceTransform(F.m.astype('uint8'),cv2.DIST_L2,5)
    for j in(0,1):
        a=F.arm[j];rx=(a['root'][0]-cx)*k;ry=TALL[name]-(a['root'][1]-tf)*k;d=np.array([a['d'][0],-a['d'][1]]);n=np.array([a['n'][0],-a['n'][1]]);L=a['L']*k
        u=(gx-rx)*d[0]+(gy-ry)*d[1];v=(gx-rx)*n[0]+(gy-ry)*n[1];ui=np.arange(len(a['lo']))*k
        lo=np.interp(u,ui,a['lo'])*k;hi=np.interp(u,ui,a['hi'])*k;c=(lo+hi)/2;h=np.maximum((hi-lo)/2,1e-4)
        h=np.where(u<0,h*(1+.10*np.clip(-u/.08,0,1)),h)
        q=np.abs(v-c)/h;T=h*np.sqrt(np.clip(1-q*q,0,1))*1.02;hand=.185 if face else .20;wr=L-hand
        dt=cv2.remap(D,((X/k+cx)[:,None]*np.ones((1,len(Y)))).astype(np.float32),((TALL[name]-Y)/k+tf)[None].repeat(len(X),0).astype(np.float32),cv2.INTER_LINEAR)*k
        th=.0165 if face else .026;e=np.clip(dt/(th*.75),0,1);TH=th*np.sqrt(np.clip(1-(1-e)**2,0,1));w=step(wr-.02,wr+.045,u);T=T*(1-w)+np.where(dt>0,TH,-1)*w
        ok=(u>-.085)&(u<L+.01)&((q<1)|(w>.5));Q.append((np.full_like(gx,shoulderZ),np.where(ok,T,-1)))
        el=wr*.50;armdata.append(dict(root=[rx,ry],d=d,n=n,L=L,elbow=el,wrist=wr))
    # Volume: union of the parts, softened where they meet.
    f=np.full((len(X),len(Y),len(Z)),-.05,np.float32)
    for zc,T in Q:
        g=(T[...,None]-np.abs(Z[None,None]-zc[...,None])).astype(np.float32);h=np.clip(.5+(f-g)/(2*SK),0,1);f=np.where(np.abs(f-g)<SK,f*h+g*(1-h)+SK*h*(1-h),np.maximum(f,g)).astype(np.float32)
    zc,T=HZ;f=np.maximum(f,(T[...,None]-np.abs(Z[None,None]-zc[...,None])).astype(np.float32))
    for sx in((-1,1) if name in BARE else ()):
        ey,ez=EAR[name];yy=TALL[name]*(1-ey);wz=np.interp(yy,Y,(hr-hl)/2);cxh=np.interp(yy,Y,(hr+hl)/2);zz=(z0-ez)*k
        p=((X[:,None,None]-(cxh+sx*(wz-.002)))/.013)**2+((Y[None,:,None]-yy)/.031)**2+((Z[None,None]-zz)/.017)**2;f=np.maximum(f,((1-p)*.007).astype(np.float32))
    f=np.clip(f,-.012,.012);f=nd.gaussian_filter(f,.75);v,fc,_,_=marching_cubes(f,0);v=v*VOX+[X[0],Y[0],Z[0]]
    # Keep the one big piece.
    from scipy.sparse import coo_matrix;from scipy.sparse.csgraph import connected_components as cc
    n,l=cc(coo_matrix((np.ones(len(fc)*2),(fc[:,[0,1]].ravel(),fc[:,[1,2]].ravel())),(len(v),)*2));big=np.argmax(np.bincount(l));ok=l==big;fc=fc[ok[fc].all(1)];re=np.cumsum(ok)-1;v=v[ok];fc=re[fc]
    if np.einsum('ij,ij->i',v[fc[:,0]],np.cross(v[fc[:,1]],v[fc[:,2]])).sum()<0:fc=fc[:,::-1]
    return finish(name,k,v,fc,F,B,(cs,ts,z0,ms),dict(cx=cx,tf=tf,neckY=neckY,crY=crY,arms=armdata,face=face,shoulderZ=shoulderZ,pit=TALL[name]-pit*k,ank=ank,zc=float(np.median((zf+zb)[hip-40:hip]/2)),zmid=(Y,sm(at((zf+zb)/2),6))),(X,Y,Z,f))
# Measured on the sheets: eye line and ear as fractions of the height, ear column
# in the side view, midline column and half eye distance (pixels) in the front view.
EYE=dict(mingma=.078,pasang=.088,yangjin=.100,nima=.074,doctor=.075,hans=.090)
EAR=dict(mingma=(.088,353),pasang=(.083,169),nima=(.0855,173),doctor=(.0855,208),hans=(.0905,155))
MID=dict(mingma=(501,25),pasang=(439,24),yangjin=(499,24),nima=(479,29),doctor=(444,24),hans=(455,20))
BONES=['Hips','Spine','Chest','Head']+[a+s for s in 'LR' for a in('Upper','Fore','Hand','Thigh','Shin','Foot')]
SC=.78;AW,AH=1600,1200   # atlas
HEAD=.168
def sample(im,x,y):return cv2.remap(im.astype(np.float32),x.astype(np.float32),y.astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
def edge(q):a=np.clip(np.abs(q),0,1);return np.sign(q)*(.45*a+.55*np.arcsin(a)*2/np.pi)*.965
def cut(v,fc,g):
    """Split triangles along the plane between the front and back photographs."""
    d=v[:,2]-np.interp(v[:,1],*g['zmid'])
    for a in g['arms']:
        u=(v[:,:2]-a['root'])@a['d'];w=step(0,.05,u)*step(-.004,.03,np.abs(v[:,0])-abs(a['root'][0]))*(np.sign(v[:,0])==np.sign(a['root'][0]))*step(.17,.12,np.abs((v[:,:2]-a['root'])@a['n']));d=d*(1-w)+(v[:,2]-g['shoulderZ'])*w
    d[np.abs(d)<1e-4]=1e-4;V=list(v);new={};out=[]
    def mid(a,b):
        q=(min(a,b),max(a,b))
        if q not in new:t=d[a]/(d[a]-d[b]);new[q]=len(V);V.append(v[a]+(v[b]-v[a])*t)
        return new[q]
    for t in fc:
        s=d[t]>0
        if s.all() or not s.any():out.append(t);continue
        i=[j for j in range(3) if s[j]!=s[(j+1)%3] and s[j]!=s[(j+2)%3]][0];a,b,c=t[i],t[(i+1)%3],t[(i+2)%3];p,q=mid(a,b),mid(a,c);out+=[(a,p,q),(p,b,c),(p,c,q)]
    return np.array(V),np.array(out)
def skin(name):
    k,F,B,side,g,vol=pickle.load(open(S/f'out/{name}.pkl','rb'));d=np.load(S/f'out/{name}-low.npz');finish(name,k,d['v'].astype(float),d['f'],F,B,side,g,vol,True)
def finish(name,k,v,fc,F,B,side,g,vol,final=False):
    X,Y,Z,f=vol;tall=TALL[name];cs,ts,z0,VS[name]=side
    if final:v,fc=cut(v,fc,g)
    # Smooth normals for charts and fabric relief.
    fn=np.cross(v[fc[:,1]]-v[fc[:,0]],v[fc[:,2]]-v[fc[:,0]]);nn=np.zeros_like(v);[np.add.at(nn,fc[:,i],fn) for i in range(3)];nn/=np.linalg.norm(nn,axis=1)[:,None]+1e-9
    row=(tall-v[:,1])/k;arm=[]
    for j in(0,1):
        a=g['arms'][j];d=v[:,:2]-a['root'];arm.append((d@a['d'],d@a['n']))
    def chart(V,back):
        """Where each vertex finds its colour in one photograph."""
        i=np.arange(len(V.xl));y=row+V.top;s=-1 if back else 1
        lo,hi=np.interp(y,i,V.xl),np.interp(y,i,V.xr);F0,F1=np.interp(row+F.top,np.arange(len(F.xl)),F.xl),np.interp(row+F.top,np.arange(len(F.xl)),F.xr)
        q=(v[:,0]/k+g['cx']-(F0+F1)/2)/((F1-F0)/2);x=(lo+hi)/2+(hi-lo)/2*edge(q*s);yy=y.copy()
        for j in(0,1):   # legs
            jb=1-j if back else j;sel=(v[:,1]<g['crY'])&((v[:,0]<0) if j==0 else (v[:,0]>=0));fr=F.legs[j];fi=np.arange(fr.shape[1])
            a,b=np.interp(row+F.top,fi,fr[0]),np.interp(row+F.top,fi,fr[1]);q=(v[:,0]/k+g['cx']-(a+b)/2)/((b-a)/2);l=V.legs[jb];li=np.arange(l.shape[1]);c,d=np.interp(y,li,l[0]),np.interp(y,li,l[1])
            x=np.where(sel,(c+d)/2+(d-c)/2*edge(q*s),x)
            u,w=arm[j];A=F.arm[j];Q=V.arm[jb];ai=np.arange(len(A['lo']));bi=np.arange(len(Q['lo']));L=g['arms'][j]['L']
            lo2,hi2=np.interp(u/k,ai,A['lo']),np.interp(u/k,ai,A['hi']);q=(w/k-(lo2+hi2)/2)/((hi2-lo2)/2);t=np.clip(u/L,-.1,1)*Q['L'];lo3,hi3=np.interp(t,bi,Q['lo']),np.interp(t,bi,Q['hi'])
            hand=step(-.02,.03,u-g['arms'][j]['wrist']);e=edge(q)*(1-hand)+np.clip(q,-1,1)*.98*hand;off=(lo3+hi3)/2+(hi3-lo3)/2*e
            wa=step(-.01,.05,u)*step(-.004,.03,np.abs(v[:,0])-abs(g['arms'][j]['root'][0]))*np.maximum(step(.17,.12,np.abs(w)),step(-.10,-.04,u-g['arms'][j]['wrist'])*step(.06,.10,np.abs(v[:,0])-abs(g['arms'][j]['root'][0])))*((v[:,0]<0) if j==0 else (v[:,0]>0));x=x*(1-wa)+(Q['root'][0]+t*Q['d'][0]+off*Q['n'][0])*wa;yy=yy*(1-wa)+(Q['root'][1]+t*Q['d'][1]+off*Q['n'][1])*wa
        return x,yy
    fx,fy=chart(F,False);bx,by=chart(B,True)
    if not final:
        # Creases and seams photographed on the cloth become real relief.
        rel=[]
        for V,x,y in((F,fx,fy),(B,bx,by)):
            q=nd.gaussian_filter(cv2.cvtColor(np.clip(V.c,0,255).astype(np.uint8),cv2.COLOR_BGR2GRAY).astype(np.float32),2);band=np.log1p(q)-np.log1p(nd.gaussian_filter(q,13));rel.append(nd.map_coordinates(band,np.stack([y,x]),order=1,mode='nearest'))
        w=step(-.25,.25,nn[:,2]);relief=np.clip(rel[0]*w+rel[1]*(1-w),-.5,.4);calm=step(HEAD*N-4,HEAD*N+20,row)*(1-step(.90*N,.94*N,row));hand=np.maximum(*[step(-.02,.03,arm[j][0]-g['arms'][j]['wrist']) for j in(0,1)])
        v=v+nn*(relief*.012*calm*(1-hand*.7))[:,None];np.savez(S/f'out/{name}-dense.npz',v=v.astype(np.float32),f=fc.astype(np.int32),tall=tall)
        pickle.dump((k,F,B,side,g,vol),open(S/f'out/{name}.pkl','wb'));print(name,'solid',len(v),'crotch',(F.crotch-F.top)/N,(B.crotch-B.top)/N);return
    # Front and back were lit differently: meet halfway along the outline.
    lo=[cv2.GaussianBlur(V.c.astype(np.float32),(0,0),17) for V in(F,B)];sd=(np.abs(nn[:,2])<.30)&(row>HEAD*N)
    ca,cb=[np.stack([nd.map_coordinates(q[...,i],np.stack([y[sd],x[sd]]),order=1,mode='nearest') for i in range(3)],1)+6 for q,x,y in((lo[0],fx,fy),(lo[1],bx,by))]
    lg=np.clip(np.log(cb/ca),-.8,.8)*.5
    for V,x,y,s in((F,fx,fy,1),(B,bx,by,-1)):
        num=np.zeros((*V.m.shape,4),np.float32);yi,xi=np.clip(y[sd].astype(int),0,V.m.shape[0]-1),np.clip(x[sd].astype(int),0,V.m.shape[1]-1);np.add.at(num,(yi,xi),np.concatenate([lg*s,np.ones((sd.sum(),1))],1));num=cv2.GaussianBlur(num,(0,0),44);d=num[...,3:]
        V.c=np.clip(V.c*np.exp(num[...,:3]/(d+.10*np.percentile(d[d>1e-6],80))),0,255)
    # Atlas: front, back, unrolled head, boot side.
    atlas=np.full((AH,AW,3),(60,60,60),np.float32);place=[]
    for i,V in enumerate((F,B)):
        M=np.float32([[SC,0,(i+.5)*AW/2-SC*V.cx],[0,SC,4-SC*V.top]]);big=cv2.warpAffine(V.c.astype(np.float32),M,(AW,AH),flags=cv2.INTER_AREA,borderMode=cv2.BORDER_REPLICATE)
        near=cv2.dilate(cv2.warpAffine(V.m.astype(np.float32),M,(AW,AH)),np.ones((31,31)))>.2;xx=np.arange(AW)[None];ok=near&(xx>=i*AW//2)&(xx<(i+1)*AW//2);ok[950:]=False;atlas[ok]=big[ok];place.append(M)
    uv=np.zeros((5,len(v),2))
    uv[0]=np.stack([fx*SC+place[0][0,2],fy*SC+place[0][1,2]],1);uv[1]=np.stack([bx*SC+place[1][0,2],by*SC+place[1][1,2]],1)
    # Head unrolled around its own axis; every direction uses the photograph that saw it best.
    HW,HH=1100,int(HEAD*N);yh=tall-(np.arange(HH)+.5)*k;sel=(v[:,1]>tall*(1-.12));hx,hz=(v[sel].max(0)+v[sel].min(0))[[0,2]]/2;hx=0 if abs(hx)<.02 else hx
    th=(np.arange(HW)+.5)/HW*2*np.pi-np.pi;rad=np.linspace(.004,.30,300);TH,YY=np.meshgrid(th,yh);r0=np.full(TH.shape,.08)
    for a in range(HH):
        P=np.stack([(hx+rad[None]*np.sin(th)[:,None]-X[0])/VOX,np.full((HW,300),(yh[a]-Y[0])/VOX),(hz+rad[None]*np.cos(th)[:,None]-Z[0])/VOX]);val=nd.map_coordinates(f,P.reshape(3,-1),order=1,mode='nearest').reshape(HW,300)>0
        lim=val&(rad[None]<.20);r0[a]=rad[np.where(lim.any(1),299-np.argmax(lim[:,::-1],1),0)]
    r0=nd.median_filter(r0,(3,5));px,pz=hx+r0*np.sin(TH),hz+r0*np.cos(TH);G=nd.gaussian_filter(f,1.3);gr=[nd.map_coordinates(np.gradient(G,axis=a),np.stack([(px-X[0])/VOX,(YY-Y[0])/VOX,(pz-Z[0])/VOX]),order=1,mode='nearest') for a in(0,2)];l=np.hypot(*gr)+1e-6;nx,nz=-gr[0]/l,-gr[1]/l
    rows=(tall-YY)/k;low=step(HEAD*N-46,HEAD*N-10,rows)
    def wide(V,x):
        i=np.arange(len(V.xl));a,b=np.interp(rows+V.top,i,V.xl),np.interp(rows+V.top,i,V.xr);return x*(1-low)+((a+b)/2+(b-a)/2*edge((x-(a+b)/2)/((b-a)/2)))*low
    If=sample(F.c,wide(F,px/k+g['cx']),rows+F.top);Is=sample(cs,z0-pz/k,rows+ts)
    bc=(np.interp(rows+B.top,np.arange(len(B.xl)),(B.xl+B.xr)/2)-B.cx)*0+B.cx;Ib=sample(B.c,wide(B,bc-px/k),rows+B.top)
    # A face photographed from the front stays frontal until it really turns away.
    wf=step(.16,.44,nz) if g['face'] else step(.30,.62,nz);wb=step(.25,.60,-nz);ws=np.clip(1-wf-wb,0,1)*(1-low);wf=np.maximum(wf,low*(nz>0));wb=np.maximum(wb,low*(nz<=0))
    wf,ws,wb=[nd.gaussian_filter(w,(3,7),mode=('nearest','wrap'))+1e-4 for w in(wf,ws,wb)]
    # Even out exposure where two photographs meet.
    def gain(A,B2,w1,w2):
        w=np.minimum(w1,w2)[...,None];a,b=[nd.gaussian_filter(q*w,(14,60,0),mode=('nearest','wrap','nearest'))+1e-3*w.max() for q in(A,B2)];return np.clip((a+.5)/(b+.5),.6,1.6)
    gs=gain(If,Is,wf,ws);Is=np.clip(Is*gs**.7,0,255)
    t=(wf+ws+wb)[...,None];cyl=(If*wf[...,None]+Is*ws[...,None]+Ib*wb[...,None])/t
    pad=6;tail=70;top=956;atlas[top:top+HH]=0;strip=np.concatenate([cyl[:,-pad:],cyl,cyl[:,:tail]],1);atlas[top:top+HH,:HW+pad+tail]=strip
    ang=np.arctan2(v[:,0]-hx,v[:,2]-hz);uv[2]=np.stack([pad+(ang+np.pi)/(2*np.pi)*HW,top+row],1)
    uv[4]=uv[2]+np.stack([(ang<0)*HW,0*ang],1)
    # Boot side.
    m=side[0];my=ts+np.arange(int(.86*N),N);mask=VS[name];rb=np.where(mask[ts+int(.965*N):ts+N-4].any(0))[0];ra=runs(mask[ts+int(.975*N):ts+N-3].any(0));ra=max(ra,key=lambda q:q[1]-q[0]);h1=ra[1];foot=.30/k;x0=int(h1-foot-14)
    bh=int(.16*N);crop=sample(cs,np.arange(x0,x0+int(foot)+28)[None].repeat(bh,0).astype(float),(ts+N-bh+np.arange(bh))[:,None].repeat(int(foot)+28,1).astype(float));bxo=HW+pad+tail+20;atlas[top:top+bh,bxo:bxo+crop.shape[1]]=crop
    zfoot=g['zc'];uv[3]=np.stack([bxo+14+foot-(v[:,2]-(zfoot-.09))/k,top+row-(N-bh)],1)
    # Faces choose a chart; seams duplicate vertices.
    c=v[fc].mean(1);cn=nn[fc].mean(1);cr=(tall-c[:,1])/k;mid=np.interp(c[:,1],*g['zmid']);pick=np.where(c[:,2]>=mid,0,1);
    pick[(cr<HEAD*N-3)&(np.hypot(c[:,0]-hx,c[:,2]-hz)<.20)]=2;av=ang[fc];pick[(pick==2)&(av.max(1)-av.min(1)>np.pi)]=4;pick[(c[:,1]<.15)&(np.abs(cn[:,0])>.6)]=3
    # Arms have their own middle plane.
    for j in(0,1):
        a=g['arms'][j];u=(c[:,:2]-a['root'])@a['d'];s=(u>.02)&(pick<2)&(np.abs((c[:,:2]-a['root'])@a['n'])<.15)&(np.abs(c[:,0])>abs(a['root'][0])+.01)&((c[:,0]<0) if j==0 else (c[:,0]>0));pick=np.where(s,np.where(c[:,2]>g['shoulderZ'],0,1),pick)
    key=fc.ravel()*5+np.repeat(pick,3);uq,inv=np.unique(key,return_inverse=True);vi,ci=uq//5,uq%5;tri=inv.reshape(-1,3);U=uv[ci,vi]/[AW,AH];U[:,1]=1-U[:,1]
    # Weights.
    W=np.zeros((len(v),len(BONES)));I={b:i for i,b in enumerate(BONES)};y=v[:,1];hipY,kneeY,ankY=.525*tall,.285*tall,.066*tall;spineY,chestY,headY=.60*tall,.71*tall,tall*(1-HEAD+.012)
    up=np.zeros(len(v));joints={}
    for j,s in((0,'R'),(1,'L')):
        a=g['arms'][j];u,w0=arm[j];R0=.075;e,wr=a['elbow'],a['wrist'];wd=step(1.9*R0,1.15*R0,np.abs(w0));lat=np.abs(v[:,0])-abs(a['root'][0]);x=step(-.075,.065,u)*np.maximum(wd*step(-.09,-.02,lat),step(.0,.03,lat))*np.maximum(step(.17,.12,np.abs(w0)),step(wr-.10,wr-.04,u)*step(.06,.10,lat))*((v[:,0]<0) if j==0 else (v[:,0]>0))
        fo=step(e-.045,e+.045,u);ha=step(wr-.02,wr+.03,u);W[:,I['Upper'+s]]=x*(1-fo);W[:,I['Fore'+s]]=x*fo*(1-ha);W[:,I['Hand'+s]]=x*fo*ha;up+=x
        P=lambda t:np.append(np.array(a['root'])+np.array(a['d'])*t,g['shoulderZ']);joints['Upper'+s]=P(-.045);joints['Fore'+s]=P(e);joints['Hand'+s]=P(wr);joints['Tip'+s]=P(a['L'])
    rest=np.clip(1-up,0,1);hd=step(headY-.03,headY+.03,y)
    for bone,a0,a1 in(('Spine',spineY-.09,spineY+.06),('Chest',chestY-.08,chestY+.06)):pass
    sp,ch=step(spineY-.10,spineY+.05,y),step(chestY-.09,chestY+.06,y);th=step(hipY+.055,hipY-.055,y);kn=step(kneeY+.055,kneeY-.055,y);an=step(ankY+.035,ankY-.02,y);s=step(-.028,.028,v[:,0])
    W[:,I['Head']]=rest*hd;W[:,I['Chest']]=rest*ch*(1-hd);W[:,I['Spine']]=rest*sp*(1-ch);W[:,I['Hips']]=rest*(1-sp)*(1-th)
    for t,n in((1-s,'R'),(s,'L')):W[:,I['Thigh'+n]]=rest*th*t*(1-kn);W[:,I['Shin'+n]]=rest*th*t*kn*(1-an);W[:,I['Foot'+n]]=rest*th*t*kn*an
    legx=[abs(np.median(v[(np.abs(y-kneeY)<.05)&(v[:,0]*q>0),0])) for q in(-1,1)];zc=g['zc'];joints.update(Hips=[0,hipY,zc],Spine=[0,spineY,zc],Chest=[0,chestY,zc],Head=[hx,headY,hz-.02])
    for n,q,lx in(('R',-1,legx[0]),('L',1,legx[1])):joints['Thigh'+n]=[q*.095,hipY,zc];joints['Shin'+n]=[q*lx,kneeY,zc];joints['Foot'+n]=[q*lx,ankY,zc-.01]
    np.savez(S/f'out/{name}.npz',v=v[vi],f=tri,uv=U,w=W[vi],src=vi,joints=np.array([joints[b] for b in BONES]),bones=BONES,tall=tall)
    cv2.imwrite(str(S/f'out/{name}.png'),np.clip(atlas,0,255).astype(np.uint8));print(name,len(vi),len(tri))
def pack(tall=.70):
    """Rucksack with a cylinder on either side, from three views."""
    k=tall/N;(cf,mf,tf),(cs,ms,ts),(cb,mb,tb)=views('pack');i=np.arange(N)
    def ext(m,t,frac):
        c=np.median(np.where(m[t+int(.3*N):t+int(.6*N)])[1]);e=np.full((2,N),np.nan)
        for y in range(N):
            q=[a for a in runs(m[t+y]) if a[0]<c+30 and a[1]>c-30]
            if q:e[:,y]=min(a[0] for a in q),max(a[1] for a in q)
        e=np.array([fill(a) for a in e]);e[0]=nd.grey_opening(nd.median_filter(e[0],25),81);e[1]=nd.grey_closing(nd.median_filter(e[1],25),81);return nd.gaussian_filter1d(e,5,axis=1)
    f,b,s=ext(mf,tf,.5),ext(mb,tb,.5),ext(ms,ts,.5);s[1]=np.minimum(s[1],np.median(s[1][500:900])+25)
    w=np.minimum(f[1]-f[0],np.median((f[1]-f[0])[300:900])*1.12);cx=(f[0]+f[1])/2;cx=np.full(N,np.median(cx));f=np.array([cx-w/2,cx+w/2]);z0=np.median(s.mean(0))
    X=np.arange(-.34,.34,.005);Y=np.arange(-.02,tall+.02,.005);Z=np.arange(-.26,.26,.005);row=np.clip((tall-Y)/k,0,N-1);hw=np.interp(row,i,(f[1]-f[0])/2)*k;zf,zb=np.interp(row,i,(z0-s[0])*k),np.interp(row,i,(z0-s[1])*k)
    ends=np.sqrt(np.clip(1-(1-np.clip(np.minimum(row,N-row)/70,0,1))**2,0,1))*.35+.65
    q=np.clip(np.abs(X)[:,None]/(hw*ends),0,1);T=(zf-zb)/2*ends*(1-q**3.2)**(1/3.2);in_=(Y>0)&(Y<tall-.001);V=np.where(in_[None]&(q<1),T,-1)[...,None]-np.abs(Z[None,None]-((zf+zb)/2)[None,:,None])
    ys,xs=np.where((cs[ts:ts+N,:,2]>170)&(cs[ts:ts+N,:,0]<90)&(np.arange(cs.shape[1])[None]>z0-0.12*N)&(np.arange(N)[:,None]>.25*N));x0,x1=np.percentile(xs,[2,98]);y0,y1=np.percentile(ys,[.5,99.5]);bz=(z0-(x0+x1)/2)*k;br=(x1-x0)/2*k;b0,b1=tall-y1*k,tall-y0*k
    xs=np.interp((b0+b1)/2,Y[::-1][::-1],hw)
    for sx in(-1,1):
        g,hh,zz=np.meshgrid(X-sx*(xs+.012),Y,Z-bz,indexing='ij');rad=np.hypot(g,zz);tap=np.clip((hh-(b1-br*.7))/(br*.7),0,1);body=br*np.sqrt(np.clip(1-tap**2*.9,0,1));V=np.maximum(V,np.minimum(body-rad,np.minimum(hh-b0,b1-hh)));V=np.maximum(V,np.minimum(.017-rad,np.minimum(hh-b0,b1+.085-hh)))
    V=nd.gaussian_filter(np.clip(V,-.012,.012),.8);v,fc,_,_=marching_cubes(V,0);v=v*.005+[X[0],Y[0],Z[0]]
    if np.einsum('ij,ij->i',v[fc[:,0]],np.cross(v[fc[:,1]],v[fc[:,2]])).sum()<0:fc=fc[:,::-1]
    pickle.dump((k,cf,cs,cb,tf,ts,tb,f,b,z0,np.median(cx),bz,br,xs),open(S/'out/pack.pkl','wb'));np.savez(S/'out/pack-dense.npz',v=v.astype(np.float32),f=fc.astype(np.int32),tall=9.);print('pack solid',len(v))
def packskin():
    k,cf,cs,cb,tf,ts,tb,f,b,z0,cx,bz,br,xs=pickle.load(open(S/'out/pack.pkl','rb'));d=np.load(S/'out/pack-low.npz');v,fc=d['v'].astype(float),d['f'];tall=.70;row=np.clip((tall-v[:,1])/k,0,N-1);i=np.arange(N)
    n=np.cross(v[fc[:,1]]-v[fc[:,0]],v[fc[:,2]]-v[fc[:,0]]);n/=np.linalg.norm(n,axis=1)[:,None]+1e-9;c=v[fc].mean(1)
    pick=np.where(np.abs(n[:,0])>.6,2,np.where(n[:,2]>0,0,1));pick[(np.abs(c[:,0])>xs-.004)&(np.abs(c[:,2]-bz)<br+.01)]=2
    sc=.52;atlas=np.zeros((640,1536,3),np.float32);hw=np.interp(row,i,(f[1]-f[0])/2);q=v[:,0]/k/np.maximum(hw,1);bl,bh=np.interp(row,i,b[0]),np.interp(row,i,b[1]);U=[]
    for j,(im,t,x) in enumerate(((cf,tf,cx+hw*edge(q)),(cb,tb,(bl+bh)/2-(bh-bl)/2*edge(q)),(cs,ts,z0-v[:,2]/k))):
        o=(cx,np.median((b[0]+b[1])/2),z0)[j];M=np.float32([[sc,0,512*j+256-o*sc],[0,sc,8-t*sc]]);w=cv2.warpAffine(im.astype(np.float32),M,(1536,640),flags=cv2.INTER_AREA,borderMode=cv2.BORDER_REPLICATE);atlas[:,512*j:512*j+512]=w[:,512*j:512*j+512];U.append(np.stack([x*sc+M[0,2],row*sc+8],1))
    key=fc.ravel()*3+np.repeat(pick,3);uq,inv=np.unique(key,return_inverse=True);vi,ci=uq//3,uq%3;uv=np.array(U)[ci,vi]/[1536,640];uv[:,1]=1-uv[:,1]
    np.savez(S/'out/pack.npz',v=v[vi],f=inv.reshape(-1,3),uv=uv,w=np.ones((len(vi),1)),joints=np.zeros((1,3)),bones=['Hips'],tall=tall);cv2.imwrite(str(S/'out/pack.png'),np.clip(atlas,0,255).astype(np.uint8));print('pack',len(vi))
if __name__=='__main__':
    if 'pack' in sys.argv:
        packskin() if sys.argv[1]=='skin' else pack();sys.argv.remove('pack')
        if len(sys.argv)<2 or sys.argv[1:]==['skin']:sys.exit()
    if sys.argv[1]=='heads':
        out=[]
        for n in ['mingma','pasang','yangjin','nima','doctor','hans']:
            V=views(n);tiles=[]
            for i in(0,1):
                c,m,t=V[i];ys=slice(t,t+210);x=int(np.median(np.where(m[t+40:t+90])[1]));q=c[ys,max(0,x-120):x+120].astype('uint8').copy()
                for f in range(0,210,24):cv2.line(q,(0,f),(6,f),(255,255,0),1);cv2.putText(q,f'{f/N:.3f}',(8,f+4),0,.3,(255,255,0),1)
                for g in range(0,240,40):cv2.putText(q,str(max(0,x-120)+g),(g,205),0,.28,(0,255,255),1)
                tiles.append(cv2.resize(q,(480,420)))
            out.append(np.hstack(tiles))
        cv2.imwrite(str(S/'heads.jpg'),np.vstack([np.hstack(out[i:i+2]) for i in(0,2,4)]))
    else:
        from concurrent.futures import ProcessPoolExecutor as P
        with P(5) as p:list(p.map(skin if sys.argv[1]=='skin' else build,[a for a in sys.argv[1:] if a!='skin']))
