"""Cuts the film from film/plan.py: python film/cut.py [--plan]
Game pictures and sound from .cache/film, narration from .cache/film/narr. Out: preview/summit-radio.mp4 and film/summit-radio.srt"""
import sys,os,json,re,subprocess,wave
from concurrent.futures import ProcessPoolExecutor
import numpy as np,cv2
from PIL import Image,ImageDraw,ImageFont
sys.path.insert(0,os.path.dirname(__file__))
from plan import SHOTS,CREDITS
FF='C:/Users/shang/zheyu/视频克隆/tools/ffmpeg/bin/ffmpeg.exe';R='.cache/film/';W,H,V,FPS,SR=1920,1080,972,30,48000
SCRIPT={x['id']:x['text'] for x in json.load(open('film/script.json',encoding='utf8'))}
DARK=(20,16,13)
def dur(p):
    with wave.open(p) as w:return w.getnframes()/w.getframerate()
t=0.;TALK=[]
for i,q in enumerate(SHOTS):
    q['i']=i;q['n']=round(q['len']*FPS);q['t']=t
    for who,off in q.get('say',[]):TALK.append(dict(id=who,t=t+off,d=dur(f'{R}narr/{who}.wav'),text=SCRIPT[who]))
    t+=q['n']/FPS
TOTAL=t
for a,b in zip(TALK,TALK[1:]):
    if a['t']+a['d']>b['t']-.15:print('!! overlap',a['id'],b['id'],round(a['t']+a['d']-b['t'],2))
if TALK[-1]['t']+TALK[-1]['d']>TOTAL:print('!! last line runs over')
def cues():
    out=[]
    for x in TALK:
        lines=[];cur=''
        for p in re.findall(r'[^，。？！]+[，。？！]?',x['text']):
            if cur and (len(cur+p)>26 or cur[-1] in '。？！' and len(cur)>6):lines.append(cur);cur=p
            else:cur+=p
        lines.append(cur);w=[sum(2.2 if c in '。？！' else 1.4 if c=='，' else 1 for c in l) for l in lines];w[-1]-=1.6;a=x['t']
        for l,k in zip(lines,w):
            d=x['d']*k/sum(w);out.append((a,a+d+(.3 if l is lines[-1] else 0),l.rstrip('，。')));a+=d
    return out
CUES=cues()
F=lambda s,b=True:ImageFont.truetype('C:/Windows/Fonts/msyhbd.ttc' if b else 'C:/Windows/Fonts/msyh.ttc',s)
def serif(s):
    f=ImageFont.truetype('C:/Windows/Fonts/NotoSerifSC-VF.ttf',s);f.set_variation_by_axes([800]);return f
def strip(text):
    im=Image.new('RGB',(W,H-V),DARK[::-1]);ImageDraw.Draw(im).text((W/2,(H-V)/2-4),text,font=F(44),fill=(255,255,255),anchor='mm');return np.array(im)[...,::-1]
def words(kind):
    """Large words laid over a still: (rgb, alpha)."""
    im=Image.new('RGBA',(W,V),(0,0,0,0));g=ImageDraw.Draw(im)
    if kind=='title':g.text((150,470),'八千米来电',font=serif(168),fill=(255,255,255,255),anchor='ls');g.text((158,556),'由 AI 实时扮演登山者的电台救援游戏',font=F(44),fill=(255,214,150,255),anchor='ls')
    if kind=='end':
        g.text((150,390),'八千米来电',font=serif(140),fill=(255,255,255,255),anchor='ls');g.text((158,474),'点视频下方的卡片就能玩',font=F(46),fill=(255,214,150,255),anchor='ls')
        for i,l in enumerate(CREDITS):g.text((158,640+i*40),l,font=F(25,False),fill=(226,232,238,255),anchor='ls')
    a=np.array(im).astype(np.float32);s=cv2.GaussianBlur(a[...,3],(0,0),12)[...,None]/255*.9;A=a[...,3:]/255;return a[...,:3][...,::-1]*A,np.clip(A+s*(1-A),0,1)
def ease(x):x=min(1,max(0,x));return x*x*(3-2*x)
def region(q,k):
    """Part of the 1920x1080 picture that is shown, as x, y, width. None is the whole of it."""
    z=q.get('zoom')
    if not z:return None
    a,b=(z if isinstance(z[0],(list,tuple)) else (z,z));e=ease((k/FPS-q.get('hold',0))/q.get('move',1.2));return [m+(n-m)*e for m,n in zip(a,b)]
