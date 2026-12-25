"""Compare selected source frames with the render at matched elapsed time, without copying footage."""
import csv, json, subprocess
from pathlib import Path
import numpy as np
import cv2
root=Path(__file__).resolve().parents[1]
scenes=[
 ('登山杖回摆','north','BV1Y54y167Um',17.8,29,4,'央视频','看画面中间、离镜头较近队员背包右下方的杖身。侧后方拍摄，只提取倾角变化节奏，右侧是第一人称。'),
 ('握杖姿态','north','BV1Y54y167Um',26.04,35,0,'央视频','营地合影有镜头推拉。只比手套包覆和杖身角度，五指来自传感手套的握把动作，经过幅度约束。'),
 ('风口飞雪','north','BV1cp4y1X7e2',178.55,42,8.5,'红星视频','对照前景岩石、后方队员和天空的明暗层次。实拍队员沿绳移动，游戏此处仍在使用登山杖。'),
 ('碎裂雪沿','extra','BV1m84y1h75K',66.03,52,13.6,'山竹和西康','观察雪盖下的蓝冰、边缘的缺口和背光层。两台相机的高度、朝向不同。'),
 ('横梯脚下','extra','BV1m84y1h75K',137.35,54,17.35,'山竹和西康','实拍横梯下的暗缝和梯档是参照物。游戏裂隙较长，两侧设有保护绳。'),
 ('绳扣送进','extra','BV1Pp4y1g7Te',24.8,50,16.25,'火星人1988','实拍在希拉里台阶，游戏在昆布。只对照手套送扣、停顿和换手的次序。')]
def times(file):
    data=subprocess.check_output(['ffprobe','-v','error','-select_streams','v:0','-show_entries','frame=best_effort_timestamp_time','-of','csv=p=0',str(file)])
    return np.array([float(line.split(',')[0]) for line in data.decode().splitlines() if line and line[0].isdigit()])
def stats(file,ids):
    cap=cv2.VideoCapture(str(file))
    prev=None
    out={}
    for k in range(max(ids)+1):
        if not cap.grab(): raise ValueError(file)
        if k not in ids:continue
        ok,bgr=cap.retrieve()
        if not ok:raise ValueError(k)
        gray=cv2.cvtColor(cv2.resize(bgr,(320,180),interpolation=cv2.INTER_AREA),cv2.COLOR_BGR2GRAY)[27:153,32:288]
        out[k]=[*np.percentile(gray,[10,50,90]).round(2),round(cv2.absdiff(gray,prev).mean(),3) if prev is not None else '']
        prev=gray
    cap.release()
    return out
video=root/'preview/everest-v09.mp4'
game=stats(video,set(range(480)))
manifest=[]
with (root/'research/frames-v09.csv').open('w',encoding='utf-8-sig',newline='') as fh:
    writer=csv.writer(fh)
    writer.writerow(['scene','source','source_frame','source_pts','game_frame','game_pts','src_p10','src_p50','src_p90','src_delta','game_p10','game_p50','game_p90','game_delta'])
    for name,folder,bv,start,count,render,author,note in scenes:
        path=root/'.cache'/folder/'videos'/(bv+'.mp4')
        ts=times(path)
        first=int(np.argmin(abs(ts-start)))
        ids=range(first,first+count)
        src=stats(path,ids)
        frames=[]
        for i in ids:
            frame=round((render+ts[i]-ts[first])*24)
            writer.writerow([name,bv,i,ts[i],frame,round(frame/24,6),*src[i],*game[frame]])
            frames.append([i,ts[i],frame])
        manifest.append(dict(name=name,path='../'+path.relative_to(root).as_posix(),author=author,bv=bv,note=note,frames=frames))
        for arr in [src.values(),[game[f] for _,_,f in frames]]:
            print(name,np.mean([x[:3] for x in arr],axis=0).round(1),round(np.mean([x[3] for x in arr if x[3]!='']),2))
(root/'preview/windows.js').write_text('const windows09='+json.dumps(manifest,ensure_ascii=False)+'\n',encoding='utf8')
