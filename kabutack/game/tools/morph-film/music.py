"""Original score for the transformation film: 53 bars at 150 BPM, 84.8 s.

Synthesised from scratch with the instruments in ../launch/music.py. It does
not quote the television soundtrack. Every accent is placed on a picture cut.
"""
from pathlib import Path
import numpy as np

HERE = Path(__file__).resolve().parent
src = (HERE.parent/'launch'/'music.py').read_text(encoding='utf-8')
src = src.replace('BPM = 120', 'BPM = 150').replace('N = SR * 64', 'N = round(SR*84.8)')
src = src.replace("default_rng(41129)", "default_rng(9207)")
g = {'__name__': 'instruments', '__file__': str(HERE.parent/'launch'/'music.py')}
exec(compile(src, 'instruments', 'exec'), g)
g['OUT'] = HERE.parents[1]/'test-results'/'morph'
note, kick, snare, hat, crash, tom, whoosh = (g[k] for k in ('note','kick','snare','hat','crash','tom','whoosh'))
STEP, SR, N = g['STEP'], g['SR'], g['N']
drums, bass, rhythm, lead, stings, duck, RNG = (g[k] for k in ('drums','bass','rhythm','lead','stings','duck','RNG'))
BAR = 16*STEP
# Picture cuts, in beats. The same list drives the edit.
CUTS = [0,6,20,28,40,54,66,76,86,98,108,116,132,144,150,162,182,194,202,212]

ROOT = {'Em':40,'C':36,'D':38,'B':35,'Am':45,'G':43}
VOICE = {'Em':[64,67,71,76],'C':[60,64,67,72],'D':[62,66,69,74],'B':[59,63,66,71],'Am':[57,60,64,69],'G':[59,62,67,71]}
THEME = [
    ('Em',[(0,71,3),(3,71,1),(4,76,4),(8,74,2),(10,71,2),(12,67,4)]),
    ('C', [(0,72,3),(3,71,1),(4,67,4),(8,64,2),(10,67,2),(12,72,4)]),
    ('D', [(0,74,3),(3,72,1),(4,69,4),(8,66,2),(10,69,2),(12,74,2),(14,76,2)]),
    ('B', [(0,75,6),(6,78,2),(8,71,5),(13,73,1),(14,75,2)]),
]
DRIVE = [
    ('Em',[(0,64,2),(3,67,1),(4,71,3),(10,69,2),(12,67,2),(14,66,2)]),
    ('G', [(0,67,2),(3,71,1),(4,74,3),(10,71,2),(12,69,3)]),
    ('C', [(0,72,2),(3,71,1),(4,67,3),(10,64,2),(12,67,2),(14,69,2)]),
    ('D', [(0,69,2),(3,66,1),(4,74,3),(8,78,3),(12,76,2),(14,74,2)]),
]
HEAVY = [
    ('Em',[(0,52,6),(6,55,2),(8,59,6)]), ('C',[(0,60,6),(6,59,2),(8,55,6)]),
    ('D', [(0,54,6),(6,57,2),(8,62,6)]), ('B',[(0,63,4),(4,59,4),(8,66,7)]),
]
QUIET = [
    ('C', [(0,67,6),(6,71,2),(8,76,7)]), ('D',[(0,74,6),(6,69,2),(8,66,7)]),
    ('Em',[(0,71,6),(6,67,2),(8,64,7)]), ('Am',[(0,69,4),(4,72,4),(8,76,7)]),
]

def section(bar):
    if bar < 1: return 'call'
    if bar < 5: return 'build'
    if bar < 10: return 'theme'
    if bar < 19: return 'drive'
    if bar < 29: return 'drive2'
    if bar < 36: return 'heavy'
    if bar < 40: return 'quiet'
    if bar < 41: return 'lift'
    if bar < 52: return 'final'
    return 'end'

