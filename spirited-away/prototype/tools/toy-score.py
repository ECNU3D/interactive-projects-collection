"""Render the seven original Toy loops from note data and synthesis alone.

Run python tools/toy-score.py from prototype. Requires numpy, scipy and ffmpeg.
This writes only the Toy cache and leaves the offline game's music untouched.
"""
from functools import lru_cache
from pathlib import Path
import re
import subprocess

import numpy as np
from scipy.signal import butter, oaconvolve, sosfilt

OUT = Path(__file__).resolve().parents[2] / '.cache' / 'toy-score'
RATE = 44100
TAU = np.pi * 2

# One row per four-bar phrase. Eighth notes, '-' prolongs, '.' rests.
# Numbers are major scale degrees starting at middle C before transposition.
# 8 9 a b c d = C5 D5 E5 F5 G5 A5, and x = G#4.
NOTES = dict(zip('0123456789abcdx', [59,60,62,64,65,67,69,71,72,74,76,77,79,81,68]))
# Bass and close moving inner parts, with an upper extension for arpeggios.
CHORDS = {
    'C': (36,55,60,64,69), 'C9': (36,55,60,64,74), 'E': (40,55,59,64,67),
    'G': (43,55,59,62,69), 'G7': (43,53,59,62,67), 'Gs': (43,55,60,62,69),
    'F': (41,53,57,60,64), 'F9': (41,53,57,60,67), 'A': (45,52,57,60,67),
    'D': (38,53,57,62,65), 'D7': (38,54,57,60,64), 'E7': (40,52,56,59,62),
    'B': (35,55,59,62,67), 'Bb': (46,53,58,62,65), 'Em': (40,55,59,62,64),
    'Cs': (40,55,60,64,67), 'Fa': (45,53,57,60,65), 'Cg': (43,55,60,64,67)
}

SCORES = {
    # 林隙风铃
    'summer': (82, 2, [
        'C9 3--5.698  Em 7--5.32-  F 6-5-3-12  G 2---..23',
        'C 5--36-89  B 7-9-5--2  A 3-5.8-76  Gs 5---.53-',
        'F 6-8-a--8  Cs 9-85.3-5  D 6-4-2-46  Em 5--.379-',
        'F 8--6.589  E 7-5-3-21  D 2-4-6-5-  G7 2---..12']),
    # 锅炉房的猫步
    'path': (115, -2, [
        'A 3.6-8.7.  E7 x-3...23  A 6-3.1.23  D 4.6-2--.',
        'F 6.8-a.8.  G 7-5.9-7.  A 8-6-3.16  E7 x---..3.',
        'D 4.6-9.8.  G7 7-2.4.57  C 8.5-a.9.  E7 7-x-3--.',
        'F 4-3.6-8.  D 9.8-6.4.  E7 3-7.x-23  A 6--...1.']),
    # 桥上流云
    'boy': (84, 0, [
        'F9 5-68--   G 9--75-   Em 7-53-5   A 6---.3',
        'F 4-68-9    G 7-59--   C 8---35   C9 9--8-5',
        'D 6-9b--    Em a-97-5   F 6-8a-8   Cg 5---.5',
        'D 4-69-8    Em 7-53-7   F 8-65--   G 2---.3']),
    # 水庭微光
    'river': (68, -5, [
        'F 8----.6-  Cs 5--.3-5-  D 4--26--.  A 3----.5-',
        'Bb 4--.69-- F 8---.564  Gs 5-6-8---  G 7-----..',
        'A a---9-8-  E 7-5-.379  F 8----.6-  Cs 5--.3---',
        'D 2-4-6-8-  A 3---.136  Gs 5--.68-- G 9---.57-']),
    # 纸影夜行
    'abyss': (103, 1, [
        'A 6--3.16.  A .7-8--.6  F 3--4.68.  E7 7--x--.3',
        'D 9--6.46.  A .5-3--.1  E7 2--3.x7. A 6---..36',
        'F 8--a--.8  G 9--7.59.  A a--8.67. E 5---.327',
        'D 6--4.92.  F 4--8--.6  E7 7--3.x2. E7 3---.3-x']),
    # 潮汐车票
    'rail': (90, -3, [
        'C9 .5-9--85  B 7---.523  A 6--5.3-1  Em 2---..35',
        'F .6-8--a8  Cs 5---.532  D 4-6-9--8  G 7----.5-',
        'A .8-a--c9  E a--9.7-5  F 8---.568  C 9--8.3-5',
        'D7 6---.893  F9 5-4-1--6 Gs 5--2.1-5 G7 2----.4-']),
    # 天亮前的圆舞
    'waltz': (94, 3, [
        'C 3-5-68   G 7--52-   A 3-6-8a   E 7---.5',
        'F 6-4-68   Cs 5--31-  D 2-4-69   G 7---.7',
        'C 8-9-ac   B 9--75-   A a-8-76   Em 5---.3',
        'Fa 4-6-8a  Cs 5--3-5  D 6-4-21   G7 2---.2'])
}


