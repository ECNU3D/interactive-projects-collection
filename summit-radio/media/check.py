# Compares what a recogniser hears with what was meant to be said.
import json,glob,os,re,difflib,subprocess
c=lambda s:re.sub(r'[^\w]','',s); bad=0
for f in sorted(glob.glob('.cache/asr/*--*.txt')):
    who,i=os.path.basename(f)[:-4].split('--'); w=json.load(open(f'media/tts/{who}.json',encoding='utf-8')); t=next(j['text'] for j in w['clone']['jobs'] if j['id']==i); h=open(f,encoding='utf-8').read().strip(); r=difflib.SequenceMatcher(None,c(t),c(h)).ratio(); d=float(subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',f'media/tts/{who}/clone/{i}.wav'],capture_output=True,text=True).stdout)
    if r<.75 or d>len(c(t))*.55+3: bad+=1; print(f'{who}/{i} {r:.2f} {d:.1f}s 应为「{t}」听到「{h}」')
print('可疑',bad)
