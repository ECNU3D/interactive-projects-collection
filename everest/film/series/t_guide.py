"""一局怎么玩: what a player does in one expedition, in order."""
from lay import s,m,block
TITLE=('一局怎么玩','珠峰攀登模拟器')
BILL=[(.5,.5,1.),(.78,.42,1.62)];HUD=[(.5,.5,1.),(.14,.9,2.1)]
SEGMENTS=[
('open',block(['a01'],[s('g_suit',at=.1,zoom=[(.36,.3,1.35),(.36,.32,1.6)],fadein=.5)],lead=.7)+
 block(['a02'],[s('camp2',at=1,mix=.6,fx=.4),s('bridge',at=3.6,fx=.7),s('top1',at=1.5,mix=.5,fx=.5),s('g_down',at=.6,mix=.4,fx=.5)])+
 block(['a03'],[s('title',at=1,mix=.6,cards=[('title',.3,6.4)],fx=.5)],lead=.8,tail=.9)),
('buy',block(['a04'],[s('g_bill',at=0,speed=.65,zoom=BILL,cards=[('chip:第一件事　花钱',.2,3.4)])],lead=.7,gap=.3)+
 block(['a05'],[s('g_suit',at=.2,zoom=[(.36,.3,1.3),(.36,.32,1.3)],share=.5),s('g_suit',at=5.7,zoom=[(.3,.3,1.5),(.3,.27,1.7)],share=.5)])+
 block(['a06'],[s('g_crew',at=.1,speed=.95,zoom=[(.4,.3,1.3),(.4,.32,1.42)])])+
 block(['a07'],[s('g_std',at=0,speed=.75,zoom=[(.72,.3,1.4),(.72,.3,1.4)])],lead=.2)),
('camp',block(['a08'],[s('camp1',at=0,mix=.5,fx=.5,cards=[('chip:第二件事　适应高度',.2,3.4)],share=1.2),s('roam',at=.6)],lead=.7)+
 block(['a09'],[s('lhotse',at=1,mix=.5,fx=.4,share=.8),s('g_rot',at=.2,zoom=[(.72,.6,1.35),(.6,.5,1.)])])+
 block(['a10'],[s('ice',at=5),s('ladder',at=1.4)])),
('day',block(['a11'],[s('dusk',at=1.5,mix=.5,fx=.5,cards=[('chip:第三件事　选冲顶的日子',.2,3.4)],share=.8),s('forecast',at=.4,zoom=[(.74,.36,1.3),(.8,.36,1.42)])],lead=.7)+
 block(['a12'],[s('forecast',at=3.7,zoom=[(.8,.36,1.42),(.8,.36,1.5)],share=.45),s('gale',at=.6,fx=.5,share=.55)])+
 block(['a13'],[s('rivals',at=.3,zoom=[(.8,.36,1.42),(.8,.56,1.55)]),s('queue',at=1.2)])),
('walk',block(['a14'],[s('g_walk',at=.2,cards=[('chip:第四件事　走上去',.2,3.4)])],lead=.7)+
 block(['a15'],[s('g_walk',at=4.2,zoom=HUD,share=.55),s('cold',at=1.4,zoom=[(.5,.5,1.),(.5,.47,1.2)],share=.45)])+
 block(['a16'],[s('g_bag',at=.1,zoom=[(.5,.45,1.),(.5,.42,1.25)])])+
 block(['a17'],[s('night',at=2,zoom=[(.5,.5,1.),(.5,.5,1.)],share=.4),s('night',at=5.4,zoom=[(.3,.7,1.2),(.17,.86,1.9)],share=.6)])),
('down',block(['a18'],[s('g_plan',at=.2,zoom=[(.8,.5,1.25),(.82,.6,1.5)],cards=[('chip:最后一件事　下山',.2,3.4)],share=1.1),s('back',at=.3,zoom=[(.5,.46,1.),(.5,.47,1.25)])],lead=.7)+
 block(['a19'],[s('g_down',at=.2,mix=.4),s('done',at=3.4,zoom=[(.5,.45,1.1),(.5,.45,1.22)]),s('board',at=.1,zoom=[(.5,.5,1.05),(.5,.47,1.2)])])),
('end',block(['a20'],[s('camp3',at=.5,mix=.5,fx=.5),s('g_bag',at=3.2,zoom=[(.5,.4,1.2),(.5,.3,1.5)]),s('storm',at=1,fx=.3)])+
 block(['a21'],[s('crown',at=.4,mix=.8,cards=[('end',.7,10.8),('credits',4.8,10.8)],fadeout=1.4,fx=.5)],lead=1.,least=10.8)),
]
MUSIC=[
 dict(song='freedom',**{'from':14.},seg='open',until='walk',past=.4,db=4,fi=1.,fo=1.6),
 dict(song='legionnaire',**{'from':17.58},seg='walk',until='down',past=.6,db=-1,fi=.05,fo=2.),
 dict(song='ascension',**{'from':196.},seg='down',off=-.4,until='end',past=0,db=2,fi=1.2,fo=1.6)]
CREDITS=['画面由游戏本身渲染，风景镜头使用了自由机位，游玩画面从准备好的存档开始录制，解说使用语音合成','音乐：Freedom、Legionnaire (Original)、Ascension','by Scott Buckley – released under CC-BY 4.0. www.scottbuckley.com.au']
