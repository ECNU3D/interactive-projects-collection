"""Cobrander mechanical cue, 30 fps, 10 seconds. No recorded samples.
Run with Python, NumPy, SciPy and FFmpeg. The score remains on a separate bus.
"""
from pathlib import Path
import subprocess
import numpy as np
from scipy import signal, ndimage
from scipy.io import wavfile

ROOT = Path(__file__).resolve().parents[2]
TEMP = ROOT / 'blender/work/b08/music'
OUT = ROOT / 'review/b08'
SR = 48000
N = 10*SR
TAU = np.pi*2
rng = np.random.default_rng(8037)
mix = np.zeros((N,2))
sin,cos,exp = np.sin,np.cos,np.exp

def time(duration):
    return np.arange(round(duration*SR))/SR

def phase(f):
    return np.cumsum(f)*(TAU/SR)

def bp(x,lo,hi):
    return signal.sosfilt(signal.butter(3,(lo,hi),btype='bandpass',fs=SR,output='sos'),x,axis=0)

def noise(t,lo,hi):
    n = bp(rng.standard_normal(len(t)),lo,hi)
    return n/np.std(n)

def stage(at,wave,level,pan=0.):
    # Pan matches world X in the front view. Avoid hard panning the low end.
    start = round(at*SR)
    span = min(len(wave),N-start)
    if not span>0:return
    a = np.broadcast_to((pan+1)*TAU/8,wave.shape)[:span]
    w = wave[:span]*level
    w[-32:] *= np.linspace(1,0,32)
    mix[start:start+span] += w[:,None]*np.stack((cos(a),sin(a)),axis=1)

def plate(at,f,amp,p,ring=.043):
    # Damped shell modes. The doublets beat against each other as they decay.
    t=time(max(.072,7*ring))
    s=np.zeros_like(t)
    for i,r in enumerate((1,1.33,2.01,2.87,3.16,4.48,6.19,8.54,12,17.4,20.7,27.1)):
        if r*f>15600:break
        a=t*TAU*r*f*rng.uniform(.986,1.014)
        tail=ring*rng.uniform(.83,1.25)*r**-.42
        s+=(sin(a)+.39*sin(a*rng.uniform(1.004,1.027)))*r**-.53*exp(-t/tail)
    s+=.76*noise(t,220,1580)*exp(-t/.009)+1.29*noise(t,2900,11600)*exp(-t/.0027)
    stage(at,(1-exp(-t/.00015))*np.tanh(.8*s),amp,p)

def strike(at,amp,p,k=1,decay=.088):
    t=time(6*decay)
    a=phase(k*(53+122*exp(-t/.013)+32*exp(-t/.047)))
    v=(sin(a)+.48*sin(a*1.97)+.22*sin(a*3.71))*(1-exp(-t/.0016))*exp(-t/decay)
    v+=.46*noise(t,68,186)*(1-exp(-t/.001))*exp(-t/(decay*.72))
    v+=.48*noise(t,165,1420)*exp(-t/.017)
    stage(at,v,amp,p*.4)

def catch(at,amp,p,k=1):
    # Pin, large face, rebound and spring hook are not simultaneous.
    for dt,h,w,r in [(-.024,704,.32,.012),(-.003,296,.78,.032),(.006,434,.94,.022),
                     (.021,803,.51,.018),(.045,367,.37,.029),(.058,1875,.18,.015)]:
        plate(at+dt,h*k,amp*w,p,r)
    strike(at+.006,amp*.72,p,k*1.38,.062)

def pressure(at,d,level,p,high=1):
    # The hiss falls in pitch and level as the cylinder empties.
    t=time(d)
    q=t/d
    hiss=noise(t,2180*high,12600)*.55*exp(-3.7*q)
    hiss+=noise(t,1070*high,4280)*exp(-2.8*q)*.49
    hiss+=noise(t,570*high,1880)*.28*exp(-2.1*q)
    flutter=.9+.115*noise(t,9,77)+.06*sin(phase(78+160*exp(-t/.06)))
    stage(at,hiss*flutter*(1-exp(-t/.009))*(1-q)**.53,level*.82,p)

def passby(at,end,amp,p0,p1,scale=1):
    t=time(end-at)
    q=t/(end-at)
    v=scale*(1-.31*np.tanh(6.9*(q-.48)))
    y=np.zeros_like(t)
    for f,bw,gain in [(83,44,.42),(176,75,.35),(482,196,.174),(1290,420,.093),(3880,830,.039)]:
        a=phase(v*f)
        y+=gain*(sin(a)*noise(t,6,bw)+cos(a)*noise(t,6,bw))
    stage(at,y*sin(np.pi*q)**2.8,amp*.78,p0+(p1-p0)*q)

