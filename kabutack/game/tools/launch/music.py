"""Toy launch film • original 32-bar score and optional sync effects.

Run with Python 3, NumPy and SciPy. No MIDI, samples, or external audio files.
Both stereo stems start at frame zero and last exactly 1,920 frames at 30 fps.
"""

import wave
from pathlib import Path

import numpy as np
from scipy import signal
from scipy.ndimage import maximum_filter1d, uniform_filter1d


SR = 48000
BPM = 120
STEP = 60 / BPM / 4
N = SR * 64
OUT = Path(__file__).resolve().parents[2] / 'test-results' / 'launch'
RNG = np.random.default_rng(41129)
TAU = 2 * np.pi


def stem():
    return np.zeros((N, 2), dtype=np.float32)


drums, bass, rhythm, lead, stings = (stem() for _ in range(5))
duck = np.ones(N, dtype=np.float32)


def timeline(seconds):
    return np.arange(round(seconds * SR)) / SR


def env(t, attack, release):
    return np.clip(t / attack, 0, 1) * np.clip((t[-1] - t) / release, 0, 1)


def add(bus, start, samples, gain, pan=0):
    i = round(start * SR)
    samples = samples[max(-i, 0):min(len(samples), N-i)] * gain
    dest = bus[max(i, 0):max(i, 0) + len(samples)]
    dest[:, 0] += samples * np.sqrt((1-pan)/2)
    dest[:, 1] += samples * np.sqrt((1+pan)/2)


def hz(key):
    return 440 * 2 ** ((key-69) / 12)


def filtered(x, low, high, order=2):
    sos = signal.butter(order, [low, high], fs=SR, btype='bandpass', output='sos')
    return signal.sosfilt(sos, x, axis=0)


def air(t, low, high):
    z = filtered(RNG.normal(size=t.size), low, high)
    return z / np.std(z)


def voice(t, key, style):
    """All pitched notes share concert pitch. Articulation belongs to the part."""
    f = hz(key)
    p = TAU*f*t
    if style == 'bass':
        p += TAU*f*.00072*(1-np.exp(-60*t))
        body = np.sin(p) + .43*np.sin(2*p) + .20*np.sin(3*p)
        pick = (.28*np.sin(4*p) + .18*np.sin(6*p) + .11*np.sin(9*p))*np.exp(-22*t)
        return np.tanh(body + pick)*env(t,.003,.029)*np.exp(-.93*t)
    if style == 'guitar':
        # A picked string swells slightly sharp, then settles. Its upper partials
        # lose energy first. The two rhythm takes use separate tuning and attack.
        p += TAU*f*.00039*(1-np.exp(-48*t))
        string = sum(np.sin(p*h*(1+.000014*h*h)) * np.sin(.69*h) *
                     np.exp(-(2.4+h*.55)*t)/h for h in range(1,14))
        return np.tanh(2.52*string)*env(t,.002,.039)
    if style == 'keys':
        bell = .74*np.exp(-6.6*t)*np.sin(2.006*p) + .16*np.exp(-22*t)*np.sin(7*p)
        voice = np.sin(p+bell)+.24*np.sin(.998*p+.65)+.17*np.sin(2*p)
        return voice*env(t,.006,.14)*np.exp(-2.2*t)
    if style == 'pad':
        return (.54*np.sin(.997*p)+.45*np.sin(1.004*p)+.15*np.sin(2*p))*env(t,.22,.56)
    if style == 'chip':
        # A band-limited quarter-duty pulse.
        w = sum(np.sin(h*p)*np.sin(h*np.pi/4)/h for h in range(1,9))
        return w*env(t,.004,.042)*(.51+.49*np.exp(-17*t))
    if style == 'bell':
        w = np.sin(p)+.35*np.sin(2.007*p)+.22*np.sin(3.95*p)*np.exp(-21*t)
        return w*env(t,.003,.086)*np.exp(-4.2*t)
    # Rounded synth brass, with a little portamento and late vibrato.
    p += .0036*f/5.4*np.sin(TAU*5.4*t)*np.clip((t-.09)*5,0,1)
    p -= TAU*f*.0011*(1-np.exp(-36*t))
    horn = np.sin(p)+.4*np.sin(2*p)+.24*np.sin(3*p)+.115*np.sin(4*p)
    return (horn+.31*np.sin(p*1.003+.42))*env(t,.015,.055)*(.73+.27*np.exp(-9*t))