def phrase(bar):
    s = section(bar)
    if s in ('call','build'): return DRIVE[(bar-1)%4] if bar else ('Em',[])
    if s == 'theme': return THEME[(bar-5)%4]
    if s in ('drive','drive2'): return (DRIVE if (bar//4)%2 == 0 else THEME)[bar%4]
    if s == 'heavy': return HEAVY[(bar-29)%4]
    if s in ('quiet','lift'): return QUIET[(bar-36)%4] if s=='quiet' else ('B',[(0,63,4),(4,66,4),(8,71,4),(12,75,4)])
    if s == 'final': return THEME[(bar-41)%4]
    return ('Em',[(0,76,14)])

def shift(bar):
    # Up a tone for the second set of robots and for the closing theme.
    return 2 if 19 <= bar < 29 or bar >= 41 else 0

def play(bar):
    at = bar*BAR; s = section(bar); chord, tune = phrase(bar); up = shift(bar)
    if s == 'end':
        kick(at,1.05); snare(at,.8,True); crash(at,.95)
        note(bass,at,ROOT['Em']+up,14,'bass',.45)
        for i,k in enumerate(VOICE['Em']): note(rhythm,at+.01*i,k+up,15,'pad',.05,(i-1.5)*.3); note(rhythm,at,k+up-12,12,'guitar',.09,(-1)**i*.7)
        for i,k in enumerate([64,71,76,83]): note(lead,at+.07*i,k+up,8,'bell',.12,.2*(i-1.5))
        return
    # Drums
    if s == 'call':
        kick(at,1.05); crash(at,.9)
        for i,n in enumerate((8,10,12,13,14,15)): snare(at+n*STEP,.22+.1*i)
    elif s == 'quiet':
        kick(at,.6)
        for n in (4,12): hat(at+n*STEP,.5)
        for n in range(2,16,4): hat(at+n*STEP,.3)
    elif s == 'lift':
        for n in range(16): snare(at+n*STEP,.15+.045*n,n==15)
        for n in (0,4,8,12): kick(at+n*STEP,.7)
    elif s == 'heavy':
        for n in (0,3,10): kick(at+n*STEP,1.02)
        snare(at+8*STEP,1.05,True)
        for n in range(0,16,2): hat(at+n*STEP,.55 if n%4 else .8, n==14)
        if bar%2:
            for j in range(4): tom(at+(12+j)*STEP,[50,47,43,40][j],-.4+.27*j)
    else:
        hot = s in ('theme','final','drive2')
        for n in ([0,4,8,12] if hot else [0,6,8,14]): kick(at+n*STEP,1 if n%8==0 else .8)
        if hot and bar%2: kick(at+14*STEP,.7)
        for n in (4,12): snare(at+n*STEP,.95,True)
        for n in range(16):
            if n%2 == 0 or hot: hat(at+n*STEP+RNG.uniform(0,.004),.8 if n%4==2 else .4 if n%2==0 else .24,n==14 and bar%2==1)
        if bar%4 == 3:
            for j in range(4): snare(at+(12+j)*STEP,.5+.1*j)
    # Bass and guitars: palm-muted eighths, open chord on the downbeat
    r = ROOT[chord]+up
    if s in ('quiet','call'):
        note(bass,at,r,15,'bass',.34)
    else:
        for n in range(0,16,2):
            note(bass,at+n*STEP,r+(12 if n in (6,14) else 0),1.8,'bass',.43 if n%4==0 else .33)
    root = r+12 if r < 40 else r
    if s == 'quiet':
        strums = []
    elif s == 'call':
        strums = [(0,14,1)]
    elif s == 'heavy':
        strums = [(0,3,1),(3,5,1),(8,2,.8),(10,6,1)]
    else:
        strums = [(0,3.4,1),(4,1,.6),(6,1,.6),(7,1,.6),(8,3.2,.95),(12,1,.6),(14,2,.85)]
    for n,length,force in strums:
        for side in (-1,1):
            for j,iv in enumerate((0,7,12)):
                note(rhythm,at+n*STEP+.004*j+.008*(side+1),root+iv+side*.045,length,'guitar',force*.098*(1,.85,.6)[j],side*.8)
    pads = s in ('quiet','lift','heavy','theme','final')
    for i,k in enumerate(VOICE[chord]):
        if pads: note(rhythm,at,k+up,16,'pad',.055 if s=='quiet' else .03,(i-1.5)*.3)
    if s in ('drive','drive2','final','build','quiet'):
        for j in range(8):
            k = VOICE[chord][[0,1,2,3,2,3,1,2][j]]+12+up
            note(rhythm,at+(2*j+(s!='quiet'))*STEP,k,1.3,'chip' if s!='quiet' else 'bell',.036 if s!='quiet' else .05,.5*(-1)**j)
    # Lead
    for n,k,length in tune:
        t = at+n*STEP; k += up
        if s in ('theme','final'):
            note(lead,t,k,length,'horn',.15,-.05); note(lead,t+.012,k-12,length,'horn',.075,.3); note(lead,t+.006,k,length,'chip',.05,-.4)
            if s == 'final' and length >= 2: note(lead,t+.01,k+(3 if chord in ('Em',) else 4),length,'horn',.05,.45)
        elif s == 'heavy':
            note(lead,t,k,length,'horn',.17,-.2); note(lead,t+.01,k-12,length,'horn',.13,.25)
        elif s == 'quiet':
            note(lead,t,k,length+.5,'keys',.17,-.05)
        elif s in ('drive','drive2','build','lift'):
            note(lead,t,k,length,'chip' if s!='lift' else 'horn',.105,.2); note(lead,t+.008,k-12,length,'horn',.05 if s=='build' else .075,-.2)

if __name__ == '__main__':
    for bar in range(53): play(bar)
    for c in CUTS[1:-1]:
        t = c*.4
        crash(t,.55 if c in (150,) else .8); kick(t,.9)
        whoosh(max(0,t-.34),.42,260,1500,.30)
    delay = round(3*STEP*SR)
    lead[delay:] += .13*lead[:-delay,::-1]
    rhythm[:] *= duck[:,None]; bass[:] *= duck[:,None]
    space = g['room'](.10*rhythm+.18*lead+.07*drums)
    g['save']('music.wav', g['master'](drums+bass+rhythm+lead+space,-17.0,-2.5))
    g['save']('stings.wav', g['master'](stings+.16*g['room'](stings),-24.0,-6))
