"""B02 original mechanical effects. Python, NumPy, SciPy and FFmpeg.

Ten seconds at 48 kHz. The same seed and motion cues reproduce each stereo stem.
The script generates the local PCM master and the browser AAC file. No music.
"""
from pathlib import Path
import subprocess
import numpy as np
from scipy import signal, ndimage
from scipy.io import wavfile

base=Path(__file__).resolve().parents[1]
work=base/'work'/'b02'
audio=base.parent/'review'/'b02'
pcm=work/'foley.wav'
aac=audio/'foley.m4a'
sr=48000
seconds=10
n=seconds*sr
rng=np.random.default_rng(200205)
uniform=rng.uniform
mix=np.zeros((n,2))
pi=np.pi
tau=2*pi
sin=np.sin
exp=np.exp


def axis(d):
    return np.arange(round(sr*d))/sr


def phase(f):
    return (tau/sr)*np.cumsum(f)


def filt(y,lo,hi):
    return signal.sosfilt(signal.butter(3,(lo,hi),fs=sr,btype='bandpass',output='sos'),y,axis=0)


def noise(t,lo,hi):
    x=filt(rng.normal(size=len(t)),lo,hi)
    return x/max(np.std(x),1e-6)


def add(at,s,g,pan=0):
    j=round(sr*at)
    last=min(n-j,len(s))
    theta=(np.broadcast_to(pan,s.shape)[:last]+1)*pi/4
    y=s[:last]*g
    y[-24:]*=np.linspace(1,0,24)
    mix[j:j+last]+=y[:,None]*np.stack((np.cos(theta),sin(theta)),axis=1)


def metal(t,base,length,modes):
    # Each size of shell rings differently. Inharmonic modes and their
    # nearly coincident neighbors give the plate its brief beating tail.
    y=np.zeros_like(t)
    for i,m in enumerate(modes):
        f=base*m*uniform(.977,1.024)
        if f>=15400:break
        power=m**-.64
        life=length*m**-.53*uniform(.84,1.18)
        wave=tau*t*f
        a=sin(wave+uniform(-.09,.09))+.42*sin(wave*uniform(.992,1.016))
        y+=power*exp(-t/life)*a
    return y


def tap(at,g,f,p=0,d=.036):
    t=axis(min(.72,d*8))
    y=metal(t,f,d,[1,1.414,2.63,3.1,4.19,5.7,8.44,10.5,13.2,19.9])
    y+=metal(t,f*3.2,.022,[1,1.8,2.55,3.92,6.2,7.88])*.44
    y+=noise(t,2150,12600)*exp(-t/.0028)*1.42
    y+=noise(t,630,2050)*exp(-t/.008)*.44
    add(at,np.tanh(.82*y)*(1-exp(-t/.00014)),g,p)


def thud(at,g,f,p=0,d=.114):
    # The large torso shell carries low frequencies after a catch closes.
    t=axis(.8)
    a=phase(f+116*exp(-t/.0108)+32*exp(-t/.037))
    y=sin(a)+.58*sin(1.947*a)+.26*sin(3.27*a)
    y+=.35*noise(t,67,234)
    y*=exp(-t/d)
    y+=.49*noise(t,130,1840)*exp(-t/.016)
    y+=.28*metal(t,163,.048,[1,2.3,3.02,4.71,6.03,11])
    add(at,y*(1-exp(-t/.0014)),g,p)


def lock(at,g,p=0,k=1):
    # The small driving pin meets its stop just before spring and housing.
    tap(at-.022,.35*g,853*k,p,.012)
    tap(at,.95*g,241*k,p,.027)
    tap(at+.011,.67*g,438*k,p,.033)
    tap(at+.036,.42*g,760*k,p,.017)
    tap(at+.078,.22*g,395*k,p,.018)
    thud(at+.009,g*.49,66*k,p*.41,.072)


def vent(at,d,g,p=0):
    t=axis(d)
    gas=noise(t,1260,5640)*.46+noise(t,5200,12800)*.35
    gas*=1+.19*noise(t,19,80)
    add(at,gas*(1-exp(-t/.007))*(1-t/d)**2.86,g,p)


