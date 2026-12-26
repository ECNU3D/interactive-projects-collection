# 按配音时长排时间线：python video/plan.py，输出 .cache/video/plan.json（录制清单）和 timeline.json（剪辑清单）
import json,subprocess,re
W='.cache/video/';S=json.load(open('video/script.json',encoding='utf8'))
dur=lambda f:float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',f]))
# 每句解说用哪些镜头：(镜头, 占比, 从第几秒开始)
V={'s01_1':[('glide1',1,.6),('fight0',.9,.3)],'s01_2':[('snowrun',1,0),('phone',1,.4)],'s02_1':[('town7',1,.8),('hotair',1,1.6)],
's03_1':'world1','s03_2':[('land1',2.7,.3),('land2',.95,.3),('land3',.85,.3),('land4',1.1,.3)],
's04_1':'town1','s04_2':'street','s04_3':'quest','s04_4':[('mapui',1,.4)],'s05_1':'secret','s05_2':'secret','s05_3':'inn',
's06_1':'climb','s06_2':'climb','s07_1':'takeoff','s07_2':'updraft','s08_1':'swim','s08_2':'swim','s09_1':'rings','s09_2':'rings',
's10_1':[('daynight',1.9,0),('storm',1,1.2)],'s10_2':'storm','s10_3':'snownight','s11_1':'ignite','s11_2':'spread','s12_1':'hotair','s12_2':'thorns',
's13_1':[('tree',1.15,0),('throwpot',1,0)],'s13_2':'boulder','s13_3':'plate','s14_1':'combo','s14_2':'dodge','s14_3':'shield',
's15_1':'sneak','s15_2':'nightcamp','s15_3':'clearcamp','s16_1':'chief','s16_2':'chief','s17_1':'dungeon','s17_2':[('beam',1.2,1),('slide',1,.3)],
's17_3':[('star',1.25,0),('icemirror',1,.3)],'s17_4':'timed','s18_1':'rockspirit','s18_2':[('rockspirit',.7,0),('ringspirit',1,.2),('wisp',1.25,1)],'s18_3':'wisp',
's19_1':'gather','s19_2':[('cook',1,.4)],'s20_1':'bridge','s20_2':[('summon',1,.5)],'s20_3':[('boss2',1,1),('boss4',1,1),('boss7',1,1)],
's21_1':'rank','s21_2':'town2','s21_3':'town2','s22_1':'phone','s23_1':'ending','s23_2':'ending'}
t=0;clips=[];voice=[];chap=[]
for n,(sid,title,ls) in enumerate(S):
    lead=1.2 if n==0 else .5 if title=='开场' else 1.55
    if title!='开场' and title!='结尾':chap.append([round(t+.15,3),title])
    for k,text in enumerate(ls):
        i=f'{sid}_{k+1}';d=dur(W+f'voice/{i}.wav');pre=lead if k==0 else 0;last=k==len(ls)-1
        tail=5.5 if last and n==len(S)-1 else (.15 if last else .32);span=pre+d+tail
        voice.append([i,round(t+pre,3),round(d,3),text]);v=V[i];v=[(v,1,0)] if isinstance(v,str) else v;tot=sum(x[1] for x in v)
        for q,w,f in v:
            L=span*w/tot
            if clips and clips[-1]['shot']==q:clips[-1]['sec']+=L
            else:clips.append({'shot':q,'from':f,'sec':L})
        t+=span
# 对齐到帧
pos=0;acc=0
for n,c in enumerate(clips):
    acc+=c['sec'];e=round(acc*30);c['frames']=e-pos;c['start']=pos/30;pos=e;c['sec']=c['frames']/30;c['id']=f"{n:02d}-{c['shot']}";c['phone']=c['shot']=='phone'
json.dump(clips,open(W+'plan.json','w'),indent=1);json.dump({'clips':clips,'voice':voice,'chapters':chap,'total':pos/30},open(W+'timeline.json','w',encoding='utf8'),ensure_ascii=False,indent=1)
print(len(clips),'个镜头，总长',round(pos/30,1),'秒；最长',max((round(c['sec'],1),c['shot']) for c in clips))
