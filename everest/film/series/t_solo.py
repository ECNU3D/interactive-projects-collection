"""单人挑战: one climb of season 235 from the camp to the way home, and the same weather played badly."""
from lay import s,m,block
TITLE=('单人挑战','珠峰攀登模拟器　阿式攀登')
SUB=1053
PANEL=(.5,.5,1.);DAYS=(.34,.42,1.28);NIGHT=(.72,.5,1.)
def h(clip,len=None,at=0.,**k):return s(clip,len,at,hard=True,**k)
SEGMENTS=[
('open',block(['d01'],[h('s_slip1',at=0,fadein=.4)],lead=.5,tail=.5)+
 block(['d02'],[s('north',5.4,1.2,mix=.5,fx=.5,cards=[('title',.3,5.2)]),h('s_home',at=.9,mix=.4,zoom=[(.42,.52,1.15),(.5,.45,1.3)])],lead=.9)+
 block(['d03'],[m('versus',left='s_rope',right='s_free',at=.2,sound='s_rope')],lead=.5)),
('base',block(['d04'],[h('s_trip',at=.6,cards=[('chip:出发之前',.2,3.)],zoom=[PANEL,(.42,.5,1.2)])],lead=.7)+
 block(['d05'],[h('s_pit',at=.4,zoom=[DAYS,(.4,.4,1.24)])],lead=.3,tail=1.1)+
 block(['d06'],[h('s_crack',at=.1)],lead=.5,tail=.5)+
 block(['d07'],[h('s_pack',at=.5)],lead=.4)),
('up',block(['d08'],[h('s_dark',3.4,.4,cards=[('chip:上升',.2,3.)]),h('s_check',at=2.4,zoom=[PANEL,(.5,.42,1.3)])],lead=.6)+
 block(['d09'],[h('s_fast',6.0,.5),h('s_fast',at=8.2)],lead=.3,tail=1.6)+
 block(['d10'],[h('s_melt',at=.7,zoom=[PANEL,(.62,.5,1.16)])],lead=.6,tail=1.)+
 block(['d11'],[h('s_cross',at=.4,mix=.4)],lead=.6,tail=1.8)),
('top',block(['d12'],[h('s_light',at=0,mix=.4,cards=[('chip:冲顶',.2,3.)])],lead=.6,tail=1.6)+
 block(['d13'],[h('s_couloir',at=.3)],lead=.6,tail=1.2)+[h('s_dawn',4.2,.6,mix=.5)]+
 block(['d14'],[h('s_top',10.2,.8,mix=.5),h('s_top',3.6,16.55,zoom=[(.5,.62,1.1),(.5,.72,1.35)])],lead=4.6,least=13.8)),
('down',block(['d15'],[h('s_face',5.0,.4,cards=[('chip:下撤',.2,3.)]),h('s_face',3.4,5.4),h('s_axes',at=1.)],lead=.8)+
 block(['d16'],[h('s_slip2',6.2,.7),h('s_slip3',at=1.5),h('s_slip4',2.2,.0)],lead=.4,tail=.7)+
 block(['d17'],[h('s_search',at=.9,speed=1.42,zoom=[PANEL,(.5,.47,1.35)])],lead=.5,tail=.9)+
 block(['d18'],[h('s_search',2.9,17.3),h('s_home2',at=.6,zoom=[PANEL,(.5,.36,1.4)])],lead=.3,tail=1.)),
('fail',block(['d19'],[h('s_dead',at=.6,mix=.4,cards=[('chip:同样的天气，全程快走',.2,3.4)],zoom=[PANEL,(.5,.42,1.12)])],lead=.7,tail=1.)),
('ways',block(['d20'],[m('ways',focus=[(4.2,8.4,0),(8.4,15.9,4)],mix=.4)],lead=.5,tail=1.)),
('end',block(['d21'],[h('s_home',2.9,.1,zoom=[PANEL,(.42,.52,1.2)]),h('s_drill',at=.2,mix=.3)],lead=.6,tail=.4)+[s('dusk',9.,at=0,mix=.8,cards=[('end',.7,9.),('credits',2.6,9.)],fadeout=1.4,fx=.8)]),
]
MUSIC=[
 dict(song='freedom',**{'from':14.},seg='open',until='up',past=.4,db=-2,fi=1.,fo=1.6),
 dict(song='freedom',**{'from':146.4},seg='up',off=-.4,until='top',past=.4,db=0,fi=1.2,fo=1.2),
 dict(song='ascension',**{'from':196.},seg='top',off=-.4,until='down',past=.6,db=2.5,fi=1.2,fo=1.2),
 dict(song='legionnaire',**{'from':17.58},seg='down',until='ways',past=.4,db=-1,fi=.05,fo=1.8),
 dict(song='clarion',**{'from':140.5},seg='ways',off=-.2,until='end',past=0,db=0,fi=1.,fo=1.4)]
CREDITS=['画面取自程序完整打过的同一个登山季，从沿途的存档开始逐帧录制，风景镜头使用了自由机位，解说使用语音合成','音乐：Freedom、Ascension、Legionnaire (Original)、Clarion','by Scott Buckley – released under CC-BY 4.0. www.scottbuckley.com.au']
