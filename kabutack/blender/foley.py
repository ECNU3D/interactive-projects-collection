"""B01, super change. Original, deterministic stereo sound design.
A resonating housing, interacting drive gears and spring-loaded catches, in a short room.
No outside recordings or sound libraries. 10 s at 48 kHz. Requires NumPy and SciPy.
"""
import numpy as np
from scipy import signal,ndimage
from scipy.io import wavfile
from pathlib import Path
fs=48000
N=fs*10
mix=np.zeros((N,2))
r=np.random.default_rng(310278)
u=r.uniform
pi=np.pi
tw=2*pi

def timeline(d):
    return np.arange(round(fs*d))/fs

def band(y,lo,hi):
    return signal.sosfilt(signal.butter(3,[lo,hi],btype='bandpass',output='sos',fs=fs),y,axis=0)

def noise(t,lo,hi):
    y=band(r.normal(size=t.shape),lo,hi)
    return y/max(.00001,np.std(y))

def pha(hz):
    return np.cumsum(hz)*(tw/fs)

def emit(at,y,amp,pan=0):
    i=round(at*fs)
    j=min(N-i,len(y))
    y=y[:j].copy()
    y[-32:]*=np.linspace(1,0,32)
    angle=.25*pi*(1+np.broadcast_to(pan,(len(y),))[:j])
    mix[i:i+j]+=amp*y[:,None]*np.stack([np.cos(angle),np.sin(angle)],axis=-1)

def resonator(t,f,damping,stretch=.55):
    # Plate mode ring-downs. Neighboring detuned modes create beating.
    y=np.zeros_like(t)
    for i,ratio in enumerate([1,1.54,2.67,3.15,4.47,5.25,6.08,8.6,11.31,14.3,18.1,21.33]):
        freq=f*ratio*u(.927,1.061)
        if freq>14800:break
        tau=damping*u(.63,1.46)*ratio**(-stretch)
        y+=np.sin(tw*freq*t+u(-.22,.22))*ratio**(-.57)*np.exp(-t/tau)
        y+=.37*np.sin(tw*freq*u(1.011,1.034)*t)*ratio**(-.49)*np.exp(-t/tau*.79)
    return y

def strike(at,f,weight,pan=0,decay=1):
    t=timeline(.255*decay)
    a=resonator(t,f,.023*decay,.41)
    a+=resonator(t,f*3.17,.029*decay,.73)*.61
    a+=noise(t,1580,11400)*np.exp(-t/.0025)*1.24
    a+=noise(t,104,1300)*np.exp(-t/.009)*.56
    a*=1-np.exp(-t/.00016)
    emit(at,np.tanh(a*.82),weight,pan)

def key(at,wt,p=0,pitch=1):
    # Pre-click, bearing catch, spring recoil, secondary ring.
    strike(at-.019,761*pitch,wt*.40,p,.49)
    strike(at,238*pitch,wt,p,.91)
    strike(at+.006,463*pitch,wt*.60,p,.75)
    strike(at+.035,950*pitch,wt*.27,p,.46)
    strike(at+.073,626*pitch,wt*.15,p,.44)

def chassis(at,wt,p=0,d=.12,f=55):
    t=timeline(.63)
    a=pha(f+115*np.exp(-t/.017)+12*np.exp(-t/.065))
    y=(.94*np.sin(a)+.53*np.sin(a*1.98)+.24*np.sin(a*3.37))*np.exp(-t/d)
    y+=noise(t,51,220)*.58*np.exp(-t/(d*.69))
    y+=resonator(t,124,.041,.72)*np.exp(-t/.090)*.5
    emit(at,(1-np.exp(-t/.002))*y,wt,p)

def latch(at,wt,p=0,f=1):
    key(at,wt,p,f)
    strike(at+.018,120*f,.71*wt,p,.92)
    strike(at+.049,292*f,.39*wt,p*.74,.68)
    chassis(at+.014,.48*wt,p*.55,.078,67*f)
    # Ring of the thin outer chrome skin.
    t=timeline(.42)
    a=resonator(t,934*f,.073,.37)*.45+resonator(t,1681*f,.040,.33)*.39
    emit(at+.018,a*(1-np.exp(-t/.002)),wt*.15,p)