def note(bus, start, key, steps, style, gain, pan=0):
    t = timeline(steps*STEP)
    add(bus, start, voice(t, key, style), gain, pan)


def kick(start, level):
    t = timeline(.37)
    shell = np.sin(TAU*(53*t + 2.17*(1-np.exp(-51*t)) + .235*(1-np.exp(-255*t))))
    thud = np.tanh(1.5*shell)*np.exp(-12.7*t)
    click = air(t, 1150, 4100)*.14*np.exp(-156*t)
    add(drums, start, (thud+click)*env(t,.0007,.043), level)
    i = round(start*SR)
    pump = 1 - .29*level*np.exp(-16*t)
    duck[i:i+len(t)] = np.minimum(duck[i:i+len(t)], pump)


def snare(start, level, wide=False):
    t = timeline(.35)
    body = np.sin(TAU*(182*t + .88*(1-np.exp(-91*t))))*np.exp(-23*t)
    rim = .42*np.sin(TAU*345*t)*np.exp(-51*t)
    wire = (.38*air(t,750,8100)+.34*air(t,340,2400))*np.exp(-17*t)
    add(drums, start, (body+rim+wire)*env(t,.0014,.052), .57*level, .04)
    if wide:
        for pan in [-.56,.56]:
            for i in range(2):
                add(drums, start+.009*i+RNG.uniform(.004,.012),
                    air(t,845,3600)*env(t,.001,.078)*np.exp(-(61 if i==0 else 18)*t),
                    level*(.12 if i==0 else .075), pan)


def hat(start, level, opened=False):
    t = timeline(.42 if opened else .108)
    wash = air(t,6600,14500) + .38*air(t,4300,9300)
    x = wash*env(t,.0013,.028)*np.exp(-(10 if opened else 39)*t)
    add(drums, start, x, level*.092, -.37)


def crash(start, level):
    t = timeline(1.84)
    for pan in [-.74,.74]:
        x = air(t,4000,15600)*.7 + air(t,1950,5000)*.27
        add(drums, start, x*env(t,.006,.28)*np.exp(-3.2*t), .104*level, pan)


def tom(start, key, pan):
    t = timeline(.44)
    p = TAU*(hz(key)*t + .79*(1-np.exp(-80*t)))
    y = (np.sin(p)+.15*np.sin(2.67*p))*np.exp(-10.8*t)+.24*air(t,800,3500)*np.exp(-58*t)
    add(drums, start, y*env(t,.0016,.08), .49, pan)


# Key of D. Bass note, guitar root, upper voicing. The slash chords keep the
# bass line moving down through the high point of the film.
CHORDS = {
    'D': (38, 50, [54,57,62,64]),
    'D6':(38, 50, [54,59,62,64,69]),
    'D/F#':(42, 50, [54,57,62,64]),
    'A/C#':(37, 45, [52,57,59,61]),
    'A': (45, 45, [52,57,59,61]),
    'A7':(45, 45, [52,55,57,61]),
    'Bm':(35, 47, [54,57,59,62]),
    'G': (43, 43, [54,57,59,62]),
    'Em':(40, 40, [52,55,59,62]),
    'F#m':(42, 42, [52,54,57,61]),
}

