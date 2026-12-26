"""Cuts a film: python film/cut.py [guide|real|live|solo] [--draft] [--from S --to S] [--audio-only]
Pictures from .cache/film/cine and .cache/film/play, narration, game voices, effects and music."""
import sys,json,os,subprocess,wave,re
from concurrent.futures import ProcessPoolExecutor
import numpy as np,cv2
from PIL import Image,ImageDraw,ImageFont
sys.path.insert(0,os.path.dirname(__file__))
import importlib
# Without a name: the first promo. The later films live in film/series.
FILM=next((a for a in sys.argv[1:] if a in('guide','real','live','solo')),os.environ.get('FILM_NAME',''));os.environ['FILM_NAME']=FILM
sys.path.insert(0,os.path.join(os.path.dirname(__file__),'series'));PLAN=importlib.import_module('t_'+FILM if FILM else 'timeline');SEGMENTS,MUSIC=PLAN.SEGMENTS,PLAN.MUSIC
R='.cache/film/';FF='C:/Users/shang/zheyu/视频克隆/tools/ffmpeg/bin/ffmpeg.exe';FP=FF.replace('ffmpeg.exe','ffprobe.exe')
FPS=30;W,H=1920,1080;SR=48000
SCRIPT={x['id']:x['text'] for x in json.load(open(f'film/series/{FILM}.json' if FILM else 'film/script.json',encoding='utf8'))}
WORK=R+f'series/{FILM}/' if FILM else R;os.makedirs(WORK,exist_ok=True);OUT=f'preview/everest-{FILM or "promo"}.mp4';SRT=f'film/series/everest-{FILM}.srt' if FILM else 'film/everest-promo.srt'
LINES=json.load(open(R+'lines.json',encoding='utf8'))
NAMES=dict(mingma='明玛',pasang='帕桑',yangjin='达瓦',nima='尼玛',doctor='林岚',hans='汉斯')
def dur(p):
    with wave.open(p) as w:return w.getnframes()/w.getframerate()
def path(clip):
    for d in('live','guide','solo','play','cine'):
        if os.path.exists(f'{R}{d}/{clip}.mp4'):return f'{R}{d}/{clip}.mp4'
    raise SystemExit('missing '+clip)
# ---- Lay everything out on one clock ----
shots=[];marks={};talk=[];t=0.
for name,items in SEGMENTS:
    marks[name]=t
    for q in items:
        q=dict(q);q.setdefault('at',0.);q.setdefault('speed',1.);q['t']=round(t*FPS)/FPS;q['n']=round((t+q['len'])*FPS)-round(t*FPS)
        for k,(who,off) in enumerate(q.get('say',[])):
            p=f'{R}series/narr/{who}.wav' if FILM else f'{R}narr/{who}.wav';talk.append(dict(id=who,t=q['t']+off,d=dur(p),text=SCRIPT[who],who='',file=p))
        if q.get('voices') and q.get('clip'):
            for h in json.load(open(path(q['clip'])[:-3]+'json',encoding='utf8'))['heard']:
                if h[1]=='voice' and q['at']<=h[0]<q['at']+q['len']*q['speed']:
                    p=f'{R}say/{h[2]}.wav';who,text=LINES[h[2]];talk.append(dict(id=h[2],t=q['t']+(h[0]-q['at'])/q['speed'],d=dur(p),text=text,who=NAMES.get(who,who),file=p))
        shots.append(q);t+=q['len']
marks['end']=t;TOTAL=round(t*FPS);talk.sort(key=lambda x:x['t'])
def cues():
    """Break each line at its punctuation into subtitles, timed by the number of characters."""
    out=[]
    for x in talk:
        parts=re.findall(r'[^，。？！]+[，。？！]?',x['text']);lines=[];cur=''
        for p in parts:
            if cur and len(cur+p)>21:lines.append(cur);cur=p
            else:cur+=p
        lines.append(cur);w=[sum(2.2 if c in '。？！' else 1.4 if c in '，' else 1 for c in l) for l in lines];w[-1]-=1.6;a=x['t']
        for l,k in zip(lines,w):
            d=x['d']*k/sum(w);out.append((a,a+d+(.25 if l is lines[-1] else 0),x['who'],l.rstrip('，。')));a+=d
    return [(a,min(b,out[i+1][0]) if i+1<len(out) else b,w,l) for i,(a,b,w,l) in enumerate(out)]
