"""Where was a photograph taken from? Fits the skyline of the game's own mountains to the
skyline in the photo: python film/horizon.py PHOTO ...   -> .cache/film/match/PHOTO.json
Unknown: position, height, heading, pitch, roll and field of view."""
import sys,json,numpy as np,cv2
from numba import njit,prange
from scipy.optimize import differential_evolution,least_squares
R='.cache/film/match/'
H=np.fromfile(R+'h.bin','<u2').reshape(3200,2400).astype('f4')/10+3000
C=7.5;VERSION=3
@njit(fastmath=True)
def ground(H,x,z):
    u=x/C-.5;v=z/C-.5;i=int(v);j=int(u)
    if i<0 or j<0 or i>=H.shape[0]-1 or j>=H.shape[1]-1:return 0.
    a=v-i;b=u-j;return (H[i,j]*(1-b)+H[i,j+1]*b)*(1-a)+(H[i+1,j]*(1-b)+H[i+1,j+1]*b)*a
@njit(parallel=True,fastmath=True)
def skyline(H,x,z,y,az,near):
    # Highest elevation angle (tangent) along each azimuth; az from north, clockwise.
    out=np.full(len(az),-9.,'f8')
    for k in prange(len(az)):
        dx=np.sin(az[k]);dz=-np.cos(az[k]);r=near;best=-9.
        while r<32000:
            g=ground(H,x+dx*r,z+dz*r)
            if g>3000:
                t=(g-r*r/1.47e7-y)/r
                if t>best:best=t
            r+=max(5.,r*.0012)
        out[k]=best
    return out
# x east, z south, eye height above ground (guess), heading, vertical fov guess, and the free ranges
PLACES={
 # up: height above the ground, or above sea level where the place lies outside the survey
 '001':dict(at=(3700,900),free=2500,look=(11146,18418),fov=(8,45),up=(5000,5500),sea=1),
 '049':dict(at=(3900,1700),free=1600,look=(11146,18418),fov=(8,30),up=(30,110)),
 '028':dict(at=(1600,-4500),free=1500,look=(11146,18418),fov=(6,25),up=(4850,5300),sea=1),
 '058':dict(at=(1628,17540),free=900,look=(11146,18418),fov=(10,40),up=(2,200)),
 '031':dict(at=(1628,17540),free=1200,look=(11146,18418),fov=(5,25),up=(2,200)),
 '019':dict(at=(1628,17540),free=260,look=(10000,19000),fov=(40,65),up=(2,60)),
 '036':dict(at=(6700,18300),free=1800,look=(11600,19500),fov=(40,85),up=(1,80)),
 '055':dict(at=(8600,18900),free=1800,look=(12000,20600),fov=(25,65),up=(1,120)),
}
def edge(name):
    """First row that is no longer sky, column by column."""
    im=cv2.imread(f'research/images/{name}.jpeg');h,w=im.shape[:2];lab=cv2.cvtColor(cv2.GaussianBlur(im,(3,3),0),cv2.COLOR_BGR2LAB).astype('f4');out=np.full(w,np.nan)
    m=np.full((h,w),cv2.GC_PR_FGD,'u1');M=MASK.get(name,{});m[:int(h*M.get('sky',.06))]=cv2.GC_BGD;m[int(h*M.get('land',.6)):]=cv2.GC_FGD
    for x0,x1,y1 in M.get('bg',[]):m[:int(y1*h),int(x0*w):int(x1*w)]=cv2.GC_BGD
    for x0,x1,y0 in M.get('fg',[]):m[int(y0*h):,int(x0*w):int(x1*w)]=cv2.GC_FGD
    cv2.setRNGSeed(5);cv2.grabCut(im,m,None,np.zeros((1,65)),np.zeros((1,65)),8,cv2.GC_INIT_WITH_MASK)
    land=((m==1)|(m==3)).astype('u1');n,l,s,_=cv2.connectedComponentsWithStats(land);land=l==1+s[1:,4].argmax()
    y=np.where(land.any(0),land.argmax(0),np.nan).astype('f8')
    for x0,x1 in M.get('skip',[]):y[int(x0*w):int(x1*w)]=np.nan
    return im,y