FULL=(-(V*16/9*1.1111-W)/2*0-(1920*1080/V-1920)/2,0,1920*1080/V) # the whole picture between dark sides
def view(im,r):
    x,y,w=r;k=W/w;M=np.float32([[k,0,-x*k],[0,k,-y*k]]);return cv2.warpAffine(im,M,(W,V),flags=cv2.INTER_AREA if k<1 else cv2.INTER_CUBIC,borderMode=cv2.BORDER_CONSTANT,borderValue=DARK)
def still(q,k):
    s=q['_im'];h,w=s.shape[:2];e=k/q['n'];z0,z1=q.get('push',(1.,1.06));z=max(W/w,V/h)*(z0+(z1-z0)*e);cx,cy=q.get('at',(.5,.5));x=min(max(cx*w*z-W/2,0),w*z-W);y=min(max(cy*h*z-V/2,0),h*z-V);return cv2.warpAffine(s,np.float32([[z,0,-x],[0,z,-y]]),(W,V),flags=cv2.INTER_LINEAR if z>=1 else cv2.INTER_AREA)
def render(i):
    q=SHOTS[i];out=f'{R}parts/{i:02d}.mp4';p=subprocess.Popen([FF,'-y','-v','error','-f','rawvideo','-pix_fmt','bgr24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-c:v','h264_nvenc','-preset','p6','-cq','18','-b:v','0','-g','30','-bf','0','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',out],stdin=subprocess.PIPE)
    rd=None;pw=W;ph=H
    if q.get('clip'):
        if q.get('phone'):pw,ph=592,1280
        rd=subprocess.Popen([FF,'-v','error','-ss',f"{q['at']:.3f}",'-i',f"{R}{q['clip']}.mp4",'-vf',f"setpts=PTS/{q.get('speed',1)},fps={FPS},scale={pw}:{ph}:in_color_matrix=bt709",'-frames:v',str(q['n']),'-f','rawvideo','-pix_fmt','bgr24','-'],stdout=subprocess.PIPE)
    if q.get('still'):q['_im']=cv2.imdecode(np.fromfile(q['still'],np.uint8),1)
    if q.get('crop'):x0,y0,x1,y1=q['crop'];q['_im']=q['_im'][y0:y1,x0:x1]
    if q.get('back'):b=cv2.imdecode(np.fromfile(q['back'],np.uint8),1);b=cv2.resize(b,(W,round(b.shape[0]*W/b.shape[1])));y=(b.shape[0]-V)//2;back=cv2.GaussianBlur(b[max(0,y):max(0,y)+V],(0,0),16)*.55
    w=words(q['words']) if q.get('words') else None;fr=None;subs={}
    for k in range(q['n']):
        if rd:
            b=rd.stdout.read(pw*ph*3)
            if len(b)==pw*ph*3:fr=np.frombuffer(b,np.uint8).reshape(ph,pw,3)
        if q.get('still') and not q.get('back'):pic=still(q,k)
        elif q.get('back'):
            pic=back.astype(np.uint8).copy();cards=[fr] if q.get('phone') else [q['_im']];h=V-60
            for c in cards:
                cw=round(c.shape[1]*h/c.shape[0]);c=cv2.resize(c,(cw,h),interpolation=cv2.INTER_AREA);x=(W-cw)//2;pic[30:30+h,x:x+cw]=c;cv2.rectangle(pic,(x-2,28),(x+cw+1,30+h),(90,84,76),2)
        else:
            r=region(q,k) or FULL;pic=view(fr,r)
            if q.get('box') and k>FPS*.6:
                x,y,bw,bh=q['box'];z=W/r[2];cv2.rectangle(pic,(round((x-r[0])*z),round((y-r[1])*z)),(round((x+bw-r[0])*z),round((y+bh-r[1])*z)),(71,179,255),4,cv2.LINE_AA)
        if w is not None:
            a=ease((k/FPS-q.get('words_at',.4))/.9);pic=np.clip(pic*(1-w[1]*a)+w[0]*a,0,255).astype(np.uint8)
        for a,on in((k/FPS/.35,q.get('fade')),((q['n']-k)/FPS/q.get('out',.35),q.get('out'))):
            if on and a<1:pic=(pic*ease(a)).astype(np.uint8)
        now=q['t']+k/FPS;c=next((c[2] for c in CUES if c[0]<=now<c[1]),'')
        if c not in subs:subs[c]=strip(c)
        p.stdin.write(np.concatenate([pic,subs[c]]).astype(np.uint8).tobytes())
    p.stdin.close();p.wait()
    if rd:rd.kill()
    return i