def motor(start,stop,g,p,k=1,stroke=0):
    t=axis(stop-start)
    q=t/(stop-start)
    curves=[(.06,.32,.78,.97,1,.76,.1),(.08,.79,1,.86,.64,.31,.05),
            (.09,.47,.61,.77,.87,1,.13),(.14,.81,.79,.69,.91,.74,.18)]
    velocity=np.interp(q,[0,.11,.26,.52,.72,.89,1],curves[stroke])
    speed=k*(18+47*velocity)*(1+.019*noise(t,5,23)+.007*sin(t*251))
    a=phase(speed)
    gear=7.81*a+.67*sin(a*2.17)
    idler=12.95*a+.38*sin(a*.67)
    belt=(.75+.17*sin(a*1.7)+.08*sin(a*3.1))
    y=.145*sin(2*a)+.12*sin(3.27*a)+.09*sin(a)
    y+=.13*sin(gear+.27*sin(8*a))+.078*sin(2.03*gear)+.041*sin(3.12*gear)
    y+=.083*sin(idler+.28*sin(3.41*a))+.076*sin(2.075*idler)+.049*sin(3.064*idler)
    y*=belt
    dust=noise(t,427,1980)*.156+noise(t,2540,6620)*.125+noise(t,7150,12400)*.051
    teeth=(.5+.5*sin(gear))**8
    load=(.5+.5*sin(a*1.11))**10
    y+=dust*(.17+.43*teeth+.56*load)
    y+=.61*signal.lfilter(*signal.iirpeak(2000,8,fs=sr),teeth)
    y*=velocity**.75*(1-exp(-t/.018))*(1-exp(-(stop-start-t)/.023))
    add(start,y,g,p)


def rails(start,stop,amp,p,k=1,ticks=16):
    # Guide teeth are equally spaced in distance, not in time.
    t=axis(stop-start)
    q=t/(stop-start)
    speed=sin(pi*q)**.63
    position=np.cumsum(speed)
    for j,time in enumerate(np.interp(np.linspace(.018,.982,ticks),position/position[-1],t)):
        tap(start+time,amp*uniform(.62,.96),k*(423+27*j),p,.011)
        tap(start+time+.009,amp*.39,1240*k,p,.008)
    rasp=noise(t,474,2190)+.38*noise(t,2390,6380)
    pulse=phase(k*(72+73*speed))
    add(start,rasp*speed*(.24+.14*sin(pulse)+.08*sin(2.13*pulse)),amp,p)


def air(start,stop,g,p0,p1,k=1):
    t=axis(stop-start)
    q=t/(stop-start)
    v=1-.35*np.tanh(5*(q-.47))
    y=np.zeros_like(t)
    for center,width,amp in [(89,74,.32),(213,122,.2),(487,161,.109),(985,418,.066),(3420,1280,.044)]:
        a=phase(k*center*v)
        y+=amp*(sin(a)*noise(t,4,width)+np.cos(a)*noise(t,5,width))
    add(start,y*sin(pi*q)**3.25,g,p0+(p1-p0)*q)


def turbine(start,stop,g,p,k=1,reverse=False):
    t=axis(stop-start)
    q=t/(stop-start)
    v=q if not reverse else 1-q
    a=phase(k*(147+226*v**1.33)*(1+.009*noise(t,11,38)))
    ring=.57*sin(2.01*a)+.29*sin(3.05*a)+.33*sin(5.08*a+.56*sin(a))
    ring+=.22*sin(7.03*a)+.17*sin(9.31*a)
    y=ring*(.75+.14*sin(a*.5))+.35*noise(t,1800,7540)+.17*noise(t,410,2060)
    add(start,y*sin(q*pi)**.82,g,p)


