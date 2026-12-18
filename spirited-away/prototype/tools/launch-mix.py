"""Mix the recorded Toy gameplay and write the release captions."""
from pathlib import Path
import numpy as np,subprocess as sp,json,hashlib
from scipy.io.wavfile import write
from scipy.ndimage import gaussian_filter1d
from scipy.signal import butter,sosfilt
from concurrent.futures import ThreadPoolExecutor
base=Path(__file__).resolve().parents[2]
tmp=base/'.cache/launch'
out=base/'output/B站Toy上线'
out.mkdir(parents=True,exist_ok=True)
rate=48000
duration=98.2
length=round(duration*rate)
def decode(p,af='anull',ac=1):
    b=sp.check_output(['ffmpeg','-nostdin','-loglevel','error','-i',str(p),'-af',af,'-ar',str(rate),'-ac',str(ac),'-f','f32le','-'])
    return np.frombuffer(b,'<f4').copy().reshape(-1,ac)
def env(nodes):
    t,m=zip(*nodes)
    return np.interp(np.arange(length)/rate,t,m).astype('f')
lines=[
 (.26,0,'上次，我们在这片海上坐电车'),
 (3.46,1,'这次，换你来开船！'),
 (5.96,2,'我做的《千与千寻》同人游戏|在哔哩哔哩正式上线啦！',2.23),
 (10.53,3,'点右上角的「灯赛」|第一次玩，我推荐青竹|能替你挡两次撞击',1.51,4.31),
 (16.86,20,'金灯底分 100|蓝灯只有 40|可它能补一格能量',1.42,3.07),
 (21.81,21,'花两格能量|开乘风！',1.13),
 (23.99,6,'趁这几秒|每盏灯都能多拿 80 分',1),
 (27.47,7,'一个人玩|可以追着自己的最佳航迹跑',.81),
 (30.95,8,'想跟朋友比一场？|跑完，把手机递给他',1.49),
 (35.23,9,'同一条航线，同一艘船|分数打平了，才比谁快',2.5),
 (42.56,10,'就差这么一点？|放慢一半，看看输在哪儿',1.15),
 (47.65,11,'靠岸了|该去油屋值夜班了',.89),
 (50.32,12,'白猫给的口碑最高|可山鹿只肯再等 2 回合',1.6),
 (54.02,13,'我先接山鹿，再接狸猫|连着两单，多赚 2 点',1.99),
 (58.13,14,'可我一转身去采药|青蛙就走了|倒扣 5 点！',1.59,2.83),
 (65.86,15,'12 回合，我拿了 137 点口碑|换你来，第一单接谁？',3.41),
 (72,16,'跟白龙飞上夜空|也多了一道选择',1.68),
 (75.45,22,'青灯，替我挡住了这阵逆风'),
 (80.55,23,'下一段我选金灯|绕开紫云，接住风羽',1.59),
 (84.57,24,'一次穿过光环|漂亮！200 分！',1.26),
 (88.56,18,'点开视频关联的小游戏|手机和电脑都能玩',2),
 (93.69,19,'我在海原灯赛等你|来晒晒你的第一局吧！',1.63)]
def utterance(item):
    t,k,words,*cuts=item
    f=tmp/('alternate' if k>=20 else 'voice')/'clone'/('line%02d.wav'%(k%20))
    meta=json.loads(f.with_suffix('.json').read_text(encoding='utf-8-sig'))
    assert meta['status']=='success' and meta['sha256']==hashlib.sha256(f.read_bytes()).hexdigest()
    raw=decode(f).ravel()
    non=np.flatnonzero(abs(raw)>.024)
    start=max(0,non[0]/rate-.093)
    stop=non[-1]/rate+.145
    filt=f'atrim=start={start}:end={stop},asetpts=PTS-STARTPTS,highpass=f=76,acompressor=threshold=0.125:ratio=2:attack=6:release=95,loudnorm=I=-17.5:TP=-3.5:LRA=9'
    x=decode(f,filt).ravel()
    x[:720]*=np.linspace(0,1,720);x[-1800:]*=np.linspace(1,0,1800)
    return t,x,words.split('|'),cuts,(non[-1]-non[0])/rate
