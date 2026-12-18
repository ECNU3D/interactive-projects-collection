"""Build a 64-second 48 kHz stereo timeline and timed caption files."""
from pathlib import Path
import json, subprocess, warnings
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt, resample_poly
from scipy.ndimage import maximum_filter1d, uniform_filter1d

HERE = Path(__file__).resolve().parent
OUT = HERE.parents[1] / "test-results" / "launch"
RELEASE = HERE.parents[2] / "release" / "launch"
RELEASE.mkdir(parents=True,exist_ok=True)
sr=48000
lines=json.loads((HERE/"lines.json").read_text(encoding="utf-8-sig"))
voice=np.zeros(sr*64,dtype=np.float32)
caps = []
for i,(start,end,txt) in enumerate(lines,1):
    with warnings.catch_warnings():
        warnings.simplefilter("ignore")
        rate,x=wavfile.read(OUT/"speech"/"clone"/f"p{i:02d}.wav")
    assert x.ndim==1 and rate==24000 and np.isfinite(x).all()
    voiced=np.flatnonzero(np.abs(x)>.006)
    x=x[max(0,voiced[0]-1200):voiced[-1]+2150]
    x=sosfilt(butter(2,85,fs=rate,btype="highpass",output="sos"),x)
    length=len(x)/rate
    pace=max(1,length/(end-start-.025))
    if pace>1:
        cmd=["ffmpeg","-v","error","-f","f32le","-ar",str(rate),"-ac","1","-i","-","-af",f"atempo={pace:.5f}","-f","f32le","-"]
        x=np.frombuffer(subprocess.check_output(cmd,input=x.astype('<f4').tobytes()),'<f4')
    x=resample_poly(x,2,1)
    x=x*min(2.2,.115/np.sqrt(np.mean(x*x)))
    x[:192]*=np.linspace(0,1,192)
    x[-420:]*=np.linspace(1,0,420)
    offset=round((start+min(.22,(end-start-len(x)/sr)*.34))*sr)
    voice[offset:offset+len(x)]=x
    txt=txt.replace("哔站"," B 站").replace("六十秒","60 秒")
    cut={2:1.57,3:.58,4:1.76,5:1.19,7:1.79,8:1.78,9:1.60,10:1.65,11:1.39,13:1.26,14:.46,15:2.04,17:.75,18:1.82}.get(i)
    if cut and i not in (3,8,14,17):
        split=txt.find('，')+1
        if i==9 or i==15:split=txt.find('？')+1
        if i==10:split=txt.rfind('，')+1
        if i==4:split=txt.find('，')+1
        t=start+cut
        caps.extend([[start,t,txt[:split].rstrip('，')],[t,end,txt[split:].rstrip('。')]])
    else:
        caps.append([start,end,txt.rstrip('。')])
    print(i,round(len(x)/sr,2),round(pace,2))
def bed(name):
    rate,x=wavfile.read(OUT/name)
    assert rate==sr and x.shape==(sr*64,2)
    return x.astype('f4')/2**31
music=bed("music.wav")
stings=bed("stings.wav")
env=maximum_filter1d((abs(voice)>.028).astype('f4'),size=12500)
env=uniform_filter1d(env,size=13500)[:,None]
mix=voice[:,None]+(.63-.28*env)*music+(.52-.18*env)*stings
peak=maximum_filter1d(abs(mix).max(axis=1),size=1920)
mix *= uniform_filter1d(np.minimum(1,.845/(peak+1e-7)),size=840)[:,None]
wavfile.write(OUT/"mix.wav",sr,mix.astype("f4"))
(OUT/"captions.json").write_text(json.dumps(caps,ensure_ascii=False,indent=1),encoding="utf-8")
def stamp(t):
    ms=round(t*1000)
    return f"00:{ms//60000:02d}:{ms//1000%60:02d},{ms%1000:03d}"
(RELEASE/"Kabutack-Toy.srt").write_text(''.join(f"{n}\n{stamp(a)} --> {stamp(b)}\n{s}\n\n" for n,(a,b,s) in enumerate(caps,1)),encoding="utf-8-sig")

