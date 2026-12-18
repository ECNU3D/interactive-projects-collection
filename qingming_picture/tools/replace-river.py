"""Splice only the two ranges containing river shots in the existing Bilibili master."""
import os
import json
import subprocess as sp
from pathlib import Path

os.chdir(Path(__file__).resolve().parents[1] / 'test-results' / 'release')
old = 'qingming-bilibili.mp4'
new = 'qingming-bilibili-stable.mp4'
work = Path('stable')
total = 4155


def run(*args):
    return sp.run(['ffmpeg','-nostdin','-loglevel','error','-xerror','-y',*map(str,args)],
                  check=True,stdout=sp.PIPE).stdout


def probe(file):
    cmd = ['ffprobe','-v','error','-show_streams','-of','json',str(file)]
    return json.loads(sp.check_output(cmd))['streams']


def concat_list(file, names):
    file.write_text(''.join("file '%s.mp4'\n" % name for name in names),encoding='ascii')
    return ['-f','concat','-safe',0,'-i',file]


def copy_original(name, start, end):
    # Both ranges start on IDR frames in the original master.
    path = work / (name+'.mp4')
    run('-ss','%.6f'%(start/30),'-i',old,'-map','0:v:0','-frames:v',end-start,'-c:v','copy',path)
    assert int(probe(path)[0]['nb_frames']) == end-start


def replace(name, source, start, count, fade=False):
    path = work / (name+'.mp4')
    assert sum(int(probe(work/(i+'.mp4'))[0]['nb_frames']) for i in source) == count
    inputs = concat_list(work/(name+'.txt'),source)
    chain = ['settb=1/30','setpts=N']
    if fade:
        chain.append('fade=t=out:st=11.26:d=0.53')
    # Render overlays at absolute program time. Preserve the original ASS, including the CTA.
    chain.extend(['setpts=N+'+str(start),'ass=stable/river.ass','setpts=N'])
    run(*inputs,'-vf',','.join(chain),'-an','-frames:v',count,
        '-c:v','h264_nvenc','-preset','p6','-tune','hq','-rc','vbr','-cq',16,
        '-b:v','15M','-maxrate','28M','-bufsize','48M','-g',60,'-bf',3,
        '-spatial-aq',1,'-temporal-aq',1,'-pix_fmt','yuv420p','-colorspace','bt709',
        '-color_primaries','bt709','-color_trc','bt709','-video_track_timescale',15360,path)
    assert int(probe(path)[0]['nb_frames']) == count


def audio_hash(path):
    return run('-i',path,'-map','0:a','-c:a','copy','-f','hash','-hash','SHA256','-').decode().strip()


def packets(path):
    cmd=['ffprobe','-v','error','-select_streams','v:0','-show_packets','-show_entries',
         'packet=pts,dts,flags','-of','json',path]
    return json.loads(sp.check_output(cmd))['packets']


def frame_hashes(path):
    data=run('-i',path,'-map','0:v','-vf',r'select=lt(n\,2726)+between(n\,3320\,3800)',
             '-fps_mode','passthrough','-f','framemd5','-')
    return [s.split(b',')[-1] for s in data.splitlines() if not s.startswith(b'#')]


if __name__ == '__main__':
    # Continue the previous caption baseline so the exit-boat button stays legible.
    subs = Path('film.ass').read_text(encoding='utf-8-sig').splitlines(keepends=True)
    for i,line in enumerate(subs):
        if line.startswith('Dialogue: 3,') and '0:01:30.87' <= line.split(',')[1] < '0:01:37.96':
            subs[i] = line.replace(r'\pos(960,945)',r'\pos(960,772)')
    (work/'river.ass').write_text(''.join(subs),encoding='utf-8-sig')
    base=packets(old)
    for i in (0,2726,3320,3801):
        assert 'K' in base[i]['flags'] and int(base[i]['pts'])==i*512
    copy_original('original-opening',0,2726)
    copy_original('original-city',3320,3801)
    replace('river',['passage','wake','arch'],2726,594)
    replace('closing',['morning','evening'],3801,354,True)
    parts=['original-opening','river','original-city','closing']
    run(*concat_list(work/'program.txt',parts),'-i',old,'-map','0:v:0','-map','1:a:0',
        '-map_metadata','1','-c','copy','-movflags','+faststart',new)
    video,audio=probe(new)
    assert int(video['nb_frames']) == total
    assert video['avg_frame_rate']=='30/1' and video['time_base']=='1/15360'
    assert float(audio['duration'])==float(video['duration'])==138.5
    assert (video['width'],video['height'],video['color_space'])==(1920,1080,'bt709')
    stream=packets(new)
    assert sorted(int(f['pts']) for f in stream)==[i*512 for i in range(total)]
    assert all(int(a['dts'])+512==int(b['dts']) for a,b in zip(stream,stream[1:]))
    assert audio_hash(new)==audio_hash(old)
    print(new,video['nb_frames'],'frames, audio',audio_hash(new),flush=True)
    hashes=frame_hashes(old)
    assert len(hashes)==3207 and hashes==frame_hashes(new)
    print('All 3207 unchanged frames match the original master.')