# Melody cells are position, MIDI pitch and length in sixteenths. The first
# two bars of the announcement come back in harmony at the cup presentation.
HOOK = [(0,74,3),(3,73,1),(4,69,2),(7,71,2),(10,66,2),(12,69,3)]
ANSWER = [(0,73,3),(3,71,1),(4,69,2),(7,76,4),(12,73,2),(14,69,2)]
SCORE = [
    # 00 • Score, then lift into the announcement
    ('D6', [(0,74,6),(10,62,2),(12,66,2),(14,69,2)]),
    # 02 • Toy
    ('D', HOOK), ('A/C#', ANSWER),
    # 06 • Two-player calls and answers
    ('Bm', [(0,71,4),(6,74,2),(8,78,3),(12,76,2)]),
    ('G', [(0,74,5),(7,71,3),(12,69,2),(14,67,2)]),
    ('D/F#', [(0,66,3),(3,69,1),(4,74,3),(8,76,2),(10,78,4)]),
    ('A', [(0,76,3),(3,73,1),(4,71,2),(8,69,4),(12,62,2),(14,64,2)]),
    # 14 • Pass the star
    ('D', [(0,66,2),(2,69,2),(4,76,2),(6,74,4),(12,69,2)]),
    ('G', [(0,67,2),(2,71,2),(4,76,2),(6,74,4),(14,71,2)]),
    ('A', [(4,69,2),(6,73,2),(8,71,3),(12,69,3)]),
    ('Bm', [(0,71,3),(3,66,1),(4,69,2),(6,71,3),(10,74,2),(12,78,3)]),
    ('A7', [(0,76,2),(2,73,2),(4,69,5),(12,67,2),(14,66,2)]),
    # 24 • Tactical break
    ('Em', [(0,64,6),(10,67,2),(12,71,2),(14,74,2)]),
    ('G', [(0,71,5),(6,69,2),(8,67,4)]),
    ('F#m', [(0,66,5),(6,69,2),(8,73,4),(12,76,2)]),
    ('A7', [(0,76,2),(2,73,2),(4,69,3),(10,69,2),(12,71,2),(14,73,2)]),
    # 32 • Sprint
    ('G', [(0,74,3),(3,76,1),(4,74,2),(7,71,3),(10,67,2),(12,69,3)]),
    ('A', ANSWER),
    ('F#m', [(0,78,5),(6,76,2),(8,73,3),(12,69,3)]),
    ('Bm', [(0,71,2),(2,73,2),(4,74,3),(8,71,2),(10,66,2),(12,71,3)]),
    ('A7', [(0,73,3),(3,76,1),(4,79,4),(8,76,3)]),
    # 42 • Cup
    ('D', HOOK), ('A/C#', ANSWER),
    ('Bm', [(0,71,2),(2,74,2),(4,78,3),(7,76,2),(10,74,2),(12,78,4)]),
    ('G', [(0,79,3),(3,78,1),(4,74,2),(7,71,3),(10,69,2),(12,67,3)]),
    # 50 • Slow replay
    ('D/F#', [(0,66,6),(6,69,2),(8,74,7)]),
    ('G', [(0,71,7),(8,69,3),(12,67,4)]),
    ('A7', [(0,64,5),(6,67,2),(8,69,4),(12,73,3)]),
    # 56 • Back to the street
    ('D', HOOK),
    ('G', [(0,71,3),(3,69,1),(4,67,3),(8,74,4),(12,71,3)]),
    ('Em', [(0,67,3),(3,66,1),(4,64,3),(8,69,3),(12,73,3)]),
    ('D6', [(0,74,12)]),
]