def radiance(at,freq,level,lifespan,pan):
    t=axis(.78)
    a=phase(freq*(1-.42*exp(-t/.013)+.011*sin(93*t)*exp(-t/.22)))
    y=.47*sin(a)+.31*sin(a*1.501)+.16*sin(a*2.01)+.079*sin(a*4.023)
    y+=.083*sin(a*5.3+.56*sin(2*a))
    env=exp(-t/lifespan)*(1-exp(-t/.0022))
    add(at,env*y,level,pan)
    add(at+.018,env*sin(a*1.008),level*.24,-pan)


def scanner(start,stop,g):
    t=axis(stop-start)
    q=t/(stop-start)
    a=phase(435+637*q**1.54)
    y=sin(a+.52*sin(a*.94))+.41*sin(a*1.5)+.29*sin(a*2.03)
    y*=sin(pi*q)**.6*q*(1+.23*sin(201*t))
    add(start,y,g,.24*sin(3*pi*q))


def wing(at,p,k):
    # Two short, tooth-driven strokes followed by the hinged lid's ringing stop.
    lock(at,.228,p,1.48*k)
    motor(at+.035,at+.457,.402,p,1.28*k,2)
    turbine(at+.066,at+.405,.088,p,1.49*k)
    air(at+.064,at+.78,.363,p*.28,p*1.17,1.16*k)
    tap(at+.431,.252,588*k,p,.034)
    motor(at+.43,at+.867,.32,p,.9*k,1)
    turbine(at+.425,at+.827,.079,p,1.15*k,True)
    rails(at+.52,at+.829,.071,p,k,6)
    lock(at+.861,.37,p,.98*k)
    tap(at+.891,.103,1047*k,p,.078)


def action():
    # Inward swing and metal knuckle impact.
    tap(.154,.131,580,.02,.016)
    for p,dt in [(-.57,0),(.57,.026)]:
        lock(.232+dt,.217,p,1.11)
        motor(.269+dt,.914+dt,.463,p,.85+p*.15,2)
        air(.489+dt,1.183,.29,p,.01,1.23)
        turbine(.574+dt,1.066,.086,p,1.03+p*.16)
    tap(1.116,.724,280,-.08,.054)
    tap(1.124,.401,603,.13,.042)
    thud(1.121,.559,65,.03,.084)
    tap(1.149,.31,723,.04,.025)
    # Eyes focus. Catches release to throw the arms wide.
    turbine(1.248,1.365,.115,-.09,2.8)
    tap(1.335,.25,1176,.07,.021)
    radiance(1.362,1568,.192,.11,.19)
    tap(1.433,.106,946,-.11,.017)
    for p in (-.56,.56):
        air(1.54,2.026,.338,0,p,1.33+p*.10)
        motor(1.617,2.038,.293,p,1.34+p*.19,1)
    lock(1.702,.391,-.06,1.2)
    vent(1.719,.205,.173,.05)
    # First load, then extend the telescopic upper legs.
    for p,dt in [(-.37,0),(.37,.047)]:
        lock(2.084+dt,.31,p,.89)
        motor(2.125+dt,3.234+dt,.571,p,.76+p*.135,0)
        rails(2.201+dt,3.188+dt,.096,p,.82+p*.16,15)
        tap(2.517+dt,.28,327,p,.021)
        tap(2.84+dt,.32,270,p,.022)
        lock(3.23+dt,.392,p,.77)
    turbine(2.46,3.217,.104,.09,1.11)
    thud(3.27,.51,53,0,.127)
    vent(3.287,.306,.256,-.27)
    # Shoulder carriages move up, then apart.
    motor(3.386,3.927,.576,.06,.78,2)
    lock(3.405,.283,.15,1.02)
    for p,dt in [(.55,0),(-.55,.036)]:
        motor(3.697+dt,4.167+dt,.448,p,1.12+p*.135,1)
        turbine(3.539+dt,4.105+dt,.082,p,1.1+p*.19)
        air(3.636+dt,4.248,.274,0,p,.82)
        lock(4.151+dt,.327,p,1.02)
    # Offset left and right wing catches. A heavier centre detent seats the crest.
    wing(4.252,-.646,.951)
    wing(4.33,.646,1.083)
    motor(5.212,5.593,.526,0,1.28,2)
    air(5.263,5.684,.277,0,-.03,1.02)
    tap(5.289,.318,308,.08,.034)
    lock(5.589,.57,0,.74)
    thud(5.622,.547,61,.01,.093)
    tap(5.634,.198,1083,0,.066)
    # Helmet travels on its slide. Crown and cheek plates engage before eye power.
    motor(5.701,6.354,.578,-.03,1.16,0)
    rails(5.785,6.181,.091,-.09,1.1,9)
    scanner(5.911,6.49,.162)
    for p,dt in [(-.31,0),(.31,.02)]:
        turbine(6.05+dt,6.388+dt,.082,p,1.48+p*.12)
        lock(6.345+dt,.24,p,1.24+p*.12)
    lock(6.456,.349,.07,1.08)
    radiance(6.512,784,.201,.254,-.235)
    radiance(6.556,1568,.139,.175,.235)
    vent(6.553,.305,.159,.23)
    # Salute. Wrist ratchets, held pose, then the slower return stroke.
    for p,dt in [(-.5,.022),(.5,0)]:
        lock(7.146+dt,.26,p,.97)
        motor(7.19+dt,7.997+dt,.43,p,1.06+p*.148,0)
        air(7.33+dt,8.065,.373,p*.25,p,1.14+p*.13)
        lock(8.02+dt,.357,p,.86)
    turbine(7.608,8.026,.075,.1,1.06)
    motor(8.192,8.439,.327,-.16,.72,2)
    tap(8.412,.242,653,-.24,.02)
    lock(8.448,.565,.14,.852)
    thud(8.465,.607,49,-.04,.124)
    tap(8.496,.195,682,-.23,.069)
    vent(8.511,.285,.243,.17)
    for p,dt in [(-.45,0),(.45,.022)]:
        air(8.719+dt,9.478,.29,p,.16*p,.851)
        motor(8.758+dt,9.428,.393,p,.87+p*.12,1)
        lock(9.414+dt,.304,p,.936)
    turbine(8.872,9.367,.081,0,1.08,True)
    thud(9.472,.354,62,0,.112)
    vent(9.477,.287,.18,-.13)
    tap(9.526,.134,756,.05,.036)