CUES=cues()
# ---- Pictures ----
if FILM:
    import makers
bold='C:/Windows/Fonts/msyhbd.ttc';text='C:/Windows/Fonts/msyh.ttc';serif='C:/Windows/Fonts/NotoSerifSC-VF.ttf'
def font(p,s,var=None):
    f=ImageFont.truetype(p,s)
    if var:f.set_variation_by_axes([var])
    return f
def layer():return Image.new('RGBA',(W,H),(0,0,0,0))
def shade(im,r=7,k=.85):
    a=np.array(im);s=cv2.GaussianBlur(a[...,3].astype(np.float32)/255,(0,0),r)*k*1.6;s=np.clip(s,0,.8);A=a[...,3:4]/255.;out=np.zeros((H,W,4),np.float32)
    out[...,:3]=a[...,:3][...,::-1]*A;out[...,3]=np.clip(A[...,0]+s*(1-A[...,0]),0,1);return out
def spaced(g,xy,s,f,gap,fill):
    w=sum(f.getlength(c) for c in s)+gap*(len(s)-1);x=xy[0]-w/2
    for c in s:g.text((x,xy[1]),c,font=f,fill=fill,anchor='ls');x+=f.getlength(c)+gap
_c={}
# Baseline of the subtitles. The solo climb has buttons where the other films keep theirs.
SUB=getattr(PLAN,'SUB',1000)
def subtitle(who,l,box):
    if (who,l) not in _c:
        im=layer();g=ImageDraw.Draw(im);f=font(bold,42);n=who+'　' if who else '';w=g.textlength(n+l,font=f);x=W/2-w/2
        if who:g.text((x,SUB),n,font=f,fill=(255,191,103,255),anchor='ls')
        g.text((x+g.textlength(n,font=f),SUB),l,font=f,fill=(255,255,255,255),anchor='ls');a=shade(im)
        if box:
            b=layer();ImageDraw.Draw(b).rounded_rectangle((W/2-w/2-26,SUB-52,W/2+w/2+26,SUB+18),14,fill=(9,17,27,205));k=np.array(b)[...,3:]/255.;a[...,:3]+=np.array(b)[...,:3][...,::-1]*k*(1-a[...,3:]);a[...,3:]+=k*(1-a[...,3:])
        _c[who,l]=crop(a)
    return _c[who,l]
def crop(a):
    y=np.where(a[...,3].max(1)>.004)[0];x=np.where(a[...,3].max(0)>.004)[0];return a[y[0]:y[-1]+1,x[0]:x[-1]+1],y[0],x[0]
def card(kind):
    if kind in _c:return _c[kind]
    im=layer();g=ImageDraw.Draw(im)
    if kind.startswith('chip:'):
        f=font(bold,46);s=kind[5:];w=f.getlength(s);g.rounded_rectangle((W/2-w/2-40,96,W/2+w/2+40,184),16,fill=(9,17,27,215));g.rectangle((W/2-w/2-40,112,W/2-w/2-32,168),fill=(255,172,84,255));g.text((W/2,140),s,font=f,fill=(255,255,255,255),anchor='mm')
    if kind=='title' and FILM:
        spaced(g,(W/2,520),PLAN.TITLE[0],font(serif,132,800),14,(255,255,255,255));spaced(g,(W/2,622),PLAN.TITLE[1],font(bold,48),6,(255,200,120,255))
    elif kind=='title':
        spaced(g,(W/2,520),'珠峰攀登模拟器',font(serif,150,800),26,(255,255,255,255));spaced(g,(W/2,622),'8,848.86 米',font(bold,50),6,(255,200,120,255))
    if kind=='end':
        spaced(g,(W/2,430),'珠峰攀登模拟器',font(serif,132,800),22,(255,255,255,255));spaced(g,(W/2,520),'打开浏览器就能玩',font(bold,44),6,(255,206,140,255))
    if kind=='credits':
        ImageDraw.Draw(im).rounded_rectangle((W/2-(700 if FILM else 560),798,W/2+(700 if FILM else 560),822+42*(len(PLAN.CREDITS) if FILM else 3)),16,fill=(9,17,27,150));f=font(text,27);L=PLAN.CREDITS if FILM else ['画面由游戏本身渲染，风景镜头使用了自由机位，解说使用语音合成','音乐：Titan、Freedom、Legionnaire (Original)、Ascension、Clarion','by Scott Buckley – released under CC-BY 4.0. www.scottbuckley.com.au']
        for i,l in enumerate(L):g.text((W/2,840+i*42),l,font=f,fill=(255,255,255,255),anchor='ms')
    _c[kind]=crop(shade(im,12 if kind!='credits' else 6));return _c[kind]
