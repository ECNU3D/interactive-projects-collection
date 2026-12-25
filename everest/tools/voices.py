"""Record every line in src/lines.js with the local Qwen3-TTS.
Six voices were designed once (.cache/voice/design.json); each person's lines are
then spoken with that voice. Run:  python tools/voices.py [who ...]
Raw wavs stay in .cache/voice/<who>, trimmed and levelled copies go to assets/voice."""
import json,subprocess,sys,shutil,hashlib
from pathlib import Path
R=Path(__file__).resolve().parents[1];C=R/'.cache/voice'
PY='C:/Users/shang/zheyu/minimax h3/audio/env-tts/Scripts/python.exe';RUN='C:/Users/shang/.claude/skills/local-qwen3-tts/scripts/run_tts.py'
FF='C:/Users/shang/zheyu/视频克隆/tools/ffmpeg/bin/ffmpeg.exe'
lines=json.loads(subprocess.run(['node','--input-type=module','-e',"import {script} from './src/lines.js';console.log(JSON.stringify(script()))"],cwd=R,capture_output=True,check=True).stdout.decode('utf-8'))
base=json.loads((C/'design.json').read_text('utf-8'));people=[j['id'] for j in base['design']['jobs']];only=[a for a in sys.argv[1:] if a in people] or people
out=R/'assets/voice';out.mkdir(parents=True,exist_ok=True)
for w in only:
    mine=[l for l in lines if l['who']==w];tag=hashlib.sha256(json.dumps(mine,ensure_ascii=False).encode()).hexdigest()[:8];run=C/f'{w}-{tag}'
    cfg=C/f'{w}-{tag}.json'
    job=next(j for j in base['design']['jobs'] if j['id']==w)
    cfg.write_text(json.dumps({'reference_audio':str(C/'design/design'/f'{w}.wav'),'design':{'text':base['design']['text'],'jobs':[job]},'clone':{'reference_id':w,'jobs':[{'id':l['id'],'seed':6100+i,'text':l['text']} for i,l in enumerate(mine)]}},ensure_ascii=False,indent=1),'utf-8')
    if not all((run/'clone'/f"{l['id']}.wav").exists() for l in mine):
        r=subprocess.run([PY,RUN,'--config',str(cfg),'--run-dir',str(run),'--stage','clone']);
        if r.returncode:sys.exit(f'{w}: failed')
    for l in mine:
        cut='silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.04,areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.12,areverse,loudnorm=I=-18:TP=-2:LRA=9,aresample=24000'
        subprocess.run([FF,'-y','-loglevel','error','-i',str(run/'clone'/f"{l['id']}.wav"),'-af',cut,'-ac','1','-c:a','libmp3lame','-b:a','48k',str(out/f"{l['id']}.mp3")],check=True)
    print(w,len(mine),'lines',flush=True)