v=np.zeros(length,'f')
duck=np.zeros(round(duration*100))
subs=[]
with ThreadPoolExecutor(4) as pool:
    for t,x,words,cuts,dt in pool.map(utterance,lines):
        i=round((t-.093)*rate); end=round((t+dt)*100)
        v[i:i+len(x)]+=x
        duck[round(t*100)-15:end+18]=1
        assert len(cuts)==len(words)-1
        for l,r,w in zip([-.055]+cuts,cuts+[dt+.21],words):
            a=round(t+l,2); b=round(t+r,2)
            if subs:subs[-1][1]=min(a,subs[-1][1])
            subs.append([a,b,w])
def clock(t):
    x=round(100*t)
    return '00:%02d:%02d,%03d'%(x//6000,x//100%60,x%100*10)
(tmp/'sub.json').write_text(json.dumps(subs,ensure_ascii=False,indent=1),encoding='utf-8')
(out/'千与千寻-Toy上线.srt').write_text('\n\n'.join(str(i+1)+'\n'+clock(a)+' --> '+clock(b)+'\n'+w for i,(a,b,w) in enumerate(subs))+'\n',encoding='utf-8-sig')
music=np.fromfile(tmp/'music.pcm','<i2').reshape(-1,2)[:length].astype('f')/32768
fx=np.fromfile(tmp/'fx.pcm','<i2').reshape(-1,2)[:length].astype('f')/32768
night=decode(tmp.parent/'toy-score/bg_path.mp3','loudnorm=I=-21:TP=-3:LRA=9',2)
a=round(47.28*rate); b=round(72.55*rate)
night=night[:b-a]
night[:30000]*=np.linspace(0,1,30000)[:,None];night[-48000:]*=np.linspace(1,0,48000)[:,None]
music[a:b]+=night
duck=gaussian_filter1d(duck,16).astype('f').repeat(480)
music*=10**((env([(0,0),(3,1),(20,0),(35,0),(41,1),(45,1),(48,0),(70,0),(75,1),(95,2),(97,2)])-7.9*duck)/20)[:,None]
fx*=10**((-1.2-3.4*duck)/20)[:,None]
# Water rushing past the bow and air moving around the dragon.
rng=np.random.default_rng(882)
def wind(left,right):
    x=sosfilt(butter(3,[left,right],fs=rate,output='sos',btype='bandpass'),rng.normal(size=(length,2)),axis=0)
    return (x/np.std(x)).astype('f')
fx+=wind(150,2100)*env([(0,.002),(3,.001),(3.37,.014),(4,.006),(5.82,.001),(16,.001),(16.6,.004),(22.9,.004),(23.18,.013),(24,.007),(27,.002),(35,.005),(41.6,0),(71.7,0),(72,.004),(76.1,.004),(76.33,.011),(77,.003),(85,.003),(86.4,.010),(87.4,.003),(88.4,0)])[:,None]
# Alternating wheel joints in the opening rail shot.
for t in np.arange(.1,3.25,.49):
    for d,g in [(0,.027),(.115,.017)]:
        j=round((t+d)*rate);u=np.arange(6000)/rate
        y=(np.sin(2*np.pi*(135*u-180*u*u))+.37*rng.normal(size=6000))*g*np.exp(-u*35)
        fx[j:j+len(u)]+=y[:,None]
mix=music+fx+v[:,None]
mix[:1700]*=np.linspace(0,1,1700)[:,None];mix[-42500:]*=np.linspace(1,0,42500)[:,None]
write(tmp/'mix.wav',rate,mix)
target='loudnorm=I=-15:TP=-1.7:LRA=9'
s=sp.run(['ffmpeg','-hide_banner','-i',str(tmp/'mix.wav'),'-af',target+':print_format=json','-f','null','-'],capture_output=True).stderr.decode(errors='replace')
m=json.JSONDecoder().raw_decode(s[s.rindex('{'):])[0]
print(len(subs),'lines',m)
target+=f":measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true"
sp.run(['ffmpeg','-loglevel','error','-nostdin','-y','-i',str(tmp/'mix.wav'),'-af',target,'-ar','48000','-c:a','pcm_s24le',str(tmp/'master.wav')],check=True)