def servo(at,end,amp,p,k=1,reverse=False):
    # Shaft, two meshing gears and scrape from the loaded bearing.
    t=time(end-at)
    q=t/(end-at)
    r=1-q if reverse else q
    rpm=np.interp(r,[0,.08,.21,.55,.74,.92,1],[.21,.65,.84,.91,1,.68,.07])
    rpm*=1+.014*noise(t,6,28)+.014*sin(t*193)
    a=phase(k*(19+44*rpm))
    g=a*8.3+.34*sin(a*1.18)
    z=a*15.61+.32*sin(a*.753)
    y=.2*sin(2.3*a)+.115*sin(3.77*a)+.18*sin(g)+.074*sin(2.05*g)
    y+=.11*sin(z)+.06*sin(2.14*z)+.043*sin(3.02*z+.62*sin(.33*g))
    y*=.79+.19*sin(1.17*a)+.12*sin(2.77*a)
    grit=.19*noise(t,450,1760)+.10*noise(t,1790,5260)+.067*noise(t,5700,9900)
    y+=grit*(.36+(.5+.5*sin(2.31*a))**8+.32*(.5+.5*sin(z))**18)
    stage(at,y*rpm*(1-exp(-t/.014))*(1-exp(-(end-at-t)/.022)),amp*.77,p)

def guide(at,end,amp,p,count,k):
    # Rail catches are evenly spaced along the displacement curve.
    t=time(end-at)
    v=sin(np.pi*t/(end-at))**.79
    pos=np.cumsum(v)
    for j,dt in enumerate(np.interp(np.linspace(.03,.97,count),pos/pos[-1],t)):
        plate(at+dt,k*(329+51*j),amp*rng.uniform(.61,1.12),p,.012)
        plate(at+dt+.007,k*(930+36*j),amp*.51,p,.006)
    scrape=.64*noise(t,280,1760)+.5*noise(t,2100,5800)
    stage(at,scrape*(.55+.32*sin(phase(68+133*v)))*v,amp,p)

def charge(at,end,amp,p,k=1,up=True):
    t=time(end-at)
    q=t/(end-at)
    r=q if up else 1-q
    a=phase(k*(118+186*r**1.75)*(1+.005*noise(t,6,55)))
    y=.5*sin(a)+.38*sin(2.12*a)+.27*sin(3.06*a+.21*sin(a))+.19*sin(6.1*a)
    y+=.23*noise(t,1160,5930)+.18*noise(t,300,1310)
    stage(at,y*sin(q*np.pi)**.8,amp*.78,p)

def glint(at,amp,p,f):
    t=time(.82)
    a=phase(f*(1-.56*exp(-t/.016)+.009*sin(t*119)*exp(-t/.24)))
    y=sin(a)+.33*sin(1.498*a)+.22*sin(2.01*a+.24*sin(a*.65))+.11*sin(3.06*a)
    env=(1-exp(-t/.002))*exp(-t/.166)
    stage(at,y*env,amp*.82,p)
    stage(at+.048,sin(a*.997)*env,.175*amp,-p)

def foot(at,amp,p,k):
    # Heel settles before the toe and the heavier frame follows the sole.
    strike(at,amp*.91,p,k,.116)
    plate(at-.007,148*k,amp*.43,p,.053)
    plate(at+.012,314*k,amp*.54,p,.029)
    plate(at+.027,642*k,amp*.41,p,.034)
    strike(at+.043,.46*amp,p,1.36*k,.061)
    pressure(at+.025,.27,.19*amp,p,.75)
    plate(at+.089,368*k,.197*amp,p,.03)

def shin(offset,p,k,land):
    # Raise one knee, extend the yellow strut, then bring the blue guard down.
    lift=4.30+offset
    catch(lift,.25,p,1.16*k)
    servo(lift+.038,lift+.652,.49,p,.84*k)
    passby(lift+.056,lift+.71,.333,p*.33,p,k)
    charge(lift+.21,lift+.64,.107,p,1.39*k)
    start=4.84+offset
    plate(start-.008,449*k,.47,p,.022)
    pressure(start,.369,.37,p,1.07*k)
    servo(start,start+.34,.52,p,1.76*k)
    guide(start+.008,start+.331,.135,p,9,1.35*k)
    catch(start+.34,.44,p,.98*k)
    servo(start+.36,start+.69,.42,p,1.1*k,True)
    passby(start+.29,land,.31,p,p*.38,.89*k)
    guide(start+.38,start+.695,.091,p,6,.92*k)
    catch(start+.71,.49,p,.849*k)
    foot(land,.76,p,.95*k)