def drive(at,end,amp,p=0,speed=1,profile=0):
    d=end-at
    t=timeline(d)
    q=t/d
    # Independent torque curves for positioning, opening and extension strokes.
    shapes=[[.08,.45,.74,.89,.95,.74,.09],[.11,.69,.86,.73,.59,.42,.05],
            [.14,.48,.54,.69,.8,1,.13],[.36,.77,.93,1,.97,.83,.21]]
    pos=[0,.09,.24,.52,.75,.89,1]
    g=np.interp(q,pos,shapes[profile])
    ripple=1+.013*noise(t,3,27)+.006*np.sin(t*tw*22.5)
    shaft=pha((24+41*g)*speed*ripple)
    bearing=.67+.28*np.sin(shaft*1.84)+.08*np.sin(shaft*3)
    # A pair of counter-rotating gears with 8 and 13 teeth, eccentric load and sidebands.
    gear=shaft*8.11+np.sin(shaft*1.26)*.62
    minor=shaft*13.26+np.sin(shaft*.77)*.81
    hum=.08*np.sin(shaft*1.96)+.062*np.sin(shaft*3.063)
    hum+=.1*np.sin(gear+.31*np.cos(2.08*gear))+.083*np.sin(minor+.41*np.sin(9*shaft))
    hum+=.07*np.sin(gear*2.08+.64*np.sin(shaft*3.7))+.046*np.sin(gear*3.12)
    hum+=.036*np.sin(minor*2.15)+.026*np.sin(minor*2.74)
    # Rotor gaps are impulse-excited. Fixed resonances stay put during the motor sweep.
    pulse=(.5+.5*np.cos(shaft*1.04+np.sin(shaft*.43)*.29))**17
    grains=(.5+.5*np.cos(gear))**7
    texture=.18*noise(t,580,2320)+.123*noise(t,2100,5480)+.061*noise(t,5910,9800)
    drag=(.16+.57*pulse+.29*grains)*texture
    mesh=signal.lfilter(*signal.iirpeak(2130,7,fs=fs),grains*(1+.27*noise(t,3,93)))
    a=(hum*bearing+drag+mesh*.33)*np.sqrt(g)
    env=(1-np.exp(-t/.012))*(1-np.exp(-(d-t)/.014))
    emit(at,a*env,amp,p)
    # Ratchet train. The last three ticks slow down as the guide seats.
    pos=np.cumsum(g)
    for j,start in enumerate(np.interp(np.linspace(.06,.96,int(18*d+2)),pos/pos[-1],t)):
        strike(at+start,820*speed*u(.93,1.13),u(.039,.106)*amp,p,u(.2,.36))

def bleed(at,d,gain,p=0):
    t=timeline(d)
    x=t/d
    air=noise(t,2410,10700)*.37+noise(t,1210,2920)*.23+noise(t,9100,13900)*.09
    flutter=1+.14*noise(t,15,92)
    a=((1-x)**2.7)*(1-np.exp(-t/.009))*flutter
    emit(at,a*air,gain,p)

def whirl(at,end,amp,p=.4,freq=1,weight=1):
    # Air moving past a rotating panel, with swept pitched edge and Doppler tail.
    d=end-at
    t=timeline(d)
    q=t/d
    env=np.sin(pi*q)**3.4
    freqshape=1.18-.35*np.tanh((q-.52)*5)
    y=np.zeros_like(t)
    for k,(center,spread,gain) in enumerate([(85,84,.264),(161,137,.179),(361,255,.123),(622,346,.071),(1310,496,.045),(2890,1610,.035)]):
        a=pha(center*freq*freqshape)
        v=noise(t,3,spread)*np.sin(a)+noise(t,4,spread)*np.cos(a)
        y+=v*gain*(weight if k<2 else 1.)
    a=pha(freq*(143+215*freqshape))
    y+=(.006*np.sin(a)+.005*np.sin(a*.47)+.004*np.sin(a*1.454))*env
    emit(at,env*y,amp,p*np.cos(pi*q))

