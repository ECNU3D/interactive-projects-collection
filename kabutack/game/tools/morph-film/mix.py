"""Place narration, score and mechanical sounds; write captions and the SRT."""
from pathlib import Path
import json, subprocess, warnings
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt, resample_poly
from scipy.ndimage import maximum_filter1d, uniform_filter1d
from script import LINES
warnings.simplefilter('ignore')
HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]; OUT = ROOT/'test-results'/'morph'; REL = ROOT.parent/'release'/'morph'
SR = 48000; LEN = 84.8; N = round(SR*LEN); rng = np.random.default_rng(4412)

# take, start on the timeline, caption split measured from the first sound
PLAN = {'n01':('b',.15,None),'n02':('a',2.5,None),'n03':('b',4.2,1.1),'n04':('a',8.1,None),'n05':('a',11.35,1.98),
 'n06':('a',16.12,2.35),'n07':('b',21.72,1.5),'n08':('a',26.52,1.83),'n09':('b',30.55,2.03),'n10':('a',34.52,2.73),
 'n11':('b',39.35,1.62),'n12':('b',43.32,1.3),'n13':('a',46.52,1.15),'n14':('a',50.55,None),'n15':('a',52.95,1.86),
 'n16':('b',57.68,None),'n17':('a',60.15,2.16),'n18':('a',64.9,None),'n19':('b',66.55,2.48),'n20':('a',72.95,2.95),
 'n21':('a',77.75,None),'n22':('b',80.95,None)}

