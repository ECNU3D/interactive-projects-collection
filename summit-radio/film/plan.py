"""What is shown when. zoom: x, y, width of the part of the 1920x1080 picture (two of them move from one to the other)."""
A='assets/img/';RAW='media/raw/'
# The talk on the right, lower half; the same a little wider; the map.
TALK=(760,410,1160);LOW=(560,293,1360);WIDE=(-107,0,2133);TOP=(960,60,960);MAP=(0,60,1262);SIDE=(420,237,1500)
def s(clip,at,to,**k):return dict(clip=clip,at=at,len=(to-at)/k.get('speed',1),**k)
SHOTS=[
 # ---- a gust, before anything is explained ----
 s('main',270.8,281.6,zoom=(LOW,TALK),move=5,fade=1,part='一阵大风'),
 dict(still=RAW+'title-wide.png',len=9.6,push=(1.0,1.07),at=(.35,.5),say=[('v01',.3)],music=('m-title',0,.8),fade=1,out=.3),
 dict(still=RAW+'title-wide.png',len=5.2,push=(1.07,1.1),at=(.35,.5),words='title',words_at=.1,say=[('v02',.1)],music=('m-title',9.6,.8)),
 s('lin',19.2,26.6,zoom=(WIDE,LOW),move=3),
 # ---- he is not reading from a list ----
 s('talk',17.4,30.2,zoom=TALK,say=[('v03',.2)],part='AI 是怎么回应的',fade=1),
 s('talk',33.4,43.0,zoom=TALK,say=[('v04',.2)]),
 s('talk',46.0,55.4,zoom=TALK,say=[('v05',.3)]),
 s('talk',75.6,85.6,zoom=TALK,say=[('v06',.2)]),
 s('talk',85.7,89.5,speed=.392,zoom=((300,120,1620),(220,75,1700)),move=1,box=(1276,94,640,62),say=[('v08',.2)],music=('m-calm',40,.5)),
 s('talk',89.4,98.8,zoom=TALK,say=[('v07',.1)]),
 # ---- how it is played ----
 s('main',3.6,9.2,zoom=(420,60,1080),say=[('v09',.2)],part='怎么玩：先弄清他在哪儿',fade=1),
 s('main',20.4,27.6,zoom=MAP),
 s('main',30.2,43.4,zoom=(LOW,(420,150,1500)),hold=6,move=1.6,say=[('v10',.2)]),
 s('main',62.6,76.8,say=[('v11',.2)],part='用风向指路'),
 s('main',84.6,92.2,say=[('v12',.2)]),
 s('main',122.6,138.8,speed=1.8,say=[('v13',.2)],music=('m-calm',20,.5)),
 # ---- trouble ----
 s('gust',35.4,49.4,zoom=(WIDE,LOW),move=3,say=[('v14',.2)],part='大风、幻觉和迷路',fade=1),
 s('lamp',47.0,52.2,zoom=(WIDE,SIDE),move=3,say=[('v15',.2)]),
 s('lamp',54.4,58.4),
 s('lamp',69.8,75.4,zoom=TALK),
 s('main',462.0,471.4,zoom=(LOW,(420,60,1500)),hold=1.5,move=1.6,say=[('v17',.5)]),
 # ---- the last stretch ----
 s('main',378.6,387.2,say=[('v18',.4)],part='下岩壁，和救援队会合'),
 s('main',392.0,397.6,zoom=(WIDE,LOW),move=3),
 s('main',401.0,409.0,zoom=LOW),
 s('main',475.4,486.4,zoom=TALK,say=[('v16',1.6)]),
 s('main',508.0,518.4,zoom=(LOW,TALK),move=5,out=.4),
 s('main',519.6,531.0,zoom=((-107,0,2133),(360,0,1200)),hold=.5,move=2.5,say=[('v19',.3)],part='救回来和没有救回来',fade=1),
 s('fail',26.4,36.0,zoom=TALK,say=[('v20',.2)]),
 s('fail',88.4,98.4,zoom=(360,60,1200),fade=1,out=.4),
 # ---- where to find it ----
 s('he',.2,2.6,zoom=(60,425,900),fade=1,say=[('v21',.1)],music=('m-title',30,.7),part='三通电话，在哪里玩'),
 s('lin',31.2,34.4,zoom=TALK,mute=1,music=('m-title',32.4,.7)),
 s('he',35.0,38.6,zoom=TALK,mute=1,music=('m-title',35.6,.7)),
 s('phone',24.6,28.8,phone=1,back=RAW+'title-wide.png',say=[('v22',.3)],music=('m-title',39.2,.7)),
 dict(still='qa/shots/toy-quota-video.jpg',crop=(24,244,756,1450),back=RAW+'title-wide.png',len=12.9,say=[('v23',.2)],music=('m-title',43.4,.7)),
 dict(still=RAW+'title-wide.png',len=9.6,push=(1.08,1.0),at=(.35,.5),words='end',words_at=.2,say=[('v24',.4)],music=('m-title',56.3,.8),fade=1,out=2.5),
]
CREDITS=['画面来自真实的 AI 通话录像，等待的部分有剪短，部分画面从准备好的局面开始录制。','人物、山和营地都是虚构的，不能当作登山或救援指南。','解说为 AI 语音合成。','音乐：The Long Dark、Permafrost、Descent、First Snow、Snowfall by Scott Buckley，','released under CC-BY 4.0. www.scottbuckley.com.au，有剪辑。']
