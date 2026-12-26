"""Two frames of every shot, near its start and just before it ends -> .cache/film/check-N.jpg; and the numbers of the finished file."""
import sys,os,subprocess,re;sys.path.insert(0,'film');sys.argv=['x','--plan']
import cut,numpy as np,cv2
c=cv2.VideoCapture('preview/summit-radio.mp4');T=[]
for q in cut.SHOTS:T+=[q['t']+min(1.6,q['len']*.4),q['t']+q['n']/30-.5]
P=[]
for t in T:c.set(cv2.CAP_PROP_POS_MSEC,t*1000);f=c.read()[1];f=cv2.resize(f,(640,360),interpolation=cv2.INTER_AREA);cv2.putText(f,'%.1f'%t,(6,20),0,.55,(0,220,255),1);P.append(f)
for k in range(0,len(P),24):
    p=P[k:k+24];p+=[np.zeros_like(P[0])]*(-len(p)%3);cv2.imwrite(f'.cache/film/check-{k//24}.jpg',np.vstack([np.hstack(p[i:i+3]) for i in range(0,len(p),3)]),[1,88])
r=subprocess.run([cut.FF,'-hide_banner','-i','preview/summit-radio.mp4','-vf','scale=320:-1,blackdetect=d=.5:pix_th=.05,freezedetect=n=.0003:d=4','-af','ebur128=peak=true','-f','null','-'],capture_output=True,text=True,encoding='utf8').stderr
print(re.findall(r'Duration: \S+',r),re.findall(r'I:\s+(\S+) LUFS',r[r.rfind('Summary'):]),re.findall(r'Peak:\s+(\S+)',r[r.rfind('Summary'):]),re.findall(r'black_start:\S+ black_end:\S+',r),re.findall(r'freeze_(?:start|duration): \S+',r))