def noise(rng, n, cutoff, kind='lowpass'):
    filt = butter(2, cutoff, btype=kind, fs=RATE, output='sos')
    return sosfilt(filt, rng.normal(size=n)).astype('f')


@lru_cache(maxsize=240)
def synth(voice, key, length):
    rng = np.random.default_rng(key * 23 + 917)
    attack, tail = {'wind': (.057,.18), 'bow': (.26,.54), 'reed': (.036,.14),
                    'bell': (.006,1.6), 'bass': (.013,.23), 'keys': (.005,.68),
                    'harp': (.003,.59), 'wood': (.003,.18)}.get(voice, (.002,.09))
    t = np.arange(round(RATE * (length + tail)), dtype='f') / RATE
    p = t * (TAU * 440 * 2 ** ((key-69)/12))
    if voice in ('wind','reed','bow'):
        # Flutter and a short scoop at the beginning of each breath.
        p += .16 * np.sin((30 + key % 5)*t) * np.minimum(t*4,1) + .46*np.exp(-26*t)
        if voice == 'bow':
            x = sum((np.sin(p*h*1.003) + np.sin(p*h*.997) + np.sin(p*h*.999))
                    * (.83**h / h) for h in range(1,10)) * .6
        else:
            x = np.sin(p) + (.22 if voice == 'wind' else .08)*np.sin(2*p)
            x += (.068 if voice == 'wind' else .34)*np.sin(3*p) + .046*np.sin(5*p)
            x += .06 * noise(rng,len(t),[900,3600], 'bandpass')
            x *= .86 + .14*np.exp(-3*t) + .034*np.sin(29*t)
    elif voice in ('keys','harp','bass'):
        decay = {'keys': 1.36,'harp': 2.54,'bass': .87}[voice] * 2**((key-60)/50)
        harmonics = (.98,.44,.34,.22,.12,.04,.09,.045) if voice == 'harp' else (1,.49,.22,.09,.068,.08)
        x = sum(a*np.sin(p*h*(1+.00009*h*h)) * np.exp(-t*decay*(1+.22*h*h))
                for h,a in enumerate(harmonics,1))
        x += .32*np.sin(p*1.0018) * np.exp(-t*decay*.89)
        x += .23*noise(rng,len(t),2700)*np.exp(-t*82)
    elif voice in ('bell','wood'):
        k = 1 if voice == 'bell' else 7
        x = np.sin(p)*np.exp(-k*t) + .32*np.sin(p*3.98)*np.exp(-k*t*3)
        x += .12*np.sin(p*6.73)*np.exp(-k*t*9) + .19*np.sin(p*.996)*np.exp(-k*t*1.25)
    elif voice == 'drum':
        x = np.sin(409*t - 11*np.exp(-38*t))*np.exp(-12*t)
        x += .4*noise(rng,len(t),1300)*np.exp(-60*t)
    else:
        x = noise(rng,len(t),[2400,8000], 'bandpass')*np.exp(-37*t)
    a = np.minimum(1,t/attack)
    r = np.clip((t-length)/tail,0,1)
    return x * a*(2-a) * (1-r)**2


