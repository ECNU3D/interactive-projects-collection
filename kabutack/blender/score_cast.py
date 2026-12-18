"""Run python blender/score_cast.py [code ...] to rebuild 10 s cues locally.
The scores are new edits of instrumental tracks in the project's media cache.
No network access. If the cache is absent, reuse the existing short music stem.
"""
from pathlib import Path
import ast
import json
import subprocess
import sys
import numpy as np
from scipy import ndimage
from b08 import foley08 as s
import score

BASE = Path(__file__).resolve().parent
SOURCE = BASE / 'work/bilibili-research/videos'
ALBUM = 'BV1Zx41127ts'
TITLES = {27:'スーパーチェンジ!カブタック (Instrumental Version)',
          28:'ビーロボの一番星!!',36:'クワジーロ',39:'DO UP!!カブタック (インストゥルメンタル)',
          41:'試合開始',42:'悪ロボ,スーパーチェンジ',44:'チェンジ,スーパーモード!',
          45:'清く 正しく カブタック (インストゥルメンタル)'}
# OST track, in point in seconds, drive ratio (sets the actuator pitch).
TRACK = {'b03':(27,23,.94), 'b06':(44,35,.86), 'b07':(44,72,1.14), 'b09':(42,145,.84),
         'b10':(39,81,1.3), 'ap717':(45,60,1.22), 'arena':(41,99,1.15),
         'dk':(27,103,.65), 'ref':(41,2,1.04), 'sup':(36,70,1.32),
         'tj':(42,111,.7), 'work':(28,75,.98), 'earth':(28,114,.79),
         'sky':(39,143,1.05), 'sea':(45,106,.88)}

def chapters(code):
    script = BASE / 'cast' / (code+'.py')
    if script.exists():
        for n in ast.parse(script.read_text('utf-8-sig')).body:
            if isinstance(n,ast.Assign) and getattr(n.targets[0],'id','')=='CHAPTERS':
                return ast.literal_eval(n.value)
    return [(t,'') for t in (0,1.8,3.3,5.1,6.6,8.4,9.6)]

def drive(start,end,pitch):
    # A rotating shell and the periodic tread contact have the same angular speed.
    t = s.time(end-start)
    q = t/(end-start)
    envelope = np.sin(np.pi*q)**.68
    rev = s.phase((1.9+5.1*envelope)*pitch)
    tread = (.38+.62*(.5+.5*np.cos(6*rev))**5)
    x = .27*s.noise(t,68,230)*tread + .10*s.noise(t,430,5200)*tread
    x += .28*np.sin(15*rev) + .08*np.sin(30*rev+.09*np.cos(rev))
    s.stage(start,x*envelope,.34,.35*np.sin(2*np.pi*q))

def bubble(at,pitch,pan):
    t = s.time(.32)
    a = s.phase(pitch*(1-.62*np.exp(-t/.035)))
    x = np.sin(a) + .36*np.sin(a*1.98)
    s.stage(at,x*np.exp(-t/.07)*(1-np.exp(-t/.009)),.22,pan)

def choreography(code,k):
    s.mix.fill(0)
    s.rng = np.random.default_rng(7523 + sum(i*ord(c) for i,c in enumerate(code,1)))
    points = chapters(code)
    light = code in ('b10','ap717','ref')
    giant = code in ('dk','tj','earth')
    for i,(at,action) in enumerate(points):
        at = max(.074,at)
        end = min(9.91,points[i+1][0]-.042 if i+1<len(points) else at+.8)
        if end-at < .085:
            continue
        p = (.27 if i%2 else -.27)
        pitch = k*s.rng.uniform(.87,1.12)
        if any(x in action for x in ('锁定','着地','站稳','立定','降落','归位','对接','合拢','闭合')):
            s.catch(at,.39,p,pitch)
            s.pressure(at+.05,.35,.18,-p,pitch)
            if any(x in action for x in ('着地','站稳','降落','立定')):
                s.foot(at+.02,.57,-p,pitch)
                s.foot(at+.093,.5,p,pitch*.97)
            continue
        if i==0:
            s.plate(at,536*pitch,.24,p)
            s.charge(at,end,.135,p,pitch)
            continue
        if any(x in action for x in ('飞','翻','巡游','转身','滑翔','跳','后掠','转向')):
            s.passby(at,end,.38,-2*p,2*p,pitch)
        if any(x in action for x in ('升','并拢','开','伸','回收','展开','卷','翼')) or giant:
            s.guide(at,end,.085,p,7,pitch)
            s.pressure(at,min(.7,end-at),.154,-p,pitch)
        if any(x in action for x in ('举','展','亮相','敬礼','换装')):
            s.charge(at,end,.128,-p,pitch)
        s.plate(at,492*pitch,.153,p,.023)
        s.servo(at,min(end,at+(.78 if light else 1.23)),.206 if light else .32,p,pitch,i%2==0)
        s.catch(min(end,at+(.78 if light else 1.23)),.185 if light else .293,-p,pitch)
        if giant:
            s.strike(end,.45,-p,k,.16)
    if code in ('sup','b06'):
        drive(*( (2.73,4.12,k) if code=='b06' else (4.96,8.62,k) ))
    if code=='b06':
        for at,p in ((6.08,-.4),(6.79,.4),(8.17,-.42)):
            s.passby(at,at+.48,.52,-p,p)
            s.plate(at+.34,246,.45,p,.09)
    if code=='b07':
        for i in range(4):
            bubble(.99+i*.15,660+i*133,.19*(i-1.5))
        for at,p in ((7.24,-.42),(8.36,.42)):
            s.passby(at,at+.55,.34,p,-p,.86)
            for j in range(3):bubble(at+.12*j,458+j*77,p)
        s.foot(6.83,.43,.07,k)
    if code=='b09':
        for at,p in ((2.85,.41),(3.23,-.41),(3.70,.34),(4.15,-.34)):
            s.guide(at,at+.37,.11,p,6,k)
            s.catch(at+.38,.21,p,k)
        s.passby(4.79,5.5,.42,-.18,.3,.84)
        s.catch(5.58,.35,.19,k)
        s.foot(6.18,.54,-.17,k)
        s.passby(7.94,8.41,.49,-.35,.45,1.2)
    if code in ('b03','sky'):
        s.pressure(1.66,1.83,.22,-.3)
        s.passby(2.5,5.65,.38,-.38,.48,.81)
        s.passby(6.71,9.25,.37,.5,-.5,.84)
    if code=='dk':
        s.guide(.78,1.67,.106,.29,8,k)
        s.passby(3.22,5.43,.58,-.63,.65,.56)
        s.foot(5.48,.72,.36,.65)
        s.strike(5.52,.63,.24,.58,.23)
        s.passby(7.24,8.05,.49,-.6,.11,1.32)
        s.catch(8.14,.39,.0,.8)
        for at in (8.75,8.85):s.strike(at,.41,-.14,.95,.1)
    if code=='tj':
        s.passby(1.52,2.64,.39,-.1,.7,.91)
        s.passby(2.17,3.37,.48,.58,-.76,.81)
        s.passby(5.34,6.35,.56,.63,-.14,.76)
        s.catch(6.36,.32,-.49,k)
        s.catch(7.26,.41,.52,k)
    if code=='sea':
        for i in range(14):
            bubble(1.8+i*.179,s.rng.uniform(241,820),s.rng.uniform(-.6,.6))
        s.passby(3.42,6.65,.42,-.4,.4,.63)
    if code=='ref':
        for at,pan in [(1.79,0),(2.4,-.54),(3.51,.54),(8.03,0)]:
            s.glint(at,.22,pan,1046)
            s.glint(at+.14,.18,pan,1568)
    if code=='arena':
        for i in range(4):
            s.catch(7.62+i*.135,.27,(-1)**i*.48,k)
            s.glint(7.71+i*.135,.15,(-1)**i*.48,660+110*i)
    if code in ('work','earth'):
        for at in (2.12,3.9,5.54):
            s.strike(at,.41,.15,k)
            s.plate(at+.07,315,.37,.3,.083)
    if code in ('b10','ap717','sup'):
        for at in {'b10':(2.5,3.15,5.45),'ap717':(2.24,6.21),'sup':(.64,9.34)}[code]:
            s.glint(at,.133,-.2,1120)
    s.glint(9.52,.126,.12,923*k)
    return s.master()