def kit(bar, start):
    wide = 1 <= bar <= 6 or 16 <= bar <= 24
    if bar in (0,1,3,7,12,16,21,25,28,31):
        crash(start, .52 if bar in (3,12,25,28) else .96)
    if bar in (0,31):
        kick(start,1.05)
        snare(start+.012,.84,True)
        if not bar:
            for i in (10,12,14,15):
                snare(i*STEP,.16+.11*(i-10))
        return
    if 25 <= bar < 28:
        kick(start,.68)
        snare(start+1,.46)
        for n in [2,6,10,14]:
            hat(start+STEP*n,.22)
        return
    if 12 <= bar < 16:
        kicks = [0,7,10] if bar != 15 else [0,4,8]
        backbeat = [8] if bar != 15 else [4,10,12,13,14,15]
        strength = .81
    elif 16 <= bar <= 20:
        kicks = [0,4,8,12] if bar != 20 else [0,4,8]
        backbeat = [4,12] if bar != 20 else [4,8,10,11,12,13]
        strength = 1.02
    else:
        kicks = [0,6,8,11] if bar%2 else [0,3,6,8,14]
        backbeat = [4,12]
        strength = .77 if bar>=28 else 1
    fill = bar in (2,6,11,19,24,30)
    for n in kicks:
        if not (fill and n>=12):
            kick(start+STEP*n, strength*(1 if n%4==0 else .77))
    for n in backbeat:
        snare(start+STEP*n+.007, strength*(1 if n<=12 else .64), wide and n%4==0)
    for n in range(16):
        if (fill and n>=12) or (bar==20 and n>11):
            continue
        if n%2 and not (16 <= bar <= 19 or n in [7,15] and bar%2):
            continue
        hat(start+STEP*n+RNG.uniform(.001,.009), strength*(.79 if n%4==2 else .41 if n%2==0 else .25),
            opened=n in (6,14) and (wide or bar%2))
    if fill:
        for j in range(3):
            tom(start+(13+j)*STEP,[52,47,42][j],-.38+j*.41)


def backing(bar, start, symbol):
    root, guitar, keys = CHORDS[symbol]
    last = bar == 31
    rest = 25 <= bar < 28
    soft = rest or 12 <= bar < 16 or bar >= 28
    hot = 16 <= bar < 25
    if not bar or last:
        line = [(0,0,7 if not bar else 13)]
    elif rest:
        line = [(0,0,7),(8,7,4),(14,12,2)]
    elif 12 <= bar < 16:
        line = [(0,0,4),(6,12,1),(7,0,3),(11,7,2),(14,12,2)]
    elif hot:
        line = [(0,0,2),(2,12,2),(4,0,2),(6,7,2),(8,0,2),(10,12,2),(12,0,2),(14,7,2)]
    else:
        line = [(0,0,3),(3,12,1),(6,7,2),(8,0,3),(11,7,1),(14,12,2)]
    for n, diff, length in line:
        if bar==20 and n>=12:
            continue
        key = (45 if bar==30 and n>=8 else root)+diff
        note(bass,start+STEP*n,key,length,'bass',(.36 if soft else .445)*(1 if diff==0 else .72))
    for n in ([0,8] if bar==30 else [0]):
        chord = CHORDS['A7'][2] if n else keys
        for i, pitch in enumerate(chord):
            pan = (i-1.5)*.22
            note(rhythm,start+STEP*n+.011*i,pitch,8 if bar==30 else 14,'keys',.118 if soft else .077,pan)
            if bar in (0,20,21,22,23,24,25,26,27,28,29,31):
                note(rhythm,start+.017*i,pitch,11 if bar==20 else 15,'pad',.045 if rest else .033,-pan)
    if rest or last or not bar:
        strums = [(0,9 if rest else 7 if not bar else 15,1)]
    elif soft:
        strums = [(2,2,.61),(6,2,.59),(10,2,.67),(14,2,.52)]
    elif hot:
        strums = [(0,3,1),(3,1,.54),(5,1,.58),(6,2,.81),(8,3,.93),(11,1,.54),(12,2,.82),(14,2,.75)]
    else:
        strums = [(0,3,1),(4,1,.59),(6,2,.84),(8,2,.87),(11,1,.5),(14,2,.71)]
    for n, length, force in strums:
        if bar==20 and n>=11:
            continue
        base = 45 if bar==30 and n>=8 else guitar
        for side in [-1,1]:
            for j in range(2 if length<=1 else 3):
                key = base+[0,7,12][j]+side*.044+RNG.uniform(-.012,.012)
                delay = .006*j+.009*(side+1)+RNG.uniform(.002,.006)
                note(rhythm,start+n*STEP+delay,key,length,'guitar',
                     force*(.061 if soft else .103)*[1,.8,.64][j],side*.78)
    if 12 <= bar < 20 or 3 <= bar <= 10:
        for j, pitch in enumerate([0,2,3,1,2,3,2,1]):
            n = 2*j + (1 if bar>=16 else 0)
            note(rhythm,start+n*STEP,keys[pitch]+12,1.24,'chip',.045 if hot else .038,.48*(-1)**j)


