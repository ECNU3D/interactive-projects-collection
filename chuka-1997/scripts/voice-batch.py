"""Local season voice render, batched inference in the verified Qwen3-TTS environment.
Uses only synthetic reference takes from episode one and the new VoiceDesign run.
Run with the same Python executable as local-qwen3-tts after season-lines.cjs.
"""
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import os, sys, json, hashlib, time, subprocess, random, math
from urllib.request import urlopen
from urllib.error import URLError
root=Path(__file__).resolve().parents[1]
base=root/'.cache/season/tts'
inputs=base/'lines.json'
dest=root/'season/voice'
modeldir=Path(os.environ.get('QWEN_TTS_MODEL_DIR','models/qwen-base'))
assert (modeldir/'snapshot-verified.json').exists()
read=lambda p:json.loads(p.read_text('utf-8-sig'))
rows=read(inputs)
reference=base/'references/design'
def hashfile(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def write(p,data):p.write_text(json.dumps(data,ensure_ascii=False,indent=1),'utf-8')
def gpu():
 for port in [8188,8190]:
  try:
   with urlopen('http://127.0.0.1:%d/queue'%port,timeout=2) as r:state=json.load(r)
   if state.get('queue_running') or state.get('queue_pending'):return False
  except (URLError,TimeoutError,OSError):pass
 return int(subprocess.check_output(['nvidia-smi','--query-gpu=memory.free','--format=csv,noheader,nounits']).splitlines()[0])>8200
if not gpu():raise SystemExit('GPU busy')
os.environ.update(TORCHDYNAMO_DISABLE='1',HF_HUB_OFFLINE='1',TRANSFORMERS_OFFLINE='1',TOKENIZERS_PARALLELISM='false')
import numpy as np, torch, soundfile as sf
from qwen_tts import Qwen3TTSModel
torch.set_num_threads(6)
assert torch.cuda.is_available()
run=base/('voices-'+hashfile(inputs)[:10])
run.mkdir(exist_ok=True)
dest.mkdir(parents=True,exist_ok=True)
voices={}
for role in sorted({r['voice'] for r in rows}):
 old={'li':'li','ling':'ling','mao':'young','shao':'shao'}.get(role)
 cfg=read(root/'.cache/ep01/tts'/(old+'.json') if old else base/'design.json')
 wav=root/'.cache/ep01/tts'/(old+'-v1')/'design'/(cfg['clone']['reference_id']+'.wav') if old else reference/(role+'.wav')
 if role in {'old','si','ji'}:
  cfg=read(base/'retakes.json')
  wav=base/'second/design'/(role+'.wav')
 d=run/role
 d.mkdir(exist_ok=True)
 voices[role]=(wav,cfg['design']['text'])
 write(d/'inputs.json',{'model':str(modeldir),'reference':str(wav),'referenceSha256':hashfile(wav),'referenceText':cfg['design']['text'],'jobs':[r for r in rows if r['voice']==role]})
def archive(r,wav,sr,batch):
 key=r['id']
 folder=run/r['voice']
 src=folder/(key+'.wav')
 duration=len(wav)/sr
 if not np.isfinite(wav).all() or duration<0.65 or max(abs(wav))<0.01:raise ValueError(key)
 sf.write(src,wav,sr)
 target=dest/(key+'.mp3')
 args=['ffmpeg','-hide_banner','-loglevel','error','-nostdin','-y','-i',str(src),'-af','loudnorm=I=-18.5:TP=-2:LRA=8','-ar','24000','-ac','1','-b:a','96k','-map_metadata','-1',str(target)]
 subprocess.run(args,check=True)
 record=dict(**r,duration=round(duration,3),sha256=hashfile(target),wavSha256=hashfile(src),batch=batch)
 write(folder/(key+'.json'),record)
 return record
def record(r):
 f=run/r['voice']/(r['id']+'.json')
 d=dest/(r['id']+'.mp3')
 if f.exists() and d.exists():
  info=read(f)
  if info['sha256']==hashfile(d) and all(info.get(k)==v for k,v in r.items()):return info
def synthesize(todo):
 model=Qwen3TTSModel.from_pretrained(str(modeldir),device_map='cuda:0',dtype=torch.bfloat16,attn_implementation='sdpa')
 prompts={}
 pending=[]
 todo.sort(key=lambda r:(len(r['said']),r['voice']))
 def gen(chunk):
  sample=chunk[0]['seed']
  random.seed(sample); np.random.seed(sample);torch.manual_seed(sample);torch.cuda.manual_seed_all(sample)
  texts=[r['said'] for r in chunk]
  for r in chunk:
   v=r['voice']
   if v not in prompts:
    file,s=voices[v]
    prompts[v]=model.create_voice_clone_prompt(ref_audio=str(file),ref_text=s,x_vector_only_mode=False)[0]
  params=[prompts[r['voice']] for r in chunk]
  return model.generate_voice_clone(text=texts,language='Chinese',voice_clone_prompt=params,max_new_tokens=round(max(map(len,texts))*4.4+30))
 size=int(os.getenv('TTS_BATCH','18'))
 with ThreadPoolExecutor(4) as pool:
  while todo:
   chunk=todo[:size];t=time.time()
   try:
    with torch.inference_mode():waves,sr=gen(chunk)
   except torch.cuda.OutOfMemoryError:
    if size<4:raise
    size//=2;torch.cuda.empty_cache();print('resize',size,flush=True);continue
   assert len(waves)==len(chunk)
   info=[r['id'] for r in chunk]
   for r,w in zip(chunk,waves):pending.append(pool.submit(archive,r,w,sr,info))
   todo=todo[len(chunk):]
   print('DONE',len(rows)-len(todo),'took',round(time.time()-t,2),'s',round(torch.cuda.max_memory_allocated()/1e9,1),'GB','dur',[round(len(w)/sr,1) for w in waves],flush=True)
  for job in pending:job.result()
todo=[r for r in rows if not record(r)]
if todo:synthesize(todo)
allrows=[record(r) for r in rows]
assert all(allrows)
write(dest/'manifest.json',{'model':'Qwen3-TTS Base · local','voices':len(voices),'items':allrows})
print('COMPLETE',len(rows),flush=True)