def lay(fr,c,k):
    a,y,x=c
    if k<=0:return
    h,w=a.shape[:2];r=fr[y:y+h,x:x+w].astype(np.float32);fr[y:y+h,x:x+w]=np.clip(r*(1-a[...,3:]*k)+a[...,:3]*k,0,255).astype(np.uint8)
SOFT=11
class Reader:
    def __init__(s,q,k0):
        s.q=q;s.k=-1;s.src=path(q['clip']);s.start=q['at']+k0/FPS*q['speed'];s.base=round(s.start*FPS);s.p=subprocess.Popen([FF,'-v','fatal','-ss',f'{max(0,s.start-.001):.4f}','-i',s.src,'-vf',f'scale={W}:{H}:in_color_matrix=bt709','-f','rawvideo','-pix_fmt','bgr24','-'],stdout=subprocess.PIPE,bufsize=W*H*3);s.f=None;s.small=None;s.old=None;s.age=0;s.past=[];s.ui='/cine/' not in s.src and not q.get('hard')
    def get(s,k):
        want=round((s.q['at']+k/FPS*s.q['speed'])*FPS)-s.base
        while s.k<want:
            b=s.p.stdout.read(W*H*3)
            if len(b)<W*H*3:
                if s.f is None:raise RuntimeError('empty '+s.q['clip'])
                break
            new=np.frombuffer(b,np.uint8).reshape(H,W,3);s.k+=1;s.age+=1
            if s.ui:
                # Dialogs open and close within one frame; dissolve into them instead.
                small=cv2.resize(new,(192,108),interpolation=cv2.INTER_AREA).astype(np.float32)
                if s.small is not None:
                    # Only a dialog: far more change than the walking just before it. Walking alone must never be blended.
                    c=float(np.abs(small-s.small).mean());usual=float(np.median(s.past[-8:])) if s.past else c
                    if c>22 and c>3*usual+4:s.old=s.shown;s.age=0
                    else:s.past.append(c)
                s.small=small
            s.f=s.shown=new
            if s.old is not None:
                v=(s.age+1)/SOFT
                if v>=1:s.old=None
                else:v=v*v*(3-2*v);s.shown=cv2.addWeighted(new,v,s.old,1-v,0)
        return s.shown
    def close(s):s.p.stdout.close();s.p.kill();s.p.wait()
def view(q,f,k):
    z=q.get('zoom')
    if not z:return f.copy()
    (x0,y0,s0),(x1,y1,s1)=z if len(z)==2 else (z[0],z[0]);v=k/max(1,q['n']-1);v=v*v*(3-2*v);s=s0*(s1/s0)**v;x=x0+(x1-x0)*v;y=y0+(y1-y0)*v
    w,h=W/s,H/s;l=min(max(x*W-w/2,0),W-w);t=min(max(y*H-h/2,0),H-h);return cv2.warpAffine(f,np.float32([[s,0,-l*s],[0,s,-t*s]]),(W,H),flags=cv2.INTER_CUBIC)