def pcm(f,*opt):return np.frombuffer(subprocess.run([FF,'-v','error',*opt,'-i',f,'-ac','2','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).reshape(-1,2)
def sound():
    N=round(TOTAL*SR);game=np.zeros((N,2),np.float32);talk=np.zeros((N,2),np.float32);src={}
    for q in SHOTS:
        a=round(q['t']*SR);n=round(q['n']/FPS*SR)
        if q.get('music'):
            f,at,g=q['music'];m=pcm(f'assets/sound/{f}.mp3','-ss',str(at))[:n]*g
        elif q.get('clip') and not q.get('mute') and q.get('speed',1)==1:
            c=q['clip']
            if c not in src:src[c]=(pcm(f'{R}{c}.webm'),json.load(open(f'{R}{c}.json',encoding='utf8'))['sound'])
            s,o=src[c];b=round((q['at']-o)*SR);m=s[max(0,b):max(0,b+n)];m=np.concatenate([np.zeros((min(n,max(0,-b)),2),np.float32),m])[:n]*q.get('gain',1)
        else:continue
        m=m.copy();e=min(len(m),round(.12*SR));m[:e]*=np.linspace(0,1,e)[:,None]
        o=min(len(m),round(q.get('out',.12)*SR));m[-o:]*=np.linspace(1,0,o)[:,None];game[a:a+len(m)]+=m
    for x in TALK:v=pcm(f"{R}narr/{x['id']}.wav");a=round(x['t']*SR);talk[a:a+len(v)]+=v[:N-a]
    # The game steps back while somebody explains.
    k=480;on=np.zeros(N//k+1)
    for x in TALK:on[round((x['t']-.25)*100):round((x['t']+x['d']+.2)*100)]=1
    on=cv2.GaussianBlur(on.astype(np.float32).reshape(1,-1),(0,0),14).ravel();g=np.interp(np.arange(N),np.arange(len(on))*k,1-.7*on).astype(np.float32)
    m=game*g[:,None]*.95+talk*1.25;m=np.tanh(m*1.02);
    with wave.open(R+'mix.wav','wb') as w:w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((np.clip(m,-1,1)*32767).astype(np.int16).tobytes())
if __name__=='__main__':
    ts=lambda s:'%02d:%02d:%02d,%03d'%(s//3600,s//60%60,s%60,s*1000%1000);open('film/summit-radio.srt','w',encoding='utf8').write('\n'.join(f'{i+1}\n{ts(a)} --> {ts(b)}\n{l}\n' for i,(a,b,l) in enumerate(CUES)))
    print('length %d:%04.1f'%(TOTAL//60,TOTAL%60),'shots',len(SHOTS));part=None
    for q in SHOTS:
        if q.get('part'):print('%02d:%02d'%(q['t']//60,q['t']%60),q['part'])
    if '--plan' in sys.argv:sys.exit()
    os.makedirs(R+'parts',exist_ok=True);only=[int(a) for a in sys.argv[1:] if a.isdigit()]
    with ProcessPoolExecutor(5) as ex:list(ex.map(render,only or range(len(SHOTS))));
    sound();open(R+'parts/list.txt','w').write(''.join(f"file '{i:02d}.mp4'\n" for i in range(len(SHOTS))))
    j=json.loads(re.search(r'\{[^{}]*input_i[^{}]*\}',subprocess.run([FF,'-hide_banner','-i',R+'mix.wav','-af','loudnorm=I=-15:TP=-1.5:LRA=11:print_format=json','-f','null','-'],capture_output=True,text=True,encoding='utf8').stderr).group(0))
    subprocess.run([FF,'-y','-v','error','-f','concat','-safe','0','-i',R+'parts/list.txt','-i',R+'mix.wav','-c:v','copy','-af',f"loudnorm=I=-15:TP=-1.5:LRA=11:measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}:measured_thresh={j['input_thresh']}:linear=true",'-ar','48000','-c:a','aac','-b:a','192k','-movflags','+faststart','-shortest','preview/summit-radio.mp4'],check=True);print(round(os.path.getsize('preview/summit-radio.mp4')/1e6,1),'MB')