MASK={'001':dict(sky=.10,land=.5,bg=[(0,.38,.18),(.62,1,.3)]),'049':dict(sky=.14,land=.55,bg=[(0,.28,.18),(.75,1,.3),(.6,1,.2)],skip=[(.94,1)]),'028':dict(sky=.13,land=.7),
 '058':dict(sky=.16,land=.62,bg=[(0,.12,.40),(0,.4,.15),(.6,.9,.28),(.68,.76,.36)],fg=[(.4,.55,.3)],skip=[(.27,.42),(.66,.76)]),'031':dict(sky=.02,land=.75,bg=[(0,.12,.18),(.42,1,.05),(.6,1,.35),(.75,1,.55)],skip=[(0,.13)]),
 '019':dict(sky=.24,land=.65,bg=[(0,.5,.40)],skip=[(.33,.46)]),'036':dict(sky=.1,land=.62,bg=[(0,.05,.1),(.25,.45,.17),(.5,.8,.3),(.56,.7,.36),(.7,.9,.25)],fg=[(.3,.4,.3),(0,.04,.25),(.93,1,.35)]),'055':dict(sky=.06,land=.4,bg=[(.1,1,.1)])}
def rays(p,xs,ys,w,h):
    x,z,up,yaw,pitch,roll,fov=p;f=h/2/np.tan(np.radians(fov)/2);a=(xs-w/2+.5)/f;b=(h/2-ys-.5)/f;c,s=np.cos(roll),np.sin(roll);a,b=a*c-b*s,a*s+b*c
    fw=np.cos(pitch)-b*np.sin(pitch);v=np.sin(pitch)+b*np.cos(pitch);return yaw+np.arctan2(a,fw),v/np.hypot(a,fw)
def solve(name):
    name,_,seeds=name.partition(':')
    q=PLACES[name];im,y=edge(name);h,w=y.size and im.shape[:2];ok=np.isfinite(y)&(y>2);xs=np.where(ok)[0][::4].astype('f8');ys=y[ok][::4]
    yaw0=np.arctan2(q['look'][0]-q['at'][0],-(q['look'][1]-q['at'][1]))
    def err(p):
        az,t=rays(p,xs,ys,w,h);g=0. if q.get('sea') else ground(H,p[0],p[1])
        if g<=0 and not q.get('sea'):return np.full(len(xs),40.)
        m=skyline(H,p[0],p[1],g+p[2],az,60.);f=h/2/np.tan(np.radians(p[6])/2);return np.clip((t-m)*f,-60,60)
    fr=q['free'];B=[(q['at'][0]-fr,q['at'][0]+fr),(q['at'][1]-fr,q['at'][1]+fr),q['up'],(yaw0-.3,yaw0+.3),(-.05,.32),(-.05,.05),q['fov']]
    best=None
    for seed in ([int(seeds)] if seeds else range(3)):
        r=differential_evolution(lambda p:np.abs(err(p)).clip(0,30).mean(),B,popsize=14,maxiter=100,seed=seed,tol=1e-5,polish=False)
        l=least_squares(err,r.x,bounds=np.array(B).T,loss='soft_l1',f_scale=3,x_scale=[300,300,50,.02,.02,.01,2])
        e=np.abs(err(l.x)).mean();print(name,seed,'mean %.2f px'%e,np.round(l.x,3).tolist(),flush=True)
        if best is None or e<best[0]:best=(e,l.x)
    e,p=best
    import os
    if seeds and os.path.exists(R+name+'.json') and json.load(open(R+name+'.json')).get('px',99)<=e and json.load(open(R+name+'.json')).get('v')==VERSION:return
    f=h/2/np.tan(np.radians(p[6])/2);d=err(p);json.dump(dict(v=VERSION,p=list(p),eye=float(p[2]+(0 if q.get('sea') else ground(H,p[0],p[1]))),w=w,h=h,px=float(e),deg=float(np.degrees(e/f)),median=float(np.median(np.abs(d)))),open(R+name+'.json','w'))
    o=im.copy()
    for a,b,k in zip(xs,ys,d):cv2.circle(o,(int(a),int(b)),1,(0,0,255),-1);cv2.circle(o,(int(a),int(b+k)),1,(0,255,255),-1)
    cv2.imwrite(R+name+'-fit.jpg',o)
if __name__=='__main__':
    for n in sys.argv[1:] or PLACES:solve(n)
