"""Ten-second Ganiran cue. Generate the stereo mechanical stem without dialogue.
Run this file with Python, SciPy, NumPy and FFmpeg before score.py --b04.
"""
from pathlib import Path
import subprocess
import sys
import numpy as np
from scipy.io import wavfile

ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/'blender'))
from b08 import foley08 as sound

SR=sound.SR
TEMP=ROOT/'blender/work/b04'
OUT=ROOT/'review/b04'
catch,plate,foot=sound.catch,sound.plate,sound.foot
charge,glint,guide=sound.charge,sound.glint,sound.guide
strike,passby,pressure=sound.strike,sound.passby,sound.pressure
servo=sound.servo

def vane(t0,t1,pan,k):
    # A curved gold shutter slides through a shallow channel and meets a stop.
    t=sound.time(t1-t0)
    q=t/(t1-t0)
    v=np.sin(np.pi*q)
    a=sound.phase(k*(204+779*v**1.28))
    scrape=.25*sound.noise(t,1500,7200)+.38*sound.noise(t,410,2130)
    y=.4*np.sin(a)+.2*np.sin(2.8*a+.36*np.cos(.5*a))+scrape
    sound.stage(t0,y*(v**.84),.124,pan)
    plate(t1-.009,1193*k,.218,pan,.021)
    plate(t1+.017,627*k,.157,pan,.023)

def claw(t0,pan,k):
    # First rotate the unequal jaws, then extend the wrist carriage.
    catch(t0,.209,pan,1.12*k)
    pressure(t0+.024,.26,.184,pan,1.18)
    servo(t0+.014,t0+1.061,.407,pan,.77*k)
    guide(t0+.062,t0+.989,.086,pan,9,.96*k)
    passby(t0+.178,t0+.906,.262,pan*.62,pan,1.23*k)
    plate(t0+.473,304*k,.262,pan,.059)
    servo(t0+.342,t0+1.192,.297,pan*.78,1.47*k,True)
    catch(t0+1.071,.306,pan,.833*k)
    catch(t0+1.196,.287,pan*.84,1.29*k)
    for j in range(4):
        plate(t0+1.26+j*.047,(608+j*124)*k,.105,pan,.015)

def step(lift,land,pan,k):
    catch(lift-.034,.225,pan,.98*k)
    servo(lift-.02,lift+.345,.479,pan,.864*k)
    passby(lift,lift+.39,.285,pan*.67,pan,1.08*k)
    pressure(lift+.176,.318,.24,pan,1.13*k)
    servo(lift+.21,land-.139,.425,pan,1.27*k,True)
    guide(lift+.251,land-.13,.097,pan,7,1.16*k)
    catch(land-.149,.311,pan,1.07*k)
    passby(land-.389,land+.018,.302,pan,pan*.71,.894*k)
    foot(land,.72,pan,.98*k)

def thrust(end,pan,k):
    # An unopposed punch. A pressure wave, piston latch and shell ring
    # replace a collision sound. The other arm remains in the guard pose.
    t=sound.time(.363)
    q=t/.363
    f=k*(165+390*(1-q)**2)
    a=sound.phase(f)
    y=.36*sound.noise(t,85,380)+.21*sound.noise(t,413,1742)
    y+=.114*sound.noise(t,2130,6270)+.18*np.sin(a)
    sound.stage(end-.286,y*np.sin(np.pi*q)**3.1,.43,pan*(1-.8*q))
    servo(end-.321,end-.008,.478,pan,.985*k)
    passby(end-.283,end+.059,.681,pan,.14*pan,.87*k)
    catch(end,.415,.49*pan,.881*k)
    strike(end+.012,.449,.29*pan,.9*k,.079)
    plate(end+.026,275*k,.301,.38*pan,.071)
    pressure(end+.027,.216,.16,.44*pan,.853)
    servo(end+.147,end+.49,.271,.76*pan,1.16*k,True)
    passby(end+.121,end+.508,.266,.25*pan,pan,1.315*k)