def read(path,offset=0):
    cmd = ['ffmpeg','-nostdin','-v','error','-ss',str(offset),'-i',str(path),
           '-t','10','-ac','2','-ar','48000','-f','f32le','-']
    return np.frombuffer(subprocess.check_output(cmd),'<f4').reshape(-1,2)

def rms(x):
    return np.sqrt(np.mean(x*x))

def write(path,x,level,title,comment):
    assert len(x)==s.N
    x = np.asarray(x,dtype=float) * (level/rms(x))
    peaks = ndimage.maximum_filter1d(np.abs(x).max(axis=1),size=1321)
    gain = np.minimum(1,.78/np.maximum(peaks,1e-6))
    x *= ndimage.uniform_filter1d(gain,595)[:,None]
    cmd = ['ffmpeg','-v','error','-y','-f','f32le','-ar','48000','-ac','2','-i','-',
           '-t','10','-c:a','aac','-b:a','256k','-movflags','+faststart',
           '-metadata','title='+title,'-metadata','comment='+comment,str(path)]
    subprocess.run(cmd,input=x.astype('<f4').tobytes(),check=True)

def verify(path):
    cmd = ['ffprobe','-v','error','-show_entries','stream=channels,duration,sample_rate',
           '-of','json',str(path)]
    info = json.loads(subprocess.check_output(cmd))['streams'][0]
    assert info['channels']==2 and int(info['sample_rate'])==s.SR and float(info['duration'])==10,info
    x = read(path)
    peak = abs(x).max()
    assert .025 < rms(x) < .22 and peak<1,(path,rms(x),peak)
    return f'{20*np.log10(rms(x)):.1f}/{20*np.log10(peak):.1f}'

def render(code):
    n,offset,pitch = TRACK[code]
    source = SOURCE/f'{ALBUM}-p{n}.m4a'
    folder = BASE.parent/'review'/code
    temp = BASE/'work'/code
    for path in (folder,temp):
        path.mkdir(exist_ok=True,parents=True)
    score.FOLEY = folder/'foley.m4a'
    score.MUSIC = folder/'bgm.m4a'
    score.MIX = temp/'mix.m4a'
    if source.is_file():
        song = read(source,offset).copy()
        song[:4800] *= np.linspace(0,1,4800)[:,None]
        song[-21600:] *= np.cos(np.linspace(0,np.pi/2,21600))[:,None]**2
        write(score.MUSIC,song,.122,TITLES[n],
              f'https://www.bilibili.com/video/{ALBUM}?p={n}&t={offset}')
    elif not score.MUSIC.is_file():
        raise FileNotFoundError(source)
    write(score.FOLEY,choreography(code,pitch),.078,code+' · mechanical foley','Procedural stereo')
    score.prepare_mix()
    print(code, *(verify(f) for f in (score.MUSIC,score.FOLEY,score.MIX)),flush=True)

if __name__=='__main__':
    print('       BGM     Foley     Mix (RMS/peak, dBFS)')
    for item in (sys.argv[1:] or TRACK):
        render(item.lower())
