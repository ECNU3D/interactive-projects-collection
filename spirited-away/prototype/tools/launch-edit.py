"""Compose the launch announcement from the 30 fps takes. Paths relative to project."""
from pathlib import Path
import subprocess as sp,json,os
root=Path(__file__).resolve().parents[2]
temp=root/'.cache/launch'
out=root/'output/B站Toy上线'
os.chdir(temp)
ass=[r"""[Script Info]
ScriptType: v4.00+
PlayResX: 1920
PlayResY: 1080
WrapStyle: 2
ScaledBorderAndShadow: yes
YCbCr Matrix: TV.709

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: VO,Microsoft YaHei,57,&H00F2FBFF,&H00FFFFFF,&H11180F09,&H60100803,-1,0,0,0,100,100,1.4,0,1,3.8,2.5,5,0,0,0,1
Style: Title,KaiTi,148,&H00DEF3FF,&H00FFFFFF,&H5624190D,&H6B201406,-1,0,0,0,100,100,10,0,1,2.4,5,5,0,0,0,1
Style: Cap,Microsoft YaHei,37,&H00E8F8FF,&H00FFFFFF,&H381B150D,&H671B160D,-1,0,0,0,100,100,2,0,1,0,0,5,0,0,0,1
Style: Block,Arial,40,&H002F2518,&H00FFFFFF,&H00534D32,&H7426150A,0,0,0,0,100,100,0,0,1,0,0,7,0,0,0,1
[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text"""]
def ts(t):
    f=round(t*100)
    return '0:%02d:%02d.%02d'%(f//6000,f//100%60,f%100)
def item(a,b,style,body,l=1):
    ass.append(f'Dialogue: {l},{ts(a)},{ts(b)},{style},,0,0,0,,{body}')
def box(a,b,x,y,w,h,col,tag=''):
    item(a,b,'Block',r'{\pos(%d,%d)\fad(85,100)\p1\1c&H%s&%s}m 0 0 l %d 0 %d %d 0 %d'%(x,y,col,tag,w,w,h,h),1)
def cap(a,b,x,y,text,size=37,color='E8F8FF',tag=''):
    item(a,b,'Cap',r'{\pos(%d,%d)\fad(90,120)\fs%d\1c&H%s&%s}'%(x,y,size,color,tag)+text,2)
def flag(a,b,x,y,s,w):
    box(a,b,x,y,w,66,'352817',r'\alpha&H20&')
    box(a,b,x,y,7,66,'81D9FF')
    cap(a,b,x+w/2+3,y+32,s,34)
for a,b,s in json.loads(Path('sub.json').read_text(encoding='utf8')):
    y=968
    if 16.55<=a<41.49 or 44.8<=a<47.5:y=888
    if 10.4<=a<16.55:y=890
    if 50<=a<71.8:y=1015
    if 71.8<=a<88.2:y=931
    if 88.2<=a<93.2:y=988
    if 32.25<=a<34.98 or 41.5<=a<44.8:y=1004
    style=r'{\pos(960,%d)\fad(55,70)}'%y
    if s in ('开乘风！','倒扣 5 点！','漂亮！200 分！','这次，换你来开船！'):
        style+=r'{\1c&H88E5FF&\fscx115\fscy115\t(0,180,\fscx100\fscy100)}'
    item(a,b,'VO',style+s,5)
# Text is kept away from the hero, the HUD and the active cards.
item(5.82,10.38,'Title',r'{\move(959,203,959,171,0,410)\fad(220,180)\blur0.45}千与千寻')
box(6.39,10.38,692,267,536,75,'2633A3',r'\frz1.5')
cap(6.42,10.38,960,298,'B 站 Toy  正式上线',46,'E8F8FF',r'\frz1.5')
flag(.12,3.05,67,71,'上回  ·  海上列车',333)
flag(3.43,5.72,67,71,'这回  ·  海原灯赛',333)
flag(16.65,19.45,70,240,'金灯   基础分 100',334)
flag(19.45,21.98,70,240,'蓝灯   补 1 格能量',358)
flag(23.03,26.04,70,240,'乘风   每盏多 80 分',377)
flag(27.47,30.84,70,240,'单人追影   本机最佳',391)
flag(32.58,34.92,69,85,'双人轮赛   同机交接',394)
flag(36.72,38.71,68,251,'一度落后 390 分',367)
flag(39.68,41.4,68,251,'二号   反超！',274)
flag(41.55,43.44,117,253,'胜负只差 274 分',333)
flag(44.84,47.65,68,239,'回放   0.5 倍速',318)
flag(48,50.03,70,220,'油屋夜班   12 回合',357)
def ledger(a,b,first,second):
    box(a,b,82,395,342,175,'332719',r'\alpha&H23&')
    box(a,b,82,395,342,6,'8EDEFA')
    cap(a,b,253,451,first,39)
    cap(a,b,253,519,second,46,'8EDEFA')
ledger(50.42,53.18,'先接谁？','口碑 / 等候')
ledger(55.05,58.49,'连续接待','奖励 +2')
ledger(58.67,60.33,'青蛙离开','口碑 −5')
ledger(64.62,68.24,'最后 5 回合','连客冲分')
ledger(68.39,70.93,'接待 8 位','口碑 137')
flag(72.05,74.95,67,186,'第七章   飞行选线',365)
flag(76.32,78.86,67,186,'青灯   挡下逆风',320)
flag(81.63,84.14,67,186,'金灯   无伤冲分',320)
flag(86.39,88.13,67,186,'一次穿环   +200',333)
cap(88.23,93.13,737,94,'电脑端    A / D 换道   ·   空格乘风',39,'DAF6FF')
cap(88.23,93.13,1618,94,'手机端    左右滑动',39,'DAF6FF')
Path('titles.ass').write_text('\n'.join(ass)+'\n',encoding='utf-8-sig')
cmd=['ffmpeg','-nostdin','-hide_banner','-loglevel','error','-y','-filter_complex_threads','5']
graph=[]
clips=[]
def get(path,n=0):
    i=cmd.count('-i')
    cmd.extend(['-threads','2'])
    if path=='train':
        cmd.extend(['-framerate','30','-start_number',str(n),'-i','../trailer/raw/%05d.jpg'])
    else:cmd.extend(['-i',path+'.mp4'])
    return f'[{i}:v]'
def take(start,path,skip=0,extra=0):
    frames=start-sum(clips)
    src=get(path,skip)
    filt=''
    if path=='train':
        skip=0
        filt=',scale=1920:1080:in_range=pc:out_range=tv:out_color_matrix=bt709'
    if extra:filt+=f',tpad=stop_mode=clone:stop={extra}'
    graph.append(f'{src}trim=start_frame={skip}:end_frame={skip+frames-extra},setpts=PTS-STARTPTS{filt},setsar=1,format=yuv420p,settb=1/30,setpts=N[t{len(clips)}]')
    clips.append(frames)
take(48,'train',2735)
take(100,'train',2602)
take(174,'race/00-clean',12)
take(264,'train',4)
take(315,'race/03-dawn',24)
take(459,'entry')
take(498,'race/02-dock')
take(822,'race/10-basic')
take(927,'race/09-ghost')
take(975,'race/02-dock',162)
take(1050,'race/04-pass')
take(1245,'race/05-duel',40)
take(1305,'race/06-result')
take(1344,'race/07-board')
take(1404,'race/08-replay',150)
take(1434,'race/11-slow')
take(2154,'shift/shift')
take(2646,'shift/flight',0,27)
pc=get('race/01-sprint')
phone=get('phone')
graph.extend([pc+'trim=end_frame=150,setpts=PTS-STARTPTS,split[pc][sky]',
 '[sky]scale=192:108,gblur=sigma=14,eq=brightness=-.22:saturation=.77,scale=1920:1080,setsar=1[back]',
 '[pc]scale=1344:756,setsar=1,pad=1352:764:4:4:0xffe5b6[screen]',
 phone+'trim=end_frame=150,setpts=PTS-STARTPTS,scale=354:766,setsar=1,pad=362:774:4:4:0xffe5b6[mobile]',
 '[back][screen]overlay=60:150:shortest=1[over]',
 '[over][mobile]overlay=1440:146:shortest=1,setsar=1,format=yuv420p,settb=1/30,setpts=N[t%d]'%len(clips)])
clips.append(150)
take(2946,'title/end')
graph.append(''.join('[t%d]'%i for i in range(len(clips)))+'concat=n=%d:v=1:a=0,settb=1/30,setpts=N,ass=titles.ass,fade=in:s=0:n=6,fade=out:s=2930:n=16[composite]'%len(clips))
Path('vfilter.txt').write_text(';\n'.join(graph),encoding='utf8')
cmd+=['-i','master.wav','-filter_complex',';'.join(graph),'-map','[composite]','-map','21:a:0','-c:v','libx264','-threads','10','-preset','fast','-crf','16','-maxrate','16M','-bufsize','24M','-color_range','tv','-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709','-r','30','-pix_fmt','yuv420p','-c:a','aac','-ar','48000','-b:a','256k','-movflags','+faststart','-progress','encode.log','-metadata','title=千与千寻 · 琥珀川的名字 | B站 Toy 正式上线',str(out/'千与千寻-Toy正式上线.mp4')]
sp.run(cmd,check=True)