def choreography():
    plate(.093,637,.157,.056,.032)
    charge(.087,1.192,.188,.04,.932)
    for p,dt in [(-.48,0),(.48,.046)]:
        catch(.197+dt,.181,p,1.05)
        servo(.246+dt,.764+dt,.31,p,.968+p*.16)
        passby(.304+dt,.863+dt,.191,p,.53*p,1.32)
        plate(.818+dt,431,.188,p,.038)
        servo(1.052+dt,2.154+dt,.334,.92*p,.844+p*.09)
        passby(1.106+dt,2.243+dt,.22,.39*p,p,.98)
    strike(1.035,.338,0,.965)
    catch(1.067,.346,0,.871)
    plate(1.298,854,.239,-.1,.033)
    vane(1.316,1.941,-.234,1.064)
    vane(1.331,1.964,.234,.957)
    # Helmet lift, rails, red visor ignition and spring-loaded lock.
    pressure(1.693,.451,.282,-.053,1.25)
    servo(1.703,2.822,.464,.03,.945)
    guide(1.824,2.783,.095,.021,12,.82)
    strike(1.983,.241,0,1.312,.055)
    charge(2.05,2.859,.16,0,1.428)
    catch(2.793,.411,0,.866)
    strike(2.819,.295,0,.937)
    glint(2.841,.168,-.14,931)
    glint(2.874,.112,.14,1397)
    claw(2.35,-.588,.973)
    claw(2.44,.588,1.069)
    for p,dt in [(.554,0),(-.554,.051)]:
        servo(3.573+dt,4.289+dt,.366,p,.877+p*.155,True)
        passby(3.653+dt,4.341+dt,.323,p,.75*p,.991+p*.11)
        catch(4.322+dt,.258,p,.943)
    plate(4.476,218,.315,.019,.058)
    strike(4.529,.294,0,.926)
    # Right leg, rising pelvis, left leg.
    step(4.91,5.77,-.408,.966)
    servo(5.567,6.232,.364,.022,.602)
    guide(5.641,6.203,.076,.126,9,.672)
    catch(6.237,.218,.036,.811)
    step(5.89,6.75,.408,1.056)
    charge(6.818,7.319,.146,.091,.98)
    servo(6.883,7.216,.261,-.418,.913)
    plate(7.18,347,.243,.103,.027)
    # Anatomical left first, seen on screen right.
    thrust(7.58,.611,1.057)
    thrust(8.30,-.611,.93)
    for p,dt in [(-.496,0),(.496,.036)]:
        servo(8.934+dt,9.622+dt,.363,p,.711+.121*p,True)
        passby(8.951+dt,9.643+dt,.242,p,p*.72,.904)
        catch(9.637+dt,.292,p,.917+p*.134)
    strike(9.697,.457,.01,.859,.062)
    plate(9.712,341,.227,-.048,.044)
    pressure(9.724,.255,.144,.048,.895)

def render():
    sound.mix.fill(0)
    sound.rng=np.random.default_rng(4071)
    choreography()
    stereo=sound.master()
    assert np.isfinite(stereo).all() and np.abs(stereo).max()<.71
    TEMP.mkdir(exist_ok=True,parents=True)
    OUT.mkdir(exist_ok=True,parents=True)
    pcm=TEMP/'foley.wav'
    wavfile.write(pcm,SR,np.round(stereo*32767).astype(np.int16))
    subprocess.run(['ffmpeg','-nostdin','-v','error','-y','-i',str(pcm),'-t','10',
                    '-ar','48000','-c:a','aac','-b:a','224k','-movflags','+faststart',
                    '-metadata','title=蝎子莱莱 · 机械变形',str(OUT/'foley.m4a')],check=True)
    print('B04 stem',stereo.shape,'peak',abs(stereo).max(),'RMS',stereo.std())

if __name__=='__main__':
    render()