def choreography():
    # Build pressure and close the two articulated hands.
    plate(.092,781,.18,-.14,.018)
    charge(.101,1.155,.159,.03,1.11)
    for p,dt in [(-.47,0),(.47,.035)]:
        catch(.253+dt,.21,p,1.15)
        servo(.28+dt,.987+dt,.427,p,1.14+.18*p)
        passby(.357+dt,.968+dt,.217,.1*p,p,1.44)
        for i in range(4):plate(.84+.041*i+dt,590+103*i,.127,p,.01)
    catch(1.076,.383,0,.78)
    strike(1.102,.365,0,.93)
    # Two large hood plates open along their own tracks as the arms swing out.
    for p,dt in [(-.665,0),(.665,.047)]:
        k=1+p*.1
        catch(1.184+dt,.316,p,k)
        pressure(1.20+dt,.44,.193,p,1.27)
        servo(1.254+dt,2.338+dt,.451,p,.74*k)
        passby(1.352+dt,2.375+dt,.36,p*.16,p,1.09*k)
        guide(1.445+dt,2.241+dt,.086,p,10,.79*k)
        plate(1.759+dt,226*k,.255,p,.062)
        servo(1.832+dt,2.638+dt,.368,p*.52,1.31*k,True)
        catch(2.351+dt,.354,p,k*.775)
        catch(2.647+dt,.253,p*.62,1.29*k)
    charge(2.099,2.363,.124,.067,2.39,False)
    plate(2.295,1347,.218,.03,.04)
    # Helmet carriage, visor and the short eye ignition.
    servo(2.682,3.498,.542,0,1.016)
    pressure(2.71,.323,.286,-.125)
    guide(2.818,3.461,.116,.046,12,1.04)
    charge(2.987,3.563,.153,.035,1.64)
    catch(3.493,.489,.01,.928)
    strike(3.521,.299,0,1.01)
    glint(3.565,.163,-.19,804)
    glint(3.597,.107,.19,1608)
    pressure(3.596,.276,.187,.23)
    for p,dt in [(.55,0),(-.55,.098)]:
        passby(3.612+dt,4.338+dt,.349,.06*p,p,1.21)
        servo(3.63+dt,4.326+dt,.465,p,1.36+p*.17)
        catch(4.255+dt,.291,p,1.153)
    # Screen left first, then screen right.
    shin(0,-.429,.95,5.65)
    servo(5.475,6.013,.305,.14,.71)
    shin(1.48,.429,1.06,7.24)
    # Fan the left glove open. Leave space for the two closing brass hits.
    for p,dt in [(.55,0),(-.55,.082)]:
        servo(7.32+dt,8.037+dt,.443,p,1.01+p*.16)
        passby(7.377+dt,8.079+dt,.339,.17*p,p,1.28)
        catch(8.065+dt,.28,p,1.03+p*.09)
    for i in range(5):
        plate(7.693+.062*i,611+117*i,.235,.60,.018)
        plate(7.711+.062*i,1052+113*i,.144,.63,.011)
    pressure(8.117,.47,.244,.529,1.22)
    glint(8.145,.095,.39,1204)
    strike(8.571,.386,.0,.96,.073)
    for p,dt in [(-.46,0),(.46,.040)]:
        passby(8.73+dt,9.488+dt,.277,.95*p,.35*p,.886)
        servo(8.748+dt,9.508+dt,.407,p,.89+p*.203,True)
        catch(9.525+dt,.341,p,.885+p*.113)
    strike(9.583,.441,0,.836,.084)
    pressure(9.596,.296,.175,.05,.813)
    plate(9.629,478,.152,-.16,.052)

def master():
    out=mix.copy()
    for c in range(2):
        t=time(.67)
        impulse=(.53*noise(t,128,1470)+.43*noise(t,840,7490))*exp(-t/.104)*(1-exp(-t/.019))
        impulse*=.169/np.linalg.norm(impulse)
        for dt,w in ((.007,.101),(.017,-.087),(.03,.067),(.044,-.055),(.073,.044)):
            impulse[round((dt+rng.uniform(-.002,.002))*SR)]+=w
        source=.66*mix[:,c]+.34*mix[:,1-c]
        out[:,c]+=signal.fftconvolve(source,impulse)[:N]
    out=bp(out,34,15300)
    out+=.136*bp(out,1300,4900)-.086*bp(out,255,502)
    out=.79*np.tanh(out*.959)
    # A linked look-ahead ceiling keeps the two channels in phase.
    peaks=ndimage.maximum_filter1d(np.abs(out).max(axis=1),size=1369)
    gain=np.minimum(1,.675/np.maximum(peaks,1e-6))
    out*=ndimage.uniform_filter1d(gain,647)[:,None]
    out[-5800:]*=np.linspace(1,0,5800)[:,None]
    return out

if __name__=='__main__':
    TEMP.mkdir(exist_ok=True,parents=True)
    OUT.mkdir(exist_ok=True,parents=True)
    choreography()
    stereo=master()
    assert np.isfinite(stereo).all() and np.abs(stereo).max()<.71
    pcm=TEMP/'foley.wav'
    wavfile.write(pcm,SR,np.round(stereo*32767).astype(np.int16))
    subprocess.run(['ffmpeg','-nostdin','-v','error','-y','-i',str(pcm),'-t','10','-ar','48000',
                    '-c:a','aac','-b:a','224k','-movflags','+faststart',
                    '-metadata','title=蟑螂恶霸 · 机械变形',str(OUT/'foley.m4a')],check=True)
    print('B08 stem',stereo.shape,'peak',abs(stereo).max(),'RMS',stereo.std(),'stereo correlation',np.corrcoef(stereo.T)[0,1])

