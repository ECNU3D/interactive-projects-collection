# 按配音时长排时间线，镜头切换对齐配乐拍点：python -X utf8 video/mecha/plan.py
import json,subprocess
W='.cache/mecha/';S=json.load(open('video/mecha/script.json',encoding='utf8'))
dur=lambda f:float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',f]))
BEAT=60/170;PH=.343   # Exhilarate 每分钟 170 拍，第一拍在 0.343 秒
# 每句解说：(句前留白, 句后留白, [(镜头, 秒数；None 表示占满剩余时间, 从第几秒开始)...], 这一段最短多少秒)
boss=lambda l,f0=1.0:(.45,.35,[(f'form{l}',None,f0),(f'foe{l}',1.9,.2)])
V={'s01_1':(.9,.2,[('combo7',None,.5),('ult5',1.41,.9),('combo2',1.41,.6),('ult6',1.41,.9)]),
's01_2':(0,.3,[(f'pose{l}',None,.1) for l in range(1,8)]),
's02_1':(.2,.35,[('form1',None,0)]),
's03_1':(.3,.4,[('combo4',2.1,.5),('parry',None,.1)]),'s03_2':(0,1.0,[('base',None,.2)]),
's04_1':(.45,.3,[('pose1',None,.8),('foe1',1.9,.2)]),'s04_2':(0,1.2,[('duel1',None,.2)]),'s04_3':(0,.9,[('combo1',None,1),('ult1',4.2,.3)],6.3),
's05_1':boss(2),'s05_2':(0,1.2,[('duel2',None,.2)]),'s05_3':(0,.9,[('combo2',None,2.4),('ult2',4.2,.3)],6.3),
's06_1':boss(3),'s06_2':(0,1.2,[('duel3',None,.2)]),'s06_3':(0,.9,[('combo3',None,1),('ult3',4.2,.3)],6.3),
's07_1':boss(4),'s07_2':(0,1.2,[('duel4',None,.2)]),'s07_3':(0,5.0,[('phase',None,.2),('ult4',4.24,.3)]),
's08_1':boss(5),'s08_2':(0,1.2,[('duel5',None,.2)]),'s08_3':(0,.9,[('combo5',None,1),('ult5',4.2,.3)],6.3),
's09_1':(.45,3.2,[('form6',None,1.0),('foe6',1.9,.2),('duel6',2.9,.3)]),'s09_2':(0,3.9,[('stun',None,.1),('ult6',3.9,.3)]),
's10_1':boss(7),'s10_2':(0,1.2,[('duel7',None,.2)]),'s10_3':(0,.9,[('combo7',None,2.2),('ult7',4.2,.3)],6.3),'s10_4':(.2,.9,[('heart',None,0)]),
's11_1':(.4,.3,[('combo3',None,2),('combo6',None,1),('combo5',None,2),('combo1',None,2.4)]),'s11_2':(0,4.6,[('final',None,.1)])}
t=0;clips=[];voice=[];chap=[]
snap=lambda x:PH+round((x-PH)/BEAT)*BEAT
for sid,title,ls in S:
    chap.append([round(t+.1,3),title])
    if sid=='s09':BEAT=60/128;PH=t   # 从第六层起换成第二首曲子，按它的拍速
    for k,text in enumerate(ls):
        i=f'{sid}_{k+1}';d=dur(W+f'voice/{i}.wav');a,b,v,*m=V[i];b=max(b,(m[0] if m else 0)-d-a);voice.append([i,round(t+a,3),round(d,3),text]);end=snap(t+a+d+b) if i!='s11_2' else t+a+d+b
        fixed=sum(x[1] or 0 for x in v);free=sum(x[1] is None for x in v);rest=(end-t-fixed)/free;assert rest>.45,(i,rest)
        p=t
        for n,(q,s,f) in enumerate(v):
            e=end if n==len(v)-1 else snap(p+(s or rest));clips.append({'shot':q,'from':f,'a':p,'b':e});p=e
        t=end
for n,c in enumerate(clips):
    x,y=round(c.pop('a')*30),round(c.pop('b')*30);c.update(frames=y-x,start=x/30,sec=(y-x)/30,id=f"{n:02d}-{c['shot']}")
json.dump(clips,open(W+'plan.json','w'),indent=1);json.dump({'clips':clips,'voice':voice,'chapters':chap,'total':round(t*30)/30},open(W+'timeline.json','w',encoding='utf8'),ensure_ascii=False,indent=1)
print(len(clips),'个镜头，总长',round(t,1),'秒');print([(c['shot'],round(c['sec'],1)) for c in clips]);print([(x[0],x[1]) for x in chap])