voice = np.zeros(N, 'f4'); caps = []
for i,(key,text,cap) in enumerate(LINES):
    take,at,split = PLAN[key]
    rate,x = wavfile.read(OUT/'speech'/'clone'/f'{key}{take}.wav')
    x = x.astype('f4')/(32768 if x.dtype==np.int16 else 1)
    loud = np.flatnonzero(np.abs(x) > .035*np.abs(x).max())
    x = x[max(0,loud[0]-300):loud[-1]+1400]
    x = sosfilt(butter(2,85,fs=rate,btype='highpass',output='sos'),x)
    x = resample_poly(x,SR//rate,1)
    x *= .125/np.sqrt(np.mean(x[np.abs(x)>.01]**2))
    x[-600:] *= np.linspace(1,0,600)
    k = round(at*SR); voice[k:k+len(x)] += x
    end = at+len(x)/SR
    following = PLAN[LINES[i+1][0]][1] if i+1 < len(LINES) else LEN
    if end > following-.02: print('  tight',key,end,following)
    parts = (cap or text).rstrip('。').split('|'); stop = min(end+.18,following-.03)
    caps += [[at,at+split,parts[0].rstrip('，')],[at+split,stop,parts[1]]] if len(parts)==2 else [[at,stop,parts[0]]]
    print(key,round(at,2),round(end,2))

def stem(name):
    raw = subprocess.check_output(['ffmpeg','-v','error','-i',str(OUT/name),'-f','f32le','-'])
    x = np.frombuffer(raw,'<f4').reshape(-1,2); assert len(x)==N,(name,len(x)); return x
music,stings = stem('music.wav'),stem('stings.wav')

fx = np.zeros((N,2),'f4')
def put(t,x,gain,pan=0):
    k = round(t*SR); x = x[:N-k]
    if x.ndim==1: x = np.stack([x*np.sqrt((1-pan)/2),x*np.sqrt((1+pan)/2)],1)*1.3
    fx[k:k+len(x)] += x*gain

# The mechanical sound of each figure was synthesised for the ten-second clip.
# Retime it with the same curve that drives the picture.
data = json.loads(subprocess.check_output(['node','-e',
  "const s=require('./shots.cjs');console.log(JSON.stringify(Object.fromEntries(Object.entries(s.robots).map(([k,v])=>[k,v.p]))))"],cwd=HERE))
START = {'B01':0,'B02':16,'B05':21.6,'B04':26.4,'B08':30.4,'B09':34.4,'B06':39.2,'B07':43.2,'DK':46.4,'TJ':52.8}
def foley(robot,a,b,dur):
    path = ROOT.parent/'review'/('' if robot=='B01' else robot.lower())/'foley.m4a'
    speed = (b-a)/dur; chain=[]
    while speed > 2: chain.append('atempo=2'); speed/=2
    while speed < .5: chain.append('atempo=.5'); speed/=.5
    chain.append(f'atempo={speed:.5f}')
    raw = subprocess.check_output(['ffmpeg','-v','error','-ss',f'{a:.3f}','-t',f'{b-a:.3f}','-i',str(path),'-af',','.join(chain),'-ar',str(SR),'-ac','2','-f','f32le','-'])
    x = np.frombuffer(raw,'<f4').reshape(-1,2).copy()[:round(dur*SR)]
    n = min(500,len(x)//3); x[:n]*=np.linspace(0,1,n)[:,None]; x[-n:]*=np.linspace(1,0,n)[:,None]
    return x
for robot,keys in data.items():
    for (t0,p0),(t1,p1) in zip(keys,keys[1:]):
        if t1-t0 >= .2 and p1-p0 > .008: put(START[robot]+t0,foley(robot,p0*10,p1*10,t1-t0),.95)
put(60.95,foley('B08',1.0,4.4,3.6),.7)
put(67.9,foley('B01',.4,9.4,1.4),.9)

def tone(f0,f1,d,decay):
    t = np.arange(round(d*SR))/SR; ph = 2*np.pi*np.cumsum(f1+(f0-f1)*np.exp(-t*18))/SR
    return np.sin(ph)*np.exp(-t*decay)*np.minimum(1,t*900)*np.minimum(1,(d-t)*90)
def air(d,lo,hi,decay):
    t = np.arange(round(d*SR))/SR; z = sosfilt(butter(2,[lo,hi],fs=SR,btype='bandpass',output='sos'),rng.normal(size=t.size))
    return z/np.std(z)*np.exp(-t*decay)*np.minimum(1,t*900)*np.minimum(1,(d-t)*90)
def boom(t,g=1): put(t,tone(210,44,.5,8),.42*g); put(t,air(.3,300,3800,17),.09*g)
def click(t): put(t,air(.05,1800,7000,70),.12); put(t,tone(1500,900,.07,45),.12)
def chime(t,keys=(76,81,85),g=.13):
    for i,k in enumerate(keys): put(t+i*.06,tone(440*2**((k-69)/12),440*2**((k-69)/12),.7,6),g,(-.4,.1,.4)[i%3])
def whoosh(t,g=.1):
    n=round(.34*SR); s=air(.34,500,4200,0)*np.sin(np.linspace(0,np.pi,n))**2; put(t-.2,s,g)
boom(0,1.1); boom(.93,1.2); chime(.95,(71,76,83))
for t in START.values():
    if t: boom(t+.02,.8)
for s in (8,57.6,60,64.8,72.8,77.6,80.8): boom(s,.7)
boom(11.2,1)
for i in range(6): whoosh(57.6+i*.4,.12); boom(57.6+i*.4,.45)
click(60.78); click(61.2)
boom(64.8+77/60,.8); click(67.88); boom(64.8+270/60,.8); boom(64.8+344/60,1.25); chime(64.8+367/60)
chime(64.8+444/60,(74,78,81,86),.17)
for t in (74.0,75.2): whoosh(t)
boom(73.3,.6); boom(74.75,.7); boom(75.7,.8); click(76.0); put(76.0,foley('B01',6.2,9.0,1.5),.8)
click(79.75); chime(79.8)

env = uniform_filter1d(maximum_filter1d((np.abs(voice)>.02).astype('f4'),9600),9600)[:,None]
# Keep the talking clear, and let the machines come forward between lines.
mix = 1.0*voice[:,None] + (.60-.30*env)*music + (.40-.12*env)*stings + (.80-.30*env)*fx
peak = maximum_filter1d(np.abs(mix).max(1),1920)
mix *= uniform_filter1d(np.minimum(1,.84/(peak+1e-9)),900)[:,None]
mix[-26000:] *= np.linspace(1,0,26000)[:,None]
wavfile.write(OUT/'mix-raw.wav',SR,mix.astype('f4'))
wavfile.write(OUT/'voice.wav',SR,voice)
info = subprocess.run(['ffmpeg','-hide_banner','-i',str(OUT/'mix-raw.wav'),'-af','ebur128=peak=true','-f','null','-'],capture_output=True,text=True,encoding='utf-8').stderr
lufs = float(info.split('Integrated loudness:')[1].split('I:')[1].split('LUFS')[0])
gain = -14.5-lufs
subprocess.run(['ffmpeg','-y','-v','error','-i',str(OUT/'mix-raw.wav'),'-af',f'volume={gain:.2f}dB,alimiter=limit=.84:attack=4:release=80:level=false:latency=1','-c:a','pcm_s24le',str(OUT/'mix.wav')],check=True)
print('raw',lufs,'gain',round(gain,2))
(OUT/'captions.json').write_text(json.dumps(caps,ensure_ascii=False,indent=1),encoding='utf-8')
st = lambda t: f'00:{int(t)//60:02d}:{int(t)%60:02d},{round(t*1000)%1000:03d}'
(REL/'Kabutack-Morph.srt').write_text(''.join(f'{n}\n{st(a)} --> {st(b)}\n{s}\n\n' for n,(a,b,s) in enumerate(caps,1)),encoding='utf-8-sig')
