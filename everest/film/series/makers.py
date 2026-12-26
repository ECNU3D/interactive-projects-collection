"""Shots that are put together from a photograph and the game, or from the survey data.
Each maker takes the shot and the frame number and returns one 1920x1080 picture (BGR)."""
import os,sys,json,functools,subprocess,numpy as np,cv2
from PIL import Image,ImageDraw,ImageFont
W,H,FPS=1920,1080,30
FF='C:/Users/shang/zheyu/视频克隆/tools/ffmpeg/bin/ffmpeg.exe';R='.cache/film/'
BOLD='C:/Windows/Fonts/msyhbd.ttc';TEXT='C:/Windows/Fonts/msyh.ttc'
soft=lambda v:(lambda v:v*v*(3-2*v))(min(1.,max(0.,v)))
# Author and licence of every photograph, from research/photos.csv.
WHO={'058':'摄影 Vyacheslav Argenberg，CC BY 4.0','049':'摄影 Ocrambo（维基共享资源），公有领域','036':'摄影 Moving Mountains Trust，CC BY 2.0',
 '106':'摄影 Catalina Quesada Castro，CC BY-SA 4.0','080':'摄影 Gail Morrison，CC BY 2.0','063':'摄影 Debasish biswas kolkata，CC BY-SA 4.0'}
BACK=np.full((H,W,3),(30,21,14),np.uint8)
@functools.lru_cache(None)
def words(s,size,color=(255,255,255),bold=True):
    f=ImageFont.truetype(BOLD if bold else TEXT,size);l,t,r,b=f.getbbox(s);im=Image.new('RGBA',(r+8,size+18));ImageDraw.Draw(im).text((2,2),s,font=f,fill=color+(255,));a=np.array(im).astype(np.float32);return a[...,:3][...,::-1],a[...,3:]/255
def write(fr,s,x,y,size,color=(255,255,255),anchor='l',k=1.,bold=True):
    c,a=words(s,size,color,bold);h,w=a.shape[:2];x=int(x-(w/2 if anchor=='m' else w if anchor=='r' else 0));r=fr[y:y+h,x:x+w];a=a[:r.shape[0],:r.shape[1]]*k;r[:]=np.clip(r*(1-a)+c[:r.shape[0],:r.shape[1]]*a,0,255).astype(np.uint8)
def tag(fr,s,x,y,color,k=1.):
    c,a=words(s,34);w=a.shape[1]+36;r=fr[y:y+56,x:x+w];r[:]=(r*(1-.82*k)+np.array(color[::-1])*.82*k).astype(np.uint8);write(fr,s,x+18,y+5,34,k=k)
@functools.lru_cache(4)
def photo(n):return cv2.imread(f'research/images/{n}.jpeg')
class Clip:
    def __init__(s,p):s.path=p;s.p=None;s.k=-1;s.f=None
    def get(s,k):
        if s.k==-1:s.n=int(float(subprocess.check_output([FF.replace('ffmpeg.exe','ffprobe.exe'),'-v','error','-show_entries','format=duration','-of','csv=p=0',s.path],text=True))*FPS+.5)
        k=min(k,s.n-1)
        if s.p is None or k<s.k or k>s.k+45:
            if s.p:s.p.stdout.close();s.p.kill();s.p.wait()
            w,h=map(int,subprocess.check_output([FF.replace('ffmpeg.exe','ffprobe.exe'),'-v','error','-select_streams','v','-show_entries','stream=width,height','-of','csv=p=0',s.path],text=True).strip().split(',')[:2]);s.size=(w,h)
            s.p=subprocess.Popen([FF,'-v','fatal','-ss',f'{max(0,k/FPS-.001):.4f}','-i',s.path,'-vf','scale=in_color_matrix=bt709','-f','rawvideo','-pix_fmt','bgr24','-'],stdout=subprocess.PIPE,bufsize=w*h*3);s.k=k-1
        while s.k<k:
            b=s.p.stdout.read(s.size[0]*s.size[1]*3)
            if len(b)<s.size[0]*s.size[1]*3:break
            s.f=np.frombuffer(b,np.uint8).reshape(s.size[1],s.size[0],3);s.k+=1
        s.k=max(s.k,k);return s.f
