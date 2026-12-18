"""Build a chaptered, frame-aligned reel from the fifteen new review clips."""
from pathlib import Path
import json
import subprocess as sp
import os
import re

ROOT = Path(__file__).resolve().parents[1]
WORK = ROOT / 'blender/work'
DEST = ROOT / 'review/all'
BATCH = re.search(r"const batch='([^']+)'", (DEST/'gallery.js').read_text('utf8')).group(1).split()
ROBOTS = json.loads((ROOT / 'photos.js').read_text('utf-8-sig').splitlines()[0].split(' = ')[1][:-1])
KINDS = ['车轮与超级变形','腹舱与超级变形','鲨首与超级变形','飞行与合体','展翼致意','记分与换装',
         '工程机变形','鲨形变换','驻车与滚动','敬礼与引导','展开与合围','巡检与举铲','合体演示','飞行演示','触腕演示']
HEADER = """[Script Info]
ScriptType: v4.00+
PlayResX: 1712
PlayResY: 960
WrapStyle: 2
YCbCr Matrix: TV.709
[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Panel,Microsoft YaHei,30,&H00FFFFFF,&H00FFFFFF,&H00000000,&H00000000,0,0,0,0,100,100,0,0,1,0,0,7,0,0,0,1
[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
def stamp(s):
    n = round(s * 100)
    return f"0:{n//6000:02}:{n//100%60:02}.{n%100:02}"

REFINED = 'B06 B07 B09 DK TJ'.split()

def labels(batch):
    events = [HEADER]
    metadata = [';FFMETADATA1', 'title=铁甲小宝 · 变形与动作集']
    files = []
    white, soft, ice, yellow, rail = 'F7FAFF','98B3CD','6BE4EA','FFCC58','354961'
    def emit(start, end, x, y, color, args, data, layer=1):
        bgr = color[4:6]+color[2:4]+color[:2]
        style = r'{\pos(%d,%d)\1c&H%s&%s}' % (x,y,bgr,args)
        events.append(f'Dialogue: {layer},{stamp(start)},{stamp(end)},Panel,,0,0,0,,{style}{data}\n')
    def bar(start, end, x, y, w, h, color, args='', layer=0):
        emit(start,end,x,y,color,r'\p1'+args,f'm 0 0 l {w} 0 {w} {h} 0 {h}',layer)
    def title(a,b,x,y,txt,size,color=white,bold=True):
        emit(a,b,x,y,color,rf'\fs{size}\b{int(bold)}',txt)
    for n,code in enumerate(batch):
        kind = KINDS[BATCH.index(code)]
        robot = next(r for r in ROBOTS if r['code']==code)
        name = robot['name']
        folder = ROOT/'review'/code.lower()
        files.append("file '"+(folder/'motion.mp4').as_posix()+"'\nduration 10")
        phases = json.loads((folder/'models/chapters.js').read_text('utf-8-sig').split('=',1)[1].strip().rstrip(';'))
        a,b = n*10,(n+1)*10
        metadata.extend(['[CHAPTER]','TIMEBASE=1/1000',f'START={a*1000}',f'END={b*1000}',f'title={code}  {name} · {kind}'])
        space = 345 // len(batch)
        for i in range(len(batch)):
            bar(a,b,48+i*space,64,space-6,6,yellow if n==i else ice if i<n else rail)
        title(a,b,46,97,'铁甲小宝',34)
        title(a,b,258,101,f'{n+1:02}  /  {len(batch):02}',27,soft)
        title(a,b,46,316,code,35,ice)
        title(a,b,44,369,name,66 if len(name)<6 else 60)
        title(a,b,48,464,kind,34,soft,False)
        bar(a,b,48,720,336,2,rail)
        for i,(t,caption) in enumerate(phases):
            end = phases[i+1][0] if i+1<len(phases) else 10
            title(a+t,a+end,48,764,f'动作    {i+1:02}  /  {len(phases):02}',24,soft)
            title(a+t,a+end,46,811,caption,42)
        bar(a,b,48,891,336,6,rail)
        bar(a,b,48,891,336,6,yellow,r'\fscx0\t(0,10000,\fscx100)',1)
    (WORK/'panel.ass').write_text(''.join(events),encoding='utf8')
    (WORK/'contents.txt').write_text('\n'.join(metadata)+'\n',encoding='utf8')
    (WORK/'films.ffconcat').write_text('\n'.join(files)+'\n',encoding='utf8')

def compile_reel(batch,stem):
    os.chdir(ROOT)
    WORK.mkdir(parents=True, exist_ok=True)
    labels(batch)
    # Decode separately to respect AAC priming and stop padding across chapter cuts.
    ffmpeg = ['ffmpeg','-loglevel','error','-y','-nostdin']
    pcm = WORK/'reel.pcm'
    with pcm.open('wb') as stream:
        for code in batch:
            audio = sp.check_output([*ffmpeg,'-i',f'review/{code.lower()}/motion.mp4','-vn',
                                     '-ar','48000','-ac','2','-f','s16le','-'])
            assert len(audio) >= 480000*4, code
            stream.write(audio[:480000*4])
    out = WORK/'collection.mp4'
    sp.run([*ffmpeg,'-f','concat','-safe','0','-i',WORK/'films.ffconcat',
            '-f','s16le','-ar','48000','-ac','2','-i',pcm,'-f','ffmetadata','-i',WORK/'contents.txt',
            '-map','0:v:0','-map','1:a:0','-map_metadata','2','-map_chapters','2',
            '-vf','setpts=N/(30*TB),pad=1712:960:432:0:color=0x102338,ass=blender/work/panel.ass',
            '-c:v','libx264','-threads','8','-crf','16','-pix_fmt','yuv420p','-preset','fast',
            '-force_key_frames','expr:gte(t,n_forced*10)','-colorspace','bt709','-color_primaries','bt709',
            '-color_trc','bt709','-c:a','aac','-b:a','224k','-movflags','+faststart',out],check=True)
    data = json.loads(sp.check_output(['ffprobe','-loglevel','error','-show_streams','-show_chapters','-of','json',out]))
    video,audio = data['streams'][:2]
    assert int(video['nb_frames'])==len(batch)*300 and float(audio['duration'])==len(batch)*10
    assert len(data['chapters'])==len(batch)
    out.replace(DEST/(stem+'.mp4'))
    print(len(batch),'chapters,',video['nb_frames'],'frames,',audio['duration'],'seconds')
    if batch==REFINED:
        sp.run([*ffmpeg,'-i',DEST/'refined.mp4','-vf',
                "select='eq(mod(n,300),295)',crop=840:960:652:0,scale=300:-2,tile=5x1:padding=3:color=white",
                '-frames:v','1','-q:v','2',DEST/'refined.jpg'],check=True)
        return
    sp.run([*ffmpeg,'-i',DEST/'collection.mp4','-vf',
            "select='eq(mod(n,300),286)',crop=1280:960:432:0,scale=320:240:flags=lanczos,tile=5x3:padding=3:color=white",
            '-frames:v','1','-q:v','2',DEST/'poster.jpg'],check=True)


if __name__=='__main__':
    compile_reel(REFINED,'refined')
    compile_reel(BATCH,'collection')