def servo(at,end,amp,p=0,f=1,desc=False):
    # A high-ratio servo accelerating under load.
    t=timeline(end-at)
    q=t/(end-at)
    curve=q if not desc else 1-q
    base=(97+69*curve**.85)*f
    base*=1+.023*noise(t,6,53)
    a=pha(base)
    y=.103*np.sin(1.01*a)+.105*np.sin(2*a)+.079*np.sin(3.08*a)
    y+=.136*np.sin(5.03*a+.61*np.sin(1.17*a))+.077*np.sin(7.09*a)+.04*np.sin(9.01*a)
    y+=.24*noise(t,1800,6060)*(.48+.38*np.cos(.42*a))+.121*noise(t,550,1780)
    emit(at,y*(np.sin(pi*q)**.66)*(.74+.13*np.cos(a*.43)),amp,p)

def signal_tone(at,amp,accent=1):
    # A small glassy electromagnetic contact ping with a quick sliding overtone.
    t=timeline(.53)
    a=pha(accent*(1038-268*np.exp(-t/.009)+8*np.sin(34*t)*np.exp(-t/.19)))
    y=.5*np.sin(a)+.29*np.sin(1.501*a)+.3*np.sin(2.014*a)+.14*np.sin(3.02*a)
    y+=.083*np.sin(a*4.11+.73*np.sin(a*3))
    env=(1-np.exp(-t/.002))*np.exp(-t/.116)
    emit(at,env*y,amp,-.04)
    emit(at+.016,env*np.sin(a*1.008),amp*.31,.33)

def energize(at,end,power,pitch):
    # Three slightly drifting spring modes gather pitch as they approach the detent.
    t=timeline(end-at)
    q=t/(end-at)
    f=(.61+.39*np.sin(q*pi*.5)**1.58)*pitch
    for i,(ratio,level) in enumerate([(1,.58),(1.503,.38),(2.03,.25),(3.019,.15)]):
        a=pha(f*ratio*(1+.002*noise(t,4,13)))
        y=np.sin(a+.49*np.sin(.17*a))+.67*np.sin(a*1.011)
        y*=1+.23*np.sin(217*t)
        env=(np.sin(pi*q)**.71)*q
        emit(at,env*y,power*level,(-1)**i*.45)

# Prelude and launch.
strike(.071,436,.110,0,.41)
drive(.126,.522,.77,-.08,.88,1)
servo(.165,.536,.23,.11,1.32,True)
latch(.522,.475,-.09,.85)
bleed(.599,.259,.39,.19)
chassis(.674,.62,.01,.13,51)
key(.691,.34,-.05,.94)
whirl(.597,1.27,.53,-.39,1.47,.75)
servo(.623,1.08,.091,.09,1.40)
bleed(.772,.303,.18,-.39)

# The two eyelid stops and the shift into focus.
servo(1.183,1.355,.138,0,2.95)
key(1.321,.201,-.09,1.56)
strike(1.379,1140,.113,.12,.6)
strike(1.49,640,.108,0,.46)
bleed(1.305,.143,.179)
signal_tone(1.365,.082,1.21)
energize(1.17,1.421,.083,1273)

# Bracers receive the hands, rotate the soles, and extend.
for p in [-.56,.56]:
    dt=.037*(p>0)
    key(1.812+dt,.265,p,1.4)
    drive(1.85+dt,2.304+dt,.452,p,1.34+p*.13,1)
    bleed(2.265+dt,.174,.245,p)
    key(2.356+dt,.326,p,1)
    drive(2.45+dt,2.996+dt,.47,p,.88+p*.12,2)
    strike(2.731+dt,574,.16,p,.72)
    key(3.021+dt,.29,p,.89)
servo(1.882,2.319,.16,0,1.13,True)
servo(2.397,3.038,.318,.07,1.42)
latch(3.056,.457,-.02,.89)
bleed(3.09,.266,.273,-.14)

# Roll across the stereo field with two separate plate passes.
key(3.366,.21,.1,1.41)
drive(3.397,3.959,.58,.21,.73,3)
whirl(3.05,4.227,.438,-.79,.86)
whirl(3.706,4.824,.48,.69,1.44,.71)
servo(3.645,4.42,.233,-.17,.79,True)
key(4.105,.231,.25,.94)
latch(4.468,.43,-.18,1.13)
bleed(4.552,.245,.38,.165)