def master():
    # Early wall reflections plus a short diffuse tail, leaving the music clear.
    out=mix.copy()
    for ch in range(2):
        t=axis(.84)
        impulse=(noise(t,151,8300)*.36+noise(t,128,1480)*.51)*exp(-t/.137)*(1-exp(-t/.026))
        impulse*=.185/np.linalg.norm(impulse)
        for dt,w in [(.009,.109),(.022,-.072),(.034,.068),(.052,-.053),(.084,.043)]:
            impulse[round((dt+uniform(-.002,.002))*sr)]+=w
        src=.64*mix[:,ch]+.36*mix[:,1-ch]
        out[:,ch]+=signal.fftconvolve(src,impulse)[:n]
    out=filt(out,37,15700)
    out+=.114*filt(out,1120,4950)-.151*filt(out,230,385)
    out=.805*np.tanh(out*.989)
    peak=ndimage.maximum_filter1d(np.abs(out).max(axis=1),size=1345)
    gain=np.minimum(1.,.709/np.maximum(peak,1e-6))
    gain=ndimage.uniform_filter1d(gain,611)
    out*=gain[:,None]
    out[-4700:]*=np.linspace(1,0,4700)[:,None]
    return out


if __name__=='__main__':
    work.mkdir(parents=True,exist_ok=True)
    audio.mkdir(parents=True,exist_ok=True)
    action()
    out=master()
    wavfile.write(pcm,sr,np.round(out*32767).astype(np.int16))
    subprocess.run(['ffmpeg','-v','error','-y','-i',str(pcm),'-c:a','aac','-b:a','224k',
                    '-movflags','+faststart',str(aac)],check=True)
    print(pcm,aac,np.abs(out).max(),np.corrcoef(out.T)[0,1],np.std(out))

