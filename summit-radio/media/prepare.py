# Turns raw pictures, recordings and the serif font into what the page loads.
import glob, json, os, re, subprocess, sys, wave
from PIL import Image
os.makedirs('assets/img', exist_ok=True); os.makedirs('assets/sound', exist_ok=True)
SIZE = {'title-tall': (900, 82), 'title-wide': (1536, 80), 'saved': (900, 78), 'lost': (900, 78), 'chen': (320, 82), 'lin': (320, 82), 'he': (320, 82)}
for n, (w, q) in SIZE.items():
    p = f'media/raw/{n}.png'
    if os.path.exists(p):
        im = Image.open(p).convert('RGB'); im = im.crop((60, 40, im.width - 60, im.height - 80)) if w == 320 else im; im.resize((w, round(im.height * w / im.width)), Image.LANCZOS).save(f'assets/img/{n}.webp', quality=q, method=6)
text = set(''.join(open(p, encoding='utf-8').read() for p in glob.glob('src/*.js') + ['src/index.html'])) | set(map(chr, range(32, 127)))
open('media/raw/chars.txt', 'w', encoding='utf-8').write(''.join(sorted(text)))
subprocess.run([sys.executable, '-m', 'fontTools.subset', 'C:/Windows/Fonts/NotoSerifSC-VF.ttf', '--text-file=media/raw/chars.txt', '--flavor=woff2', '--output-file=assets/img/serif.woff2'], check=True)
clips = {}
for who in ['chen', 'lin', 'he', 'gama', 'met', 'narr']:
    conf = json.load(open(f'media/tts/{who}.json', encoding='utf-8')); rate = 24000; strip = b''; at = {}
    jobs = [(who, j['id']) for j in conf['clone']['jobs']]
    if os.path.exists(f'media/tts/{who}-b.json'): jobs += [(who + '-b', j['id']) for j in json.load(open(f'media/tts/{who}-b.json', encoding='utf-8'))['clone']['jobs']]
    for d, i in jobs:
        f = f"media/tts/{d}/clone/{i}.wav"
        if not os.path.exists(f): print('missing', f); continue
        # Trim silence, even out loudness.
        raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-af', 'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,loudnorm=I=-18:TP=-2', '-ac', '1', '-ar', str(rate), '-f', 's16le', '-'], capture_output=True, check=True).stdout
        raw = raw[:rate * 2 * 14]; at[i] = [round(len(strip) / 2 / rate, 3), round(len(raw) / 2 / rate, 3)]; strip += raw + b'\0' * int(rate * .16) * 2
    clips[who] = {'file': who + '.mp3', 'at': at}
    if strip: subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(rate), '-ac', '1', '-i', '-', '-b:a', '32k', f'assets/sound/{who}.mp3'], input=strip, check=True)
json.dump(clips, open('src/clips.json', 'w'), indent=0)
for f in glob.glob('assets/*/*'): print(f, os.path.getsize(f) // 1024, 'KB')
