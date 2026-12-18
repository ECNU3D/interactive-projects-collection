"""Prepare the local episode soundtrack from six numbered CD tracks (FFmpeg)."""
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import subprocess, sys, json, hashlib

root=Path(__file__).resolve().parents[1]
source=Path(sys.argv[1]) if len(sys.argv)>1 else root/'.cache/ep01/bgm/FLAC'
dest=root/'ep01/bgm'
dest.mkdir(parents=True, exist_ok=True)
songs={
 '03':('vow','復讐の誓い',109), '04':('great-wall','万里の長城',95),
 '06':('mother','優しく偉大な母さん',99), '07':('restaurant','菊下楼',102),
 '08':('hope','明日への希望',94), '17':('mystery','妖艶',109)
}
def ff(path, *args):
 return subprocess.run(['ffmpeg','-nostdin','-nostats','-hide_banner','-xerror','-y','-i',str(path),'-map','0:a:0',*args],check=True,capture_output=True)
def measure(path, filt=''):
 out=ff(path,'-af',filt+'loudnorm=I=-17.5:LRA=12:TP=-1.5:print_format=json','-f','null','-').stderr
 return json.loads(out[out.rfind(b'{'):out.rfind(b'}')+1])
def prepare(n):
 name,title,nominal=songs[n]
 path=source/(n+'.flac')
 digest=ff(path,'-f','md5','-').stdout.decode().strip().split('=')[-1]
 if digest!=path.read_bytes()[26:42].hex():
  raise ValueError(f'{n} FLAC checksum failed')
 # The first second on this pressing has a low noise floor. Keep the first
 # transient and the cymbal swell on 04, then remove the gaps between tracks.
 begin,end={'03':(.91,106.8),'04':(1.23,93.15),'06':(.63,97.8),
            '07':(.91,99.7),'08':(.88,92.0),'17':(.91,107.95)}[n]
 lead=f'atrim=start={begin}:end={end},asetpts=PTS-STARTPTS,afade=in:d=0.035,afade=out:st={end-begin-.32}:d=0.32,'
 m=measure(path,lead)
 filt=lead+'loudnorm=I=-17.5:LRA=12:TP=-1.5:linear=true:measured_I={input_i}:measured_LRA={input_lra}:measured_TP={input_tp}:measured_thresh={input_thresh}:offset={target_offset}'.format(**m)
 out=dest/f'{n}-{name}.mp3'
 ff(path,'-af',filt,'-ar','44100','-ac','2','-codec:a','libmp3lame','-b:a','192k','-map_metadata','-1',
    '-metadata','title='+title,'-metadata','track='+n,'-metadata','album=中華一番！ ZACL-1047','-metadata','artist=太田美知彦',str(out))
 info=measure(out)
 dur=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',str(out)]))
 if abs(dur-(end-begin))>.12 or abs(dur-nominal)>4 or abs(float(info['input_i'])+17.5)>1 or float(info['input_tp'])>0:
  raise ValueError(f'{n} failed duration or level check')
 print(n,title,round(dur,2),info['input_i'],info['input_tp'])
 return {'track':n,'name':title,'file':out.name,'duration':round(dur,3),'integratedLUFS':float(info['input_i']),
         'truePeakDb':float(info['input_tp']),'sourcePcmMD5':digest,'sha256':hashlib.sha256(out.read_bytes()).hexdigest()}
with ThreadPoolExecutor(4) as pool:
 rows=list(pool.map(prepare,songs))
data={'disc':'ZACL-1047','catalog':'https://books.rakuten.co.jp/rb/3941873/',
      'source':'https://homeless-memory-music.tistory.com/22','tracks':rows}
(dest/'manifest.json').write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