def ramp(x,a,b):return min(1,max(0,(x-a)/(b-a)))
def render(job):
    lo,hi,out=job;cv2.setNumThreads(2);p=subprocess.Popen([FF,'-y','-v','error','-f','rawvideo','-pix_fmt','bgr24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-c:v','h264_nvenc','-preset','p6','-rc','vbr','-cq','24','-b:v','8M','-maxrate','15M','-bufsize','20M','-g','60','-bf','2','-vf','scale=out_color_matrix=bt709:out_range=tv','-pix_fmt','yuv420p','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709',out],stdin=subprocess.PIPE)
    rd={};still=None
    for n in range(lo,hi):
        T=n/FPS;i=next(i for i,q in enumerate(shots) if round(q['t']*FPS)<=n<round(q['t']*FPS)+q['n']);q=shots[i];k=n-round(q['t']*FPS)
        def pic(j,k):
            q=shots[j]
            if q.get('make'):return makers.MAKE[q['make']](q,k)
            if not q.get('clip'):return np.zeros((H,W,3),np.uint8)
            if j not in rd:rd[j]=Reader(q,k)
            return view(q,rd[j].get(k),k)
        f=pic(i,k);x=q.get('mix',0)
        if x and i and k<x*FPS:f=cv2.addWeighted(f,(k+1)/(x*FPS+1),pic(i-1,shots[i-1]['n']+k),1-(k+1)/(x*FPS+1),0)
        for j in [j for j in rd if j<i-1 or j==i-1 and k>x*FPS]:rd.pop(j).close()
        d=1.
        if q.get('fadein'):d*=ramp(k/FPS,0,q['fadein'])
        if q.get('fadeout'):d*=ramp((q['n']-1-k)/FPS,0,q['fadeout'])
        if d<1:f=(f.astype(np.float32)*d*d).astype(np.uint8)
        for kind,a,b in q.get('cards',[]):
            u=k/FPS
            if a<=u<=b:lay(f,card(kind),ramp(u,a,a+.9)*ramp(b-u,0,.8))
        for a,b,who,l in CUES:
            if a<=T<b and not who:lay(f,subtitle(who,l,bool(FILM) or '/cine/' not in path(q['clip'])),min(1,ramp(T,a-.01,a+.12)))
        p.stdin.write(f.tobytes())
    for r in rd.values():r.close()
    p.stdin.close();p.wait();return out