def melody(bar,start,phrase):
    if bar in [4,6,8,10] or 12 <= bar < 16:
        style, volume, pan = 'chip', .172, .22
    elif bar>=25:
        style, volume, pan = 'keys', .184, -.08
    else:
        style, volume, pan = 'horn', .142, -.21 if 3<=bar<=10 else -.035
    for n, pitch, length in phrase:
        at = start+n*STEP
        note(lead,at,pitch,length+.46 if style=='keys' else length,style,volume,pan)
        if style=='chip':
            note(lead,at+.008,pitch-12,length+.18,'keys',.14,-pan)
        if 16<=bar<25 or bar in [0,1,2]:
            note(lead,at+.014,pitch-12,length,'chip',.077,.22)
        if 21<=bar<=24 and length>=2:
            scale = [62,64,66,67,69,71,73,74,76,78,79]
            note(lead,at+.009,scale[scale.index(pitch)-2],length,'horn',.071,-.41)
        if bar>=28:
            note(lead,at+.017,pitch,length,'horn',.072,.19)
    if bar in [0,1,7,21,31]:
        for i,k in enumerate([69,74,76,78,81]):
            note(lead,start+i*.076,k,3+i*.6,'bell',.109-i*.009,.24*(i-2))


def whoosh(start, seconds, left, right, level):
    t = timeline(seconds)
    v = t/seconds
    swept = np.sin(TAU*seconds*left*((right/left)**v-1)/np.log(right/left))
    wind = air(t,350,2400)*(1-v)+air(t,1450,7300)*v
    swell = np.sin(np.pi*v)**1.5
    w = (wind*.37+swept*.51)*swell
    add(stings,start,w*(1-v),level,-.76)
    add(stings,start,w*v,level,.76)


def effects():
    # Separate stem. Omit it when retaining a live gameplay sound effect.
    t = timeline(.58)
    goal = np.sin(TAU*(49*t+3.9*(1-np.exp(-40*t))))*np.exp(-10*t)
    goal += .46*air(t,580,2600)*np.exp(-33*t)
    add(stings,0,goal*env(t,.001,.072),1)
    for k in range(2):
        t = timeline(1.56)
        crowd = air(t,650,1580)*.082 + air(t,1910,2240)*.026
        add(stings,.044,crowd*env(t,.17,1.24),1,k*1.36-.68)
    whoosh(1.56,.59,148,873,.42)
    whoosh(5.69,.48,837,153,.38)
    whoosh(13.72,.44,288,1206,.28)
    whoosh(23.7,.44,962,175,.32)
    whoosh(31.42,.72,112,838,.37)
    whoosh(41.58,.57,145,1013,.43)
    whoosh(49.63,.81,1115,102,.35)
    whoosh(55.58,.58,214,713,.23)
    # Arcade confirmations, tactical selection, countdown and trophy.
    for at, notes, style in [
        (.09,[74,78,81,86],'chip'), (2,[69,74,78,81,86],'bell'),
        (6,[66,71,74],'chip'), (14,[69,74,78],'bell'),
        (18,[69,73],'chip'), (20,[74,78],'chip'), (24,[71,67,64],'chip'),
        (42,[69,74,78,81,86],'bell'), (56,[78,81],'bell'), (62.42,[74,81,86],'bell')
    ]:
        for i,key in enumerate(notes):
            note(stings,at+i*.072,key,6 if style=='bell' else 1.43,style,.32 if at<50 else .19,
                 -.42+.84*i/(len(notes)-1))
    for i,key in enumerate([64,69,73]):
        note(stings,31.25+i*.25,key,.85,'chip',.203)