@functools.lru_cache(8)
def clip(name):
    for d in('live','guide','solo','play','cine'):
        if os.path.exists(f'{R}{d}/{name}.mp4'):return Clip(f'{R}{d}/{name}.mp4')
    raise SystemExit('missing '+name)
def like(f,n):
    """The part of a 16:9 frame that has the shape of the photograph; same height, so the same lens."""
    h,w=photo(n).shape[:2];fh,fw=f.shape[:2];c=round(fh*w/h);x=(fw-c)//2;return f[:,x:x+c]
def fit(im,w,h):
    k=min(w/im.shape[1],h/im.shape[0]);s=(round(im.shape[1]*k),round(im.shape[0]*k));return cv2.resize(im,s,interpolation=cv2.INTER_AREA if k<1 else cv2.INTER_CUBIC)
def zoomed(im,s):
    if s<=1.0001:return im
    h,w=im.shape[:2];return cv2.warpAffine(im,np.float32([[s,0,w/2*(1-s)],[0,s,h/2*(1-s)]]),(w,h),flags=cv2.INTER_CUBIC)
def pair(q,k):
    """Photograph on the left, the game on the right."""
    n=q['photo'];fr=BACK.copy();g=clip(q['game']).get(round((q['at']*FPS)+k));match=q.get('same')
    if match:g=like(g,n)
    else:
        h,w=photo(n).shape[:2];fh,fw=g.shape[:2];c=min(fw,round(fh*w/h));x=int((fw-c)*q.get('cx',.5));g=g[:,x:x+c]
    s=1+.05*soft(k/max(1,q['n']-1)) if match else 1;top=130;w,h=936,750
    for i,im in enumerate((photo(n),g)):
        im=fit(im,w,h);im=zoomed(im,s);x=(16 if i==0 else 968)+(w-im.shape[1])//2;y=top+(h-im.shape[0])//2;fr[y:y+im.shape[0],x:x+im.shape[1]]=im
        tag(fr,('真实照片','游戏画面')[i],x,y,((38,92,140),(176,96,20))[i])
        if i==0:write(fr,WHO[n],x+4,y+im.shape[0]+8,23,(190,204,214),bold=False)
    if q.get('place'):write(fr,q['place'],W/2,50,40,anchor='m')
    return fr
@functools.lru_cache(None)
def ridges(n):
    d=json.load(open(R+f'match/{n}-line.json'));return np.array(d['x']),np.array(d['photo']),np.array(d['game']),d['w'],d['h']
def line(fr,x,y,k,sx,ox,oy,color,upto):
    seg=[]
    for i in range(len(x)):
        if x[i]>upto:break
        if seg and x[i]-seg[-1][0]>12:stroke(fr,seg,sx,ox,oy,color,k);seg=[]
        seg.append((x[i],y[i]))
    if len(seg)>1:stroke(fr,seg,sx,ox,oy,color,k)
def stroke(fr,seg,sx,ox,oy,color,k):
    p=np.round((np.array(seg)*sx+[ox,oy])*8).astype(np.int32)
    o=fr.copy() if k<1 else fr;cv2.polylines(o,[p],False,(0,0,0),7,cv2.LINE_AA,3);cv2.polylines(o,[p],False,color[::-1],4,cv2.LINE_AA,3)
    if k<1:cv2.addWeighted(o,k,fr,1-k,0,fr)