def render(name, bpm, shift, phrases):
    rng = np.random.default_rng(811)
    words = ' '.join(phrases).split()
    width = len(words[1])
    assert len(words)==32 and all(len(m)==width for m in words[1::2])
    step = 30/bpm
    frames = round(16*width*step*RATE)
    mix = np.zeros((2,frames), dtype='f')

    def play(voice, key, tick, beats, volume, pan=0):
        when = tick * unit + rng.uniform(-.008,.008)
        if name == 'path' and tick%2==1:
            when += unit*.19
        offset = round((bar * width * step + when)*RATE) % frames
        signal = synth(voice,key+shift,round(beats*unit,3))
        sound = signal * volume * rng.uniform(.91,1.07)
        stop = min(len(signal),frames-offset)
        for side, scale in enumerate((1-pan,1+pan)):
            mix[side,offset:offset+stop] += sound[:stop] * np.sqrt(scale)
            mix[side,:len(signal)-stop] += sound[stop:] * np.sqrt(scale)

    for bar, (chord, melody) in enumerate(zip(words[::2], words[1::2])):
        low,*c = CHORDS[chord]
        unit = step
        swell = 1.0 if bar<8 else (1.17 if bar<14 else .93)
        plucked = name in ('path','abyss','waltz')
        play('bass',low,0,1.7 if plucked else width*.82,.43)
        if plucked or name=='rail':
            play('bass',low+(7 if low<42 else -5),width/2,1.55,.28)
        if name!='path' or bar>=8:
            for k,n in enumerate(c[:3]):
                play('bow',n,.14*k,width-.5,(.083 if plucked else .116)*swell,.52-k*.52)
        if name in ('waltz','path'):
            for j in ([2,4] if name=='waltz' else [1,3,5,7]):
                for k,n in enumerate(c[:3]):
                    play('harp' if name=='path' else 'keys', n,j+k*.04,.62,.143,-.32)
        else:
            pattern = {'summer':'01232.12','boy':'012321','rail':'021.23.1',
                       'abyss':'01.20.21','river':'0.1.23.1'}[name]
            for j,index in enumerate(pattern):
                if index!='.':
                    play('keys' if name in ('river','rail') else 'harp',
                         c[int(index)],j,1.8,.217 if j%2==0 else .154,-.38)
        if name in ('path','rail','abyss','boy'):
            for j in range(width):
                if j in ([0,3,6] if name=='abyss' else [0,width//2]):
                    play('drum',32,j,.8,.3 if j==0 else .185)
                if (name=='rail' or j%2==1) and name!='boy':
                    play('brush',45+j,j,.43,.086 if j%2 else .043,.34)
                if name=='path' and j in (2,6):
                    play('wood',c[j//3]+12,j,.67,.23,.36)

        parts = {'summer':('keys','wind'), 'path':('wood','reed'), 'rail':('keys','reed'),
                 'waltz':('wind','keys'), 'abyss':('reed','keys'), 'boy':('wind','wind'),
                 'river':('bell','wind')}
        voice = parts[name][bar//8]
        for i, note in enumerate(melody):
            if note in '.-':
                continue
            key = NOTES[note]
            beats = 1
            while i+beats<width and melody[i+beats]=='-':
                beats += 1
            accent = (1.07 if i==0 else .95)*swell
            play(voice,key,i,beats*.89, (.63 if voice in ('keys','wood') else .38)*accent,.09)
            if voice=='wood':
                play('harp',key-12,i,beats,.32,-.09)
            elif beats>=2 and (i==0 or bar%4==3):
                play('bell' if voice!='bell' else 'keys',key+12,i,1.3,.091,.44)
            if bar>=8 and beats>=2:
                play('keys' if voice!='keys' else 'wind',key-12,i+.11,beats*.88,.2,-.2)

    # Circular convolution carries the hall and all note releases through the seam.
    for side,track in enumerate(mix):
        t = np.arange(RATE*2)/RATE
        hall = noise(rng,len(t),4500)*np.exp(-t*3.5)*np.minimum(t*30,1)
        hall *= .238/np.linalg.norm(hall)
        for pos,level in ((.033,.16),(.076,.12),(.141,.094),(.286,.06)):
            hall[int((pos+side*.011)*RATE)] += level
        wet = oaconvolve(track,hall.astype('f'))
        track += wet[:frames]
        track[:len(wet)-frames] += wet[frames:]
    return mix.T


def master(name, mix):
    ff = ['ffmpeg','-hide_banner','-nostats','-f','f32le','-ar',str(RATE),'-ac','2','-i','-']
    report = subprocess.run(ff+['-af','ebur128','-f','null','-'],input=mix.tobytes(),
                            stderr=subprocess.PIPE,check=True).stderr
    loudness = float(re.findall(rb'I:\s+(-?[\d.]+) LUFS',report)[-1])
    mix *= 10**((-18-loudness)/20)
    mix = .89*np.tanh(mix/.89)
    output = OUT / f'bg_{name}.mp3'
    subprocess.run(ff+['-loglevel','error','-codec:a','libmp3lame','-b:a','144k','-y',str(output)],
                   input=mix.tobytes(),check=True)
    print(output.name,round(len(mix)/RATE,2),'s',output.stat().st_size,'bytes',flush=True)


if __name__ == '__main__':
    OUT.mkdir(parents=True,exist_ok=True)
    for name, score in SCORES.items():
        master(name,render(name,*score))
