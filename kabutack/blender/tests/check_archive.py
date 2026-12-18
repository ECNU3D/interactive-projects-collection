"""Decode each shot, check the rig at 60 Hz and build offline 300-frame sheets."""
import hashlib
import json
from pathlib import Path
import subprocess as sp
import sys

from PIL import Image
import numpy as np
from check_b08_arms import read_clip
from check_cast import asset

ROOT = Path(__file__).resolve().parents[2]
REVIEW = ROOT/'review'
OUT = REVIEW/'all'
SOURCE = (ROOT/'photos.js').read_text('utf-8-sig')
ROBOTS = json.loads(SOURCE.splitlines()[0].split(' = ')[1][:-1])
PHOTOS = json.loads('['+SOURCE.split('const PHOTOS = [')[1].split('];')[0].rstrip().rstrip(',')+']')
OLD = dict(b01='kabutack', b02='kuwagiro', b04='ganiran', b05='spydon', b08='cobrander')
FF = ['ffmpeg','-loglevel','error','-nostdin','-xerror','-threads','3']
ANGLES = 'front quarter right back rear left hero'.split()

def probe(file, *args):
    return json.loads(sp.check_output(['ffprobe','-v','error',*args,'-of','json',file]))

def verify_movie(path, count=300):
    info = probe(path, '-show_streams')
    v,a = info['streams'][:2]
    assert (v['codec_name'],v['r_frame_rate'],v['width'],v['height']) == (
        'h264','30/1',1280 if count==300 else 1712,960),path
    assert a['codec_name']=='aac' and a['channels']==2,path
    assert all(abs(float(x['duration'])-count/30)<.001 for x in (a,v)),path
    times = probe(path,'-select_streams','v:0','-show_entries','frame=best_effort_timestamp_time')
    pts = np.array([float(t['best_effort_timestamp_time']) for t in times['frames']])
    assert len(pts)==count and np.max(abs(pts-np.arange(count)/30))<.00001,path
    audio = np.frombuffer(sp.check_output([*FF,'-i',path,'-vn','-ar','48000','-f','f32le','-']),'<f4').reshape(-1,2)
    assert len(audio)>=count*1600 and np.all(np.mean(audio**2,axis=0)>.0001),path
    assert np.isfinite(audio).all(),path
    return float(abs(audio).max())

def film(folder, code):
    path = folder/'motion.mp4'
    peak = verify_movie(path)
    out = OUT/'frames'/(code+'.jpg')
    out.parent.mkdir(exist_ok=True,parents=True)
    raw = sp.check_output([*FF,'-y','-i',path,'-filter_threads','2','-an',
        '-vf','scale=384:288','-pix_fmt','gray','-f','rawvideo','-',
        '-an','-vf','scale=192:144:flags=lanczos,tile=15x20','-frames:v','1','-q:v','2',out])
    frames = np.frombuffer(raw,np.uint8).reshape(300,288,384)
    assert all(np.ptp(f)>55 for f in frames),path
    assert all(np.any(f!=prev) for f,prev in zip(frames[1:],frames[:-1])),path
    mean = frames.mean(axis=(1,2))
    dips = (mean[:-2]+mean[2:])/2-mean[1:-1]
    assert dips.max()<1.5,(path,dips.max(),int(dips.argmax()+2))
    with Image.open(out) as im:
        assert im.size==(192*15,144*20)
        im.verify()
    return {'frames':len(frames),'peak':round(peak,4),'drop':round(float(dips.max()),4),
            'sha256':hashlib.sha256(path.read_bytes()).hexdigest()}

