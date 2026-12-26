# 剪辑、字幕、混音：python video/edit.py [draft]，输出 video/介绍视频.mp4
import json,subprocess,sys,re,os,numpy as np
W='.cache/video/';T=json.load(open(W+'timeline.json',encoding='utf8'));C=T['clips'];N=T['total'];SR=48000;draft='draft' in sys.argv
def run(a,**k):return subprocess.run(a,check=True,**k)
def load(f,raw=False):
    a=['ffmpeg','-v','error']+(['-f','s16le','-ar','44100','-ac','2'] if raw else [])+['-i',f,'-f','f32le','-ar',str(SR),'-ac','2','-']
    return np.frombuffer(run(a,stdout=subprocess.PIPE).stdout,np.float32).reshape(-1,2).copy()
n=int(N*SR)+SR;voice=np.zeros((n,2),np.float32);sfx=voice.copy();music=voice.copy()
def put(dst,x,t,g=1.):
    i=int(t*SR);x=x[:max(0,n-i)];dst[i:i+len(x)]+=x*g
def fade(x,a,b):
    a=min(int(a*SR),len(x)//2);b=min(int(b*SR),len(x)//2);x=x.copy()
    if a:x[:a]*=np.linspace(0,1,a)[:,None]
    if b:x[-b:]*=np.linspace(1,0,b)[:,None]
    return x
rms=lambda x:float(np.sqrt(np.mean(x[np.abs(x).max(1)>.01]**2)))
for i,t,d,_ in T['voice']:
    x=load(W+f'voice/{i}.wav');put(voice,fade(x,.01,.03),t,.11/rms(x))
for c in C:
    f=W+f"takes/{c['id']}.pcm"
    if os.path.exists(f):x=load(f,True)[int(c['from']*SR):int((c['from']+c['sec'])*SR)];put(sfx,fade(np.tanh(x*1.0),.12,.18),c['start'],.55)
# 配乐：按段落换曲，接头处交叉淡化
at={t:s for s,t in T['chapters']};end=N
M=[('Heroic Age',0,at['42 个村镇'],0),('Adventures in Adventureland',at['42 个村镇'],at['攀爬'],0),('Skye Cuillin',at['攀爬'],at['火会蔓延'],0),('Adventures in Adventureland',at['火会蔓延'],at['战斗'],60),('Five Armies',at['战斗'],at['机关与地牢'],0),('The Other Side of the Door',at['机关与地牢'],at['首领战'],0),('Five Armies',at['首领战'],at['全站排行榜'],95),('Skye Cuillin',at['全站排行榜'],end,100)]
for k,(m,a,b,off) in enumerate(M):
    x=load(W+f'music/{m}.mp3')[int(off*SR):];L=int((b-a+(1.6 if b<end else 0))*SR);x=x[:L];assert len(x)>=L-SR,(m,len(x)/SR,L/SR)
    put(music,fade(x,1.6 if k else .05,1.8 if b<end else 4),a,.075/rms(x))
# 有人声时把配乐和音效压低
env=np.convolve((np.abs(voice).max(1)[::480]>.004).astype(float),np.ones(35)/35,'same');k=np.exp(-1/18);e=np.zeros_like(env);v=0
for i,q in enumerate(np.maximum(env,np.roll(env,-15))):v=max(q>.02,v*k) if q<=.02 else min(1,v+.16);e[i]=v
duck=np.interp(np.arange(n),np.arange(len(e))*480,e)[:,None]
mix=voice+music*(1-.55*duck)+sfx*(1-.5*duck);mix=mix[:int(N*SR)].astype(np.float32);mix.tofile(W+'mix.f32')
# 字幕：按标点断句，时间按字数分配
def cues(t0,d,text):
    p=re.findall(r'[^，。！？、]+[，。！？、]?',text);out=[]
    for q in p:
        if out and len(out[-1])+len(q)<=17 and out[-1][-1] not in '。！？':out[-1]+=q
        else:out.append(q)
    w=[len(re.sub(r'\W','',q))+(1.2 if q[-1] in '。！？，' else 0) for q in out];s=sum(w);t=t0
    for q,x in zip(out,w):yield t,t+d*x/s,q.rstrip('，。、');t+=d*x/s
ts=lambda t:f'{int(t//3600)}:{int(t%3600//60):02d}:{t%60:05.2f}'
A=['[Script Info]','ScriptType: v4.00+','PlayResX: 1920','PlayResY: 1080','WrapStyle: 2','ScaledBorderAndShadow: yes','','[V4+ Styles]','Format: Name,Fontname,Fontsize,PrimaryColour,SecondaryColour,OutlineColour,BackColour,Bold,Italic,Underline,StrikeOut,ScaleX,ScaleY,Spacing,Angle,BorderStyle,Outline,Shadow,Alignment,MarginL,MarginR,MarginV,Encoding',
 'Style: S,Microsoft YaHei,54,&H00FFFFFF,0,&H00301A08,&H80000000,-1,0,0,0,100,100,1,0,1,3.6,1.2,2,80,80,46,1','Style: T,Microsoft YaHei,50,&H00301A08,0,&H0084D8FF,&H0084D8FF,-1,0,0,0,100,100,2,0,3,14,0,1,74,60,168,1','Style: B,Microsoft YaHei,88,&H00FFFFFF,0,&H00301A08,&H80000000,-1,0,0,0,100,100,3,0,1,5,2,5,60,60,60,1','Style: M,Microsoft YaHei,46,&H00E2F6FF,0,&H00301A08,&H80000000,-1,0,0,0,100,100,2,0,1,3.4,1,5,60,60,60,1','','[Events]','Format: Layer,Start,End,Style,Name,MarginL,MarginR,MarginV,Effect,Text']
srt=[];on=lambda t:[c['shot'] for c in C if c['start']<=t+.05][-1]
for i,t,d,x in T['voice']:
    for a,b,q in cues(t,d,x):A.append(f'Dialogue: 1,{ts(a)},{ts(b-.01)},S,,0,0,{340*(on(a)=="quest")},,{q}');srt.append((a,b,q))
for t,x in T['chapters']:A.append(f'Dialogue: 2,{ts(t)},{ts(t+3)},T,,0,0,0,,{{\\fad(220,260)}}{x}')
A.append(f"Dialogue: 2,{ts(.9)},{ts(6.2)},B,,0,0,0,,{{\\fad(350,350)\\pos(960,300)}}神龙斗士·创界山七境");A.append(f"Dialogue: 2,{ts(1.3)},{ts(6.2)},M,,0,0,0,,{{\\fad(350,350)\\pos(960,392)}}同人开放世界游戏  实机画面")
e=T['voice'][-1][1]+T['voice'][-1][2]+.35
A+= [f"Dialogue: 2,{ts(e)},{ts(N)},B,,0,0,0,,{{\\fad(400,500)\\pos(960,400)}}神龙斗士·创界山七境",f"Dialogue: 2,{ts(e+.2)},{ts(N)},M,,0,0,0,,{{\\fad(400,500)\\pos(960,500)}}在B站打开简介里的链接就能玩",f"Dialogue: 2,{ts(e+.4)},{ts(N)},M,,0,0,0,,{{\\fad(400,500)\\pos(960,590)\\fs34}}配乐：Kevin MacLeod（incompetech.com），CC BY 4.0，曲目见简介"]
open(W+'sub.ass','w',encoding='utf-8-sig').write('\n'.join(A))
f=lambda t:f'{int(t//3600):02d}:{int(t%3600//60):02d}:{int(t%60):02d},{int(t%1*1000):03d}'
open('video/字幕.srt','w',encoding='utf-8').write('\n'.join(f'{i+1}\n{f(a)} --> {f(b)}\n{q}\n' for i,(a,b,q) in enumerate(srt)))
inp=[];g=''
for i,c in enumerate(C):
    inp+=['-i',W+f"takes/{c['id']}.mp4"];g+=f"[{i}:v]scale=1920:1080:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2:color=0x07131f,setsar=1,fps=30,trim=end_frame={c['frames']},setpts=PTS-STARTPTS[v{i}];"
g+=''.join(f'[v{i}]' for i in range(len(C)))+f"concat=n={len(C)}:v=1:a=0,subtitles={W}sub.ass,fade=t=in:st=0:d=0.4,fade=t=out:st={N-1}:d=1,format=yuv420p[v]"
out='video/介绍视频.mp4';loud='loudnorm=I=-15:TP=-1.5:LRA=11'
m=run(['ffmpeg','-hide_banner','-f','f32le','-ar',str(SR),'-ac','2','-i',W+'mix.f32','-af',loud+':print_format=json','-f','null','-'],stderr=subprocess.PIPE).stderr.decode('utf8','ignore');j=json.loads(m[m.rindex('{'):m.rindex('}')+1])
loud=f"volume={-15-float(j['input_i']):.2f}dB,alimiter=limit=0.82:attack=4:release=80:level=false"
open(W+'graph.txt','w').write(g)
run(['ffmpeg','-v','error','-y',*inp,'-f','f32le','-ar',str(SR),'-ac','2','-i',W+'mix.f32','-/filter_complex',W+'graph.txt','-map','[v]','-map',f'{len(C)}:a','-af',loud+',aresample=48000','-c:v','h264_nvenc','-preset','p6','-rc','vbr','-cq','21','-b:v','0','-maxrate','13M','-bufsize','26M','-profile:v','high','-bf','2','-g','60','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-c:a','aac','-b:a','256k','-movflags','+faststart','-t',str(N),out])
print('完成',out,round(os.path.getsize(out)/1e6),'MB')