# ---- Sound ----
def load(f,flt=None):
    b=subprocess.run([FF,'-v','error','-i',f,*(['-af',flt] if flt else []),'-ac','2','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout;return np.frombuffer(b,np.float32).reshape(-1,2).copy()
def sound():
    N=int(TOTAL/FPS*SR)+SR;voice=np.zeros((N,2),np.float32);fx=np.zeros((N,2),np.float32);mus=np.zeros((N,2),np.float32)
    def put(bus,a,t,g=1.,fi=.01,fo=.02):
        a=a.copy()*g;i=int(t*SR);n=int(fi*SR);m=int(fo*SR);a[:n]*=np.linspace(0,1,n)[:,None]**1
        if m:a[-m:]*=np.linspace(1,0,m)[:,None]
        if i<0:a=a[-i:];i=0
        e=min(N,i+len(a));bus[i:e]+=a[:e-i]
    for x in talk:put(voice,load(x['file']),x['t'],1.0 if not x['who'] else .95)
    for i,q in enumerate(shots):
        if q.get('sound'):q={**q,'clip':q['sound']}
        if not q.get('clip') or q.get('mute'):continue
        p=f"{R}sfx/{q['clip']}.wav";p=p if os.path.exists(p) else f"{R}series/sfx/{q['clip']}.wav";p=f"{R}series/sfx-game/{q['clip']}.wav" if FILM=='live' and os.path.exists(f"{R}series/sfx-game/{q['clip']}.wav") else p;a=load(p)
        L=q['n']/FPS;s=int(q['at']*SR);a=a[s:s+int((L*q['speed']+.35)*SR)]
        if q['speed']!=1:a=a[:int((L+.3)*SR)]
        put(fx,a,q['t']-.12 if q['t']>.12 else 0,q.get('fx',1.),.18,.3)
    for m in MUSIC:
        a=load(R+'music/'+m['song']+'.mp3');g=10**(m.get('db',0)/20);t0=marks[m['seg']]+m.get('off',0);L=m['len'] if 'len' in m else marks[m['until']]+m.get('past',0)-t0
        a=a[int(m['from']*SR):int((m['from']+L)*SR)]
        for (u,k) in m.get('shape',[]):pass
        if m.get('shape'):
            pts=m['shape'];tt=np.arange(len(a))/SR;a*=np.interp(tt,[p[0] for p in pts],[10**(p[1]/20) for p in pts])[:,None].astype(np.float32)
        put(mus,a,t0,g,m.get('fi',.05),m.get('fo',.05))
    # The music steps back while somebody speaks.
    want=np.zeros(N//480+1,np.float32)
    for x in talk:want[int((x['t']-.25)*100):int((x['t']+x['d']+.15)*100)]=1
    env=np.zeros_like(want);v=0.
    for i,w in enumerate(want):v+=(w-v)*(.06 if w>v else .022);env[i]=v
    e=np.interp(np.arange(N)/480,np.arange(len(env)),env)[:,None].astype(np.float32)
    mus*=10**(-11*e/20);fx*=10**(-3*e/20)
    out=voice*1.0+fx*10**(FX_DB/20)+mus*10**(MUS_DB/20)
    def lev(b):
        k=SR//2;m=len(b)//k;r=np.sqrt((b[:m*k].reshape(m,k,2)**2).mean((1,2)));return r
    rv,rm,rf=lev(voice),lev(mus*10**(MUS_DB/20)),lev(fx*10**(FX_DB/20));on=rv>.02
    print('under speech: voice %.1f dB, music %.1f dB, effects %.1f dB'%tuple(20*np.log10(np.median(r[on])+1e-6) for r in(rv,rm,rf)));print('between: music %.1f dB, effects %.1f dB'%tuple(20*np.log10(np.median(r[~on])+1e-6) for r in(rm,rf)))
    f=WORK+'mix.f32';(out[:int(TOTAL/FPS*SR)]).astype(np.float32).tofile(f)
    q=['-f','f32le','-ar',str(SR),'-ac','2','-i',f];r=subprocess.run([FF,'-hide_banner',*q,'-af','loudnorm=I=-15:TP=-1.5:LRA=14:print_format=json','-f','null','-'],capture_output=True,text=True,encoding='utf8').stderr;j=json.loads(r[r.rfind('{'):r.rfind('}')+1]);print({k:j[k] for k in('input_i','input_tp','input_lra')})
    g=-15-float(j['input_i']);subprocess.run([FF,'-y','-v','error',*q,'-af',f'volume={g:.2f}dB,alimiter=limit=0.84:attack=4:release=90:level=false','-c:a','pcm_s16le',WORK+'mix.wav'],check=True)
FX_DB=7.;MUS_DB=-3.
def srt():
    f=lambda x:'%02d:%02d:%02d,%03d'%(x//3600,x//60%60,x%60,round(x%1*1000)%1000)
    open(SRT,'w',encoding='utf8').write('\n'.join(f"{i+1}\n{f(a)} --> {f(b)}\n{w+'：' if w else ''}{l}\n" for i,(a,b,w,l) in enumerate(CUES)))
if __name__=='__main__':
    arg=sys.argv;lo,hi=0,TOTAL
    if '--from' in arg:lo=int(float(arg[arg.index('--from')+1])*FPS);hi=min(TOTAL,int(float(arg[arg.index('--to')+1])*FPS))
    print('film %.1f s'%(TOTAL/FPS),{k:round(v,1) for k,v in marks.items()})
    for a,b in zip(talk,talk[1:]):
        if a['t']+a['d']>b['t']-.05:print('OVERLAP',a['id'],b['id'],round(a['t']+a['d']-b['t'],2))
    for q in shots:
        if q.get('clip'):
            L=float(subprocess.check_output([FP,'-v','error','-show_entries','format=duration','-of','csv=p=0',path(q['clip'])]));need=q['at']+q['len']*q['speed']
            if need>L+.04:print('SHORT',q['clip'],'has %.1f needs %.1f'%(L,need))
    if '--plan' in arg:
        for q in shots:print('%6.1f %5.1f %s'%(q['t'],q['len'],q.get('clip')),[s[0] for s in q.get('say',[])])
        sys.exit()
    srt()
    if '--no-audio' not in arg:sound()
    if '--audio-only' in arg:sys.exit()
    P=6 if FILM else 4;e=np.linspace(lo,hi,P+1).astype(int);jobs=[(int(e[i]),int(e[i+1]),f'{WORK}part{i}.mp4') for i in range(P)]
    with ProcessPoolExecutor(P) as x:parts=list(x.map(render,jobs))
    open(WORK+'parts.txt','w').write(''.join(f"file 'part{i}.mp4'\n" for i in range(P)))
    out=OUT if (lo,hi)==(0,TOTAL) else WORK+'piece.mp4'
    subprocess.run([FF,'-y','-v','error','-f','concat','-safe','0','-i',WORK+'parts.txt','-ss',str(lo/FPS),'-t',str((hi-lo)/FPS),'-i',WORK+'mix.wav','-map','0:v','-map','1:a','-c:v','copy','-c:a','aac','-b:a','256k','-movflags','+faststart',out],check=True);print(out,os.path.getsize(out)//2**20,'MB')