def room(x):
    # Independent early reflections in each channel and a short diffuse tail.
    t = timeline(.94)
    y = np.zeros_like(x)
    for side in range(2):
        impulse = air(t,235,5100)*np.exp(-8.2*t)*np.clip((t-.013)*190,0,1)
        impulse *= .74 / np.linalg.norm(impulse)
        impulse[round((.019+.008*side)*SR)] += .46
        impulse[round((.053-.011*side)*SR)] -= .34
        y[:,side] = signal.oaconvolve(x[:,side],impulse.astype(np.float32))[:N]
    return filtered(y,210,5750)


def lufs(x):
    # BS.1770 K weighting for 48 kHz, 400 ms blocks with 75% overlap.
    k = signal.lfilter([1.53512486,-2.69169619,1.19839281],[1,-1.69065929,.73248077],x,axis=0)
    k = signal.lfilter([1,-2,1],[1,-1.99004745,.99007225],k,axis=0)
    power = (k*k).reshape(-1,SR//10,2).mean(axis=1).sum(axis=1)
    blocks = np.convolve(power,np.ones(4)*.25,mode='valid')
    active = blocks[blocks>10**((-70+.691)/10)]
    return -.691+10*np.log10(np.mean(active[active > np.mean(active)/10]))


def master(bus, target, ceiling):
    # Leave room for spoken Chinese and original game sounds.
    x = filtered(bus,34,16900)
    x -= .225*filtered(x,1080,3860,1)
    x[:240] *= np.linspace(0,1,240)[:,None]
    x[-24000:] *= np.cos(np.linspace(0,np.pi/2,24000)[:,None])**2
    x *= 10**((target-lufs(x))/20)
    limit = 10**(ceiling/20)
    peak = maximum_filter1d(np.abs(x).max(axis=1),size=2401,origin=900,mode='nearest')
    reduction = np.minimum(1,limit/np.maximum(peak,1.e-10))
    x *= uniform_filter1d(reduction,480,mode='nearest')[:,None]
    return x


def save(name,x):
    assert x.shape==(N,2) and np.isfinite(x).all() and abs(x).max()<1
    dither = RNG.random(x.shape)-RNG.random(x.shape)
    data = np.rint(x*(2**23-1)+dither).astype('<i4').view('uint8').reshape(-1,4)
    with wave.open(str(OUT / name),'wb') as out:
        out.setparams((2,3,SR,N,'NONE',''))
        out.writeframes(data[:,:3].tobytes())
    print(f'{name}: {lufs(x):.2f} LUFS-I, {20*np.log10(np.abs(x).max()):.2f} dBFS peak')


def main():
    OUT.mkdir(exist_ok=True,parents=True)
    assert len(SCORE)*16*STEP*SR == N
    for bar,(symbol,phrase) in enumerate(SCORE):
        start = bar*16*STEP
        kit(bar,start)
        backing(bar,start,symbol)
        melody(bar,start,phrase)
    effects()
    # A quiet dotted-eighth return, mirrored in stereo.
    delay = round(3*STEP*SR)
    lead[delay:] += .12*lead[:-delay,::-1]
    rhythm[:] *= duck[:,None]
    bass[:] *= duck[:,None]
    space = room(.11*rhythm+.18*lead+.073*drums)
    mix = drums + bass + rhythm + lead + space
    save('music.wav',master(mix,-17.8,-2.7))
    save('stings.wav',master(stings+.16*room(stings),-22.0,-5.5))


if __name__ == '__main__':
    main()