def check(robot):
    code=robot['code'].lower()
    rel='' if code=='b01' else code+'/'
    folder=REVIEW/rel
    blend=('worker/' if code=='work' else rel)+OLD.get(code,code)
    for ending in ('.blend','_pair.blend'):
        assert (ROOT/'blender'/(blend+ending)).stat().st_size>1000
    modes=['normal','super']+(['extra'] if code in ('b03','b06') else [])
    for mode in [*modes,'change']:
        asset(folder/'models'/(mode+'.glb'))
    times,names,_,world,_,skin,_=read_clip(folder/'models/change.glb',split_hood=False)
    assert len(times)==601 and np.isfinite(world).all() and np.isfinite(skin).all()
    views=[f'{mode}-{a}' for mode in modes for a in ANGLES]
    for name in [*views,'pair']:
        with Image.open(folder/'stills'/(name+'.png')) as im:
            assert min(im.size)>500
            im.verify()
    for stem in ['bgm','foley']:
        a=probe(folder/(stem+'.m4a'),'-show_streams')['streams'][0]
        assert a['channels']==2 and abs(float(a['duration'])-10)<.04
    result=film(folder,code)
    primary=sum(p['path'].startswith('archive/'+code.upper()+'_') for p in PHOTOS)
    return dict(result,folder=rel,blend=blend,primary=primary,views=len(views),
                poses=len(times),bones=len(names))

def compare_reel(reel,chapters):
    """Compare every picture and both audio channels against each ten-second source."""
    def decode(path,video):
        if video:
            filters=('crop=1280:960:432:0,' if path==reel else '')+'scale=128:96'
            raw=sp.check_output([*FF,'-i',path,'-an','-filter_threads','2','-vf',filters,
                                 '-pix_fmt','gray','-f','rawvideo','-'])
            return np.frombuffer(raw,'u1').reshape(-1,96,128)
        raw=sp.check_output([*FF,'-i',path,'-vn','-ar','12000','-ac','2','-f','f32le','-'])
        return np.frombuffer(raw,'<f4').reshape(-1,2)
    s=decode(reel,True).reshape(len(chapters),300,96,128)
    a=decode(reel,False)[:len(chapters)*120000].reshape(len(chapters),120000,2)
    used=set()
    for i,ch in enumerate(chapters):
        code=ch['tags']['title'].split()[0].lower()
        assert code not in used and code not in OLD
        used.add(code)
        file=REVIEW/code/'motion.mp4'
        d=abs(s[i].astype('f')-decode(file,True)).mean(axis=(1,2))
        assert d.max()<1.25,(code,float(d.max()))
        src=decode(file,False)[:120000]
        corr=np.mean(a[i]*src,axis=0)/np.sqrt(np.mean(a[i]**2,axis=0)*np.mean(src**2,axis=0))
        assert min(corr)>.99,(code,corr)
        print('reel',code,'video max MAE %.3f'%d.max(),'audio correlation %.4f'%min(corr))


def publish(records):
    notes=json.loads((ROOT/'blender/cast/inspection.json').read_text('utf-8-sig'))
    assert set(notes)==set(records)
    for robot in ROBOTS:
        key=robot['code']
        records[key].update(notes[key],name=robot['name'])
    text=json.dumps(records,indent=2,ensure_ascii=False)
    (OUT/'checks.js').write_text('const AUDIT = '+text+';\n',encoding='utf8')


if __name__=='__main__':
    for p in PHOTOS:
        assert (ROOT/p['path']).is_file(),p['path']
    selection={code.upper() for code in sys.argv[1:]}
    records={}
    for robot in ROBOTS:
        code=robot['code']
        if selection and code not in selection:continue
        record=check(robot)
        records[code]=record
        print(code,record['bones'],'bones',record['views'],'stills',record['primary'],'photos',
              record['drop'],'max local darkening',record['peak'],'audio peak',flush=True)
    if not selection:
        assert len(records)==20 and sum(r['primary'] for r in records.values())==len(PHOTOS)
        reel=OUT/'collection.mp4'
        verify_movie(reel,4500)
        chapters=probe(reel,'-show_chapters')['chapters']
        assert len(chapters)==15 and all(float(c['start_time'])==10*i for i,c in enumerate(chapters))
        compare_reel(reel,chapters)
        refined=OUT/'refined.mp4'
        verify_movie(refined,1500)
        chapters=probe(refined,'-show_chapters')['chapters']
        assert [x['tags']['title'].split()[0] for x in chapters]==['B06','B07','B09','DK','TJ']
        compare_reel(refined,chapters)
        publish(records)
    print('PASS',len(records),'films')
