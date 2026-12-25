"""北坡实机演示: long takes with the game's own interface, sounds and music."""
from lay import s,m,block
TITLE=('北坡实机演示','珠峰攀登模拟器')
def take(clip,says,len,at=0.,**k):return block(says,[s(clip,len,at,voices=True,hard=True,**k)],lead=k.pop('lead',.6))
SEGMENTS=[
('open',take('n_wind',['c01'],None,6.,fadein=.5)+take('n_top',['c02'],None,2.5,cards=[('title',.4,7.5)])+take('n_start',['c03'],15.6,1.4)),
('camp',take('n_camp',['c04','c05'],27.9)),
('wall',take('n_wall',['c06'],18.8)),
('wind',block(['c07'],[s('n_wind',23.5,0.,voices=True,hard=True)],lead=.6)+block(['c08'],[s('n_wind',11.7,23.5,voices=True,hard=True)],lead=2.35)),
('night',take('n_night',['c09'],22.7)),
('step',take('n_step',['c10'],30.)),
('top',take('n_top',['c11'],44.6)),
('phone',block(['c12'],[m('phone',7.7,game='phone',at=.4,sound='phone'),m('phone',8.2,game='phone_ice',at=.2,sound='phone_ice')])),
('end',block(['c13'],[s('n_wall',at=9.9,mix=.4),s('n_top',at=17.5,mix=.4)],lead=.6,tail=.3)+
 block(['c14'],[s('dusk',at=0,mix=.8,cards=[('end',.7,11.),('credits',5.2,11.)],fadeout=1.6,fx=2.)],lead=1.,least=11.)),
]
MUSIC=[]
CREDITS=['画面按固定 30 帧逐帧录制，从准备好的存档开始，片尾的风景镜头使用了自由机位','音效和音乐都来自游戏本身，解说和人物对白使用语音合成']