def ridge(q,k):
    """Photograph, its skyline in red, the game from the same place, the game's skyline in yellow, then a slider."""
    n=q['photo'];t=k/FPS;h0,w0=photo(n).shape[:2];hh=q.get('hh',930);sx=hh/h0;w=round(w0*sx);ox=(W-w)//2;oy=20;fr=BACK.copy()
    a=cv2.resize(photo(n),(w,hh),interpolation=cv2.INTER_CUBIC);b=cv2.resize(like(clip(q['game']).get(k),n),(w,hh),interpolation=cv2.INTER_AREA)
    T1,T2,T3,T4=q['when'] # red starts, game fades in, yellow starts, slider starts
    m=soft((t-T2)/1.2);im=cv2.addWeighted(a,1-m,b,m,0) if m<1 else b.copy()
    cut=None
    if t>T4:
        u=t-T4;cut=int(w*(soft(u/1.6) if u<1.6 else .5+.5*np.cos((u-1.6)*.9)*(1 if u<1.6 else 1)));cut=max(0,min(w,cut));im=b.copy();im[:,:cut]=a[:,:cut]
    fr[oy:oy+hh,ox:ox+w]=im;x,p,g,_,_=ridges(n);fade=1-soft((t-T4-.2)/.8)*.0
    if t>T1:line(fr,x,p,1,sx,ox,oy,(255,60,48),w0*soft((t-T1)/2.2))
    if t>T3:line(fr,x,g,1,sx,ox,oy,(255,214,64),w0*soft((t-T3)/2.2))
    if cut is not None and 0<cut<w:cv2.line(fr,(ox+cut,oy),(ox+cut,oy+hh),(255,255,255),4)
    if cut is None:tag(fr,'真实照片' if m<.5 else '游戏画面',ox+18,oy+18,(38,92,140) if m<.5 else (176,96,20))
    else:
        if cut>230:tag(fr,'真实照片',ox+18,oy+18,(38,92,140))
        if cut<w-230:tag(fr,'游戏画面',ox+w-190,oy+18,(176,96,20))
    write(fr,WHO[n],ox+w-4,1036,22,(190,204,214),anchor='r',bold=False);return fr
