"""Spydon's 10 s stereo transformation effects. Run before score.py --b05."""
from pathlib import Path
import subprocess
import sys
import numpy as np
from scipy.io import wavfile

ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/'blender'))
from b08 import foley08 as sound

TEMP=ROOT/'blender/work/b05'
OUT=ROOT/'review/b05'
catch,plate,foot=sound.catch,sound.plate,sound.foot
charge,glint,guide=sound.charge,sound.glint,sound.guide
strike,passby,pressure=sound.strike,sound.passby,sound.pressure
servo=sound.servo

def silk(start,end,pan,k):
    # Spool pay-out followed by the twang of each strand going taut.
    t=sound.time(end-start)
    q=t/(end-start)
    speed=np.sin(q*np.pi)
    a=sound.phase(k*(172+827*speed**2+60*q))
    filament=.43*np.sin(a)+.12*np.sin(3.03*a+.34*np.sin(.51*a))
    whirr=.34*sound.noise(t,1600,5200)+.18*sound.noise(t,750,1700)
    sound.stage(start,(filament+whirr)*speed**1.9,.139,pan*np.cos(q*np.pi))
    t=sound.time(.48)
    tail=np.exp(-t/.071)
    b=sound.phase(k*(563+973*np.exp(-t/.024)+18*np.sin(t*162)*tail))
    twang=np.sin(b)+.38*np.sin(2.01*b)+.17*np.sin(4.06*b)
    sound.stage(end-.037,twang*tail*(1-np.exp(-t/.002)),.115,-pan)

def exchange(p,dt,k):
    # The ankle folds under the door before the glove comes out.
    catch(2.461+dt,.261,p,.956*k)
    servo(2.498+dt,3.105+dt,.345,p,1.254*k,True)
    passby(2.504+dt,3.477+dt,.356,p*.74,p,.971*k)
    plate(3.077+dt,547*k,.25,p,.032)
    guide(2.817+dt,3.547+dt,.074,p,7,1.22*k)
    catch(3.529+dt,.314,p,1.17*k)
    # Two independent gripper jaws rotate down, slide together, then ratchet.
    servo(3.181+dt,4.076+dt,.417,p*.53,.847*k)
    pressure(3.242+dt,.381,.172,p*.63,1.071*k)
    guide(3.59+dt,4.056+dt,.084,p*.61,8,.84*k)
    passby(3.547+dt,4.121+dt,.245,p,p*.43,.926*k)
    catch(4.079+dt,.386,p*.57,.817*k)
    plate(4.22+dt,911*k,.165,p*.49,.027)

def shoulder(p,dt,k):
    catch(5.376+dt,.242,.16*p,1.19*k)
    pressure(5.407+dt,.342,.197,.31*p,1.26*k)
    servo(5.441+dt,6.388+dt,.397,.81*p,1.085*k)
    passby(5.456+dt,6.349+dt,.28,.125*p,p,1.35*k)
    guide(5.626+dt,6.277+dt,.09,p,7,.977*k)
    catch(6.392+dt,.324,p,.94*k)
    servo(6.6+dt,7.197+dt,.324,p,.983*k,True)
    passby(6.616+dt,7.262+dt,.29,p*.63,p,k)
    catch(7.259+dt,.271,p,1.02*k)
    passby(7.38+dt,7.84+dt,.326,p,p*.75,.83*k)

def palm(p,dt,k):
    servo(8.013+dt,8.493+dt,.377,p,1.196*k)
    passby(7.988+dt,8.531+dt,.296,p*.59,p,1.249*k)
    for j in range(5):
        plate(8.296+.053*j+dt,k*(507+j*105),.194,p,.018)
        plate(8.312+.053*j+dt,k*(913+j*131),.106,p,.013)
    pressure(8.528+dt,.271,.142,p,1.32*k)
    servo(9.062+dt,9.645+dt,.323,p,.77*k,True)
    passby(9.079+dt,9.671+dt,.228,p,.67*p,.937*k)
    catch(9.651+dt,.288,.68*p,.936*k)

def choreography():
    # Wind the claws in and kick off.
    charge(.083,1.043,.174,.05,.895)
    for p,dt in [(-.5,0),(.5,.043)]:
        catch(.161+dt,.191,p,1.19+p*.17)
        servo(.195+dt,.648+dt,.316,p,1.065+p*.12)
        passby(.261+dt,.736+dt,.217,p,.81*p,1.36)
        plate(.621+dt,304+61*p,.296,p,.036)
    pressure(.84,.29,.184,0,.833)
    catch(1.012,.35,0,.93)
    strike(1.049,.441,0,.817)
    # Upside-down turn with a spool passing the listener from alternating sides.
    passby(1.051,2.473,.561,-.488,.488,.829)
    servo(1.174,2.385,.313,.135,.774)
    for i in range(4):
        silk(1.076+.261*i,1.61+.261*i,.68*(-1)**i,.871+.138*i)
    plate(2.449,334,.271,.043,.055)
    for p,dt,k in [(-.576,0,.936),(.576,.062,1.071)]:
        exchange(p,dt,k)
        shoulder(p,dt,k)
        palm(p,dt,k)
    # The red mask turns and seats as a belt badge.
    servo(4.217,5.311,.467,0,.826)
    passby(4.225,5.318,.372,.247,-.247,1.06)
    guide(4.37,5.253,.088,.016,10,.96)
    plate(4.671,237,.242,.037,.049)
    catch(5.328,.309,0,.867)
    strike(5.354,.281,0,1.17,.069)
    # Head lift, visor light, drop and load settling into the boots.
    charge(5.982,6.494,.164,0,1.365)
    catch(6.509,.394,0,.829)
    strike(6.523,.335,0,1.191)
    glint(6.549,.14,-.18,854)
    glint(6.582,.089,.18,1281)
    passby(7.266,7.879,.277,0,0,.861)
    foot(7.846,.552,-.381,.92)
    foot(7.874,.46,.381,1.047)
    pressure(7.933,.344,.184,.047,.785)
    glint(8.61,.12,.486,1016)
    plate(9.704,324,.276,.041,.046)
    strike(9.709,.386,0,.913,.068)
    pressure(9.735,.25,.147,.031,.823)

def render():
    sound.mix.fill(0)
    sound.rng=np.random.default_rng(5051)
    choreography()
    stereo=sound.master()
    assert np.isfinite(stereo).all() and np.abs(stereo).max()<.71
    TEMP.mkdir(exist_ok=True,parents=True)
    OUT.mkdir(exist_ok=True,parents=True)
    pcm=TEMP/'foley.wav'
    wavfile.write(pcm,sound.SR,np.round(stereo*32767).astype(np.int16))
    subprocess.run(['ffmpeg','-nostdin','-v','error','-y','-i',str(pcm),'-t','10',
                    '-ar','48000','-c:a','aac','-b:a','224k','-movflags','+faststart',
                    '-metadata','title=蜘蛛侦探 · 机械变形',str(OUT/'foley.m4a')],check=True)
    print('B05 stem',stereo.shape,'peak',abs(stereo).max(),'RMS',stereo.std())

if __name__=='__main__':
    render()