# Telescoping sternum, shoulder carriages and the 360 degree turn.
drive(4.763,5.56,.77,.0,.81,0)
latch(4.815,.41,.09,1.13)
for p in [-.63,.63]:
    dt=.029*(p>0)
    servo(5.028+dt,5.39+dt,.276,p,1.81+p*.137)
    key(5.365+dt,.29,p,1.55)
    key(5.658+dt,.295,p,1.)
    bleed(5.682+dt,.291,.236,p)
    drive(5.785+dt,6.241+dt,.441,p,1.19+p*.14,0)
    key(6.275+dt,.342,p,1.17)
latch(5.588,.57,0,.82)
whirl(5.484,6.393,.392,.76,1.18,.84)
whirl(6.207,7.056,.333,-.71,.96,.72)
key(6.365,.433,.02,1.22)

# Helmet lift, crown click, short two-tone power confirmation.
servo(6.428,7.083,.292,0,1.86)
energize(6.425,7.19,.104,776)
drive(6.549,7.04,.55,.06,1.08,2)
bleed(6.99,.306,.388,-.16)
latch(7.058,.49,-.05,1.07)
key(7.185,.249,.014,1.51)
signal_tone(7.192,.15,.7492)
signal_tone(7.28,.159,1.122)

# Shoulder lift, double lock, recoil.
for p in [-.50,.50]:
    dt=.024*(p>0)
    drive(7.522+dt,8.019+dt,.427,p,.77+p*.112,2)
    strike(8.037+dt,258,.239,p,.72)
    servo(8.083+dt,8.464+dt,.22,p,1.36+p*.139)
    strike(8.346+dt,1150,.194,p,.54)
    key(8.478+dt,.31,p,.97)
whirl(7.416,8.051,.225,.26,1.61,.62)
latch(8.517,.497,-.042,.94)
bleed(8.553,.21,.246,.13)

# Descent and loaded landing. Low body decays before the final stop.
whirl(8.68,9.337,.489,.22,.874,1.08)
servo(8.767,9.232,.145,.04,.971,True)
chassis(9.163,.824,-.08,.151,49)
chassis(9.197,.443,.16,.101,56)
latch(9.178,.54,-.27,.659)
key(9.219,.386,.31,.82)
bleed(9.266,.404,.38,-.15)
drive(9.324,9.619,.346,.09,.74,1)
key(9.635,.276,.03,.93)

# A short damped machine-room response and early wall reflections.
out=np.zeros_like(mix)
for ch in range(2):
    t=timeline(.736)
    ir=(.47*noise(t,133,7490)+.54*noise(t,184,1090))*np.exp(-t/.122)*(1-np.exp(-t/.035))
    ir*=.194/np.linalg.norm(ir)
    for at,g in [(.011,.102),(.019,-.077),(.031,.053),(.062,-.045),(.081,.037)]:
        ir[round(fs*(at+u(-.003,.003)))]+=g
    out[:,ch]=signal.fftconvolve(.71*mix[:,ch]+.29*mix[:,1-ch],ir)[:N]+mix[:,ch]
# Broad-band dialogue-friendly shaping, crest control, and final limiter.
out=band(out,37,15800)
out+=.105*band(out,1210,5010)-.156*band(out,233,402)
out=np.tanh(out*1.13)
out*=.827
peak=ndimage.maximum_filter1d(abs(out).max(axis=1),size=1513)
gain=np.minimum(1.,.74/np.maximum(.001,peak))
gain=ndimage.uniform_filter1d(gain,737)
out*=gain[:,None]
out[-4130:]*=np.linspace(1,0,4130)[:,None]
path=Path(__file__).resolve().parent/'work'/'foley.wav'
path.parent.mkdir(parents=True,exist_ok=True)
wavfile.write(path,fs,np.round(32767*out).astype(np.int16))
print(path,np.abs(out).max(),np.corrcoef(out.T)[0,1],np.std(out))