@functools.lru_cache(2)
def survey(name):return cv2.imread(f'research/geo/{name}.jpg')
def ground(q,k):
    """From above: 10 m a pixel. Dives towards the summit until the 30 m points can be told apart."""
    v=soft(k/(q['n']-1));a=survey(q['map']);z0,z1=q['zoom'];z=z0*(z1/z0)**v;c0,c1=q['path'];u=(1/z-1/z1)/(1/z0-1/z1);cx=c1[0]+(c0[0]-c1[0])*u;cy=c1[1]+(c0[1]-c1[1])*u
    M=np.float32([[z,0,W/2-cx*z],[0,z,H/2-cy*z]]);fr=cv2.warpAffine(a,M,(W,H),flags=cv2.INTER_AREA if z<1 else cv2.INTER_CUBIC,borderValue=(30,21,14))
    if q['map']=='relief':fr=cv2.convertScaleAbs(fr,alpha=.72)
    if q.get('dots'):
        o=soft((z-2.2)/1.6)
        if o>0:
            x0=int((cx-W/2/z)//3)*3;y0=int((cy-H/2/z)//3)*3;lay=fr.copy()
            for gy in np.arange(y0,cy+H/2/z+3,3):
                for gx in np.arange(x0,cx+W/2/z+3,3):cv2.circle(lay,(int((gx+1.5-cx)*z+W/2),int((gy+1.5-cy)*z+H/2)),3 if z>5.5 else 2,(40,170,255),-1,cv2.LINE_AA)
            fr=cv2.addWeighted(lay,o,fr,1-o,0)
            x=int((1114.6-cx)*z+W/2);y=int((1838-cy)*z+H/2);cv2.circle(fr,(x,y),12,(48,60,255),3,cv2.LINE_AA);tag(fr,'珠峰峰顶',x+22,y-28,(150,34,28),o)
    if q.get('note'):write(fr,q['note'],40,32,28,(225,233,240),bold=False,k=.9)
    return fr
def phone(q,k):
    """The recording of a phone, inside a plain phone outline."""
    g=clip(q['game']).get(round(q['at']*FPS)+k);b=cv2.GaussianBlur(cv2.resize(g,(96,54),interpolation=cv2.INTER_AREA),(0,0),4);fr=(cv2.resize(b,(W,H),interpolation=cv2.INTER_CUBIC)*.42).astype(np.uint8)
    w=1688;h=780;x=(W-w)//2;y=96;m=mask(w+44,h+44,74);r=fr[y-22:y+h+22,x-22:x+w+22];r[:]=(r*(1-m)+np.array([26,22,20])*m).astype(np.uint8);m=mask(w,h,54);r=fr[y:y+h,x:x+w];r[:]=(r*(1-m)+cv2.resize(g,(w,h))*m).astype(np.uint8);write(fr,'在电脑上模拟的手机画面',W/2,24,28,(225,233,240),anchor='m',bold=False);return fr
@functools.lru_cache(None)
def mask(w,h,r):
    a=Image.new('L',(w*2,h*2));ImageDraw.Draw(a).rounded_rectangle((0,0,w*2-1,h*2-1),r*2,fill=255);return np.array(a.resize((w,h),Image.LANCZOS)).astype(np.float32)[...,None]/255
def versus(q,k):
    """The same slope twice: the normal game on the left, the solo climb on the right."""
    t=round(q['at']*FPS)+k;fr=BACK.copy()
    for i,(n,x) in enumerate(((q['left'],q.get('lx',130)),(q['right'],q.get('rx',480)))):
        g=clip(n).get(t);g=g if g.shape[1]==W else cv2.resize(g,(W,H));fr[:,i*962:i*962+958]=g[:,x:x+958]
    tag(fr,'普通模式',40,40,(40,92,140));tag(fr,'单人挑战',1002,40,(176,84,20));return fr
# What became of those who set out, percent: up and back, turned round, dead. From research/solo.md.
WAYS=[('全程快走',8,24,68),('太晚出发，不肯折返',48,1,51),('第一次玩，按屏幕提示走',42,36,22),('两次扎营，一直面朝外走',62,17,21),('两次扎营，站不稳时倒着下',68,18,14)]
ENDS=(('登顶并返回',(10,172,35)),('没有登顶，活着返回',(104,115,126)),('遇难',(220,60,61)))
def ways(q,k):
    t=k/FPS;fr=BACK.copy();write(fr,'不同走法的结果',120,84,56);write(fr,'程序模拟，每种走法 400 个登山季，只统计真正出发的人',120,166,30,(190,204,214),bold=False)
    x=120
    for name,c in ENDS:cv2.rectangle(fr,(x,252),(x+30,282),c[::-1],-1);write(fr,name,x+44,247,30,(225,233,240),bold=False);x+=90+words(name,30,(225,233,240),False)[1].shape[1]
    X0,X1=720,1800
    for i,(name,*v) in enumerate(WAYS):
        y=340+i*122;grow=soft((t-.3-.18*i)/.9);write(fr,name,690,y+12,36,anchor='r');u=0.
        focus=q.get('focus',());dim=min([1.]+[1-.62*soft((t-a)/.4)*soft((b-t)/.4) for a,b,row in focus if row!=i])
        for (label,c),p in zip(ENDS,v):
            a=X0+(X1-X0)*u/100*grow;b=X0+(X1-X0)*(u+p)/100*grow;u+=p
            if b-a<4:continue
            cv2.rectangle(fr,(round(a)+(3 if a>X0 else 0),y),(round(b),y+68),c[::-1],-1)
            if grow>.98 and p>5:write(fr,f'{p}%',(a+b)/2+4,y+8,38,anchor='m')
        if dim<1:r=fr[y-6:y+76,100:1820];r[:]=(r*dim+np.array(BACK[0,0])*(1-dim)).astype(np.uint8)
    return fr
MAKE=dict(pair=pair,ridge=ridge,ground=ground,phone=phone,versus=versus,ways=ways)
